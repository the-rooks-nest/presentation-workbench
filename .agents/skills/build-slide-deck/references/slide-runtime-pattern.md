# Slide runtime pattern

Each slide file is a normal HTML file that also acts as a template.

## Head requirements

```html
<meta name="slide-id" content="54fd670ea4" />
<base href="../" />
<link rel="stylesheet" href="styles.css" />
```

The workbench server injects the slide runtime script when it serves the slide.

## Binding examples

```html
<div id="54fd670ea4.kicker" data-bind="text:kicker"></div>
<h1 id="54fd670ea4.title" data-bind="html:title"></h1>
<img id="54fd670ea4.image_001_src" data-bind-src="image_001_src" data-bind-alt="image_001_alt" />
<span id="54fd670ea4.a1b2c3d4">№<span id="54fd670ea4.slide_number" data-bind="magic:slide_number"></span> / <span id="54fd670ea4.slide_count" data-bind="magic:slide_count"></span></span>
```

## Element id convention

- If an element is bound to a named variable, use:
  - `<slide_id>.<variable_name>`
- If an element is bound to a magic variable, use:
  - `<slide_id>.<magic_name>`
- If a text-bearing element is not associated with a named variable, use:
  - `<slide_id>.<random_hex>`

## JavaScript runtime snippet

```js
function deckIdFromLocation() {
  return window.location.pathname.split('/')[2]
}

async function loadManifest() {
  const response = await fetch(`${window.location.origin}/api/decks/${deckIdFromLocation()}`, { cache: 'no-store' })
  const data = await response.json()
  return data.manifest
}

async function loadSlideData(slideId) {
  const response = await fetch(`slides/${slideId}.json`, { cache: 'no-store' })
  return response.json()
}

function renderHtmlShortcut(value) {
  return value.replace(/<b>/g, '<span class="accent">').replace(/<\/b>/g, '</span>')
}
```

The runtime then:

1. loads parsed `manifest.yaml` through the deck API
2. checks that the slide id is present in the manifest ordering
3. loads `slides/<id>.json`
4. computes magic variables
5. fills `data-bind`, `data-bind-src`, and `data-bind-alt`
