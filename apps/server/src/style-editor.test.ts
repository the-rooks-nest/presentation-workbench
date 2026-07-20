import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
// @ts-expect-error runtime module is plain js
import { applySavedStyles, createStyleEditor } from '../runtime/style-editor.js';

function setupDom(html: string) {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>${html}</body></html>`, { pretendToBeVisual: true });
  globalThis.window = dom.window as any;
  globalThis.document = dom.window.document as any;
  globalThis.Element = dom.window.Element as any;
  return dom;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

test('applySavedStyles applies inline styles to matching elements', () => {
  setupDom('<div id="card"></div>');
  applySavedStyles({ style: { card: { width: '320px', 'margin-bottom': '44px' } } });
  const element = document.getElementById('card') as HTMLElement;
  assert.equal(element.style.width, '320px');
  assert.equal(element.style.marginBottom, '44px');
});

test('style editor persists style changes and can reset them', async () => {
  setupDom('<div id="card">Hello</div>');
  const element = document.getElementById('card') as HTMLElement;
  const events: any[] = [];
  const saved: any[] = [];
  const reset: string[] = [];
  const slide: any = {};
  const overlay = {
    hideSelection() {},
    showSelectionForElement() {},
  };
  const api = {
    async updateStyle(elementId: string, styles: Record<string, string>) {
      saved.push({ elementId, styles });
    },
    async resetStyle(elementId: string) {
      reset.push(elementId);
    },
  };

  const editor = createStyleEditor({
    slide,
    api,
    overlay,
    onStateChange(state: any) {
      events.push(state);
    },
  });

  editor.setSelectedElement(element);
  editor.updateSingleProperty('margin-bottom', '44px');
  await wait(300);

  assert.deepEqual(saved[0], { elementId: 'card', styles: { 'margin-bottom': '44px' } });
  assert.deepEqual(slide.style.card, { 'margin-bottom': '44px' });
  assert.equal(element.style.marginBottom, '44px');
  assert.equal(events.at(-1).persisted, true);

  await editor.resetSelection();
  assert.deepEqual(reset, ['card']);
  assert.equal(slide.style, undefined);
  assert.equal(element.getAttribute('style') ?? '', '');
});
