function deckIdFromLocation() {
  return window.location.pathname.split('/')[2] ?? '';
}

export async function loadManifest() {
  const response = await fetch(`${window.location.origin}/api/decks/${deckIdFromLocation()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load manifest.yaml');
  const data = await response.json();
  return data.manifest;
}

export async function loadSlideData(slideId) {
  const response = await fetch(`slides/${slideId}.json`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load slides/${slideId}.json`);
  return response.json();
}

export function createSlideApi({ deckId, slideId }) {
  async function postJson(path, body) {
    const response = await fetch(`${window.location.origin}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Request failed: ${path}`);
    }

    return response.json().catch(() => ({ ok: true }));
  }

  return {
    updateVariable(variableKey, value) {
      return postJson('/api/update-slide-variable', { deckId, slideId, variableKey, value });
    },
    updateLayout(elementId, layout) {
      return postJson('/api/update-slide-layout', { deckId, slideId, elementId, layout });
    },
    resetLayout(elementId) {
      return postJson('/api/reset-slide-layout', { deckId, slideId, elementId });
    },
    updateStyle(elementId, styles) {
      return postJson('/api/update-slide-style', { deckId, slideId, elementId, styles });
    },
    resetStyle(elementId) {
      return postJson('/api/reset-slide-style', { deckId, slideId, elementId });
    },
    resetAllStyles() {
      return postJson('/api/reset-all-slide-styles', { deckId, slideId });
    },
    sendAnnotation(annotations) {
      return postJson('/api/send-annotations-to-agent', { deckId, annotations });
    },
  };
}
