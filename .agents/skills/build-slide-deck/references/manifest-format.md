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
  "slides": ["54fd670ea4", "e12ab4490c"]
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
  "id": "54fd670ea4",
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

## Rules

- Slide IDs are exactly **10 lowercase hex characters**.
- There is no `file` key. The slide file paths are always:
  - `slides/<id>.html`
  - `slides/<id>.json`
- Every visible text fragment should correspond to per-slide JSON data.
- Every image location should correspond to per-slide JSON data.
- Rich text may use `type: html`.
- Inline `<b>...</b>` is treated as a semantic shortcut for accent styling in the runtime.
