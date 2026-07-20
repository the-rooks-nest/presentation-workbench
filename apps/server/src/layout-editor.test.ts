import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
// @ts-expect-error runtime module is plain js
import { applySavedLayouts, createLayoutEditor } from '../runtime/layout-editor.js';

function setupDom(html: string) {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>${html}</body></html>`, { pretendToBeVisual: true });
  globalThis.window = dom.window as any;
  globalThis.document = dom.window.document as any;
  globalThis.Element = dom.window.Element as any;
  return dom;
}

test('applySavedLayouts applies absolute positioning to matching elements', () => {
  setupDom('<div id="card"></div>');
  applySavedLayouts({ layout: { card: { x: 10, y: 20, w: 300, h: 150 } } });
  const element = document.getElementById('card') as HTMLElement;
  assert.equal(element.style.position, 'absolute');
  assert.equal(element.style.left, '10px');
  assert.equal(element.style.top, '20px');
});

test('layout editor persists and resets layout changes', async () => {
  const dom = setupDom('<div id="card"></div>');
  const element = document.getElementById('card') as HTMLElement;
  Object.defineProperty(element, 'offsetParent', { value: document.body, configurable: true });
  element.getBoundingClientRect = () => ({ left: 20, top: 40, width: 200, height: 100, right: 220, bottom: 140, x: 20, y: 40, toJSON() {} }) as any;
  document.body.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 1000, right: 1000, bottom: 1000, x: 0, y: 0, toJSON() {} }) as any;

  const updates: any[] = [];
  const resets: string[] = [];
  const slide: any = {};
  const overlay = {
    selectionFrame: document.createElement('div'),
    hideSelection() {},
    showSelectionForElement() {},
  };
  const api = {
    async updateLayout(elementId: string, layout: Record<string, number>) {
      updates.push({ elementId, layout });
    },
    async resetLayout(elementId: string) {
      resets.push(elementId);
    },
  };

  const editor = createLayoutEditor({
    slide,
    api,
    overlay,
    onStateChange() {},
  });

  editor.setSelectedElement(element);
  editor.activateSelection();
  await editor.updateLayout({ x: 30, y: 50, w: 250, h: 120 }, { persist: true });

  assert.deepEqual(updates[0], { elementId: 'card', layout: { x: 30, y: 50, w: 250, h: 120 } });
  assert.deepEqual(slide.layout.card, { x: 30, y: 50, w: 250, h: 120 });
  assert.equal(element.style.left, '30px');

  await editor.resetSelection();
  assert.deepEqual(resets, ['card']);
  assert.equal(slide.layout, undefined);
  assert.equal(element.getAttribute('style') ?? '', '');
});
