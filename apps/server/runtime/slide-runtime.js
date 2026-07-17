import { loadManifest, loadSlideData, createSlideApi } from './api.js';
import { applyBindings } from './bindings.js';
import { createOverlay } from './overlay.js';
import { createInspector } from './inspector.js';
import { applySavedStyles, createStyleEditor } from './style-editor.js';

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

function ensureVisualElementIds(slideId) {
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

function getInspectableElement(target, clickMenu) {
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

function getDirectEditableBinding(element) {
  const editable = element.closest('[data-variable-key]');
  return editable === element ? editable : null;
}

async function main() {
  const slideId = document.querySelector('meta[name="slide-id"]')?.getAttribute('content');
  if (!slideId) return;

  const manifest = await loadManifest();
  if (!(manifest.slides ?? []).includes(slideId)) throw new Error(`Slide ${slideId} not found in manifest`);

  const slide = await loadSlideData(slideId);
  applyBindings(slide, manifest);
  ensureVisualElementIds(slideId);
  applySavedStyles(slide);

  const deckId = window.location.pathname.split('/')[2] ?? '';
  const api = createSlideApi({ deckId, slideId });
  const overlay = createOverlay();

  const debug = (window.__pwDebug = window.__pwDebug ?? { events: [] });

  let currentElement = null;
  let currentVariableKey = null;

  function postSelection(elementId, note = '') {
    if (window.opener && !window.opener.closed) {
      if (note) {
        window.opener.postMessage({ type: 'slide-element-annotated', elementId, note }, window.location.origin);
      } else {
        window.opener.postMessage({ type: 'slide-element-selected', elementId }, window.location.origin);
      }
    }
  }

  function syncResetStyleButton() {
    if (Object.keys(slide.style ?? {}).length > 0) {
      overlay.showResetStyleButton();
    } else {
      overlay.hideResetStyleButton();
    }
  }

  function syncInspectorFromSelection(styleState = null) {
    if (!currentElement) {
      syncResetStyleButton();
      return;
    }
    const editable = getDirectEditableBinding(currentElement);
    currentVariableKey = editable?.getAttribute('data-variable-key') ?? null;
    inspector.update({
      elementId: currentElement.id,
      contentEditable: Boolean(currentVariableKey && slide.variables?.[currentVariableKey]),
      contentValue: currentVariableKey ? slide.variables?.[currentVariableKey]?.value ?? '' : '',
      styleActive: styleState?.active ?? false,
      styleDescriptors: styleState?.descriptors ?? [],
      styleValues: styleState?.styles ?? {},
      preserveAspectRatio: styleState?.preserveAspectRatio ?? false,
      canUndo: styleState?.canUndo ?? false,
      canRedo: styleState?.canRedo ?? false,
    });
    syncResetStyleButton();
  }

  const inspector = createInspector({
    async onSubmit() {
      if (!currentElement) return;
      const note = inspector.annotationInput.value.trim();
      if (note) {
        postSelection(currentElement.id, note);
        inspector.annotationInput.value = '';
      }
      if (currentVariableKey) {
        await api.updateVariable(currentVariableKey, inspector.contentInput.value);
        window.setTimeout(() => window.location.reload(), 80);
      }
    },
    async onToggleStyle() {
      const state = styleEditor.getState();
      if (!state.selectedElement) return;
      if (state.active) {
        await styleEditor.resetSelection();
      } else {
        styleEditor.activateSelection();
      }
    },
    onStyleInputFocus(property) {
      styleEditor.beginPropertyEdit(property);
    },
    onStyleInputChange(property, value) {
      styleEditor.updateSingleProperty(property, value);
    },
    onStyleInputCommit() {
      styleEditor.commitPropertyChange();
    },
    onStyleWheel(event, property, input) {
      event.preventDefault();
      styleEditor.nudgeProperty(property, event.deltaY < 0 ? 1 : -1);
      const state = styleEditor.getState();
      if (state.styles[property] != null) {
        input.value = state.styles[property];
      }
    },
    onUndo() {
      styleEditor.undo();
    },
    onRedo() {
      styleEditor.redo();
    },
    onToggleAspectLock() {
      const state = styleEditor.getState();
      styleEditor.setPreserveAspectRatio(!state.preserveAspectRatio);
    },
    onHide() {
      hideUi();
    },
  });

  overlay.resetStyleButton.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    await api.resetAllStyles();
    window.location.reload();
  });

  syncResetStyleButton();

  const styleEditor = createStyleEditor({
    slide,
    api,
    overlay,
    debug,
    onStateChange(state) {
      debug.state = state;
      if (currentElement && state.selectedElement === currentElement) {
        syncInspectorFromSelection(state);
      }
    },
  });

  function hideUi() {
    inspector.hide();
    overlay.hideHover();
    overlay.hideSelection();
    styleEditor.setSelectedElement(null);
    currentElement = null;
    currentVariableKey = null;
  }

  document.addEventListener('mouseover', (event) => {
    const element = getInspectableElement(event.target, inspector.clickMenu);
    if (!element) return;
    overlay.showHoverForElement(element, event.clientX, event.clientY);
  }, true);

  document.addEventListener('mousemove', (event) => {
    const element = getInspectableElement(event.target, inspector.clickMenu);
    if (!element) return;
    overlay.showHoverForElement(element, event.clientX, event.clientY);
  }, true);

  document.addEventListener('mouseleave', () => {
    overlay.hideHover();
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    hideUi();
  }, true);

  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && (inspector.clickMenu.contains(event.target) || overlay.resetStyleButton.contains(event.target))) {
      return;
    }

    const element = getInspectableElement(event.target, inspector.clickMenu);
    if (!element) {
      hideUi();
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    currentElement = element;
    styleEditor.setSelectedElement(element);
    syncInspectorFromSelection(styleEditor.getState());
    inspector.showAt(event.clientX + 16, event.clientY + 16);
    inspector.focusAnnotation();
    postSelection(currentElement.id);
  }, true);
}

void main();
