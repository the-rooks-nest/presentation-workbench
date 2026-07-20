import { loadManifest, loadSlideData, createSlideApi } from './api.js';
import { applyBindings, renderHtmlShortcut } from './bindings.js';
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
      el.dataset.pwGeneratedId = 'true';
    }
  }
}

function getInspectableElement(target, clickMenu, slide) {
  if (!(target instanceof Element)) return null;
  if (clickMenu.contains(target)) return null;
  let el = target;
  while (el && el !== document.body) {
    const rect = el.getBoundingClientRect();
    const id = el.getAttribute('id') ?? '';
    const hasSavedStyle = Boolean(slide?.style?.[id]);
    const isGenerated = el.dataset.pwGeneratedId === 'true';
    if (rect.width > 0 && rect.height > 0 && id.includes('.') && !id.startsWith('pw-')) return el;
    el = el.parentElement;
  }
  return null;
}

function getDirectEditableBinding(element) {
  const editable = element.closest('[data-variable-key]');
  return editable === element ? editable : null;
}

function enableAutoFit(manifest) {
  const width = manifest?.slideSize?.width ?? 1920;
  const height = manifest?.slideSize?.height ?? 1080;
  const scaleTarget = document.getElementById('deckScale') ?? document.querySelector('.deck-scale') ?? document.querySelector('section.slide');
  const shell = document.querySelector('.deck-shell');

  if (shell instanceof HTMLElement) {
    Object.assign(shell.style, {
      width: '100vw',
      height: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    });
  }

  if (!(scaleTarget instanceof HTMLElement)) return;

  Object.assign(scaleTarget.style, {
    width: `${width}px`,
    height: `${height}px`,
    transformOrigin: 'center center',
  });

  function fit() {
    const s = Math.min(window.innerWidth / width, window.innerHeight / height);
    scaleTarget.style.transform = `scale(${s})`;
  }

  window.addEventListener('resize', fit);
  fit();
}

async function main() {
  const slideId = document.querySelector('meta[name="slide-id"]')?.getAttribute('content');
  if (!slideId) return;

  const manifest = await loadManifest();
  if (!(manifest.slides ?? []).includes(slideId)) throw new Error(`Slide ${slideId} not found in manifest`);

  enableAutoFit(manifest);

  const slideIndex = (manifest.slides ?? []).indexOf(slideId);

  function goToSlide(nextIndex) {
    if (nextIndex < 0 || nextIndex >= (manifest.slides?.length ?? 0)) return;
    const nextSlideId = manifest.slides[nextIndex];
    if (!nextSlideId || nextSlideId === slideId) return;
    window.location.replace(`/deck/${deckId}/slides/${nextSlideId}.html`);
  }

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
  let currentVariableMode = null;
  let draftContent = '';
  let draftAnnotation = '';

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

  function applyDraftContentToElement() {
    if (!currentElement || !currentVariableKey) return;
    if (currentVariableMode === 'html') {
      currentElement.innerHTML = renderHtmlShortcut(String(draftContent));
    } else if (currentVariableMode === 'image-src') {
      currentElement.setAttribute('src', String(draftContent));
    } else {
      currentElement.textContent = String(draftContent);
    }
  }

  function syncInspectorFromSelection(styleState = null) {
    if (!currentElement) {
      syncResetStyleButton();
      return;
    }
    const editable = getDirectEditableBinding(currentElement);
    currentVariableKey = editable?.getAttribute('data-variable-key') ?? null;
    currentVariableMode = editable?.getAttribute('data-variable-mode') ?? null;
    if (currentVariableKey && draftContent === '') {
      draftContent = slide.variables?.[currentVariableKey]?.value ?? '';
    }
    inspector.update({
      elementId: currentElement.id,
      contentEditable: Boolean(currentVariableKey && slide.variables?.[currentVariableKey]),
      contentValue: currentVariableKey ? draftContent : '',
      annotationValue: draftAnnotation,
      styleActive: styleState?.active ?? false,
      styleDescriptors: styleState?.descriptors ?? [],
      styleValues: styleState?.styles ?? {},
      baselineStyleValues: styleState?.baselineStyles ?? {},
      preserveAspectRatio: styleState?.preserveAspectRatio ?? false,
      canUndo: styleState?.canUndo ?? false,
      canRedo: styleState?.canRedo ?? false,
      hasCustomizations: styleState?.hasCustomizations ?? false,
    });
    syncResetStyleButton();
  }

  const inspector = createInspector({
    onAnnotationFocus() {
      styleEditor.beginExternalEdit('annotation');
    },
    onAnnotationChange(value) {
      draftAnnotation = value;
      styleEditor.notifyExternalChange();
    },
    onContentFocus() {
      styleEditor.beginExternalEdit('content');
    },
    onContentChange(value) {
      draftContent = value;
      applyDraftContentToElement();
      styleEditor.notifyExternalChange();
    },
    async onResetStyle() {
      const state = styleEditor.getState();
      if (!state.selectedElement) return;
      await styleEditor.resetSelection();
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
    onSubmit() {
      console.debug('[pw runtime] onSubmit');
      void hideUi();
    },
    onHide() {
      void hideUi();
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
    getExternalState() {
      return { draftContent, draftAnnotation };
    },
    applyExternalState(state) {
      draftContent = state?.draftContent ?? draftContent;
      draftAnnotation = state?.draftAnnotation ?? draftAnnotation;
      if (currentVariableKey) {
        applyDraftContentToElement();
      }
      inspector.setDraftValues({ contentValue: currentVariableKey ? draftContent : '', annotationValue: draftAnnotation });
    },
    debug,
    onStateChange(state) {
      debug.state = state;
      if (currentElement && state.selectedElement === currentElement) {
        syncInspectorFromSelection(state);
      }
    },
  });

  async function persistDrafts({ reloadAfterSave = false } = {}) {
    const hadElement = currentElement;
    const contentChanged = Boolean(currentVariableKey) && draftContent !== (slide.variables?.[currentVariableKey]?.value ?? '');
    const annotationToSend = draftAnnotation.trim();

    console.debug('[pw runtime] persistDrafts:start', {
      elementId: hadElement?.id ?? null,
      currentVariableKey,
      draftContent,
      existingContent: currentVariableKey ? (slide.variables?.[currentVariableKey]?.value ?? '') : null,
      contentChanged,
      annotationToSend,
      reloadAfterSave,
    });

    if (contentChanged && currentVariableKey) {
      console.debug('[pw runtime] persistDrafts:updateVariable', { currentVariableKey, draftContent });
      await api.updateVariable(currentVariableKey, draftContent);
      if (slide.variables?.[currentVariableKey]) {
        slide.variables[currentVariableKey].value = draftContent;
      }
    }
    if (hadElement && annotationToSend) {
      console.debug('[pw runtime] persistDrafts:postSelection', { elementId: hadElement.id, annotationToSend });
      postSelection(hadElement.id, annotationToSend);
    }

    if (contentChanged && reloadAfterSave) {
      console.debug('[pw runtime] persistDrafts:reload');
      window.setTimeout(() => window.location.reload(), 80);
    }
  }

  async function hideUi({ reloadAfterSave = true } = {}) {
    console.debug('[pw runtime] hideUi:start', {
      reloadAfterSave,
      currentElementId: currentElement?.id ?? null,
      currentVariableKey,
      draftContent,
      draftAnnotation,
    });
    await persistDrafts({ reloadAfterSave });

    console.debug('[pw runtime] hideUi:afterPersist');
    inspector.hide();
    overlay.hideHover();
    overlay.hideSelection();
    styleEditor.setSelectedElement(null);
    currentElement = null;
    currentVariableKey = null;
    currentVariableMode = null;
    draftContent = '';
    draftAnnotation = '';
  }

  document.addEventListener('mouseover', (event) => {
    const element = getInspectableElement(event.target, inspector.clickMenu, slide);
    if (!element) {
      overlay.hideHover();
      return;
    }
    overlay.showHoverForElement(element, event.clientX, event.clientY);
  }, true);

  document.addEventListener('mousemove', (event) => {
    const element = getInspectableElement(event.target, inspector.clickMenu, slide);
    if (!element) {
      overlay.hideHover();
      return;
    }
    overlay.showHoverForElement(element, event.clientX, event.clientY);
  }, true);

  document.addEventListener('mouseleave', () => {
    overlay.hideHover();
  }, true);

  window.addEventListener('beforeunload', () => {
    void persistDrafts({ reloadAfterSave: false });
  });

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const tagName = target instanceof HTMLElement ? target.tagName.toLowerCase() : null;
    if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
      if (event.key === 'Escape') {
        void hideUi();
      }
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      void hideUi({ reloadAfterSave: false }).finally(() => goToSlide(slideIndex - 1));
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      void hideUi({ reloadAfterSave: false }).finally(() => goToSlide(slideIndex + 1));
      return;
    }

    if (event.key !== 'Escape') return;
    void hideUi();
  }, true);

  document.addEventListener('click', (event) => {
    if (event.target instanceof Element && (inspector.clickMenu.contains(event.target) || overlay.resetStyleButton.contains(event.target))) {
      return;
    }

    const element = getInspectableElement(event.target, inspector.clickMenu, slide);
    if (!element) {
      void hideUi();
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const switchSelection = async () => {
      if (currentElement && currentElement !== element) {
        await hideUi({ reloadAfterSave: false });
      }

      currentElement = element;
      draftAnnotation = '';

      const editable = getDirectEditableBinding(element);
      currentVariableKey = editable?.getAttribute('data-variable-key') ?? null;
      currentVariableMode = editable?.getAttribute('data-variable-mode') ?? null;
      draftContent = currentVariableKey ? (slide.variables?.[currentVariableKey]?.value ?? '') : '';

      styleEditor.setSelectedElement(element);
      syncInspectorFromSelection(styleEditor.getState());
      inspector.showAt(event.clientX + 16, event.clientY + 16, element.getBoundingClientRect());
      inspector.focusAnnotation();
      postSelection(currentElement.id);
    };

    void switchSelection();
    return;
  }, true);
}

void main();
