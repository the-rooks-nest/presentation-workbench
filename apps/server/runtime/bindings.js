export function renderHtmlShortcut(value) {
  return value.replace(/<b>/g, '<span class="accent">').replace(/<\/b>/g, '</span>');
}

export function interpolateMagicTokens(value, magic) {
  return String(value).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => String(magic[key] ?? ''));
}

function variableValue(slide, key) {
  return slide?.variables?.[key]?.value ?? '';
}

function bindValue(element, mode, key, context) {
  if (mode === 'magic') {
    element.textContent = String(context.magic[key] ?? '');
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

export function applyBindings(slide, manifest) {
  const allSlides = manifest.slides ?? [];
  const slideIndex = allSlides.findIndex((entry) => entry === slide.id);
  const today = new Date();
  const magic = {
    slide_id: slide.id,
    slide_number: slideIndex + 1,
    slide_count: allSlides.length,
    deck_title: manifest.name ?? '',
    deck_date: manifest.deckDate ?? today.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
    ...(manifest.globals ?? {}),
  };

  document.querySelectorAll('[data-bind]').forEach((element) => {
    const binding = element.getAttribute('data-bind') ?? '';
    const [mode, key] = binding.split(':');
    if (!mode || !key) return;
    element.setAttribute('data-variable-key', key.trim());
    element.setAttribute('data-variable-mode', mode.trim());
    bindValue(element, mode.trim(), key.trim(), { slide, manifest, magic });
  });

  document.querySelectorAll('[data-bind-src]').forEach((element) => {
    const key = element.getAttribute('data-bind-src');
    if (!key) return;
    element.setAttribute('data-variable-key', key);
    element.setAttribute('data-variable-mode', 'image-src');
    element.setAttribute('src', interpolateMagicTokens(variableValue(slide, key), magic));
  });

  document.querySelectorAll('[data-bind-alt]').forEach((element) => {
    const key = element.getAttribute('data-bind-alt');
    if (!key) return;
    element.setAttribute('data-alt-variable-key', key);
    element.setAttribute('alt', interpolateMagicTokens(variableValue(slide, key), magic));
  });

  return magic;
}
