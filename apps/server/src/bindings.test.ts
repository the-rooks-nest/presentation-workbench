import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
// @ts-expect-error runtime module is plain js
import { applyBindings } from '../runtime/bindings.js';

test('applyBindings resolves text, html, magic, src, and alt bindings', () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>
    <div id="title" data-bind="html:title"></div>
    <div id="subtitle" data-bind="text:subtitle"></div>
    <div id="count" data-bind="magic:slide_number"></div>
    <img id="image" data-bind-src="image_src" data-bind-alt="image_alt" />
  </body></html>`);

  (globalThis as any).window = dom.window;
  (globalThis as any).document = dom.window.document;

  applyBindings(
    {
      id: 'intro-slide',
      variables: {
        title: { type: 'html', value: 'Hello <b>world</b>' },
        subtitle: { type: 'text', value: 'Greetings' },
        image_src: { type: 'text', value: 'assets/logo.png' },
        image_alt: { type: 'text', value: 'A logo' },
      },
    },
    {
      name: 'Deck title',
      slides: ['intro-slide', 'second-slide'],
      globals: {},
    },
  );

  assert.equal(dom.window.document.getElementById('subtitle')?.textContent, 'Greetings');
  assert.match(dom.window.document.getElementById('title')?.innerHTML ?? '', /<span class="accent">world<\/span>/);
  assert.equal(dom.window.document.getElementById('count')?.textContent, '1');
  assert.equal(dom.window.document.getElementById('image')?.getAttribute('src'), 'assets/logo.png');
  assert.equal(dom.window.document.getElementById('image')?.getAttribute('alt'), 'A logo');
  assert.equal(dom.window.document.getElementById('title')?.getAttribute('data-variable-key'), 'title');
});

test('applyBindings interpolates magic tokens inside text variable values', () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>
    <div id="footer" data-bind="text:footer"></div>
  </body></html>`);

  (globalThis as any).window = dom.window;
  (globalThis as any).document = dom.window.document;

  applyBindings(
    {
      id: 'intro-slide',
      variables: {
        footer: { type: 'text', value: '{{company}} · slide {{slide_number}} of {{slide_count}}' },
      },
    },
    {
      name: 'Deck title',
      slides: ['intro-slide', 'second-slide', 'third-slide'],
      globals: { company: 'Arcturus Labs' },
    },
  );

  assert.equal(dom.window.document.getElementById('footer')?.textContent, 'Arcturus Labs · slide 1 of 3');
});

test('applyBindings interpolates magic tokens inside html variable values', () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>
    <div id="artifact" data-bind="html:artifact"></div>
  </body></html>`);

  (globalThis as any).window = dom.window;
  (globalThis as any).document = dom.window.document;

  applyBindings(
    {
      id: 'intro-slide',
      variables: {
        artifact: { type: 'html', value: '<a href="{{code_uri_prefix}}src/1-just-a-model.py">Open code</a>' },
      },
    },
    {
      name: 'Deck title',
      slides: ['intro-slide'],
      globals: { code_uri_prefix: 'https://github.com/arcturus-labs/agents-showcase/blob/main/' },
    },
  );

  const link = dom.window.document.querySelector('#artifact a');
  assert.equal(link?.getAttribute('href'), 'https://github.com/arcturus-labs/agents-showcase/blob/main/src/1-just-a-model.py');
});
