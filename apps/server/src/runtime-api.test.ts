import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error runtime module is plain js
import { createSlideApi, loadManifest, loadSlideData } from '../runtime/api.js';

test('runtime api loaders fetch manifest and slide json', async () => {
  const calls: Array<{ url: string; options?: any }> = [];
  globalThis.window = { location: { origin: 'http://localhost:4312', pathname: '/deck/deck-1/slides/intro-slide.html' } } as any;
  globalThis.fetch = (async (url: string, options?: any) => {
    calls.push({ url, options });
    return {
      ok: true,
      async json() {
        return String(url).includes('/api/decks/deck-1') ? { manifest: { name: 'Deck' } } : { id: 'intro-slide' };
      },
    } as any;
  }) as any;

  assert.deepEqual(await loadManifest(), { name: 'Deck' });
  assert.deepEqual(await loadSlideData('intro-slide'), { id: 'intro-slide' });
  assert.deepEqual(calls.map((entry) => entry.url), ['http://localhost:4312/api/decks/deck-1', 'slides/intro-slide.json']);
});

test('createSlideApi posts expected payloads and surfaces server errors', async () => {
  const requests: Array<{ url: string; options?: any }> = [];
  globalThis.window = { location: { origin: 'http://localhost:4312' } } as any;
  globalThis.fetch = (async (url: string, options?: any) => {
    requests.push({ url, options });
    if (url.endsWith('/api/reset-slide-style')) {
      return {
        ok: false,
        async json() {
          return { error: 'bad reset' };
        },
      } as any;
    }
    return {
      ok: true,
      async json() {
        return { ok: true };
      },
    } as any;
  }) as any;

  const api = createSlideApi({ deckId: 'deck-1', slideId: 'intro-slide' });
  await api.updateVariable('title', 'After');
  await api.updateLayout('el.1', { x: 1, y: 2, w: 3, h: 4 });
  await api.sendAnnotation('note');
  await assert.rejects(() => api.resetStyle('el.1'), /bad reset/);

  const parsedBodies = requests.map((entry) => JSON.parse(entry.options.body));
  assert.deepEqual(parsedBodies[0], { deckId: 'deck-1', slideId: 'intro-slide', variableKey: 'title', value: 'After' });
  assert.deepEqual(parsedBodies[1], { deckId: 'deck-1', slideId: 'intro-slide', elementId: 'el.1', layout: { x: 1, y: 2, w: 3, h: 4 } });
  assert.deepEqual(parsedBodies[2], { deckId: 'deck-1', annotations: 'note' });
});
