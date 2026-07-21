import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { existsSync, promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyStatic from '@fastify/static';
import { load as loadHtml } from 'cheerio';
import { PDFDocument, PDFName, PDFString } from 'pdf-lib';
import PptxGenJSModule from 'pptxgenjs';
import puppeteer from 'puppeteer-core';
import { z } from 'zod';
import { isDeckDirectory, readDeckManifest, readSlideData, resolveDeckFilePath, slideIdSchema } from './deck-core.js';
import { reconcileGeneratedIdsWithSlideHtml } from './generated-id-reconciliation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../../..');
const webDistDir = path.resolve(repoRoot, 'apps/web/dist');
const runtimeDir = path.resolve(repoRoot, 'apps/server/runtime');
const slideRuntimePath = path.resolve(runtimeDir, 'slide-runtime.js');
const exampleDeckPath = path.resolve(repoRoot, 'examples/unharness-the-agent');

const defaultPort = Number(process.env.PORT ?? 4312);
const defaultHost = process.env.HOST ?? '127.0.0.1';
const serverOrigin = `http://${defaultHost}:${defaultPort}`;

const openDeckBodySchema = z.object({
  deckPath: z.string().min(1),
});

const validateProjectStructureBodySchema = z.object({
  deckPath: z.string().min(1),
});

const renderDeckBodySchema = z.object({
  deckId: z.string().min(1),
  format: z.enum(['html', 'pdf', 'pptx', 'all']).default('all'),
});

function renderedSlidesDirForDeck(deckPath: string) {
  return path.join(path.dirname(path.resolve(deckPath)), 'rendered-slides');
}

const updateSlideVariableBodySchema = z.object({
  deckId: z.string().min(1),
  slideId: slideIdSchema,
  variableKey: z.string().min(1),
  value: z.string(),
});

const updateSlideLayoutBodySchema = z.object({
  deckId: z.string().min(1),
  slideId: slideIdSchema,
  elementId: z.string().min(1),
  layout: z.object({
    x: z.number(),
    y: z.number(),
    w: z.number().positive(),
    h: z.number().positive(),
  }),
});

const resetSlideLayoutBodySchema = z.object({
  deckId: z.string().min(1),
  slideId: slideIdSchema,
  elementId: z.string().min(1),
});

const updateSlideStyleBodySchema = z.object({
  deckId: z.string().min(1),
  slideId: slideIdSchema,
  elementId: z.string().min(1),
  styles: z.record(z.string(), z.string()),
});

const resetSlideStyleBodySchema = z.object({
  deckId: z.string().min(1),
  slideId: slideIdSchema,
  elementId: z.string().min(1),
});

const resetAllSlideStylesBodySchema = z.object({
  deckId: z.string().min(1),
  slideId: slideIdSchema,
});

const sendAnnotationsToAgentBodySchema = z.object({
  deckId: z.string().min(1),
  annotations: z.string(),
});

const deckRegistry = new Map<string, string>();

function registerDeck(deckPath: string): string {
  const normalizedPath = path.resolve(deckPath);
  const deckId = crypto.createHash('sha256').update(normalizedPath).digest('hex').slice(0, 16);
  deckRegistry.set(deckId, normalizedPath);
  return deckId;
}

function deckPathFromId(deckId: string): string | null {
  return deckRegistry.get(deckId) ?? null;
}

function toDeckResponse(loadedDeck: Awaited<ReturnType<typeof readDeckManifest>>) {
  return {
    deckId: registerDeck(loadedDeck.deckPath),
    deckPath: loadedDeck.deckPath,
    manifestPath: loadedDeck.manifestPath,
    manifest: loadedDeck.manifest,
  };
}

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(fastifyStatic, {
    root: path.join(webDistDir, 'assets'),
    prefix: '/assets/',
  });

  await app.register(fastifyStatic, {
    root: runtimeDir,
    prefix: '/runtime/',
    decorateReply: false,
  });

  app.get('/api/health', async () => ({ ok: true }));

app.get('/api/defaults', async () => ({
  exampleDeckPath,
  homeDirectory: os.homedir(),
  repoRoot,
}));

app.get('/api/browse', async (request, reply) => {
  const querySchema = z.object({
    path: z.string().optional(),
  });

  const { path: requestedPath } = querySchema.parse(request.query);
  const currentPath = path.resolve(requestedPath ?? os.homedir());

  let entries: Array<{ name: string; isDirectory: () => boolean }> = [];
  try {
    const rawEntries = await fs.readdir(currentPath, { withFileTypes: true, encoding: 'utf8' });
    entries = rawEntries.map((entry) => ({
      name: String(entry.name),
      isDirectory: () => entry.isDirectory(),
    }));
  } catch (error) {
    return reply.code(400).send({ error: 'Unable to browse that directory.' });
  }

  const directories = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 200)
      .map(async (entry) => {
        const fullPath = path.join(currentPath, entry.name);
        return {
          name: entry.name,
          path: fullPath,
          isDeck: await isDeckDirectory(fullPath),
        };
      }),
  );

  return {
    currentPath,
    parentPath: path.dirname(currentPath) === currentPath ? null : path.dirname(currentPath),
    directories,
  };
});

app.post('/api/open-deck', async (request, reply) => {
  const { deckPath } = openDeckBodySchema.parse(request.body);

  try {
    const loadedDeck = await readDeckManifest(deckPath);
    return toDeckResponse(loadedDeck);
  } catch (error) {
    request.log.error(error);
    return reply.code(400).send({ error: 'That directory does not contain a valid deck manifest.' });
  }
});

app.post('/api/validate-project-structure', async (request, reply) => {
  const { deckPath } = validateProjectStructureBodySchema.parse(request.body);

  try {
    return await validateProjectStructure(deckPath);
  } catch (error) {
    request.log.error(error);
    return reply.code(400).send({ error: 'Could not validate project structure.' });
  }
});

app.get('/api/decks/:deckId', async (request, reply) => {
  const paramsSchema = z.object({ deckId: z.string().min(1) });
  const { deckId } = paramsSchema.parse(request.params);

  try {
    const deckPath = deckPathFromId(deckId);
    if (!deckPath) {
      return reply.code(404).send({ error: 'Deck not found.' });
    }
    const loadedDeck = await readDeckManifest(deckPath);
    return toDeckResponse(loadedDeck);
  } catch (error) {
    request.log.error(error);
    return reply.code(404).send({ error: 'Deck not found.' });
  }
});

function findChromeExecutable(): string {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error('No supported browser executable found for rendering PDF/PPTX.');
}

function renderHtmlShortcut(value: string): string {
  return value.replace(/<b>/g, '<span class="accent">').replace(/<\/b>/g, '</span>');
}

function interpolateMagicTokens(value: string, magic: Record<string, string | number>): string {
  return String(value).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => String(magic[key] ?? ''));
}

function contentTypeForFile(filePath: string): string {
  const extension = path.extname(filePath).toLowerCase();
  switch (extension) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.js':
      return 'text/javascript; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.yaml':
    case '.yml':
      return 'application/yaml; charset=utf-8';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.gif':
      return 'image/gif';
    case '.svg':
      return 'image/svg+xml';
    case '.webp':
      return 'image/webp';
    default:
      return 'application/octet-stream';
  }
}


async function sendDeckFile(deckId: string, relativePath: string, reply: FastifyReply, request: FastifyRequest) {
  try {
    const deckPath = deckPathFromId(deckId);
    if (!deckPath) {
      return reply.code(404).send({ error: 'Deck not found.' });
    }
    const absoluteFilePath = resolveDeckFilePath(deckPath, relativePath);
    const fileBuffer = await fs.readFile(absoluteFilePath);
    return reply.type(contentTypeForFile(absoluteFilePath)).send(fileBuffer);
  } catch (error) {
    request.log.error(error);
    return reply.code(404).send({ error: 'Deck file not found.' });
  }
}

async function validateProjectStructure(deckPath: string) {
  const normalizedDeckPath = path.resolve(deckPath);
  const errors: string[] = [];
  const warnings: string[] = [];
  const requiredDirs = ['assets', 'planning', 'slides'];
  const requiredFiles = ['manifest.yaml', 'styles.css'];

  for (const dirName of requiredDirs) {
    try {
      const stat = await fs.stat(path.join(normalizedDeckPath, dirName));
      if (!stat.isDirectory()) {
        errors.push(`${dirName} exists but is not a directory.`);
      }
    } catch {
      errors.push(`Missing required directory: ${dirName}`);
    }
  }

  for (const fileName of requiredFiles) {
    try {
      const stat = await fs.stat(path.join(normalizedDeckPath, fileName));
      if (!stat.isFile()) {
        errors.push(`${fileName} exists but is not a file.`);
      }
    } catch {
      errors.push(`Missing required file: ${fileName}`);
    }
  }

  let manifestSlides: string[] = [];
  try {
    const { manifest } = await readDeckManifest(normalizedDeckPath);
    manifestSlides = manifest.slides;
  } catch (error) {
    errors.push(`Invalid manifest.yaml: ${error instanceof Error ? error.message : 'Unknown error.'}`);
  }

  const slidesDir = path.join(normalizedDeckPath, 'slides');
  const htmlIds = new Set<string>();
  const jsonIds = new Set<string>();
  const slideReports: Array<{ slideId: string; ok: boolean; errors: string[]; warnings: string[] }> = [];

  try {
    const slideEntries = await fs.readdir(slidesDir, { withFileTypes: true });
    for (const entry of slideEntries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name);
      const base = path.basename(entry.name, ext);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(base)) {
        warnings.push(`Ignoring slide file with unexpected name: ${entry.name}`);
        continue;
      }
      if (ext === '.html') htmlIds.add(base);
      if (ext === '.json') jsonIds.add(base);
    }
  } catch {
    // already handled by missing slides dir above
  }

  const allSlideIds = Array.from(new Set([...manifestSlides, ...htmlIds, ...jsonIds])).sort();

  for (const slideId of allSlideIds) {
    const slideErrors: string[] = [];
    const slideWarnings: string[] = [];

    if (!manifestSlides.includes(slideId)) {
      slideWarnings.push('Slide exists on disk but is not referenced in manifest.yaml.');
    }
    if (!htmlIds.has(slideId)) {
      slideErrors.push('Missing slides/<id>.html file.');
    }
    if (!jsonIds.has(slideId)) {
      slideErrors.push('Missing slides/<id>.json file.');
    }

    if (jsonIds.has(slideId)) {
      try {
        await readSlideData(normalizedDeckPath, slideId);
      } catch (error) {
        slideErrors.push(`Invalid slide JSON: ${error instanceof Error ? error.message : 'Unknown error.'}`);
      }
    }

    if (htmlIds.has(slideId)) {
      try {
        const htmlPath = path.join(slidesDir, `${slideId}.html`);
        const htmlText = await fs.readFile(htmlPath, 'utf8');
        const $ = loadHtml(htmlText);
        const metaSlideId = $('meta[name="slide-id"]').attr('content');
        const sectionSlideId = $('section.slide').first().attr('data-slide-id');
        const baseHref = $('base').attr('href');
        const stylesheetHref = $('link[rel="stylesheet"]').attr('href');
        const runtimeSrc = $('script[src="slide-runtime.js"]').attr('src');

        if (metaSlideId !== slideId) {
          slideErrors.push(`HTML meta slide-id does not match file name (${metaSlideId ?? 'missing'}).`);
        }
        if (sectionSlideId !== slideId) {
          slideErrors.push(`HTML section data-slide-id does not match file name (${sectionSlideId ?? 'missing'}).`);
        }
        if (baseHref !== '../') {
          slideErrors.push(`HTML base href must be ../ (found ${baseHref ?? 'missing'}).`);
        }
        if (stylesheetHref !== 'styles.css') {
          slideErrors.push(`HTML stylesheet href must be styles.css (found ${stylesheetHref ?? 'missing'}).`);
        }
        if (runtimeSrc !== 'slide-runtime.js') {
          slideErrors.push(`HTML runtime script must be slide-runtime.js (found ${runtimeSrc ?? 'missing'}).`);
        }
        if ($('section.slide').length === 0) {
          slideErrors.push('HTML must contain a top-level section.slide element.');
        }
      } catch (error) {
        slideErrors.push(`Invalid slide HTML: ${error instanceof Error ? error.message : 'Unknown error.'}`);
      }
    }

    slideReports.push({ slideId, ok: slideErrors.length === 0, errors: slideErrors, warnings: slideWarnings });
  }

  return {
    ok: errors.length === 0 && slideReports.every((report) => report.errors.length === 0),
    deckPath: normalizedDeckPath,
    manifestSlides,
    errors,
    warnings,
    slideReports,
  };
}

function injectSlideRuntimeIntoHtml(html: string) {
  const $ = loadHtml(html);
  $('script[src="slide-runtime.js"], script[src="/slide-runtime.js"], script[src="../slide-runtime.js"], script[src="/runtime/slide-runtime.js"]').remove();
  $('head').append('<script type="module" src="/runtime/slide-runtime.js"></script>');
  return $.html();
}

app.get('/deck/:deckId/styles.css', async (request, reply) => {
  const { deckId } = z.object({ deckId: z.string().min(1) }).parse(request.params);
  return sendDeckFile(deckId, 'styles.css', reply, request);
});

app.get('/deck/:deckId/manifest.yaml', async (request, reply) => {
  const { deckId } = z.object({ deckId: z.string().min(1) }).parse(request.params);
  return sendDeckFile(deckId, 'manifest.yaml', reply, request);
});

app.get('/slide-runtime.js', async (_request, reply) => {
  return reply.redirect('/runtime/slide-runtime.js');
});

app.get('/deck/:deckId/slide-runtime.js', async (_request, reply) => {
  return reply.redirect('/runtime/slide-runtime.js');
});

app.get('/deck/:deckId/assets/:assetName', async (request, reply) => {
  const { deckId, assetName } = z.object({ deckId: z.string().min(1), assetName: z.string().min(1) }).parse(request.params);
  return sendDeckFile(deckId, `assets/${assetName}`, reply, request);
});

app.get('/deck/:deckId/slides/:slideName', async (request, reply) => {
  const { deckId, slideName } = z.object({ deckId: z.string().min(1), slideName: z.string().min(1) }).parse(request.params);

  if (!slideName.toLowerCase().endsWith('.html')) {
    return sendDeckFile(deckId, `slides/${slideName}`, reply, request);
  }

  try {
    const deckPath = deckPathFromId(deckId);
    if (!deckPath) {
      return reply.code(404).send({ error: 'Deck not found.' });
    }
    const absoluteFilePath = resolveDeckFilePath(deckPath, `slides/${slideName}`);
    const html = await fs.readFile(absoluteFilePath, 'utf8');
    return reply.type('text/html; charset=utf-8').send(injectSlideRuntimeIntoHtml(html));
  } catch (error) {
    request.log.error(error);
    return reply.code(404).send({ error: 'Deck file not found.' });
  }
});

app.post('/api/update-slide-variable', async (request, reply) => {
  const { deckId, slideId, variableKey, value } = updateSlideVariableBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const slideDataPath = path.join(deckPath, 'slides', `${slideId}.json`);
    const slideData = JSON.parse(await fs.readFile(slideDataPath, 'utf8')) as {
      id: string;
      variables?: Record<string, { type: string; value: string }>;
    };

    if (!slideData.variables || !slideData.variables[variableKey]) {
      return reply.code(404).send({ error: 'Slide variable not found.' });
    }

    slideData.variables[variableKey].value = value;
    await fs.writeFile(slideDataPath, `${JSON.stringify(slideData, null, 2)}\n`, 'utf8');
    return { ok: true };
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not update slide variable.' });
  }
});

app.post('/api/update-slide-layout', async (request, reply) => {
  const { deckId, slideId, elementId, layout } = updateSlideLayoutBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const slideDataPath = path.join(deckPath, 'slides', `${slideId}.json`);
    const slideData = JSON.parse(await fs.readFile(slideDataPath, 'utf8')) as {
      id: string;
      layout?: Record<string, { x: number; y: number; w: number; h: number }>;
    };

    slideData.layout = slideData.layout ?? {};
    slideData.layout[elementId] = layout;
    await fs.writeFile(slideDataPath, `${JSON.stringify(slideData, null, 2)}\n`, 'utf8');
    await reconcileGeneratedIdsWithSlideHtml(deckPath, slideId, slideData, (message) => request.log.warn(message));
    return { ok: true };
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not update slide layout.' });
  }
});

app.post('/api/reset-slide-layout', async (request, reply) => {
  const { deckId, slideId, elementId } = resetSlideLayoutBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const slideDataPath = path.join(deckPath, 'slides', `${slideId}.json`);
    const slideData = JSON.parse(await fs.readFile(slideDataPath, 'utf8')) as {
      id: string;
      layout?: Record<string, { x: number; y: number; w: number; h: number }>;
    };

    if (slideData.layout) {
      delete slideData.layout[elementId];
      if (Object.keys(slideData.layout).length === 0) {
        delete slideData.layout;
      }
    }

    await fs.writeFile(slideDataPath, `${JSON.stringify(slideData, null, 2)}\n`, 'utf8');
    await reconcileGeneratedIdsWithSlideHtml(deckPath, slideId, slideData, (message) => request.log.warn(message));
    return { ok: true };
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not reset slide layout.' });
  }
});

app.post('/api/update-slide-style', async (request, reply) => {
  const { deckId, slideId, elementId, styles } = updateSlideStyleBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const slideDataPath = path.join(deckPath, 'slides', `${slideId}.json`);
    const slideData = JSON.parse(await fs.readFile(slideDataPath, 'utf8')) as {
      id: string;
      style?: Record<string, Record<string, string>>;
      layout?: Record<string, unknown>;
    };

    slideData.style = slideData.style ?? {};
    slideData.style[elementId] = styles;
    await fs.writeFile(slideDataPath, `${JSON.stringify(slideData, null, 2)}\n`, 'utf8');
    await reconcileGeneratedIdsWithSlideHtml(deckPath, slideId, slideData, (message) => request.log.warn(message));
    return { ok: true };
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not update slide style.' });
  }
});

app.post('/api/reset-slide-style', async (request, reply) => {
  const { deckId, slideId, elementId } = resetSlideStyleBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const slideDataPath = path.join(deckPath, 'slides', `${slideId}.json`);
    const slideData = JSON.parse(await fs.readFile(slideDataPath, 'utf8')) as {
      id: string;
      style?: Record<string, Record<string, string>>;
      layout?: Record<string, unknown>;
    };

    if (slideData.style) {
      delete slideData.style[elementId];
      if (Object.keys(slideData.style).length === 0) {
        delete slideData.style;
      }
    }

    await fs.writeFile(slideDataPath, `${JSON.stringify(slideData, null, 2)}\n`, 'utf8');
    await reconcileGeneratedIdsWithSlideHtml(deckPath, slideId, slideData, (message) => request.log.warn(message));
    return { ok: true };
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not reset slide style.' });
  }
});

app.post('/api/reset-all-slide-styles', async (request, reply) => {
  const { deckId, slideId } = resetAllSlideStylesBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const slideDataPath = path.join(deckPath, 'slides', `${slideId}.json`);
    const slideData = JSON.parse(await fs.readFile(slideDataPath, 'utf8')) as {
      id: string;
      style?: Record<string, Record<string, string>>;
      layout?: Record<string, unknown>;
    };

    delete slideData.style;

    await fs.writeFile(slideDataPath, `${JSON.stringify(slideData, null, 2)}\n`, 'utf8');
    await reconcileGeneratedIdsWithSlideHtml(deckPath, slideId, slideData, (message) => request.log.warn(message));
    return { ok: true };
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not reset all slide styles.' });
  }
});

app.post('/api/send-annotations-to-agent', async (request, reply) => {
  const { deckId, annotations } = sendAnnotationsToAgentBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const outputPath = path.join(deckPath, 'annotationlog.txt');
    const content = `${annotations}\n`;
    await fs.appendFile(outputPath, content, 'utf8');
    return { ok: true, outputPath };
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not send annotations to agent.' });
  }
});

app.post('/api/render-deck', async (request, reply) => {
  const { deckId, format } = renderDeckBodySchema.parse(request.body);
  const deckPath = deckPathFromId(deckId);

  if (!deckPath) {
    return reply.code(404).send({ error: 'Deck not found.' });
  }

  try {
    const loadedDeck = await readDeckManifest(deckPath);
    const manifest = loadedDeck.manifest;
    const renderedSections: string[] = [];
    let svgDefs = '';

    for (const [index, slideId] of manifest.slides.entries()) {
      const slidePath = resolveDeckFilePath(deckPath, `slides/${slideId}.html`);
      const slide = await readSlideData(deckPath, slideId);
      const slideHtml = await fs.readFile(slidePath, 'utf8');
      const $ = loadHtml(slideHtml);
      const magic = {
        slide_id: slide.id,
        slide_number: index + 1,
        slide_count: manifest.slides.length,
        deck_title: manifest.name ?? '',
        deck_date: manifest.deckDate ?? new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
        ...(manifest.globals ?? {}),
      };

      if (!svgDefs) {
        svgDefs = $('svg').first().toString();
      }

      $('[data-bind]').each((_, element) => {
        const binding = $(element).attr('data-bind') ?? '';
        const [mode, key] = binding.split(':');
        if (!mode || !key) return;

        if (mode === 'magic') {
          $(element).text(String(magic[key.trim() as keyof typeof magic] ?? ''));
          $(element).removeAttr('data-bind');
          return;
        }

        const variable = slide.variables?.[key.trim()];
        const rawValue = variable?.value ?? '';
        const value = interpolateMagicTokens(rawValue, magic);

        if (mode === 'html') {
          $(element).html(renderHtmlShortcut(value));
        } else {
          $(element).text(value);
        }
        $(element).removeAttr('data-bind');
      });

      $('[data-bind-src]').each((_, element) => {
        const key = $(element).attr('data-bind-src') ?? '';
        const rawValue = slide.variables?.[key]?.value ?? '';
        $(element).attr('src', interpolateMagicTokens(rawValue, magic));
        $(element).removeAttr('data-bind-src');
      });

      $('[data-bind-alt]').each((_, element) => {
        const key = $(element).attr('data-bind-alt') ?? '';
        const rawValue = slide.variables?.[key]?.value ?? '';
        $(element).attr('alt', interpolateMagicTokens(rawValue, magic));
        $(element).removeAttr('data-bind-alt');
      });

      for (const [elementId, styles] of Object.entries(slide.style ?? {})) {
        const element = $(`[id="${elementId}"]`);
        if (!element.length) continue;
        const existingStyle = element.attr('style') ?? '';
        const styleSuffix = Object.entries(styles)
          .map(([property, value]) => `${property}:${value};`)
          .join('');
        element.attr('style', `${existingStyle}${existingStyle && !existingStyle.trim().endsWith(';') ? ';' : ''}${styleSuffix}`);
      }

      $('meta[name="slide-id"], script[src="slide-runtime.js"], script[src="/slide-runtime.js"], script[src="/runtime/slide-runtime.js"], base').remove();
      const section = $('section.slide').first();
      section.attr('data-slide-id', slide.id);
      if (index === 0) {
        section.addClass('active');
      } else {
        section.removeClass('active');
      }
      renderedSections.push(section.toString());
    }

    const outputHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${manifest.name}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
<div class="deck-shell">
  <div class="deck-scale" id="deckScale">
    ${svgDefs}

    ${renderedSections.join('\n\n    ')}
  </div>
</div>
<script>
  const slides = Array.from(document.querySelectorAll('.slide'));
  let index = 0;
  function fit(){ const s = Math.min(window.innerWidth/1920, window.innerHeight/1080); document.getElementById('deckScale').style.transform = \`scale(\${s})\`; }
  function show(i,sync=true){ index=Math.max(0,Math.min(slides.length-1,i)); slides.forEach((s,j)=>s.classList.toggle('active',j===index)); if(sync) location.hash=\`slide-\${index+1}\`; }
  function fromHash(){ const m=location.hash.match(/slide-(\\d+)/); if(m) show(parseInt(m[1],10)-1,false); }
  window.addEventListener('resize',fit);
  window.addEventListener('hashchange',fromHash);
  window.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' ') show(index+1); if(e.key==='ArrowLeft'||e.key==='PageUp') show(index-1); if(e.key==='Home') show(0); if(e.key==='End') show(slides.length-1); });
  fit(); if(location.hash) fromHash(); else show(0,false);
</script>
</body>
</html>
`;

    const renderedSlidesDir = renderedSlidesDirForDeck(deckPath);
    await fs.mkdir(renderedSlidesDir, { recursive: true });
    await fs.copyFile(path.join(deckPath, 'styles.css'), path.join(renderedSlidesDir, 'styles.css'));

    const sourceAssetsDir = path.join(deckPath, manifest.assetsDir || 'assets');
    const renderedAssetsDir = path.join(renderedSlidesDir, 'assets');
    await fs.rm(renderedAssetsDir, { recursive: true, force: true });
    await fs.cp(sourceAssetsDir, renderedAssetsDir, { recursive: true });

    const outputPath = path.join(renderedSlidesDir, 'slides.html');
    await fs.writeFile(outputPath, outputHtml, 'utf8');

    if (format === 'html') {
      return { ok: true, format, outputPath };
    }

    const chromeExecutable = findChromeExecutable();
    const browser = await puppeteer.launch({
      executablePath: chromeExecutable,
      headless: true,
      args: ['--no-sandbox'],
    });

    try {
      const screenshotBuffers: Buffer[] = [];
      const screenshotPaths: string[] = [];
      const slideLinks: Array<Array<{ href: string; left: number; top: number; width: number; height: number }>> = [];
      const tempImageDir = path.join(deckPath, '.render-cache');
      await fs.mkdir(tempImageDir, { recursive: true });

      for (const slideId of manifest.slides) {
        const page = await browser.newPage();
        await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
        await page.goto(`${serverOrigin}/deck/${deckId}/slides/${slideId}.html`, { waitUntil: 'networkidle0' });
        const links = await page.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map((anchor) => {
          const link = anchor as HTMLAnchorElement;
          const rect = link.getBoundingClientRect();
          return {
            href: link.href,
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          };
        }).filter((link) => link.href && link.width > 0 && link.height > 0));
        const screenshot = await page.screenshot({ type: 'png' }) as Buffer;
        screenshotBuffers.push(screenshot);
        slideLinks.push(links);
        const screenshotPath = path.join(tempImageDir, `${slideId}.png`);
        await fs.writeFile(screenshotPath, screenshot);
        screenshotPaths.push(screenshotPath);
        await page.close();
      }

      let pdfPath: string | undefined;
      if (format === 'pdf' || format === 'all') {
        const pdfDoc = await PDFDocument.create();
        for (const [index, screenshot] of screenshotBuffers.entries()) {
          const image = await pdfDoc.embedPng(screenshot);
          const page = pdfDoc.addPage([1920, 1080]);
          page.drawImage(image, { x: 0, y: 0, width: 1920, height: 1080 });

          for (const link of slideLinks[index] ?? []) {
            const annotation = pdfDoc.context.obj({
              Type: PDFName.of('Annot'),
              Subtype: PDFName.of('Link'),
              Rect: [link.left, 1080 - (link.top + link.height), link.left + link.width, 1080 - link.top],
              Border: [0, 0, 0],
              A: pdfDoc.context.obj({
                S: PDFName.of('URI'),
                URI: PDFString.of(link.href),
              }),
            });
            const annotationRef = pdfDoc.context.register(annotation);
            page.node.addAnnot(annotationRef);
          }
        }
        const pdfBytes = await pdfDoc.save();
        pdfPath = path.join(renderedSlidesDir, 'slides.pdf');
        await fs.writeFile(pdfPath, pdfBytes);
      }

      let pptxPath: string | undefined;
      if (format === 'pptx' || format === 'all') {
        const PptxGenJS = (PptxGenJSModule as unknown as { default?: new () => PptxGenJSModule }).default ?? (PptxGenJSModule as unknown as new () => PptxGenJSModule);
        const pptx = new PptxGenJS();
        pptx.layout = 'LAYOUT_WIDE';
        pptx.author = 'presentation-workbench';
        pptx.subject = manifest.name;
        pptx.title = manifest.name;
        pptx.company = 'presentation-workbench';

        for (const screenshotPath of screenshotPaths) {
          const slidePage = pptx.addSlide();
          slidePage.background = { color: '030712' };
          slidePage.addImage({ path: screenshotPath, x: 0, y: 0, w: 13.333, h: 7.5 });
        }

        pptxPath = path.join(renderedSlidesDir, 'slides.pptx');
        await pptx.writeFile({ fileName: pptxPath });
      }

      await fs.rm(tempImageDir, { recursive: true, force: true });
      return { ok: true, format, outputPath, pdfPath, pptxPath };
    } finally {
      await browser.close();
    }
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ error: 'Could not render deck.' });
  }
});

app.get('/', async (_request, reply) => {
  return reply.sendFile('index.html', webDistDir);
});

app.setNotFoundHandler(async (request, reply) => {
  if (request.url.startsWith('/api/') || request.url.startsWith('/deck/')) {
    return reply.code(404).send({ error: 'Not found.' });
  }

  return reply.type('text/html; charset=utf-8').send(await fs.readFile(path.join(webDistDir, 'index.html'), 'utf8'));
});

  return app;
}

export async function startServer() {
  const app = await buildApp();
  await app.listen({ port: defaultPort, host: defaultHost });
  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startServer().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
