# Manifest format

Decks use `manifest.json` for deck-level metadata and slide ordering, plus one `slides/<id>.json` file per slide for slide-specific content.

## Deck-level shape

```json
{
  "name": "Deck title",
  "deckDate": "July 15",
  "slideSize": { "width": 1920, "height": 1080 },
  "styles": "styles.css",
  "assetsDir": "assets",
  "slides": ["build-your-own-agent", "introducing-agent-skills"]
}
```

A newly scaffolded deck may also start with no slides yet:

```json
{
  "name": "New deck",
  "deckDate": "July 23",
  "slideSize": { "width": 1920, "height": 1080 },
  "styles": "styles.css",
  "assetsDir": "assets",
  "slides": []
}
```

## Per-slide JSON shape (`slides/<id>.json`)

```json
{
  "id": "english-is-the-language-of-ai-software",
  "speaker_notes": "- say the main point\n- mention the edge case\n- remind them where the demo is going next",
  "variables": {
    "title": {
      "type": "html",
      "value": "English is the <b>language</b> of AI software."
    },
    "speaker_name": {
      "type": "text",
      "value": "John Berryman"
    },
    "image_001_src": {
      "type": "text",
      "value": "assets/john_berryman_face.jpg"
    },
    "image_001_alt": {
      "type": "text",
      "value": "John Berryman"
    }
  }
}
```

## Slide HTML shape (`slides/<id>.html`)

Each slide HTML file should be a valid standalone HTML document.

Expected structure:
- `<meta name="slide-id" content="<id>">`
- `<base href="../">`
- `<link href="styles.css" rel="stylesheet">`
- `<script defer src="slide-runtime.js"></script>`
- a top-level `<section class="slide ..." data-slide-id="<id>">`

Important conventions:
- the `<id>` in the HTML should match the file name and the JSON `id`
- use a human-readable kebab-case mnemonic for `<id>`, usually derived from the slide title
- important text/image elements should have stable DOM ids
- text should usually be bound with `data-bind`
- image URLs and alt text should usually be bound with `data-bind-src` and `data-bind-alt`
- fit-to-screen behavior should come from the shared runtime, not from per-slide custom scaling logic

## Rules

- Slide IDs should be **human-readable kebab-case mnemonics**.
- Prefer short, memorable ids derived from the slide title.
- There is no `file` key. The slide file paths are always:
  - `slides/<id>.html`
  - `slides/<id>.json`
- Every slide HTML file should have a corresponding slide JSON file, and vice versa.
- Every visible text fragment should correspond to per-slide JSON data.
- Every image location should correspond to per-slide JSON data.
- `speaker_notes` is optional and, when present, should be a string (typically a bulleted list written by the speaker).
- Rich text may use `type: html`.
- Inline `<b>...</b>` is treated as a semantic shortcut for accent styling in the runtime.
