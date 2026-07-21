import os from 'node:os';
import path from 'node:path';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { stringify as stringifyYaml } from 'yaml';

export async function makeTestDeck({
  slideHtml,
  slideJson,
  manifestOverrides = {},
  parentDir,
  deckDirName = 'sample-deck',
}: {
  slideHtml?: string;
  slideJson?: Record<string, unknown>;
  manifestOverrides?: Record<string, unknown>;
  parentDir?: string;
  deckDirName?: string;
} = {}) {
  const deckPath = parentDir ? path.join(parentDir, deckDirName) : await mkdtemp(path.join(os.tmpdir(), 'pw-server-test-'));
  await mkdir(path.join(deckPath, 'assets'), { recursive: true });
  await mkdir(path.join(deckPath, 'planning'), { recursive: true });
  await mkdir(path.join(path.dirname(deckPath), 'rendered-slides'), { recursive: true });
  await mkdir(path.join(deckPath, 'slides'), { recursive: true });
  await writeFile(path.join(deckPath, 'styles.css'), 'body { color: white; }\n');
  await writeFile(path.join(deckPath, 'assets', 'logo.txt'), 'asset');
  await writeFile(path.join(deckPath, 'manifest.yaml'), stringifyYaml({
    name: 'Server Test Deck',
    styles: 'styles.css',
    slides: ['intro-slide'],
    globals: { footer: 'Footer text' },
    ...manifestOverrides,
  }));

  await writeFile(
    path.join(deckPath, 'slides', 'intro-slide.html'),
    slideHtml ?? '<!DOCTYPE html><html><head><meta name="slide-id" content="intro-slide" /><base href="../" /><link rel="stylesheet" href="styles.css" /><script src="slide-runtime.js"></script></head><body><section class="slide" data-slide-id="intro-slide"><div class="target" data-bind="html:title"></div><div data-bind="magic:slide_number"></div><div id="intro-slide.title" data-bind="text:title_text"></div></section></body></html>',
  );
  await writeFile(
    path.join(deckPath, 'slides', 'intro-slide.json'),
    JSON.stringify({
      id: 'intro-slide',
      variables: {
        title: { type: 'html', value: 'Hello <b>world</b>' },
        title_text: { type: 'text', value: 'Before' },
        image_src: { type: 'text', value: 'assets/logo.txt' },
        image_alt: { type: 'text', value: 'Logo alt' },
      },
      ...slideJson,
    }, null, 2),
  );

  return deckPath;
}
