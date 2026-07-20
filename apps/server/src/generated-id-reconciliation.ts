import { promises as fs } from 'node:fs';
import { load as loadHtml } from 'cheerio';
import { resolveDeckFilePath } from './deck-core.js';

export type SlideElementReferences = {
  style?: Record<string, Record<string, string>>;
  layout?: Record<string, unknown>;
};

export function hashStructuralCssPath(cssPath: string): string {
  return Array.from(cssPath)
    .reduce((acc, ch) => ((acc * 33) ^ ch.charCodeAt(0)) >>> 0, 5381)
    .toString(16)
    .slice(0, 8);
}

export function isPersistedGeneratedElementId(slideId: string, elementId: string): boolean {
  return elementId.startsWith(`${slideId}.`) && /^[0-9a-f]{1,8}$/i.test(elementId.slice(slideId.length + 1));
}

function structuralCssPathForNode(node: any): string {
  const pathParts: string[] = [];
  let current = node;
  while (current && current.type === 'tag' && current.tagName?.toUpperCase() !== 'BODY') {
    let nth = 1;
    let sibling = current.prev;
    while (sibling) {
      if (sibling.type === 'tag' && sibling.tagName === current.tagName) {
        nth += 1;
      }
      sibling = sibling.prev;
    }
    pathParts.unshift(`${String(current.tagName).toLowerCase()}:nth-of-type(${nth})`);
    current = current.parent;
  }
  return pathParts.join(' > ');
}

async function writeCheerioDocument(filePath: string, $: ReturnType<typeof loadHtml>) {
  await fs.writeFile(filePath, `${$.html()}\n`, 'utf8');
}

function collectReferencedGeneratedElementIds(slideId: string, slideData: SlideElementReferences): Set<string> {
  const ids = new Set<string>();
  for (const elementId of [...Object.keys(slideData.style ?? {}), ...Object.keys(slideData.layout ?? {})]) {
    if (isPersistedGeneratedElementId(slideId, elementId)) {
      ids.add(elementId);
    }
  }
  return ids;
}

export async function reconcileGeneratedIdsWithSlideHtml(
  deckPath: string,
  slideId: string,
  slideData: SlideElementReferences,
  warn: (message: string) => void,
) {
  const referencedIds = collectReferencedGeneratedElementIds(slideId, slideData);
  const slideHtmlPath = resolveDeckFilePath(deckPath, `slides/${slideId}.html`);
  const slideHtml = await fs.readFile(slideHtmlPath, 'utf8');
  const $ = loadHtml(slideHtml);
  const assignedIds = new Set<string>();

  $('[data-pw-generated-id="true"]').each((_, element) => {
    const currentId = $(element).attr('id') ?? '';
    if (!isPersistedGeneratedElementId(slideId, currentId) || !referencedIds.has(currentId)) {
      $(element).removeAttr('id');
      $(element).removeAttr('data-pw-generated-id');
      return;
    }
    assignedIds.add(currentId);
  });

  for (const elementId of referencedIds) {
    const existing = $(`[id="${elementId}"]`).first();
    if (existing.length) {
      existing.attr('data-pw-generated-id', 'true');
      assignedIds.add(elementId);
    }
  }

  $('body *').each((_, element) => {
    const tagName = String((element as any).tagName ?? '').toUpperCase();
    if (!tagName || ['SCRIPT', 'STYLE', 'META', 'LINK', 'BASE', 'TITLE'].includes(tagName)) return;

    const currentId = $(element).attr('id') ?? '';
    if (currentId) return;

    const candidateId = `${slideId}.${hashStructuralCssPath(structuralCssPathForNode(element))}`;
    if (!referencedIds.has(candidateId) || assignedIds.has(candidateId)) return;

    $(element).attr('id', candidateId);
    $(element).attr('data-pw-generated-id', 'true');
    assignedIds.add(candidateId);
  });

  for (const elementId of referencedIds) {
    if (!assignedIds.has(elementId)) {
      warn(`Could not map generated id ${elementId} into slides/${slideId}.html`);
    }
  }

  await writeCheerioDocument(slideHtmlPath, $);
}
