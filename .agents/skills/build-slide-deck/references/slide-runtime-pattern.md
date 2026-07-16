# Slide runtime pattern

Each slide file is a normal HTML file that also acts as a template.

## Head requirements

```html
<meta name="slide-id" content="54fd670ea4" />
<base href="../" />
<link rel="stylesheet" href="styles.css" />
<script src="slide-runtime.js" defer></script>
```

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
async function loadManifest() {
  const response = await fetch('manifest.json', { cache: 'no-store' })
  return response.json()
}

function renderHtmlShortcut(value) {
  return value.replace(/<b>/g, '<span class="accent">').replace(/<\/b>/g, '</span>')
}
```

The runtime then:

1. loads `manifest.json`
2. finds the slide by `slide-id`
3. computes magic variables
4. fills `data-bind`, `data-bind-src`, and `data-bind-alt`
