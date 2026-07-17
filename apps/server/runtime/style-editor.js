const OBJECT_FIT_OPTIONS = ['fill', 'contain', 'cover', 'none', 'scale-down'];
const NUMERIC_PROPERTIES = new Set([
  'width',
  'height',
  'margin-top',
  'margin-left',
  'margin-right',
  'margin-bottom',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'font-size',
  'line-height',
]);

function hasTextContent(element) {
  return Boolean(element.textContent?.trim());
}

function clamp(value, min) {
  return Math.max(min, value);
}

function parseNumericStyleValue(property, rawValue) {
  const value = String(rawValue ?? '').trim();
  const match = value.match(/^(-?\d*\.?\d+)([a-z%]*)$/i);
  if (!match) return null;
  const number = Number(match[1]);
  if (!Number.isFinite(number)) return null;
  const unit = match[2] || (property === 'line-height' ? '' : 'px');
  return { number, unit };
}

function formatNumericStyleValue(property, number, unit) {
  const safeNumber = property === 'line-height' ? Math.max(0.1, number) : clamp(number, 0);
  const rounded = Math.round(safeNumber * 100) / 100;
  return `${rounded}${unit}`;
}

function getEditableCssDescriptors(element) {
  const descriptors = [
    { property: 'width', control: 'text' },
    { property: 'height', control: 'text' },
    { property: 'margin-top', control: 'text' },
    { property: 'margin-left', control: 'text' },
    { property: 'margin-right', control: 'text' },
    { property: 'margin-bottom', control: 'text' },
  ];

  if (element.tagName !== 'IMG') {
    descriptors.push(
      { property: 'padding-top', control: 'text' },
      { property: 'padding-right', control: 'text' },
      { property: 'padding-bottom', control: 'text' },
      { property: 'padding-left', control: 'text' },
    );
  }

  if (hasTextContent(element)) {
    descriptors.push(
      { property: 'font-size', control: 'text' },
      { property: 'line-height', control: 'text' },
      { property: 'color', control: 'text' },
    );
  }

  if (element.tagName === 'IMG') {
    descriptors.push({ property: 'object-fit', control: 'select', options: OBJECT_FIT_OPTIONS });
  }

  const computed = window.getComputedStyle(element);
  if (computed.backgroundColor && computed.backgroundColor !== 'rgba(0, 0, 0, 0)' && computed.backgroundColor !== 'transparent') {
    descriptors.push({ property: 'background-color', control: 'text' });
  }

  return descriptors;
}

function snapshotOriginalInlineStyle(element) {
  if (!element.dataset.pwOriginalInlineStyleCaptured) {
    element.dataset.pwOriginalInlineStyleCaptured = 'true';
    element.dataset.pwOriginalInlineStyle = element.getAttribute('style') ?? '';
  }
}

function restoreOriginalInlineStyle(element) {
  const originalStyle = element.dataset.pwOriginalInlineStyle ?? '';
  if (originalStyle) {
    element.setAttribute('style', originalStyle);
  } else {
    element.removeAttribute('style');
  }
}

function applyStylesToElement(element, styles) {
  snapshotOriginalInlineStyle(element);
  restoreOriginalInlineStyle(element);
  for (const [property, value] of Object.entries(styles)) {
    if (value && String(value).trim()) {
      element.style.setProperty(property, value);
    }
  }
}

function computedStylesForDescriptors(element, descriptors) {
  const computed = window.getComputedStyle(element);
  return Object.fromEntries(descriptors.map(({ property }) => [property, computed.getPropertyValue(property).trim()]));
}

export function applySavedStyles(slide) {
  for (const [elementId, styles] of Object.entries(slide.style ?? {})) {
    const element = document.getElementById(elementId);
    if (!element) continue;
    applyStylesToElement(element, styles);
  }
}

export function createStyleEditor({ slide, api, overlay, onStateChange, getExternalState = null, applyExternalState = null, debug = null }) {
  let selectedElement = null;
  let active = false;
  let persisted = false;
  let descriptors = [];
  let baselineStyles = {};
  let styles = {};
  let preserveAspectRatio = true;
  let history = [];
  let historyIndex = -1;
  let persistTimer = null;
  let historyDebounceTimer = null;
  let activeEditProperty = null;
  let activeEditStartSnapshot = null;

  function trimmedStyles(input) {
    return Object.fromEntries(Object.entries(input).filter(([, value]) => String(value ?? '').trim()));
  }

  function hasCustomizations() {
    return Object.keys(trimmedStyles(styles)).length > 0;
  }

  function displayValue(property) {
    return styles[property] ?? baselineStyles[property] ?? '';
  }

  function normalizeOverride(property, value) {
    const trimmed = String(value ?? '').trim();
    const baseline = String(baselineStyles[property] ?? '').trim();
    if (!trimmed || trimmed === baseline) {
      return null;
    }
    return value;
  }

  function syncSlideState() {
    if (!selectedElement) return;
    const next = trimmedStyles(styles);
    slide.style = slide.style ?? {};
    if (Object.keys(next).length) {
      slide.style[selectedElement.id] = next;
    } else if (slide.style[selectedElement.id]) {
      delete slide.style[selectedElement.id];
      if (Object.keys(slide.style).length === 0) delete slide.style;
    }
  }

  function showSelection() {
    if (!selectedElement) {
      overlay.hideSelection();
      return;
    }
    overlay.showSelectionForElement(selectedElement);
  }

  function makeSnapshot() {
    return {
      styles: { ...styles },
      external: getExternalState ? getExternalState() : null,
    };
  }

  function restoreFromSnapshot(snapshot) {
    styles = { ...(snapshot?.styles ?? {}) };
    applyCurrentStyles({ historyStep: false, persist: false });
    if (applyExternalState) {
      applyExternalState(snapshot?.external ?? null);
    }
  }

  function updateDebug(event, extra = {}) {
    if (!debug) return;
    debug.lastEvent = event;
    debug.historyIndex = historyIndex;
    debug.historyLength = history.length;
    debug.activeEditProperty = activeEditProperty;
    debug.activeEditStartSnapshot = activeEditStartSnapshot ? { ...activeEditStartSnapshot } : null;
    debug.styles = { ...styles };
    debug.selectedElementId = selectedElement?.id ?? null;
    debug.events = debug.events ?? [];
    debug.events.push({
      at: Date.now(),
      event,
      historyIndex,
      historyLength: history.length,
      activeEditProperty,
      selectedElementId: selectedElement?.id ?? null,
      extra,
    });
    if (debug.events.length > 80) debug.events.shift();
  }

  function emit() {
    updateDebug('emit');
    onStateChange({
      selectedElement,
      active,
      persisted,
      descriptors: descriptors.map((entry) => ({ ...entry })),
      styles: { ...styles },
      baselineStyles: { ...baselineStyles },
      preserveAspectRatio,
      canUndo: historyIndex > 0,
      canRedo: historyIndex >= 0 && historyIndex < history.length - 1,
      hasCustomizations: hasCustomizations(),
    });
  }

  function currentAspectRatio() {
    if (!selectedElement) return null;
    const width = parseNumericStyleValue('width', displayValue('width') || window.getComputedStyle(selectedElement).width);
    const height = parseNumericStyleValue('height', displayValue('height') || window.getComputedStyle(selectedElement).height);
    if (!width || !height || !height.number) return null;
    return width.number / height.number;
  }

  function pushHistorySnapshot() {
    const snapshot = makeSnapshot();
    const current = history[historyIndex];
    if (current && JSON.stringify(current) === JSON.stringify(snapshot)) {
      updateDebug('pushHistorySnapshot:nochange');
      return;
    }
    history = history.slice(0, historyIndex + 1);
    history.push(snapshot);
    historyIndex = history.length - 1;
    updateDebug('pushHistorySnapshot', { snapshot });
  }

  function commitHistoryCheckpoint() {
    pushHistorySnapshot();
    emit();
  }

  function scheduleHistoryCheckpoint() {
    if (historyDebounceTimer) window.clearTimeout(historyDebounceTimer);
    historyDebounceTimer = window.setTimeout(() => {
      historyDebounceTimer = null;
      if (activeEditStartSnapshot) {
        const current = JSON.stringify(makeSnapshot());
        const started = JSON.stringify(activeEditStartSnapshot);
        if (current !== started) {
          history = history.slice(0, historyIndex + 1);
          history.push(makeSnapshot());
          historyIndex = history.length - 1;
          updateDebug('scheduleHistoryCheckpoint:pushed');
        } else {
          updateDebug('scheduleHistoryCheckpoint:nochange');
        }
        activeEditProperty = null;
        activeEditStartSnapshot = null;
        emit();
        return;
      }
      commitHistoryCheckpoint();
    }, 1000);
  }

  function beginPropertyEdit(property) {
    if (activeEditProperty === property) return;
    activeEditProperty = property;
    activeEditStartSnapshot = makeSnapshot();
    updateDebug('beginPropertyEdit', { property });
  }

  function beginExternalEdit(label = 'external') {
    if (activeEditProperty === label) return;
    activeEditProperty = label;
    activeEditStartSnapshot = makeSnapshot();
    updateDebug('beginExternalEdit', { label });
  }

  function schedulePersist() {
    if (!selectedElement) return;
    if (persistTimer) window.clearTimeout(persistTimer);
    persistTimer = window.setTimeout(async () => {
      if (!selectedElement) return;
      const next = trimmedStyles(styles);
      if (Object.keys(next).length) {
        await api.updateStyle(selectedElement.id, next);
        persisted = true;
      } else {
        await api.resetStyle(selectedElement.id);
        persisted = false;
      }
      syncSlideState();
      emit();
    }, 250);
  }

  function applyCurrentStyles({ persist = true, historyStep = false } = {}) {
    if (!selectedElement) return;
    applyStylesToElement(selectedElement, trimmedStyles(styles));
    syncSlideState();
    showSelection();
    if (historyStep) pushHistorySnapshot();
    if (persist) schedulePersist();
    emit();
  }

  function updateStyles(nextStyles, options = {}) {
    if (!selectedElement) return;
    active = true;
    styles = options.replace ? { ...nextStyles } : { ...styles, ...nextStyles };
    applyCurrentStyles({ persist: options.persist !== false, historyStep: options.historyStep === true });
    if (options.scheduleHistory !== false) {
      scheduleHistoryCheckpoint();
    }
  }

  function updateSingleProperty(property, value, options = {}) {
    if (!activeEditStartSnapshot) {
      beginPropertyEdit(property);
    }

    updateDebug('updateSingleProperty:start', { property, value });
    let nextStyles = { [property]: value };

    if (selectedElement?.tagName === 'IMG' && preserveAspectRatio && (property === 'width' || property === 'height')) {
      const ratio = currentAspectRatio();
      const parsed = parseNumericStyleValue(property, value);
      if (ratio && parsed) {
        if (property === 'width') {
          nextStyles.height = formatNumericStyleValue('height', parsed.number / ratio, parsed.unit || 'px');
        } else {
          nextStyles.width = formatNumericStyleValue('width', parsed.number * ratio, parsed.unit || 'px');
        }
      }
    }

    const mergedStyles = { ...styles };
    for (const [nextProperty, nextValue] of Object.entries(nextStyles)) {
      const normalized = normalizeOverride(nextProperty, nextValue);
      if (normalized === null) {
        delete mergedStyles[nextProperty];
      } else {
        mergedStyles[nextProperty] = normalized;
      }
    }

    updateStyles(mergedStyles, { ...options, replace: true });
  }

  function commitPropertyChange() {
    updateDebug('commitPropertyChange:noop');
  }

  function notifyExternalChange() {
    scheduleHistoryCheckpoint();
    emit();
  }

  function setSelectedElement(element) {
    if (persistTimer) {
      window.clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (historyDebounceTimer) {
      window.clearTimeout(historyDebounceTimer);
      historyDebounceTimer = null;
    }

    selectedElement = element;
    active = false;
    persisted = false;
    descriptors = [];
    styles = {};
    history = [];
    historyIndex = -1;
    activeEditProperty = null;
    activeEditStartSnapshot = null;
    preserveAspectRatio = element?.tagName === 'IMG';

    if (!selectedElement) {
      overlay.hideSelection();
      emit();
      return;
    }

    descriptors = getEditableCssDescriptors(selectedElement);
    const savedStyles = slide.style?.[selectedElement.id] ?? null;
    const baseStyles = computedStylesForDescriptors(selectedElement, descriptors);
    baselineStyles = { ...baseStyles };
    if (savedStyles) {
      active = true;
      persisted = true;
      styles = { ...savedStyles };
      applyStylesToElement(selectedElement, trimmedStyles(savedStyles));
    } else {
      styles = {};
    }

    pushHistorySnapshot();
    showSelection();
    emit();
  }

  function activateSelection() {
    if (!selectedElement) return;
    active = true;
    if (!descriptors.length) descriptors = getEditableCssDescriptors(selectedElement);
    baselineStyles = computedStylesForDescriptors(selectedElement, descriptors);
    pushHistorySnapshot();
    showSelection();
    emit();
  }

  async function resetSelection() {
    if (!selectedElement) return;
    if (persistTimer) {
      window.clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (historyDebounceTimer) {
      window.clearTimeout(historyDebounceTimer);
      historyDebounceTimer = null;
    }
    restoreOriginalInlineStyle(selectedElement);
    if (slide.style?.[selectedElement.id]) {
      await api.resetStyle(selectedElement.id);
      delete slide.style[selectedElement.id];
      if (Object.keys(slide.style).length === 0) delete slide.style;
    }
    active = false;
    persisted = false;
    baselineStyles = computedStylesForDescriptors(selectedElement, descriptors);
    styles = {};
    history = [makeSnapshot()];
    historyIndex = 0;
    activeEditProperty = null;
    activeEditStartSnapshot = null;
    showSelection();
    emit();
  }

  function nudgeProperty(property, direction) {
    if (!NUMERIC_PROPERTIES.has(property)) return;
    const parsed = parseNumericStyleValue(property, displayValue(property));
    if (!parsed) return;
    const step = property === 'line-height' ? 0.05 : (property.startsWith('padding') || property.startsWith('margin') ? 2 : 4);
    const nextValue = formatNumericStyleValue(property, parsed.number + direction * step, parsed.unit);
    updateSingleProperty(property, nextValue);
  }

  function setPreserveAspectRatio(nextValue) {
    preserveAspectRatio = Boolean(nextValue);
    emit();
  }

  function undo() {
    updateDebug('undo:start');
    if (historyIndex <= 0 || !selectedElement) {
      updateDebug('undo:blocked');
      return;
    }
    if (historyDebounceTimer) {
      window.clearTimeout(historyDebounceTimer);
      historyDebounceTimer = null;
    }
    activeEditProperty = null;
    activeEditStartSnapshot = null;
    historyIndex -= 1;
    restoreFromSnapshot(history[historyIndex]);
  }

  function redo() {
    updateDebug('redo:start');
    if (historyIndex < 0 || historyIndex >= history.length - 1 || !selectedElement) {
      updateDebug('redo:blocked');
      return;
    }
    if (historyDebounceTimer) {
      window.clearTimeout(historyDebounceTimer);
      historyDebounceTimer = null;
    }
    activeEditProperty = null;
    activeEditStartSnapshot = null;
    historyIndex += 1;
    restoreFromSnapshot(history[historyIndex]);
  }

  return {
    setSelectedElement,
    activateSelection,
    resetSelection,
    updateStyles(nextStyles) {
      updateStyles(nextStyles);
    },
    beginPropertyEdit,
    beginExternalEdit,
    updateSingleProperty,
    commitPropertyChange,
    notifyExternalChange,
    nudgeProperty,
    setPreserveAspectRatio,
    undo,
    redo,
    getState() {
      return {
        selectedElement,
        active,
        persisted,
        descriptors: descriptors.map((entry) => ({ ...entry })),
        styles: { ...styles },
        baselineStyles: { ...baselineStyles },
        preserveAspectRatio,
        canUndo: historyIndex > 0,
        canRedo: historyIndex >= 0 && historyIndex < history.length - 1,
        hasCustomizations: hasCustomizations(),
      };
    },
  };
}
