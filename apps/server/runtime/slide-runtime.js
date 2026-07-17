async function loadManifest() {
  const response = await fetch('manifest.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load manifest.json');
  return response.json();
}

async function loadSlideData(slideId) {
  const response = await fetch(`slides/${slideId}.json`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load slides/${slideId}.json`);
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
  const slideIndex = allSlides.findIndex((entry) => entry === slide.id);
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
    element.setAttribute('data-variable-key', key.trim());
    element.setAttribute('data-variable-mode', mode.trim());
    bindValue(element, mode.trim(), key.trim(), { slide, manifest, magic });
  });

  document.querySelectorAll('[data-bind-src]').forEach((element) => {
    const key = element.getAttribute('data-bind-src');
    if (!key) return;
    element.setAttribute('data-variable-key', key);
    element.setAttribute('data-variable-mode', 'image-src');
    element.setAttribute('src', interpolateMagicTokens(variableValue(slide, key), magic));
  });

  document.querySelectorAll('[data-bind-alt]').forEach((element) => {
    const key = element.getAttribute('data-bind-alt');
    if (!key) return;
    element.setAttribute('data-alt-variable-key', key);
    element.setAttribute('alt', interpolateMagicTokens(variableValue(slide, key), magic));
  });

  return magic;
}

function installInspector(slideId, slide, magic) {
  const deckId = window.location.pathname.split('/')[2] ?? '';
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
      width: 360px;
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
    #pw-click-menu label {
      display: block;
      margin-top: 8px;
      margin-bottom: 4px;
      color: rgba(255,255,255,0.8);
    }
    #pw-click-menu input,
    #pw-click-menu textarea {
      width: 100%;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.16);
      background: rgba(255,255,255,0.04);
      color: white;
      padding: 8px;
      resize: vertical;
      font: inherit;
      box-sizing: border-box;
    }
    #pw-click-menu textarea {
      min-height: 90px;
    }
    #pw-click-menu button {
      background: #70d8ff;
      color: #04111d;
      border: 0;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 8px;
      font: inherit;
      font-weight: 700;
      box-shadow: 0 6px 18px rgba(0,0,0,0.28);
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
    <label>Add annotation</label>
    <input type="text" placeholder="Press Return to send annotation" />
    <div class="pw-content-editor">
      <label>Modify content</label>
      <textarea placeholder="Slide-data-backed content appears here"></textarea>
    </div>
    <div class="pw-actions" style="margin-top:8px;">
      <button data-action="submit">Submit</button>
    </div>
  `;
  document.body.appendChild(clickMenu);

  const annotationInput = clickMenu.querySelector('input');
  const contentEditor = clickMenu.querySelector('.pw-content-editor');
  const contentInput = clickMenu.querySelector('textarea');
  let currentElement = null;
  let currentBindingElement = null;
  let currentId = null;
  let currentVariableKey = null;
  let currentVariableMode = null;
  let currentDebounce = null;
  let pendingPersistValue = null;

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

  function getEditableBinding(element) {
    return element.closest('[data-variable-key]');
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

  function postSelection(elementId, note = '') {
    if (window.opener && !window.opener.closed) {
      if (note) {
        window.opener.postMessage({ type: 'slide-element-annotated', elementId, note }, window.location.origin);
      } else {
        window.opener.postMessage({ type: 'slide-element-selected', elementId }, window.location.origin);
      }
    }
  }

  function hideInspectorUi() {
    hoverFrame.style.display = 'none';
    hoverLabel.style.display = 'none';
    clickMenu.style.display = 'none';
  }

  async function persistVariable(value) {
    if (!currentVariableKey) return;
    const response = await fetch(`${window.location.origin}/api/update-slide-variable`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deckId,
        slideId,
        variableKey: currentVariableKey,
        value,
      }),
    });
    if (!response.ok) {
      throw new Error('Failed to update manifest variable');
    }
  }

  ensureVisualElementIds();

  async function submitInspectorChanges() {
    if (!currentId) return;

    const note = annotationInput.value.trim();
    if (note) {
      postSelection(currentId, note);
      annotationInput.value = '';
      hoverLabel.textContent = `${currentId} — annotation sent to control panel`;
    }

    if (currentVariableKey) {
      const value = contentInput.value;
      try {
        await persistVariable(value);
        hoverLabel.textContent = `${currentId} — slide data updated; reloading`;
        window.setTimeout(() => window.location.reload(), 120);
      } catch {
        hoverLabel.textContent = `${currentId} — failed to update manifest`;
      }
    }
  }

  annotationInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    void submitInspectorChanges();
  });

  contentInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      hideInspectorUi();
      return;
    }
    if (event.key !== 'Enter') return;
    if (event.shiftKey) return;
    event.preventDefault();
    void submitInspectorChanges();
  });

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

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    hideInspectorUi();
  }, true);

  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && clickMenu.contains(event.target)) {
      return;
    }

    const element = getInspectableElement(event.target);
    if (!element) {
      clickMenu.style.display = 'none';
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    currentElement = element;
    currentId = element.getAttribute('id') ?? null;

    const editable = getEditableBinding(element);
    const isDirectlyEditable = editable === element;
    currentBindingElement = isDirectlyEditable ? editable : null;
    currentVariableKey = isDirectlyEditable ? editable?.getAttribute('data-variable-key') ?? null : null;
    currentVariableMode = isDirectlyEditable ? editable?.getAttribute('data-variable-mode') ?? null : null;
    pendingPersistValue = null;

    clickMenu.querySelector('.pw-title').textContent = currentId ?? '';
    annotationInput.value = '';

    if (currentVariableKey && slide.variables?.[currentVariableKey]) {
      contentEditor.style.display = 'block';
      contentInput.disabled = false;
      contentInput.value = slide.variables[currentVariableKey].value;
    } else {
      contentEditor.style.display = 'none';
      contentInput.disabled = true;
      contentInput.value = '';
    }

    clickMenu.style.display = 'block';
    clickMenu.style.left = `${Math.min(event.clientX + 16, window.innerWidth - 380)}px`;
    clickMenu.style.top = `${Math.min(event.clientY + 16, window.innerHeight - 260)}px`;
    postSelection(currentId ?? '');
    window.setTimeout(() => annotationInput.focus(), 0);
  }, true);

  clickMenu.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('[data-action="submit"]') : null;
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    void submitInspectorChanges();
  }, true);
}

async function main() {
  const slideId = document.querySelector('meta[name="slide-id"]')?.getAttribute('content');
  if (!slideId) return;

  const manifest = await loadManifest();
  if (!(manifest.slides ?? []).includes(slideId)) throw new Error(`Slide ${slideId} not found in manifest`);

  const slide = await loadSlideData(slideId);
  const magic = applyBindings(slide, manifest);
  installInspector(slideId, slide, magic);
}

void main();
