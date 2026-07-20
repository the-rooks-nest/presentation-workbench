import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { stringify as stringifyYaml } from 'yaml';
import { hashStructuralCssPath, reconcileGeneratedIdsWithSlideHtml } from './generated-id-reconciliation.js';

async function makeDeckWithSlide(html: string, slideData: object) {
  const deckPath = await mkdtemp(path.join(os.tmpdir(), 'pw-reconcile-'));
  await mkdir(path.join(deckPath, 'slides'), { recursive: true });
  await writeFile(path.join(deckPath, 'manifest.yaml'), stringifyYaml({
    name: 'Test deck',
    styles: 'styles.css',
    slides: ['sample-slide'],
  }));
  await writeFile(path.join(deckPath, 'slides', 'sample-slide.html'), html);
  await writeFile(path.join(deckPath, 'slides', 'sample-slide.json'), JSON.stringify(slideData, null, 2));
  return deckPath;
}

test('reconcileGeneratedIdsWithSlideHtml adds referenced generated ids back into slide html', async () => {
  const generatedId = `sample-slide.${hashStructuralCssPath('div:nth-of-type(1) > section:nth-of-type(1) > div:nth-of-type(1)')}`;
  const deckPath = await makeDeckWithSlide(
    '<!DOCTYPE html><html><body><div><section><div class="target">Hello</div></section></div></body></html>',
    {
      id: 'sample-slide',
      style: {
        [generatedId]: { 'margin-bottom': '44px' },
      },
    },
  );

  const warnings: string[] = [];
  await reconcileGeneratedIdsWithSlideHtml(deckPath, 'sample-slide', {
    style: {
      [generatedId]: { 'margin-bottom': '44px' },
    },
  }, (message) => warnings.push(message));

  const repairedHtml = await readFile(path.join(deckPath, 'slides', 'sample-slide.html'), 'utf8');
  assert.match(repairedHtml, new RegExp(`id="${generatedId}"`));
  assert.match(repairedHtml, /data-pw-generated-id="true"/);
  assert.deepEqual(warnings, []);
});

test('reconcileGeneratedIdsWithSlideHtml removes stale generated ids that are no longer referenced', async () => {
  const generatedId = 'sample-slide.348fd2c7';
  const deckPath = await makeDeckWithSlide(
    `<!DOCTYPE html><html><body><div id="${generatedId}" data-pw-generated-id="true">Hello</div></body></html>`,
    {
      id: 'sample-slide',
      style: {},
    },
  );

  await reconcileGeneratedIdsWithSlideHtml(deckPath, 'sample-slide', { style: {} }, () => {});

  const repairedHtml = await readFile(path.join(deckPath, 'slides', 'sample-slide.html'), 'utf8');
  assert.doesNotMatch(repairedHtml, new RegExp(`id="${generatedId}"`));
  assert.doesNotMatch(repairedHtml, /data-pw-generated-id="true"/);
});
