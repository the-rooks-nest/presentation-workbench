async function loadManifest() {
  const response = await fetch('manifest.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Could not load manifest.json');
  }
  return response.json();
}

function renderHtmlShortcut(value) {
  return value.replace(/<b>/g, '<span class="accent">').replace(/<\/b>/g, '</span>');
}

function variableValue(slide, key) {
  return slide?.variables?.[key]?.value ?? '';
}

function interpolateMagicTokens(value, magic) {
  return String(value).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => String(magic[key] ?? ''));
}

function bindValue(element, mode, key, context) {
  if (mode === 'magic') {
    const value = context.magic[key] ?? '';
    element.textContent = String(value);
    return;
  }

  const rawValue = variableValue(context.slide, key);
  const value = interpolateMagicTokens(rawValue, context.magic);

  if (mode === 'html') {
    element.innerHTML = renderHtmlShortcut(String(value));
    return;
  }

  element.textContent = String(value);
}

function applyBindings(slide, manifest) {
  const allSlides = manifest.slides ?? [];
  const slideIndex = allSlides.findIndex((entry) => entry.id === slide.id);
  const today = new Date();
  const magic = {
    slide_id: slide.id,
    slide_number: slideIndex + 1,
    slide_count: allSlides.length,
    deck_title: manifest.name ?? '',
    deck_date: manifest.deckDate ?? today.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
  };

  document.querySelectorAll('[data-bind]').forEach((element) => {
    const binding = element.getAttribute('data-bind') ?? '';
    const [mode, key] = binding.split(':');
    if (!mode || !key) return;
    bindValue(element, mode.trim(), key.trim(), { slide, manifest, magic });
  });

  document.querySelectorAll('[data-bind-src]').forEach((element) => {
    const key = element.getAttribute('data-bind-src');
    if (!key) return;
    element.setAttribute('src', interpolateMagicTokens(variableValue(slide, key), magic));
  });

  document.querySelectorAll('[data-bind-alt]').forEach((element) => {
    const key = element.getAttribute('data-bind-alt');
    if (!key) return;
    element.setAttribute('alt', interpolateMagicTokens(variableValue(slide, key), magic));
  });
}

async function main() {
  const slideId = document.querySelector('meta[name="slide-id"]')?.getAttribute('content');
  if (!slideId) return;

  const manifest = await loadManifest();
  const slide = (manifest.slides ?? []).find((entry) => entry.id === slideId);
  if (!slide) {
    throw new Error(`Slide ${slideId} not found in manifest`);
  }

  applyBindings(slide, manifest);
}

void main();
