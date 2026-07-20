import path from 'node:path';
import { promises as fs } from 'node:fs';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

export const slideIdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const slideVariableSchema = z.object({
  type: z.enum(['text', 'html']),
  value: z.string(),
});

export const slideLayoutEntrySchema = z.object({
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  h: z.number().positive(),
});

export const slideDataSchema = z.object({
  id: slideIdSchema,
  title: z.string().optional(),
  speaker_notes: z.string().optional(),
  variables: z.record(z.string(), slideVariableSchema).default({}),
  layout: z.record(z.string(), slideLayoutEntrySchema).default({}),
  style: z.record(z.string(), z.record(z.string(), z.string())).default({}),
});

export const deckManifestSchema = z.object({
  name: z.string().min(1),
  source: z.string().optional(),
  deckDate: z.string().optional(),
  globals: z.record(z.string(), z.string()).default({}),
  slideSize: z.object({
    width: z.number().positive(),
    height: z.number().positive(),
  }).default({ width: 1920, height: 1080 }),
  styles: z.string().min(1),
  assetsDir: z.string().min(1).default('assets'),
  slides: z.array(slideIdSchema).default([]),
});

export type SlideVariable = z.infer<typeof slideVariableSchema>;
export type SlideLayoutEntry = z.infer<typeof slideLayoutEntrySchema>;
export type SlideData = z.infer<typeof slideDataSchema>;
export type DeckManifest = z.infer<typeof deckManifestSchema>;

export type LoadedDeck = {
  deckPath: string;
  manifestPath: string;
  manifest: DeckManifest;
};

export async function readDeckManifest(deckPath: string): Promise<LoadedDeck> {
  const manifestPath = path.join(deckPath, 'manifest.yaml');
  const manifestText = await fs.readFile(manifestPath, 'utf8');
  const manifestYaml = parseYaml(manifestText);
  const manifest = deckManifestSchema.parse(manifestYaml);
  return {
    deckPath: path.resolve(deckPath),
    manifestPath,
    manifest,
  };
}

export async function readSlideData(deckPath: string, slideId: string): Promise<SlideData> {
  const slidePath = path.join(deckPath, 'slides', `${slideId}.json`);
  const slideText = await fs.readFile(slidePath, 'utf8');
  const slideJson = JSON.parse(slideText);
  const slideData = slideDataSchema.parse(slideJson);

  if (slideData.id !== slideId) {
    throw new Error(`Slide JSON id mismatch for ${slideId}.`);
  }

  return slideData;
}

export async function isDeckDirectory(dirPath: string): Promise<boolean> {
  try {
    const { manifest } = await readDeckManifest(dirPath);
    await Promise.all(manifest.slides.map((slideId) => readSlideData(dirPath, slideId)));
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
