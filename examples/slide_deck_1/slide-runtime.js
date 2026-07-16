async function loadManifest() {
  const response = await fetch('manifest.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load manifest.json');
  return response.json();
}

function renderHtmlShortcut(value) {
  return value.replace(/<b>/g, '<span class="accent">').replace(/<\/b>/g, '</span>');
}

function variableValue(slide, key) {
  return slide?.variables?.[key]?.value ?? '';
}

function interpolateMagicTokens(value, magic) {
  return String(value).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => String(magic[key] ?? ''));
}

function bindValue(element, mode, key, context) {
  if (mode === 'magic') {
    element.textContent = String(context.magic[key] ?? '');
    return;
  }

  const rawValue = variableValue(context.slide, key);
  const value = interpolateMagicTokens(rawValue, context.magic);

  if (mode === 'html') {
    element.innerHTML = renderHtmlShortcut(String(value));
    return;
  }

  element.textContent = String(value);
}

function applyBindings(slide, manifest) {
  const allSlides = manifest.slides ?? [];
  const slideIndex = allSlides.findIndex((entry) => entry.id === slide.id);
  const today = new Date();
  const magic = {
    slide_id: slide.id,
    slide_number: slideIndex + 1,
    slide_count: allSlides.length,
    deck_title: manifest.name ?? '',
    deck_date: manifest.deckDate ?? today.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
  };

  document.querySelectorAll('[data-bind]').forEach((element) => {
    const binding = element.getAttribute('data-bind') ?? '';
    const [mode, key] = binding.split(':');
    if (!mode || !key) return;
    bindValue(element, mode.trim(), key.trim(), { slide, manifest, magic });
  });

  document.querySelectorAll('[data-bind-src]').forEach((element) => {
    const key = element.getAttribute('data-bind-src');
    if (!key) return;
    element.setAttribute('src', interpolateMagicTokens(variableValue(slide, key), magic));
  });

  document.querySelectorAll('[data-bind-alt]').forEach((element) => {
    const key = element.getAttribute('data-bind-alt');
    if (!key) return;
    element.setAttribute('alt', interpolateMagicTokens(variableValue(slide, key), magic));
  });
}

function installInspector(slideId) {
  const style = document.createElement('style');
  style.textContent = `
    #pw-hover-frame {
      position: fixed;
      border: 2px solid #5ac8fa;
      pointer-events: none;
      z-index: 2147483646;
      display: none;
      transition: all 0.1s ease;
      box-sizing: border-box;
      background: rgba(90, 200, 250, 0.10);
      box-shadow: 0 0 24px rgba(90, 200, 250, 0.25);
      border-radius: 8px;
    }
    #pw-hover-label {
      position: fixed;
      z-index: 2147483647;
      display: none;
      max-width: 420px;
      overflow-wrap: anywhere;
      padding: 6px 8px;
      border-radius: 10px;
      color: white;
      background: rgba(3, 7, 18, 0.96);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: 0 10px 30px rgba(0,0,0,0.35);
      font: 12px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
      pointer-events: none;
      transition: all 0.1s ease;
    }
    #pw-click-menu {
      position: fixed;
      z-index: 2147483647;
      display: none;
      width: 320px;
      padding: 10px;
      border-radius: 12px;
      color: white;
      background: rgba(3, 7, 18, 0.98);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: 0 10px 30px rgba(0,0,0,0.35);
      font: 12px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    #pw-click-menu .pw-title {
      color: #8bd6ff;
      margin-bottom: 8px;
      overflow-wrap: anywhere;
    }
    #pw-click-menu .pw-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 8px;
    }
    #pw-click-menu button {
      background: #222;
      color: #fff;
      border: 1px solid rgba(255,255,255,0.16);
      cursor: pointer;
      padding: 6px 10px;
      border-radius: 8px;
      font: inherit;
    }
    #pw-click-menu textarea {
      width: 100%;
      min-height: 90px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(255,255,255,0.04);
      color: white;
      padding: 8px;
      resize: vertical;
      font: inherit;
      box-sizing: border-box;
      margin-top: 8px;
    }
  `;
  document.head.appendChild(style);

  const hoverFrame = document.createElement('div');
  hoverFrame.id = 'pw-hover-frame';
  document.body.appendChild(hoverFrame);

  const hoverLabel = document.createElement('div');
  hoverLabel.id = 'pw-hover-label';
  document.body.appendChild(hoverLabel);

  const clickMenu = document.createElement('div');
  clickMenu.id = 'pw-click-menu';
  clickMenu.innerHTML = `
    <div class="pw-title"></div>
    <textarea placeholder="Write a message for this element..."></textarea>
    <div class="pw-actions">
      <button data-action="send-message">Add message to this element</button>
      <button data-action="copy-id">Copy ID</button>
      <button data-action="close">Close</button>
    </div>
  `;
  document.body.appendChild(clickMenu);

  const messageBox = clickMenu.querySelector('textarea');
  let currentElement = null;
  let currentId = null;

  function cssPath(el) {
    const path = [];
    while (el && el.nodeType === Node.ELEMENT_NODE && el.tagName !== 'BODY') {
      let selector = el.nodeName.toLowerCase();
      let sib = el;
      let nth = 1;
      while ((sib = sib.previousElementSibling)) {
        if (sib.nodeName === el.nodeName) nth += 1;
      }
      selector += `:nth-of-type(${nth})`;
      path.unshift(selector);
      el = el.parentNode;
    }
    return path.join(' > ');
  }

  function ensureVisualElementIds() {
    const candidates = Array.from(document.body.querySelectorAll('*'));
    for (const el of candidates) {
      if (['SCRIPT', 'STYLE', 'META', 'LINK', 'BASE', 'TITLE'].includes(el.tagName)) continue;
      if (el.id && (el.id.startsWith('pw-') || el.id.includes('.'))) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (!el.id) {
        const hex = Array.from(cssPath(el)).reduce((acc, ch) => ((acc * 33) ^ ch.charCodeAt(0)) >>> 0, 5381).toString(16).slice(0, 8);
        el.id = `${slideId}.${hex}`;
      }
    }
  }

  function getInspectableElement(target) {
    if (!(target instanceof Element)) return null;
    if (clickMenu.contains(target)) return null;
    let el = target;
    while (el && el !== document.body) {
      const rect = el.getBoundingClientRect();
      const id = el.getAttribute('id') ?? '';
      if (rect.width > 0 && rect.height > 0 && id.includes('.') && !id.startsWith('pw-')) return el;
      el = el.parentElement;
    }
    return null;
  }

  function showFrameForElement(element, clientX, clientY) {
    const rect = element.getBoundingClientRect();
    hoverFrame.style.display = 'block';
    hoverFrame.style.width = `${rect.width}px`;
    hoverFrame.style.height = `${rect.height}px`;
    hoverFrame.style.top = `${rect.top}px`;
    hoverFrame.style.left = `${rect.left}px`;

    hoverLabel.textContent = element.getAttribute('id') ?? '';
    hoverLabel.style.display = 'block';
    hoverLabel.style.left = `${Math.min(clientX + 16, window.innerWidth - 440)}px`;
    hoverLabel.style.top = `${Math.min(clientY + 16, window.innerHeight - 60)}px`;
  }

  function hideMenu() {
    clickMenu.style.display = 'none';
  }

  function postSelection(elementId, note = '') {
    if (window.opener && !window.opener.closed) {
      if (note) {
        window.opener.postMessage({ type: 'slide-element-annotated', elementId, note }, window.location.origin);
      } else {
        window.opener.postMessage({ type: 'slide-element-selected', elementId }, window.location.origin);
      }
    }
  }

  ensureVisualElementIds();

  document.addEventListener('mouseover', (event) => {
    const element = getInspectableElement(event.target);
    if (!element) return;
    currentElement = element;
    currentId = element.getAttribute('id') ?? null;
    showFrameForElement(element, event.clientX, event.clientY);
  }, true);

  document.addEventListener('mousemove', (event) => {
    const element = getInspectableElement(event.target);
    if (element) {
      currentElement = element;
      currentId = element.getAttribute('id') ?? null;
      showFrameForElement(element, event.clientX, event.clientY);
    }
  }, true);

  document.addEventListener('mouseleave', () => {
    hoverFrame.style.display = 'none';
    hoverLabel.style.display = 'none';
  }, true);

  clickMenu.addEventListener('click', async (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!button || !currentId) return;
    const action = button.getAttribute('data-action');

    if (action === 'send-message') {
      const note = messageBox.value.trim();
      postSelection(currentId, note);
      hoverLabel.textContent = `${currentId} — message sent to control panel`;
      hideMenu();
    }
    if (action === 'copy-id') {
      await navigator.clipboard.writeText(currentId);
      hoverLabel.textContent = `${currentId} — copied`;
    }
    if (action === 'close') {
      hideMenu();
    }
    event.preventDefault();
    event.stopPropagation();
  }, true);

  document.addEventListener('click', (event) => {
    const element = getInspectableElement(event.target);
    if (!element) {
      hideMenu();
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    currentElement = element;
    currentId = element.getAttribute('id') ?? null;
    clickMenu.querySelector('.pw-title').textContent = currentId ?? '';
    messageBox.value = '';
    clickMenu.style.display = 'block';
    clickMenu.style.left = `${Math.min(event.clientX + 16, window.innerWidth - 340)}px`;
    clickMenu.style.top = `${Math.min(event.clientY + 16, window.innerHeight - 220)}px`;
    postSelection(currentId ?? '');
    window.setTimeout(() => messageBox.focus(), 0);
  }, true);
}

async function main() {
  const slideId = document.querySelector('meta[name="slide-id"]')?.getAttribute('content');
  if (!slideId) return;

  const manifest = await loadManifest();
  const slide = (manifest.slides ?? []).find((entry) => entry.id === slideId);
  if (!slide) throw new Error(`Slide ${slideId} not found in manifest`);

  applyBindings(slide, manifest);
  installInspector(slideId);
}

void main();
