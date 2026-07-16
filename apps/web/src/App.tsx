import { useEffect, useMemo, useRef, useState } from 'react';

type SlideVariable = { type: 'text' | 'html'; value: string };
type SlideEntry = { id: string; title?: string; variables?: Record<string, SlideVariable> };
type DeckManifest = {
  name: string;
  deckDate?: string;
  styles: string;
  assetsDir: string;
  slideSize: { width: number; height: number };
  slides: SlideEntry[];
};

type DeckResponse = {
  deckId: string;
  deckPath: string;
  manifestPath: string;
  manifest: DeckManifest;
};

function App() {
  const [deckPathInput, setDeckPathInput] = useState('');
  const [exampleDeckPath, setExampleDeckPath] = useState('');
  const [deck, setDeck] = useState<DeckResponse | null>(null);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
  const [loadingDeck, setLoadingDeck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [renderStatus, setRenderStatus] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [annotations, setAnnotations] = useState<Record<string, string>>({});
  const [annotationStatus, setAnnotationStatus] = useState<string | null>(null);
  const popupRef = useRef<Window | null>(null);
  const annotationInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    void fetch('/api/defaults')
      .then((res) => res.json())
      .then((data: { exampleDeckPath: string }) => {
        setExampleDeckPath(data.exampleDeckPath);
        setDeckPathInput(data.exampleDeckPath);
      })
      .catch(() => setError('Could not load default paths.'));
  }, []);

  useEffect(() => {
    if (!deck) return;
    openSelectedSlideInPopup();
  }, [deck, selectedSlideIndex]);

  useEffect(() => {
    if (!deck) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      if (tagName === 'input' || tagName === 'textarea') return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setSelectedSlideIndex((current) => Math.max(0, current - 1));
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setSelectedSlideIndex((current) => Math.min((deck?.manifest.slides.length ?? 1) - 1, current + 1));
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deck]);

  useEffect(() => {
    return () => {
      popupRef.current?.close();
    };
  }, []);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const message = event.data;
      if (!message || typeof message !== 'object') return;
      if (message.type === 'slide-element-selected') {
        const elementId = typeof message.elementId === 'string' ? message.elementId : null;
        if (!elementId) return;
        setSelectedElementId(elementId);
        setDraftNote(annotations[elementId] ?? '');
        setAnnotationStatus(`Selected ${elementId}. Write your note below.`);
        window.requestAnimationFrame(() => {
          annotationInputRef.current?.focus();
          annotationInputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        });
        return;
      }

      if (message.type === 'slide-element-annotated') {
        const elementId = typeof message.elementId === 'string' ? message.elementId : null;
        const note = typeof message.note === 'string' ? message.note : '';
        if (!elementId) return;
        setSelectedElementId(elementId);
        setDraftNote(note);
        setAnnotations((current) => ({ ...current, [elementId]: note }));
        setAnnotationStatus(`Received note for ${elementId}`);
        window.requestAnimationFrame(() => {
          annotationInputRef.current?.focus();
          annotationInputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        });
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [annotations]);

  const currentSlide = deck?.manifest.slides[selectedSlideIndex] ?? null;
  const currentSlideUrl = useMemo(() => {
    if (!deck || !currentSlide) return null;
    return `/deck/${deck.deckId}/slides/${currentSlide.id}.html`;
  }, [deck, currentSlide]);

  function ensurePopupWindow() {
    if (popupRef.current && !popupRef.current.closed) return popupRef.current;

    const popup = window.open('', 'presentation-workbench-slide');
    if (!popup) {
      setPopupBlocked(true);
      return null;
    }

    popupRef.current = popup;
    setPopupBlocked(false);
    return popup;
  }

  function openSelectedSlideInPopup() {
    if (!currentSlideUrl) return;
    const popup = ensurePopupWindow();
    if (!popup) return;
    popup.location.replace(currentSlideUrl);
  }

  async function openDeck(deckPath: string) {
    const popup = ensurePopupWindow();
    setLoadingDeck(true);
    setError(null);

    try {
      const response = await fetch('/api/open-deck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckPath }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not open deck.');

      popupRef.current = popup;
      setDeck(data);
      setSelectedSlideIndex(0);
      setDeckPathInput(deckPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open deck.');
    } finally {
      setLoadingDeck(false);
    }
  }

  function saveAnnotation() {
    if (!selectedElementId) return;
    setAnnotations((current) => ({
      ...current,
      [selectedElementId]: draftNote,
    }));
    setAnnotationStatus(`Saved note for ${selectedElementId}`);
  }

  async function copyAnnotations() {
    const payload = Object.entries(annotations)
      .map(([elementId, note]) => `${elementId}\n${note}`)
      .join('\n\n');
    await navigator.clipboard.writeText(payload);
    setAnnotationStatus('Copied annotations to clipboard');
  }

  function clearAnnotations() {
    setAnnotations({});
    setDraftNote('');
    setSelectedElementId(null);
    setAnnotationStatus('Cleared annotations');
  }

  async function renderDeck() {
    if (!deck) return;
    setRendering(true);
    setRenderStatus(null);
    setError(null);

    try {
      const response = await fetch('/api/render-deck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckId: deck.deckId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not render deck.');
      setRenderStatus(`Rendered slides.html, slides.pdf, and slides.pptx in ${deck.deckPath}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not render deck.');
    } finally {
      setRendering(false);
    }
  }

  function moveSlide(delta: number) {
    if (!deck) return;
    setSelectedSlideIndex((current) => Math.max(0, Math.min(deck.manifest.slides.length - 1, current + delta)));
  }

  return (
    <div className="app-shell">
      {!deck ? (
        <>
          <header className="topbar">
            <div>
              <div className="eyebrow">Presentation Workbench</div>
            </div>
          </header>

          <section className="open-panel">
            <label className="field-label">Deck directory</label>
            <div className="path-row">
              <input value={deckPathInput} onChange={(e) => setDeckPathInput(e.target.value)} placeholder="/path/to/slide_deck" />
              <button onClick={() => void openDeck(deckPathInput)} disabled={loadingDeck || !deckPathInput.trim()}>
                {loadingDeck ? 'Opening…' : 'Open deck'}
              </button>
            </div>
            <div className="quick-actions">
              <button className="secondary" onClick={() => setDeckPathInput(exampleDeckPath)} disabled={!exampleDeckPath}>
                Use example path
              </button>
              <button className="secondary" onClick={() => void openDeck(exampleDeckPath)} disabled={!exampleDeckPath || loadingDeck}>
                Open example deck
              </button>
            </div>
            {popupBlocked ? <div className="warning-box">Your browser blocked the slide tab. Allow popups/new tabs for this app and try again.</div> : null}
            {error ? <div className="error-box">{error}</div> : null}
          </section>
        </>
      ) : (
        <main className="deck-shell">
          <section className="deck-summary card">
            <div className="eyebrow">Current deck</div>
            <h2>{deck.manifest.name}</h2>
            <div className="muted path-text">{deck.deckPath}</div>
            <div className="meta-grid">
              <div>
                <span className="meta-label">Slides</span>
                <strong>{deck.manifest.slides.length}</strong>
              </div>
              <div>
                <span className="meta-label">Slide size</span>
                <strong>
                  {deck.manifest.slideSize.width} × {deck.manifest.slideSize.height}
                </strong>
              </div>
            </div>
          </section>

          <section className="controls card">
            <div className="controls-header">
              <div>
                <div className="eyebrow">Slide controls</div>
                <h3>
                  Slide {selectedSlideIndex + 1} of {deck.manifest.slides.length}
                </h3>
              </div>
              <div className="nav-row">
                <button onClick={() => moveSlide(-1)} disabled={selectedSlideIndex === 0}>
                  Previous
                </button>
                <button onClick={() => moveSlide(1)} disabled={selectedSlideIndex === deck.manifest.slides.length - 1}>
                  Next
                </button>
                <button className="secondary" onClick={() => openSelectedSlideInPopup()}>
                  Reopen slide tab
                </button>
              </div>
            </div>
            <p className="muted inline-note">
              The active slide is shown in a separate browser tab, not in an iframe, so the slide keeps its own document and stylesheet context.
            </p>
            <div className="render-row">
              <button onClick={() => void renderDeck()} disabled={rendering}>
                {rendering ? 'Rendering…' : 'Render'}
              </button>
            </div>
            {renderStatus ? <div className="render-status">{renderStatus}</div> : null}
          </section>

          <section className="slide-list card">
            <div className="eyebrow">Slides</div>
            <div className="slide-buttons">
              {deck.manifest.slides.map((slide, index) => (
                <button
                  key={slide.id}
                  className={`slide-button ${index === selectedSlideIndex ? 'active' : ''}`}
                  onClick={() => setSelectedSlideIndex(index)}
                >
                  <span>Slide {index + 1}</span>
                  <small>{slide.id}.html</small>
                </button>
              ))}
            </div>
          </section>

          <section className="annotation-panel card">
            <div className="eyebrow">Annotations</div>
            <div className="annotation-meta">
              <span className="meta-label">Selected element</span>
              <code>{selectedElementId ?? 'None selected yet'}</code>
            </div>
            <p className="muted inline-note">
              Hover any selectable object in the slide tab to see a framed highlight and its ID. Click it to send that ID back here.
            </p>
            <textarea
              ref={annotationInputRef}
              className="annotation-input"
              value={draftNote}
              onChange={(event) => setDraftNote(event.target.value)}
              placeholder="Click an element in the slide tab, then write a note here."
            />
            <div className="annotation-actions">
              <button onClick={saveAnnotation} disabled={!selectedElementId}>
                Save
              </button>
              <button className="secondary" onClick={() => void copyAnnotations()} disabled={Object.keys(annotations).length === 0}>
                Copy
              </button>
              <button className="secondary" onClick={clearAnnotations} disabled={Object.keys(annotations).length === 0 && !selectedElementId && !draftNote}>
                Clear
              </button>
            </div>
            <textarea
              className="annotation-output"
              readOnly
              value={Object.entries(annotations)
                .map(([elementId, note]) => `${elementId}\n${note}`)
                .join('\n\n')}
              placeholder="Saved annotations will appear here."
            />
            {annotationStatus ? <div className="render-status">{annotationStatus}</div> : null}
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
