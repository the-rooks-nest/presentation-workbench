import path from 'node:path';
import { promises as fs } from 'node:fs';
import { z } from 'zod';

export const slideVariableSchema = z.object({
  type: z.enum(['text', 'html']),
  value: z.string(),
});

export const slideEntrySchema = z.object({
  id: z.string().regex(/^[0-9a-f]{10}$/),
  title: z.string().optional(),
  variables: z.record(z.string(), slideVariableSchema).optional(),
});

export const deckManifestSchema = z.object({
  name: z.string().min(1),
  source: z.string().optional(),
  deckDate: z.string().optional(),
  slideSize: z.object({
    width: z.number().positive(),
    height: z.number().positive(),
  }).default({ width: 1920, height: 1080 }),
  styles: z.string().min(1),
  assetsDir: z.string().min(1).default('assets'),
  slides: z.array(slideEntrySchema).min(1),
});

export type SlideEntry = z.infer<typeof slideEntrySchema>;
export type DeckManifest = z.infer<typeof deckManifestSchema>;

export type LoadedDeck = {
  deckPath: string;
  manifestPath: string;
  manifest: DeckManifest;
};

export async function readDeckManifest(deckPath: string): Promise<LoadedDeck> {
  const manifestPath = path.join(deckPath, 'manifest.json');
  const manifestText = await fs.readFile(manifestPath, 'utf8');
  const manifestJson = JSON.parse(manifestText);
  const manifest = deckManifestSchema.parse(manifestJson);
  return {
    deckPath: path.resolve(deckPath),
    manifestPath,
    manifest,
  };
}

export async function isDeckDirectory(dirPath: string): Promise<boolean> {
  try {
    await readDeckManifest(dirPath);
    return true;
  } catch {
    return false;
  }
}

export function resolveDeckFilePath(deckPath: string, relativeFilePath: string): string {
  const resolved = path.resolve(deckPath, relativeFilePath);
  const normalizedDeck = path.resolve(deckPath) + path.sep;
  const normalizedResolved = resolved;

  if (!normalizedResolved.startsWith(normalizedDeck) && normalizedResolved !== path.resolve(deckPath)) {
    throw new Error('Requested file is outside the deck directory.');
  }

  return resolved;
}

