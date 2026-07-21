# presentation-workbench

A local slide-deck workbench for **HTML slides + JSON data**.

It is designed for a human + agent workflow:

- slides are regular files on disk
- content is data-bound from JSON into HTML
- the app opens slides in a real browser tab
- a small injected runtime adds the **inspector** for editing and annotation
- exports are generated as `slides.html`, `slides.pdf`, and `slides.pptx`

---

## 1. What the app feels like from a user perspective

There are two UI surfaces:

### A. Control panel (`apps/web`)
This is the main app window.

The user can:
- open a deck from a filesystem path
- see deck metadata and slide ordering
- choose a slide
- open that slide in a separate tab/popup
- receive annotations back from the slide tab
- trigger export/render

### B. Slide page (`/deck/:deckId/slides/:slideId.html`)
This is the actual slide document.

When a slide opens:
- it looks like a standalone slide HTML page
- the server injects the shared slide runtime into that page
- the runtime fills in bound content from the slide JSON
- clicking slide elements opens the **inspector**

The inspector currently supports:
- annotations
- editing slide-data-backed content
- editing element CSS style overrides
- undo/redo across inspector draft changes

Important UX idea:
**the slide is not rendered inside an iframe.** It runs as its own document so slide CSS and runtime behavior stay simple.

---

## 2. Mental model of the codebase

This repo is a small pnpm monorepo:

```text
apps/web            React control panel
apps/server         Fastify API + deck file serving + runtime injection + export
examples/english-is-ai-software
                    reference deck
.agents/skills      local agent workflow docs/skills
docs/               architecture notes
```

A good way to think about it is in **4 layers**:

1. **Storage layer** — deck files on disk
2. **Service/API layer** — Fastify loads, validates, updates, and renders decks
3. **Slide runtime layer** — JS injected into live slide pages
4. **Workbench UI layer** — React control panel

---

## 3. Storage layer: what lives on disk

A deck looks like this:

```text
slides-workdir/
  slide_deck_x/
    manifest.yaml
    styles.css
    assets/
    slides/
      <slide-id>.html
      <slide-id>.json
  rendered-slides/
    slides.html
    slides.pdf
    slides.pptx
    styles.css
    assets/
```

### `manifest.yaml`
This is **deck-level** data.

It stores things like:
- deck title / metadata
- ordered list of slide ids

It does **not** store per-slide variable payloads anymore.

### `slides/<id>.html`
This is the slide template.

It contains:
- the actual HTML structure of the slide
- stable DOM ids for important elements
- binding attributes like `data-bind`, `data-bind-src`, `data-bind-alt`

### `slides/<id>.json`
This is the **per-slide data/state file**.

It is the source of truth for slide-specific editable data.

Today it can contain:
- `variables` — bound content values
- `style` — persisted style overrides by element id

### `styles.css`
Shared deck stylesheet used by slide pages and exported output.

### `assets/`
Images and other deck assets.

---

## 4. Data models

## Deck manifest model
At a high level:

```yaml
name: Deck title
slides:
  - d88f278667
  - ba883703a6
```

Actual validation lives in:
- `apps/server/src/deck-core.ts`

## Per-slide JSON model
At a high level:

```json
{
  "variables": {
    "title": { "type": "html", "value": "Hello" },
    "subtitle": { "type": "text", "value": "World" },
    "photo_src": { "type": "text", "value": "assets/me.png" }
  },
  "style": {
    "d88f278667.title": {
      "font-size": "120px",
      "color": "#fff200"
    }
  }
}
```

### Variable value types
Current useful types are:
- `text`
- `html`

The runtime also supports image-related bindings via HTML attributes like:
- `data-bind-src`
- `data-bind-alt`

## Style model
`style` is a map:

```text
style[elementId][cssProperty] = cssValue
```

Important behavior:
- only **actual overrides** are saved
- default/computed CSS values are shown in the inspector for convenience
- but they are **not** written to JSON unless the user changes them
- if a user changes a value back to the original computed value, the override is removed again

That keeps slide JSON clean.

---

## 5. Binding model inside slide HTML

Slide HTML uses declarative bindings.

Examples:

```html
<h1 id="d88f278667.title" data-bind="html:title"></h1>
<p id="d88f278667.kicker" data-bind="text:kicker"></p>
<img id="d88f278667.photo" data-bind-src="speaker_photo_src" data-bind-alt="speaker_photo_alt" />
```

Meaning:
- `data-bind="text:key"` → set `textContent`
- `data-bind="html:key"` → set `innerHTML`
- `data-bind-src="key"` → set image/file `src`
- `data-bind-alt="key"` → set image `alt`

Stable element ids matter because they are used for:
- inspector targeting
- annotation targeting
- persisted style overrides

---

## 6. Runtime injection: how the slide becomes editable

This is one of the most important parts of the app.

### Base idea
Slide HTML files are stored as mostly normal standalone HTML documents.
They do **not** permanently own all editor logic.

Instead, when the server serves a slide page, it injects the shared runtime from:

```text
apps/server/runtime/
```

Main entry:
- `apps/server/runtime/slide-runtime.js`

Related modules:
- `api.js` — browser-side calls back to the server
- `bindings.js` — applies slide variable bindings into the DOM
- `overlay.js` — hover/selection UI
- `inspector.js` — popup inspector UI
- `style-editor.js` — style editing + undo/redo state

### What happens when a slide loads
1. server serves the slide HTML
2. server injects the runtime script
3. runtime loads deck manifest + current slide JSON
4. runtime applies variable bindings into the DOM
5. runtime applies persisted style overrides from slide JSON
6. runtime enables hover/selection/inspector behavior

### Why inject instead of baking it into every deck?
Because the runtime is a **workbench feature**, not deck content.

That gives us:
- one shared implementation
- easier upgrades
- no deck-specific runtime drift
- cleaner example decks

---

## 7. API/service layer

The Fastify server is the bridge between:
- disk
- browser UI
- live slide runtime
- export pipeline

Main responsibilities:
- validate and open deck paths
- assign a stable `deckId` for an absolute deck path
- serve deck files under `/deck/:deckId/...`
- inject runtime into served slide HTML
- update per-slide JSON files
- collect annotations
- render exported output

### Important routes

#### General
- `GET /api/health`
- `GET /api/defaults`
- `GET /api/browse`

#### Deck loading
- `POST /api/open-deck`
- `GET /api/decks/:deckId`

#### Slide editing
- `POST /api/update-slide-variable`
- `POST /api/update-slide-style`
- `POST /api/reset-slide-style`
- `POST /api/reset-all-slide-styles`
- `POST /api/send-annotations-to-agent`

#### Export
- `POST /api/render-deck`

#### Deck/runtime serving
- `GET /deck/:deckId/manifest.yaml`
- `GET /api/decks/:deckId` (returns parsed manifest data)
- `GET /deck/:deckId/styles.css`
- `GET /deck/:deckId/assets/:assetName`
- `GET /deck/:deckId/slides/:slideName`
- `GET /slide-runtime.js`
- `GET /deck/:deckId/slide-runtime.js` (compat alias)
- `GET /runtime/*` for shared runtime-owned assets/modules

---

## 8. Where edits are persisted

## Content edits
When the user edits slide content in the inspector:
- the DOM updates live while typing
- the actual JSON write happens when the inspector closes / selection is committed
- the server updates `slides/<id>.json`

## Style edits
When the user edits style fields:
- the element previews live immediately
- changed properties are debounced into undo history
- style overrides are persisted to the slide JSON
- only modified properties are saved

## Annotations
Annotations are sent back to the control panel and logged by the server.

---

## 9. Inspector behavior

The slide inspector is a floating popup near the click point.

It is intentionally:
- not docked
- draggable
- tied to the clicked element

It currently has three jobs:

### A. Annotation
Freeform note about the selected element.

### B. Modify content
Only shown when the selected element is backed by slide JSON variable data.

### C. Edit style
Edits a curated set of real CSS properties.

Important current behavior:
- CSS fields show current values even before they are overridden
- untouched/default values are visually dimmed
- undoing an initial override returns the property to **unmodified state**, not “default copied into JSON”
- style history commits on ~1 second inactivity rather than every keystroke

---

## 10. Render/export pipeline

When `POST /api/render-deck` runs, the server:

1. loads the manifest
2. reads each slide HTML file
3. reads each matching `slides/<id>.json`
4. resolves bindings into static HTML
5. applies saved style overrides server-side
6. removes runtime-only bits
7. writes `../rendered-slides/slides.html`
8. copies shared `styles.css` and `assets/` into sibling `../rendered-slides/`
9. screenshots slides in headless Chrome
10. assembles:
    - `../rendered-slides/slides.pdf`
    - `../rendered-slides/slides.pptx`

This means PPTX export is **screenshot-based**, not semantic PowerPoint reconstruction.

That is an intentional design choice.

---

## 11. Most important files for a new engineer

### Start here
- `README.md`
- `apps/server/src/deck-core.ts`
- `apps/server/src/index.ts`
- `apps/server/runtime/slide-runtime.js`
- `apps/server/runtime/inspector.js`
- `apps/server/runtime/style-editor.js`
- `apps/web/src/App.tsx`

### If working on deck format
- `apps/server/src/deck-core.ts`
- `examples/english-is-ai-software/`

### If working on live slide editing
- `apps/server/runtime/*`

### If working on export
- `apps/server/src/index.ts`
- `examples/rendered-slides/` after a render

---

## 12. Example deck

Reference deck:

```text
examples/english-is-ai-software
```

Use it to understand:
- manifest structure
- slide HTML patterns
- per-slide JSON variables
- stable id conventions
- export output

Rendered outputs are written to the sibling render directory, for example:

```text
examples/rendered-slides/
```

---

## 13. Run the app

From repo root:

### Production-ish mode

```bash
./scripts/start_prod.sh
```

### Development mode

```bash
./scripts/start_dev.sh
```

Compatibility alias:

```bash
./scripts/start_all.sh
```

Open:

```text
prod: http://127.0.0.1:4312/
dev:  http://127.0.0.1:4311/
```

Example deck path:

```text
/Users/johnberryman/projects/github/the-rooks-nest/presentation-workbench/examples/english-is-ai-software
```

---

## 14. Rules of thumb for modifying this repo

- **Per-slide JSON is the source of truth for slide-specific content/state**
- **Manifest is for deck-level metadata + slide ordering**
- **Slides should remain valid standalone HTML documents**
- **The runtime is server-owned and injected**
- **Stable element ids are part of the editing contract**
- **Only persist actual style overrides**
- **Exports are screenshot-based by design**

---

## 15. Notes for agent/intern workflows

Local agent skills live in:

```text
.agents/skills/
```

Most relevant one:
- `build-slide-deck`

If you are new to the repo, the easiest path is:
1. open `examples/english-is-ai-software`
2. compare one slide HTML file with its matching slide JSON
3. read `slide-runtime.js`
4. read the server routes in `apps/server/src/index.ts`
5. then read `App.tsx`

That gives you the storage model, the runtime model, and the user flow in the right order.