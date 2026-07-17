function clamp(value, min) {
  return Math.max(min, value);
}

function measureLayout(element) {
  const rect = element.getBoundingClientRect();
  const offsetParent = element.offsetParent instanceof Element ? element.offsetParent : document.body;
  const parentRect = offsetParent.getBoundingClientRect();
  return {
    x: rect.left - parentRect.left,
    y: rect.top - parentRect.top,
    w: rect.width,
    h: rect.height,
  };
}

function saveOriginalStyle(element) {
  if (!element.dataset.pwOriginalStyleCaptured) {
    element.dataset.pwOriginalStyleCaptured = 'true';
    element.dataset.pwOriginalStyle = element.getAttribute('style') ?? '';
  }
}

function restoreOriginalStyle(element) {
  const originalStyle = element.dataset.pwOriginalStyle ?? '';
  if (originalStyle) {
    element.setAttribute('style', originalStyle);
  } else {
    element.removeAttribute('style');
  }
  delete element.dataset.pwOriginalStyle;
  delete element.dataset.pwOriginalStyleCaptured;
}

function applyLayoutToElement(element, layout) {
  saveOriginalStyle(element);
  element.style.position = 'absolute';
  element.style.left = `${layout.x}px`;
  element.style.top = `${layout.y}px`;
  element.style.width = `${layout.w}px`;
  element.style.height = `${layout.h}px`;
}

export function applySavedLayouts(slide) {
  for (const [elementId, layout] of Object.entries(slide.layout ?? {})) {
    const element = document.getElementById(elementId);
    if (!element) continue;
    applyLayoutToElement(element, layout);
  }
}

export function createLayoutEditor({ slide, api, overlay, onStateChange }) {
  let selectedElement = null;
  let activeLayout = null;
  let persistedLayout = false;
  let dragState = null;

  function notify() {
    onStateChange({
      selectedElement,
      active: Boolean(selectedElement && activeLayout),
      persisted: persistedLayout,
      layout: activeLayout ? { ...activeLayout } : null,
      dragging: Boolean(dragState),
    });
  }

  function showSelection() {
    if (!selectedElement) {
      overlay.hideSelection();
      return;
    }
    overlay.showSelectionForElement(selectedElement, { layoutActive: Boolean(activeLayout) });
  }

  function setSelectedElement(element) {
    if (selectedElement === element) {
      showSelection();
      notify();
      return;
    }

    if (selectedElement && activeLayout && !persistedLayout) {
      restoreOriginalStyle(selectedElement);
    }

    selectedElement = element;
    dragState = null;

    if (!selectedElement) {
      activeLayout = null;
      persistedLayout = false;
      overlay.hideSelection();
      notify();
      return;
    }

    const savedLayout = slide.layout?.[selectedElement.id] ?? null;
    activeLayout = savedLayout ? { ...savedLayout } : null;
    persistedLayout = Boolean(savedLayout);

    if (savedLayout) {
      applyLayoutToElement(selectedElement, savedLayout);
    }

    showSelection();
    notify();
  }

  function activateSelection() {
    if (!selectedElement) return;
    if (!activeLayout) {
      activeLayout = measureLayout(selectedElement);
      persistedLayout = false;
      applyLayoutToElement(selectedElement, activeLayout);
    }
    showSelection();
    notify();
  }

  async function persistLayout() {
    if (!selectedElement || !activeLayout) return;
    await api.updateLayout(selectedElement.id, activeLayout);
    slide.layout = slide.layout ?? {};
    slide.layout[selectedElement.id] = { ...activeLayout };
    persistedLayout = true;
    notify();
  }

  async function updateLayout(nextLayout, { persist = false } = {}) {
    if (!selectedElement) return;
    if (!activeLayout) activateSelection();
    activeLayout = {
      x: nextLayout.x,
      y: nextLayout.y,
      w: clamp(nextLayout.w, 8),
      h: clamp(nextLayout.h, 8),
    };
    applyLayoutToElement(selectedElement, activeLayout);
    showSelection();
    notify();
    if (persist) {
      await persistLayout();
    }
  }

  async function resetSelection() {
    if (!selectedElement) return;
    restoreOriginalStyle(selectedElement);
    if (slide.layout?.[selectedElement.id]) {
      await api.resetLayout(selectedElement.id);
      delete slide.layout[selectedElement.id];
      if (Object.keys(slide.layout).length === 0) {
        delete slide.layout;
      }
    }
    activeLayout = null;
    persistedLayout = false;
    showSelection();
    notify();
  }

  function clearTemporaryLayoutIfNeeded() {
    if (!selectedElement || !activeLayout || persistedLayout) return;
    restoreOriginalStyle(selectedElement);
    activeLayout = null;
    showSelection();
    notify();
  }

  function startMoveDrag(startEvent) {
    if (!selectedElement || !activeLayout) return;
    startEvent.preventDefault();
    startEvent.stopPropagation();
    dragState = {
      mode: 'move',
      startX: startEvent.clientX,
      startY: startEvent.clientY,
      layout: { ...activeLayout },
    };
    notify();
  }

  function startResizeDrag(handle, startEvent) {
    if (!selectedElement || !activeLayout) return;
    startEvent.preventDefault();
    startEvent.stopPropagation();
    dragState = {
      mode: 'resize',
      handle,
      startX: startEvent.clientX,
      startY: startEvent.clientY,
      layout: { ...activeLayout },
    };
    notify();
  }

  function handlePointerMove(event) {
    if (!dragState || !selectedElement || !activeLayout) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;

    if (dragState.mode === 'move') {
      void updateLayout({
        x: dragState.layout.x + dx,
        y: dragState.layout.y + dy,
        w: dragState.layout.w,
        h: dragState.layout.h,
      });
      return;
    }

    const { handle, layout } = dragState;
    let nextX = layout.x;
    let nextY = layout.y;
    let nextW = layout.w;
    let nextH = layout.h;

    if (handle.includes('e')) nextW = layout.w + dx;
    if (handle.includes('s')) nextH = layout.h + dy;
    if (handle.includes('w')) {
      nextX = layout.x + dx;
      nextW = layout.w - dx;
    }
    if (handle.includes('n')) {
      nextY = layout.y + dy;
      nextH = layout.h - dy;
    }

    if (nextW < 8) {
      if (handle.includes('w')) nextX -= 8 - nextW;
      nextW = 8;
    }
    if (nextH < 8) {
      if (handle.includes('n')) nextY -= 8 - nextH;
      nextH = 8;
    }

    void updateLayout({ x: nextX, y: nextY, w: nextW, h: nextH });
  }

  async function handlePointerUp() {
    if (!dragState) return;
    dragState = null;
    notify();
    await persistLayout();
  }

  overlay.selectionFrame.addEventListener('mousedown', (event) => {
    if (!(event.target instanceof Element)) return;
    const handle = event.target.closest('[data-handle]')?.getAttribute('data-handle');
    if (handle) {
      startResizeDrag(handle, event);
      return;
    }
    if (!activeLayout) return;
    startMoveDrag(event);
  });

  document.addEventListener('mousemove', handlePointerMove, true);
  document.addEventListener('mouseup', () => {
    void handlePointerUp();
  }, true);

  return {
    setSelectedElement,
    activateSelection,
    resetSelection,
    updateLayout,
    clearTemporaryLayoutIfNeeded,
    isDragging() {
      return Boolean(dragState);
    },
    getState() {
      return {
        selectedElement,
        active: Boolean(selectedElement && activeLayout),
        persisted: persistedLayout,
        layout: activeLayout ? { ...activeLayout } : null,
      };
    },
  };
}
