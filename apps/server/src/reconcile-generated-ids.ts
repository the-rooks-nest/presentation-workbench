import path from 'node:path';
import { promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDeckManifest, readSlideData } from './deck-core.js';
import { reconcileGeneratedIdsWithSlideHtml } from './generated-id-reconciliation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../..');

async function main() {
  const rawArgs = process.argv.slice(2);
  const targets = rawArgs.length ? rawArgs : [path.join(repoRoot, 'examples')];
  const deckPaths = new Set<string>();

  for (const target of targets) {
    const resolved = path.resolve(process.cwd(), target);
    try {
      const stats = await fs.stat(resolved);
      if (stats.isDirectory()) {
        try {
          const loadedDeck = await readDeckManifest(resolved);
          deckPaths.add(loadedDeck.deckPath);
          continue;
        } catch {}

        const entries = await fs.readdir(resolved, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const childPath = path.join(resolved, entry.name);
          try {
            const loadedDeck = await readDeckManifest(childPath);
            deckPaths.add(loadedDeck.deckPath);
          } catch {}
        }
      }
    } catch (error) {
      console.warn(`Skipping missing path: ${resolved}`);
    }
  }

  if (!deckPaths.size) {
    console.error('No deck directories found.');
    process.exitCode = 1;
    return;
  }

  let repairedSlides = 0;
  for (const deckPath of deckPaths) {
    const loadedDeck = await readDeckManifest(deckPath);
    console.log(`Reconciling ${deckPath}`);
    for (const slideId of loadedDeck.manifest.slides) {
      const slideData = await readSlideData(deckPath, slideId);
      await reconcileGeneratedIdsWithSlideHtml(deckPath, slideId, slideData, (message) => console.warn(`WARN ${message}`));
      repairedSlides += 1;
    }
  }

  console.log(`Reconciled ${repairedSlides} slide files across ${deckPaths.size} deck(s).`);
}

void main();
