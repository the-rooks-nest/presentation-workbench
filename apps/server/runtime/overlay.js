export function createOverlay() {
  const style = document.createElement('style');
  style.textContent = `
    #pw-hover-frame,
    #pw-selection-frame {
      position: fixed;
      box-sizing: border-box;
      border-radius: 8px;
      pointer-events: none;
    }
    #pw-hover-frame {
      border: 2px solid #5ac8fa;
      z-index: 2147483645;
      display: none;
      transition: all 0.08s ease;
      background: rgba(90, 200, 250, 0.10);
      box-shadow: 0 0 24px rgba(90, 200, 250, 0.25);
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
      transition: all 0.08s ease;
    }
    #pw-selection-frame {
      border: 2px solid #70d8ff;
      background: rgba(112, 216, 255, 0.08);
      box-shadow: 0 0 0 1px rgba(112, 216, 255, 0.30), 0 0 30px rgba(112, 216, 255, 0.16);
      z-index: 2147483646;
      display: none;
    }
    #pw-reset-style-button {
      position: fixed;
      top: 16px;
      left: 16px;
      z-index: 2147483647;
      display: none;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(3, 7, 18, 0.72);
      color: rgba(255,255,255,0.9);
      font: 12px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
      cursor: pointer;
      box-shadow: 0 10px 24px rgba(0,0,0,0.28);
      backdrop-filter: blur(6px);
    }
  `;
  document.head.appendChild(style);

  const hoverFrame = document.createElement('div');
  hoverFrame.id = 'pw-hover-frame';
  document.body.appendChild(hoverFrame);

  const hoverLabel = document.createElement('div');
  hoverLabel.id = 'pw-hover-label';
  document.body.appendChild(hoverLabel);

  const selectionFrame = document.createElement('div');
  selectionFrame.id = 'pw-selection-frame';
  document.body.appendChild(selectionFrame);

  const resetStyleButton = document.createElement('button');
  resetStyleButton.id = 'pw-reset-style-button';
  resetStyleButton.textContent = 'Reset Card Style';
  document.body.appendChild(resetStyleButton);

  function setFrameBox(frame, rect) {
    frame.style.display = 'block';
    frame.style.left = `${rect.left}px`;
    frame.style.top = `${rect.top}px`;
    frame.style.width = `${rect.width}px`;
    frame.style.height = `${rect.height}px`;
  }

  return {
    selectionFrame,
    resetStyleButton,
    showHoverForElement(element, clientX, clientY) {
      const rect = element.getBoundingClientRect();
      setFrameBox(hoverFrame, rect);
      hoverLabel.textContent = element.getAttribute('id') ?? '';
      hoverLabel.style.display = 'block';
      hoverLabel.style.left = `${Math.min(clientX + 16, window.innerWidth - 440)}px`;
      hoverLabel.style.top = `${Math.min(clientY + 16, window.innerHeight - 60)}px`;
    },
    hideHover() {
      hoverFrame.style.display = 'none';
      hoverLabel.style.display = 'none';
    },
    showSelectionForElement(element) {
      setFrameBox(selectionFrame, element.getBoundingClientRect());
    },
    hideSelection() {
      selectionFrame.style.display = 'none';
    },
    showResetStyleButton() {
      resetStyleButton.style.display = 'block';
    },
    hideResetStyleButton() {
      resetStyleButton.style.display = 'none';
    },
  };
}
