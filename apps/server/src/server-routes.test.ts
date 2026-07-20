import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { buildApp } from './index.js';
import { hashStructuralCssPath } from './generated-id-reconciliation.js';
import { makeTestDeck } from './test-helpers.js';

async function openDeck(app: Awaited<ReturnType<typeof buildApp>>, deckPath: string) {
  const response = await app.inject({
    method: 'POST',
    url: '/api/open-deck',
    payload: { deckPath },
  });
  assert.equal(response.statusCode, 200);
  return response.json() as { deckId: string; deckPath: string; manifest: { name: string } };
}

test('GET /api/defaults returns default paths', async () => {
  const app = await buildApp();
  try {
    const response = await app.inject({ method: 'GET', url: '/api/defaults' });
    assert.equal(response.statusCode, 200);
    const body = response.json();
    assert.equal(typeof body.exampleDeckPath, 'string');
    assert.equal(typeof body.homeDirectory, 'string');
    assert.equal(typeof body.repoRoot, 'string');
  } finally {
    await app.close();
  }
});

test('POST /api/open-deck opens a valid deck', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const body = await openDeck(app, deckPath);
    assert.equal(body.manifest.name, 'Server Test Deck');
    assert.equal(body.deckPath, deckPath);
    assert.equal(typeof body.deckId, 'string');
  } finally {
    await app.close();
  }
});

test('POST /api/open-deck rejects an invalid deck', async () => {
  const app = await buildApp();
  try {
    const response = await app.inject({
      method: 'POST',
      url: '/api/open-deck',
      payload: { deckPath: '/definitely/not/a/deck' },
    });
    assert.equal(response.statusCode, 400);
    assert.match(response.body, /valid deck manifest/i);
  } finally {
    await app.close();
  }
});

test('POST /api/validate-project-structure accepts a valid deck', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const response = await app.inject({
      method: 'POST',
      url: '/api/validate-project-structure',
      payload: { deckPath },
    });
    assert.equal(response.statusCode, 200);
    const body = response.json();
    assert.equal(body.ok, true);
    assert.equal(body.slideReports[0]?.errors.length, 0);
  } finally {
    await app.close();
  }
});

test('POST /api/validate-project-structure reports invalid slide wiring', async () => {
  const deckPath = await makeTestDeck({
    slideHtml: '<!DOCTYPE html><html><head><meta name="slide-id" content="wrong-id" /><base href="./" /><link rel="stylesheet" href="wrong.css" /><script src="wrong-runtime.js"></script></head><body><section class="slide" data-slide-id="wrong-id"></section></body></html>',
  });
  const app = await buildApp();
  try {
    const response = await app.inject({
      method: 'POST',
      url: '/api/validate-project-structure',
      payload: { deckPath },
    });
    assert.equal(response.statusCode, 200);
    const body = response.json();
    assert.equal(body.ok, false);
    assert.match(JSON.stringify(body), /HTML meta slide-id does not match file name/);
    assert.match(JSON.stringify(body), /HTML runtime script must be slide-runtime\.js/);
  } finally {
    await app.close();
  }
});

test('GET /deck/:deckId/slides/:slideName injects the hosted slide runtime into html slides', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({ method: 'GET', url: `/deck/${deckId}/slides/intro-slide.html` });
    assert.equal(response.statusCode, 200);
    assert.match(response.body, /src="\/runtime\/slide-runtime\.js"/);
    assert.doesNotMatch(response.body, /src="slide-runtime\.js"/);
  } finally {
    await app.close();
  }
});

test('GET /deck/:deckId/assets/:assetName serves deck assets', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({ method: 'GET', url: `/deck/${deckId}/assets/logo.txt` });
    assert.equal(response.statusCode, 200);
    assert.equal(response.body, 'asset');
  } finally {
    await app.close();
  }
});

test('POST /api/update-slide-variable persists slide json changes', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({
      method: 'POST',
      url: '/api/update-slide-variable',
      payload: { deckId, slideId: 'intro-slide', variableKey: 'title_text', value: 'After' },
    });
    assert.equal(response.statusCode, 200);
    const slideJson = JSON.parse(await readFile(path.join(deckPath, 'slides', 'intro-slide.json'), 'utf8'));
    assert.equal(slideJson.variables.title_text.value, 'After');
  } finally {
    await app.close();
  }
});

test('POST /api/update-slide-style persists styles and reconciles generated ids into html', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const generatedId = `intro-slide.${hashStructuralCssPath('section:nth-of-type(1) > div:nth-of-type(1)')}`;
    const response = await app.inject({
      method: 'POST',
      url: '/api/update-slide-style',
      payload: { deckId, slideId: 'intro-slide', elementId: generatedId, styles: { 'margin-bottom': '44px' } },
    });
    assert.equal(response.statusCode, 200);
    const slideJson = JSON.parse(await readFile(path.join(deckPath, 'slides', 'intro-slide.json'), 'utf8'));
    assert.deepEqual(slideJson.style[generatedId], { 'margin-bottom': '44px' });
    const html = await readFile(path.join(deckPath, 'slides', 'intro-slide.html'), 'utf8');
    assert.match(html, new RegExp(`id="${generatedId}"`));
  } finally {
    await app.close();
  }
});

test('POST /api/reset-slide-style removes styles but keeps generated ids while layout still references them', async () => {
  const generatedId = `intro-slide.${hashStructuralCssPath('section:nth-of-type(1) > div:nth-of-type(1)')}`;
  const deckPath = await makeTestDeck({
    slideJson: {
      style: { [generatedId]: { 'margin-bottom': '44px' } },
      layout: { [generatedId]: { x: 10, y: 20, w: 30, h: 40 } },
    },
    slideHtml: `<!DOCTYPE html><html><head><meta name="slide-id" content="intro-slide" /><base href="../" /><link rel="stylesheet" href="styles.css" /><script src="slide-runtime.js"></script></head><body><section class="slide" data-slide-id="intro-slide"><div id="${generatedId}" data-pw-generated-id="true" class="target"></div></section></body></html>`,
  });
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({
      method: 'POST',
      url: '/api/reset-slide-style',
      payload: { deckId, slideId: 'intro-slide', elementId: generatedId },
    });
    assert.equal(response.statusCode, 200);
    const slideJson = JSON.parse(await readFile(path.join(deckPath, 'slides', 'intro-slide.json'), 'utf8'));
    assert.equal(slideJson.style, undefined);
    const html = await readFile(path.join(deckPath, 'slides', 'intro-slide.html'), 'utf8');
    assert.match(html, new RegExp(`id="${generatedId}"`));
  } finally {
    await app.close();
  }
});

test('POST /api/update-slide-layout persists layout changes', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const generatedId = `intro-slide.${hashStructuralCssPath('section:nth-of-type(1) > div:nth-of-type(1)')}`;
    const response = await app.inject({
      method: 'POST',
      url: '/api/update-slide-layout',
      payload: { deckId, slideId: 'intro-slide', elementId: generatedId, layout: { x: 10, y: 20, w: 300, h: 150 } },
    });
    assert.equal(response.statusCode, 200);
    const slideJson = JSON.parse(await readFile(path.join(deckPath, 'slides', 'intro-slide.json'), 'utf8'));
    assert.deepEqual(slideJson.layout[generatedId], { x: 10, y: 20, w: 300, h: 150 });
  } finally {
    await app.close();
  }
});

test('POST /api/reset-slide-layout removes layout and cleans generated ids when unused', async () => {
  const generatedId = `intro-slide.${hashStructuralCssPath('section:nth-of-type(1) > div:nth-of-type(1)')}`;
  const deckPath = await makeTestDeck({
    slideJson: {
      layout: { [generatedId]: { x: 10, y: 20, w: 30, h: 40 } },
    },
    slideHtml: `<!DOCTYPE html><html><head><meta name="slide-id" content="intro-slide" /><base href="../" /><link rel="stylesheet" href="styles.css" /><script src="slide-runtime.js"></script></head><body><section class="slide" data-slide-id="intro-slide"><div id="${generatedId}" data-pw-generated-id="true" class="target"></div></section></body></html>`,
  });
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({
      method: 'POST',
      url: '/api/reset-slide-layout',
      payload: { deckId, slideId: 'intro-slide', elementId: generatedId },
    });
    assert.equal(response.statusCode, 200);
    const slideJson = JSON.parse(await readFile(path.join(deckPath, 'slides', 'intro-slide.json'), 'utf8'));
    assert.equal(slideJson.layout, undefined);
    const html = await readFile(path.join(deckPath, 'slides', 'intro-slide.html'), 'utf8');
    assert.doesNotMatch(html, new RegExp(`id="${generatedId}"`));
  } finally {
    await app.close();
  }
});

test('POST /api/reset-all-slide-styles clears all styles and removes unused generated ids', async () => {
  const generatedId = `intro-slide.${hashStructuralCssPath('section:nth-of-type(1) > div:nth-of-type(1)')}`;
  const deckPath = await makeTestDeck({
    slideJson: {
      style: { [generatedId]: { 'margin-bottom': '44px' } },
    },
    slideHtml: `<!DOCTYPE html><html><head><meta name="slide-id" content="intro-slide" /><base href="../" /><link rel="stylesheet" href="styles.css" /><script src="slide-runtime.js"></script></head><body><section class="slide" data-slide-id="intro-slide"><div id="${generatedId}" data-pw-generated-id="true" class="target"></div></section></body></html>`,
  });
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({
      method: 'POST',
      url: '/api/reset-all-slide-styles',
      payload: { deckId, slideId: 'intro-slide' },
    });
    assert.equal(response.statusCode, 200);
    const slideJson = JSON.parse(await readFile(path.join(deckPath, 'slides', 'intro-slide.json'), 'utf8'));
    assert.equal(slideJson.style, undefined);
    const html = await readFile(path.join(deckPath, 'slides', 'intro-slide.html'), 'utf8');
    assert.doesNotMatch(html, new RegExp(`id="${generatedId}"`));
  } finally {
    await app.close();
  }
});

test('POST /api/send-annotations-to-agent appends to annotation log', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({
      method: 'POST',
      url: '/api/send-annotations-to-agent',
      payload: { deckId, annotations: 'note 1' },
    });
    assert.equal(response.statusCode, 200);
    const logText = await readFile(path.join(deckPath, 'annotationlog.txt'), 'utf8');
    assert.equal(logText, 'note 1\n');
  } finally {
    await app.close();
  }
});

test('GET /deck/:deckId/slides/:slideName returns 404 for path traversal attempts', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({ method: 'GET', url: `/deck/${deckId}/slides/../../manifest.json` });
    assert.equal(response.statusCode, 404);
  } finally {
    await app.close();
  }
});

test('GET /api/decks/:deckId returns opened deck metadata and unknown ids 404', async () => {
  const deckPath = await makeTestDeck();
  const app = await buildApp();
  try {
    const { deckId } = await openDeck(app, deckPath);
    const response = await app.inject({ method: 'GET', url: `/api/decks/${deckId}` });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().manifest.name, 'Server Test Deck');

    const missing = await app.inject({ method: 'GET', url: '/api/decks/not-real' });
    assert.equal(missing.statusCode, 404);
  } finally {
    await app.close();
  }
});

test('GET /api/browse lists deck directories', async () => {
  const parentDir = await mkdtemp(path.join(os.tmpdir(), 'pw-browse-test-'));
  const deckPath = await makeTestDeck({ parentDir, deckDirName: 'deck-a' });
  const app = await buildApp();
  try {
    const response = await app.inject({ method: 'GET', url: `/api/browse?path=${encodeURIComponent(parentDir)}` });
    assert.equal(response.statusCode, 200);
    const body = response.json();
    const match = body.directories.find((entry: { path: string }) => entry.path === deckPath);
    assert.equal(match?.isDeck, true);
  } finally {
    await app.close();
  }
});
