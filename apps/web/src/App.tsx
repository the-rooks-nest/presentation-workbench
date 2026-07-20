import { useEffect, useMemo, useRef, useState } from 'react';

type DeckManifest = {
  name: string;
  deckDate?: string;
  styles: string;
  assetsDir: string;
  slideSize: { width: number; height: number };
  slides: string[];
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
  const [renderingFormat, setRenderingFormat] = useState<'html' | 'pdf' | 'pptx' | null>(null);
  const [annotationsText, setAnnotationsText] = useState('');
  const [annotationStatus, setAnnotationStatus] = useState<string | null>(null);
  const [submittingAnnotations, setSubmittingAnnotations] = useState(false);
  const popupRef = useRef<Window | null>(null);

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
        setAnnotationStatus(`Selected ${elementId}`);
        return;
      }

      if (message.type === 'slide-element-annotated') {
        const elementId = typeof message.elementId === 'string' ? message.elementId : null;
        const note = typeof message.note === 'string' ? message.note : '';
        if (!elementId) return;
        setAnnotationsText((current) => `${current}${current ? '\n' : ''}${elementId}: ${note}`);
        setAnnotationStatus(`Received annotation for ${elementId}`);
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const slideCount = deck?.manifest.slides.length ?? 0;
  const currentSlideId = deck?.manifest.slides[selectedSlideIndex] ?? null;
  const currentSlideUrl = useMemo(() => {
    if (!deck || !currentSlideId) return null;
    return `/deck/${deck.deckId}/slides/${currentSlideId}.html`;
  }, [deck, currentSlideId]);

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

  async function submitAnnotationsToAgent() {
    if (!deck || !annotationsText.trim()) return;
    setSubmittingAnnotations(true);
    setAnnotationStatus(null);
    try {
      const response = await fetch('/api/send-annotations-to-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckId: deck.deckId, annotations: annotationsText }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send annotations to agent.');
      setAnnotationsText('');
      setAnnotationStatus(`Sent annotations to agent log: ${data.outputPath}`);
    } catch (err) {
      setAnnotationStatus(err instanceof Error ? err.message : 'Could not send annotations to agent.');
    } finally {
      setSubmittingAnnotations(false);
    }
  }

  async function renderDeck(format: 'html' | 'pdf' | 'pptx') {
    if (!deck) return;
    setRenderingFormat(format);
    setRenderStatus(null);
    setError(null);

    try {
      const response = await fetch('/api/render-deck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckId: deck.deckId, format }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Could not render ${format}.`);
      const outputFile = format === 'html' ? 'slides.html' : format === 'pdf' ? 'slides.pdf' : 'slides.pptx';
      setRenderStatus(`Rendered ${outputFile} in ${deck.deckPath}/rendered-slides`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not render ${format}.`);
    } finally {
      setRenderingFormat(null);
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
                <strong>{slideCount}</strong>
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
                  {slideCount > 0 ? `Slide ${selectedSlideIndex + 1} of ${slideCount}` : 'No slides yet'}
                </h3>
              </div>
              <div className="nav-row">
                <button onClick={() => moveSlide(-1)} disabled={slideCount === 0 || selectedSlideIndex === 0}>
                  Previous
                </button>
                <button onClick={() => moveSlide(1)} disabled={slideCount === 0 || selectedSlideIndex === slideCount - 1}>
                  Next
                </button>
                <button className="secondary" onClick={() => openSelectedSlideInPopup()} disabled={slideCount === 0}>
                  Reopen slide tab
                </button>
              </div>
            </div>
            <p className="muted inline-note">
              {slideCount > 0
                ? 'The active slide is shown in a separate browser tab, not in an iframe, so the slide keeps its own document and stylesheet context.'
                : 'This deck is scaffolded but has no slides yet. Start from planning and then add slide HTML/JSON pairs.'}
            </p>
            <div className="render-row">
              <button onClick={() => void renderDeck('html')} disabled={renderingFormat !== null}>
                {renderingFormat === 'html' ? 'Rendering HTML…' : 'Render HTML'}
              </button>
              <button onClick={() => void renderDeck('pdf')} disabled={renderingFormat !== null}>
                {renderingFormat === 'pdf' ? 'Rendering PDF…' : 'Render PDF'}
              </button>
              <button onClick={() => void renderDeck('pptx')} disabled={renderingFormat !== null}>
                {renderingFormat === 'pptx' ? 'Rendering PPTX…' : 'Render PPTX'}
              </button>
            </div>
            {renderStatus ? <div className="render-status">{renderStatus}</div> : null}
          </section>

          <section className="slide-list card">
            <div className="eyebrow">Slides</div>
            <div className="slide-buttons">
              {slideCount > 0 ? deck.manifest.slides.map((slideId, index) => (
                <button
                  key={slideId}
                  className={`slide-button ${index === selectedSlideIndex ? 'active' : ''}`}
                  onClick={() => setSelectedSlideIndex(index)}
                >
                  <span>Slide {index + 1}</span>
                  <small>{slideId}.html</small>
                </button>
              )) : <div className="muted">No slides yet.</div>}
            </div>
          </section>

          <section className="annotation-panel card">
            <div className="eyebrow">Annotations</div>
            <textarea
              className="annotation-output"
              value={annotationsText}
              onChange={(event) => setAnnotationsText(event.target.value)}
              placeholder="Annotations arrive here as: element.id: your annotation"
            />
            <div className="annotation-actions annotation-actions-right">
              <button className="secondary" onClick={() => setAnnotationsText('')} disabled={!annotationsText.trim() && !submittingAnnotations}>
                Clear
              </button>
              <button onClick={() => void submitAnnotationsToAgent()} disabled={submittingAnnotations || !annotationsText.trim()}>
                {submittingAnnotations ? 'Submitting…' : 'Submit to agent'}
              </button>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
