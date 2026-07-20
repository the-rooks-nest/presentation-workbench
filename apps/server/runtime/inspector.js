function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createInspector({ onAnnotationFocus, onAnnotationChange, onContentFocus, onContentChange, onResetStyle, onStyleInputFocus, onStyleInputChange, onStyleInputCommit, onStyleWheel, onUndo, onRedo, onToggleAspectLock, onSubmit, onHide }) {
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
    #pw-click-menu .pw-tips { display:flex; flex-direction:column; gap:2px; color: rgba(255,255,255,0.65); font-size:11px; line-height:1.2; }
    #pw-click-menu .pw-style-editor { display:block; margin-top:10px; max-height:min(45vh, 420px); overflow:auto; padding-right:4px; }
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
      <div class="pw-tips">
        <div>⌘/Ctrl-Z undo</div>
        <div>scroll = adjust</div>
      </div>
      <div class="pw-actions-right">
        <button data-action="undo">Undo</button>
        <button data-action="redo">Redo</button>
        <button data-action="reset-style">Reset Style</button>
      </div>
    </div>
    <div class="pw-style-editor"></div>
  `;
  document.body.appendChild(clickMenu);

  const title = clickMenu.querySelector('.pw-title');
  const annotationInput = clickMenu.querySelector('[data-role="annotation"]');
  const contentEditor = clickMenu.querySelector('.pw-content-editor');
  const contentInput = clickMenu.querySelector('[data-role="content"]');
  const resetStyleButton = clickMenu.querySelector('[data-action="reset-style"]');
  const undoButton = clickMenu.querySelector('[data-action="undo"]');
  const redoButton = clickMenu.querySelector('[data-action="redo"]');
  const styleEditor = clickMenu.querySelector('.pw-style-editor');
  let styleInputs = {};
  let renderedStyleSignature = '';
  let dragState = null;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function clampPosition() {
    const left = parseFloat(clickMenu.style.left || '12');
    const top = parseFloat(clickMenu.style.top || '12');
    clickMenu.style.left = `${clamp(left, 12, window.innerWidth - clickMenu.offsetWidth - 12)}px`;
    clickMenu.style.top = `${clamp(top, 12, window.innerHeight - clickMenu.offsetHeight - 12)}px`;
  }

  function overlapArea(a, b) {
    const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return width * height;
  }

  function choosePosition(x, y, targetRect = null) {
    const menuWidth = clickMenu.offsetWidth;
    const menuHeight = clickMenu.offsetHeight;
    const minLeft = 12;
    const minTop = 12;
    const maxLeft = Math.max(minLeft, window.innerWidth - menuWidth - 12);
    const maxTop = Math.max(minTop, window.innerHeight - menuHeight - 12);

    if (!targetRect) {
      return {
        left: clamp(x, minLeft, maxLeft),
        top: clamp(y, minTop, maxTop),
      };
    }

    const margin = 16;
    const targetCenterX = (targetRect.left + targetRect.right) / 2;
    const targetCenterY = (targetRect.top + targetRect.bottom) / 2;
    const horizontalPreference = x >= targetCenterX ? 'right' : 'left';
    const verticalPreference = y >= targetCenterY ? 'bottom' : 'top';

    const candidates = [
      {
        side: 'right',
        left: clamp(targetRect.right + margin, minLeft, maxLeft),
        top: clamp(y - menuHeight / 2, minTop, maxTop),
      },
      {
        side: 'left',
        left: clamp(targetRect.left - menuWidth - margin, minLeft, maxLeft),
        top: clamp(y - menuHeight / 2, minTop, maxTop),
      },
      {
        side: 'bottom',
        left: clamp(x - menuWidth / 2, minLeft, maxLeft),
        top: clamp(targetRect.bottom + margin, minTop, maxTop),
      },
      {
        side: 'top',
        left: clamp(x - menuWidth / 2, minLeft, maxLeft),
        top: clamp(targetRect.top - menuHeight - margin, minTop, maxTop),
      },
    ].map((candidate) => {
      const rect = {
        left: candidate.left,
        top: candidate.top,
        right: candidate.left + menuWidth,
        bottom: candidate.top + menuHeight,
      };
      const overlap = overlapArea(rect, targetRect);
      const distance = Math.hypot(candidate.left - x, candidate.top - y);
      const preferred = candidate.side === horizontalPreference || candidate.side === verticalPreference;
      return {
        ...candidate,
        score: overlap * 1000 + distance + (preferred ? 0 : 80),
      };
    });

    candidates.sort((a, b) => a.score - b.score);
    return candidates[0];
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

  function submitAndHideFromField(event) {
    console.debug('[pw inspector] submitAndHideFromField', {
      key: event.key,
      keyCode: event.keyCode,
      targetRole: event.target?.getAttribute?.('data-role') ?? null,
    });
    event.preventDefault();
    event.stopPropagation();
    onSubmit();
  }

  annotationInput.addEventListener('focus', () => onAnnotationFocus());
  annotationInput.addEventListener('input', () => onAnnotationChange(annotationInput.value));
  annotationInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    submitAndHideFromField(event);
  });

  contentInput.addEventListener('focus', () => onContentFocus());
  contentInput.addEventListener('input', () => onContentChange(contentInput.value));
  contentInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    submitAndHideFromField(event);
  });

  function handleUndoRedoKey(event) {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return false;
    event.preventDefault();
    event.stopPropagation();
    if (event.shiftKey) onRedo(); else onUndo();
    return true;
  }

  clickMenu.addEventListener('keydown', (event) => {
    const target = event.target;
    const isInspectorTextField = target === annotationInput || target === contentInput;
    const isSubmitKey = event.key === 'Enter' || event.key === 'Escape' || event.keyCode === 13 || event.keyCode === 27;
    if (isInspectorTextField && isSubmitKey) {
      console.debug('[pw inspector] clickMenu keydown submit', {
        key: event.key,
        keyCode: event.keyCode,
        targetRole: target?.getAttribute?.('data-role') ?? null,
      });
      event.preventDefault();
      event.stopPropagation();
      onSubmit();
      return;
    }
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
    if (action === 'reset-style') onResetStyle();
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
          onSubmit();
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
    showAt(x, y, targetRect = null) {
      clickMenu.style.display = 'block';
      const position = choosePosition(x, y, targetRect);
      clickMenu.style.left = `${position.left}px`;
      clickMenu.style.top = `${position.top}px`;
      clampPosition();
    },
    hide() {
      clickMenu.style.display = 'none';
    },
    focusAnnotation() {
      window.setTimeout(() => annotationInput.focus(), 0);
    },
    update({ elementId, contentEditable, contentValue, annotationValue, styleActive, styleDescriptors, styleValues, baselineStyleValues, preserveAspectRatio, canUndo, canRedo, hasCustomizations }) {
      title.textContent = elementId ?? '';
      contentEditor.style.display = contentEditable ? 'block' : 'none';
      contentInput.disabled = !contentEditable;
      contentInput.value = contentEditable ? contentValue : '';
      annotationInput.value = annotationValue ?? '';
      resetStyleButton.disabled = !hasCustomizations;
      undoButton.disabled = !canUndo;
      redoButton.disabled = !canRedo;
      styleEditor.style.display = 'block';

      if (!styleDescriptors.length) {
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

        styleEditor.innerHTML = `${widthHeightHtml}${remaining.map((entry) => {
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
