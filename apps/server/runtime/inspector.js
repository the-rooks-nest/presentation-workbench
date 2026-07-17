function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createInspector({ onAnnotationFocus, onAnnotationChange, onContentFocus, onContentChange, onToggleStyle, onStyleInputFocus, onStyleInputChange, onStyleInputCommit, onStyleWheel, onUndo, onRedo, onToggleAspectLock, onHide }) {
  const style = document.createElement('style');
  style.textContent = `
    #pw-click-menu {
      position: fixed;
      z-index: 2147483647;
      display: none;
      width: 400px;
      padding: 10px;
      border-radius: 12px;
      color: white;
      background: rgba(3, 7, 18, 0.98);
      border: 1px solid rgba(255,255,255,0.12);
      box-shadow: 0 10px 30px rgba(0,0,0,0.35);
      font: 12px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
      user-select: none;
    }
    #pw-click-menu .pw-title { color: #8bd6ff; margin-bottom: 8px; overflow-wrap: anywhere; cursor: grab; }
    #pw-click-menu label { display: block; margin-top: 8px; margin-bottom: 4px; color: rgba(255,255,255,0.8); }
    #pw-click-menu input,
    #pw-click-menu textarea,
    #pw-click-menu select {
      width: 100%; border-radius: 8px; border: 1px solid rgba(255,255,255,0.16);
      background: rgba(255,255,255,0.04); color: white; padding: 8px; font: inherit; box-sizing: border-box; user-select: text;
    }
    #pw-click-menu option { color: black; }
    #pw-click-menu textarea { min-height: 90px; resize: vertical; }
    #pw-click-menu button {
      background: #70d8ff; color: #04111d; border: 0; cursor: pointer; padding: 8px 12px; border-radius: 8px; font: inherit; font-weight: 700;
      box-shadow: 0 6px 18px rgba(0,0,0,0.28);
    }
    #pw-click-menu .pw-actions { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; }
    #pw-click-menu .pw-actions-right { display:flex; align-items:center; gap:8px; margin-left:auto; }
    #pw-click-menu .pw-style-editor { display:none; margin-top:10px; max-height:min(45vh, 420px); overflow:auto; padding-right:4px; }
    #pw-click-menu .pw-style-row { display:grid; grid-template-columns: 1fr 1.25fr; gap:8px; align-items:center; margin-bottom:8px; }
    #pw-click-menu .pw-style-row label { margin:0; word-break:break-word; }
    #pw-click-menu .pw-style-row input,
    #pw-click-menu .pw-style-row select { margin:0; }
    #pw-click-menu .pw-wh-grid { display:grid; grid-template-columns: 1fr 1fr auto; gap:8px; align-items:end; margin-bottom:8px; }
    #pw-click-menu .pw-wh-grid label { margin:0; }
    #pw-click-menu .pw-lock-wrap { display:flex; align-items:center; justify-content:center; padding-bottom:2px; }
    #pw-click-menu .pw-lock-btn { min-width:44px; }
    #pw-click-menu .pw-style-meta { color: rgba(255,255,255,0.65); font-size:11px; margin-top:4px; }
  `;
  document.head.appendChild(style);

  const clickMenu = document.createElement('div');
  clickMenu.id = 'pw-click-menu';
  clickMenu.innerHTML = `
    <div class="pw-title"></div>
    <label>Add annotation</label>
    <input data-role="annotation" type="text" placeholder="Press Return to send annotation" />
    <div class="pw-content-editor">
      <label>Modify content</label>
      <textarea data-role="content" placeholder="Slide-data-backed content appears here"></textarea>
    </div>
    <div class="pw-actions">
      <div class="pw-actions-right">
        <button data-action="undo">Undo</button>
        <button data-action="redo">Redo</button>
        <button data-action="style-toggle">Edit Style</button>
      </div>
    </div>
    <div class="pw-style-editor"></div>
  `;
  document.body.appendChild(clickMenu);

  const title = clickMenu.querySelector('.pw-title');
  const annotationInput = clickMenu.querySelector('[data-role="annotation"]');
  const contentEditor = clickMenu.querySelector('.pw-content-editor');
  const contentInput = clickMenu.querySelector('[data-role="content"]');
  const styleToggleButton = clickMenu.querySelector('[data-action="style-toggle"]');
  const undoButton = clickMenu.querySelector('[data-action="undo"]');
  const redoButton = clickMenu.querySelector('[data-action="redo"]');
  const styleEditor = clickMenu.querySelector('.pw-style-editor');
  let styleInputs = {};
  let renderedStyleSignature = '';
  let dragState = null;

  function clampPosition() {
    const left = parseFloat(clickMenu.style.left || '12');
    const top = parseFloat(clickMenu.style.top || '12');
    clickMenu.style.left = `${Math.max(12, Math.min(window.innerWidth - clickMenu.offsetWidth - 12, left))}px`;
    clickMenu.style.top = `${Math.max(12, Math.min(window.innerHeight - clickMenu.offsetHeight - 12, top))}px`;
  }

  function isInteractiveTarget(target) {
    return Boolean(target.closest('input, textarea, select, button, label'));
  }

  clickMenu.addEventListener('mousedown', (event) => {
    if (isInteractiveTarget(event.target)) return;
    const rect = clickMenu.getBoundingClientRect();
    dragState = { offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
    title.style.cursor = 'grabbing';
    event.preventDefault();
  });

  document.addEventListener('mousemove', (event) => {
    if (!dragState) return;
    clickMenu.style.left = `${event.clientX - dragState.offsetX}px`;
    clickMenu.style.top = `${event.clientY - dragState.offsetY}px`;
    clampPosition();
  }, true);

  document.addEventListener('mouseup', () => {
    dragState = null;
    title.style.cursor = 'grab';
  }, true);

  window.addEventListener('resize', clampPosition);

  annotationInput.addEventListener('focus', () => onAnnotationFocus());
  annotationInput.addEventListener('input', () => onAnnotationChange(annotationInput.value));

  contentInput.addEventListener('focus', () => onContentFocus());
  contentInput.addEventListener('input', () => onContentChange(contentInput.value));
  contentInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onHide();
      return;
    }
  });

  function handleUndoRedoKey(event) {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return false;
    event.preventDefault();
    event.stopPropagation();
    if (event.shiftKey) onRedo(); else onUndo();
    return true;
  }

  clickMenu.addEventListener('keydown', (event) => {
    handleUndoRedoKey(event);
  }, true);

  document.addEventListener('keydown', (event) => {
    if (clickMenu.style.display !== 'block') return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || !clickMenu.contains(target)) return;
    handleUndoRedoKey(event);
  }, true);

  function commitActiveStyleFieldIfNeeded() {
    const active = document.activeElement;
    if (!(active instanceof Element)) return;
    if (!styleEditor.contains(active)) return;
    const property = active.getAttribute('data-style-property');
    if (!property) return;
    const value = 'value' in active ? active.value : '';
    onStyleInputCommit(property, value);
  }

  clickMenu.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    commitActiveStyleFieldIfNeeded();
    const action = button.getAttribute('data-action');
    if (action === 'style-toggle') onToggleStyle();
    if (action === 'undo') onUndo();
    if (action === 'redo') onRedo();
    if (action === 'aspect-lock') onToggleAspectLock();
  }, true);

  function wireStyleInputs() {
    for (const [property, input] of Object.entries(styleInputs)) {
      const handler = () => onStyleInputChange(property, input.value);
      input.addEventListener('focus', () => onStyleInputFocus(property, input.value));
      input.addEventListener('input', handler);
      input.addEventListener('change', () => {
        onStyleInputChange(property, input.value);
        onStyleInputCommit(property, input.value);
      });
      input.addEventListener('blur', () => onStyleInputCommit(property, input.value));
      input.addEventListener('wheel', (event) => onStyleWheel(event, property, input), { passive: false });
      input.addEventListener('keydown', (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
          event.preventDefault();
          if (event.shiftKey) onRedo(); else onUndo();
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          onHide();
          return;
        }
        if (event.key !== 'Enter') return;
        event.preventDefault();
        onStyleInputChange(property, input.value);
        onStyleInputCommit(property, input.value);
      });
    }
  }

  return {
    clickMenu,
    annotationInput,
    contentInput,
    showAt(x, y) {
      clickMenu.style.display = 'block';
      clickMenu.style.left = `${x}px`;
      clickMenu.style.top = `${y}px`;
      clampPosition();
    },
    hide() {
      clickMenu.style.display = 'none';
    },
    focusAnnotation() {
      window.setTimeout(() => annotationInput.focus(), 0);
    },
    update({ elementId, contentEditable, contentValue, annotationValue, styleActive, styleDescriptors, styleValues, baselineStyleValues, preserveAspectRatio, canUndo, canRedo }) {
      title.textContent = elementId ?? '';
      contentEditor.style.display = contentEditable ? 'block' : 'none';
      contentInput.disabled = !contentEditable;
      contentInput.value = contentEditable ? contentValue : '';
      annotationInput.value = annotationValue ?? '';
      styleToggleButton.textContent = styleActive ? 'Reset Style' : 'Edit Style';
      undoButton.disabled = !canUndo;
      redoButton.disabled = !canRedo;
      styleEditor.style.display = styleActive ? 'block' : 'none';

      if (!styleActive) {
        styleEditor.innerHTML = '';
        styleInputs = {};
        renderedStyleSignature = '';
        return;
      }

      const hasWidth = styleDescriptors.some((entry) => entry.property === 'width');
      const hasHeight = styleDescriptors.some((entry) => entry.property === 'height');
      const remaining = styleDescriptors.filter((entry) => !['width', 'height'].includes(entry.property));
      const signature = JSON.stringify({
        descriptors: styleDescriptors.map((entry) => ({ property: entry.property, control: entry.control, options: entry.options ?? [] })),
        preserveAspectRatio,
      });

      if (renderedStyleSignature !== signature) {
        const widthValue = escapeHtml(styleValues.width ?? baselineStyleValues.width ?? '');
        const heightValue = escapeHtml(styleValues.height ?? baselineStyleValues.height ?? '');

        const widthHeightHtml = hasWidth || hasHeight ? `
          <div class="pw-wh-grid">
            ${hasWidth ? `<label for="pw-style-width">width<input id="pw-style-width" data-style-property="width" type="text" value="${widthValue}" /></label>` : '<div></div>'}
            ${hasHeight ? `<label for="pw-style-height">height<input id="pw-style-height" data-style-property="height" type="text" value="${heightValue}" /></label>` : '<div></div>'}
            ${(hasWidth && hasHeight) ? `<div class="pw-lock-wrap"><button class="pw-lock-btn" data-action="aspect-lock" title="Preserve aspect ratio">${preserveAspectRatio ? '🔒' : '🔓'}</button></div>` : '<div></div>'}
          </div>
          ${(hasWidth && hasHeight) ? `<div class="pw-style-meta">Preserve aspect ratio while editing width/height</div>` : ''}
        ` : '';

        styleEditor.innerHTML = `<div class="pw-style-meta">Tip: use Cmd-Z to undo.</div>${widthHeightHtml}${remaining.map((entry) => {
          const value = escapeHtml(styleValues[entry.property] ?? baselineStyleValues[entry.property] ?? '');
          const control = entry.control === 'select'
            ? `<select id="pw-style-${entry.property}" data-style-property="${entry.property}">${entry.options.map((option) => `<option value="${escapeHtml(option)}" ${option === styleValues[entry.property] ? 'selected' : ''}>${escapeHtml(option)}</option>`).join('')}</select>`
            : `<input id="pw-style-${entry.property}" data-style-property="${entry.property}" type="text" value="${value}" />`;
          return `<div class="pw-style-row"><label for="pw-style-${entry.property}">${entry.property}</label>${control}</div>`;
        }).join('')}`;

        styleInputs = Object.fromEntries(
          Array.from(styleEditor.querySelectorAll('[data-style-property]')).map((input) => [input.getAttribute('data-style-property'), input]),
        );
        wireStyleInputs();
        renderedStyleSignature = signature;
        window.setTimeout(clampPosition, 0);
      }

      for (const [property, input] of Object.entries(styleInputs)) {
        const nextValue = String(styleValues[property] ?? baselineStyleValues[property] ?? '');
        if (document.activeElement !== input && input.value !== nextValue) {
          input.value = nextValue;
        }
        input.style.opacity = property in styleValues ? '1' : '0.55';
      }

      const aspectButton = styleEditor.querySelector('[data-action="aspect-lock"]');
      if (aspectButton) {
        aspectButton.textContent = preserveAspectRatio ? '🔒' : '🔓';
      }
    },
    setDraftValues({ contentValue, annotationValue }) {
      if (document.activeElement !== contentInput) {
        contentInput.value = contentValue ?? '';
      }
      if (document.activeElement !== annotationInput) {
        annotationInput.value = annotationValue ?? '';
      }
    },
  };
}
