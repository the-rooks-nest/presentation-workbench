import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { stringify as stringifyYaml } from 'yaml';
import { isDeckDirectory, readDeckManifest, readSlideData, resolveDeckFilePath } from './deck-core.js';

async function makeTempDeck() {
  const deckPath = await mkdtemp(path.join(os.tmpdir(), 'pw-deck-core-'));
  await mkdir(path.join(deckPath, 'slides'), { recursive: true });
  await writeFile(path.join(deckPath, 'manifest.yaml'), stringifyYaml({
    name: 'Test deck',
    styles: 'styles.css',
    slides: ['intro-slide'],
  }));
  await writeFile(path.join(deckPath, 'slides', 'intro-slide.json'), JSON.stringify({
    id: 'intro-slide',
    variables: {
      title: { type: 'text', value: 'Hello' },
    },
  }, null, 2));
  return deckPath;
}

test('deck-core reads and validates a deck directory', async () => {
  const deckPath = await makeTempDeck();
  const loadedDeck = await readDeckManifest(deckPath);
  const slide = await readSlideData(deckPath, 'intro-slide');

  assert.equal(loadedDeck.manifest.name, 'Test deck');
  assert.deepEqual(loadedDeck.manifest.slideSize, { width: 1920, height: 1080 });
  assert.equal(slide.id, 'intro-slide');
  assert.equal(slide.variables.title.value, 'Hello');
  assert.equal(await isDeckDirectory(deckPath), true);
});

test('resolveDeckFilePath blocks escaping the deck directory', async () => {
  const deckPath = await makeTempDeck();

  const safePath = resolveDeckFilePath(deckPath, 'slides/intro-slide.json');
  assert.equal(safePath, path.join(deckPath, 'slides', 'intro-slide.json'));

  assert.throws(() => resolveDeckFilePath(deckPath, '../outside.txt'), /outside the deck directory/);
});
