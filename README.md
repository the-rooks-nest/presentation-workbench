# presentation-workbench

Agent-oriented slide deck workbench for a **manifest-driven HTML deck format**.

It does three main things:

1. **Loads a local deck directory** from disk
2. **Opens individual slides in their own browser tab** with a small runtime/inspector
3. **Exports the deck** to `slides.html`, `slides.pdf`, and `slides.pptx`

The repo is a small pnpm monorepo with a React frontend, a Fastify backend, and a shared deck schema package.

## What this repo is for

This is not a generic PowerPoint editor.

It is a workbench for an agent-friendly slide format where:

- a deck has one `manifest.json`
- each slide is its own HTML file plus its own JSON data file
- deck-level metadata and slide ordering live in the manifest
- slide-specific content lives in `slides/<id>.json`
- slide HTML binds to that content with `data-bind`, `data-bind-src`, and `data-bind-alt`
- a lightweight runtime fills in variables and enables annotation/edit interactions

The working assumption is: **agents should be able to read, edit, and generate decks as files**.

## Current architecture

```text
apps/web            React control panel
apps/server         Fastify API + deck file server + export pipeline
packages/deck-core  shared manifest schema / loaders / path safety helpers
examples/slide_deck_1
                    canonical example deck
.agents/skills      local agent skills for deck creation workflows
docs/               architecture notes
```

## Technology choices

### Workspace / language

- **pnpm workspace**
- **TypeScript** everywhere in app code
- **Node.js 24+**

### Frontend (`apps/web`)

- **React 19**
- **Vite**
- local component state only; no router/state library yet
- custom CSS for the app shell

### Backend (`apps/server`)

- **Fastify 5**
- **Zod** for request validation
- **@fastify/static** for built frontend assets
- **Cheerio** for server-side HTML manipulation during full-deck render
- **puppeteer-core** for slide screenshots
- **pdf-lib** for PDF assembly
- **pptxgenjs** for PowerPoint export

### Shared package (`packages/deck-core`)

- **Zod** schema for the deck manifest
- helpers for:
  - reading and validating `manifest.json`
  - checking whether a directory is a deck
  - safely resolving files inside a deck directory

### Slide runtime / slide authoring model

Slides themselves currently use:

- plain HTML files
- shared `styles.css`
- **Tailwind via CDN inside slide documents**
- a small runtime script injected by the server when a slide is opened

## Layered structure

### 1. Deck format layer
Defined by `packages/deck-core` and the example deck shape.

Core contract:

```text
slide_deck_x/
  manifest.json
  styles.css
  assets/
  slides/
    <10-hex-id>.html
    <10-hex-id>.json
```

The manifest contains deck metadata plus an ordered array of 10-hex slide ids.

Each `slides/<id>.json` file contains that slide's optional `variables` map with values of type:

- `text`
- `html`

### 2. Runtime slide layer
Each slide is independently renderable HTML.

A slide typically contains:

- `<meta name="slide-id" ...>`
- `<base href="../">`
- `styles.css`
- server-injected slide runtime
- elements with stable ids like `d88f278667.title`
- bindings like:
  - `data-bind="text:kicker"`
  - `data-bind="html:title"`
  - `data-bind-src="speaker_photo_src"`
  - `data-bind-alt="speaker_photo_alt"`

The runtime:

- loads `manifest.json`
- verifies that the current slide id is in the manifest ordering
- loads `slides/<id>.json`
- interpolates variables into the DOM
- supports magic values like slide number / slide count / deck title / deck date
- installs an inspector overlay for selection, annotations, and slide-data-backed edits

### 3. Workbench app layer
The React app is a control surface.

It:

- asks the server for defaults
- opens a deck by filesystem path
- shows slide list + slide metadata
- navigates selected slides
- opens the active slide in a **separate popup/tab**, not an iframe
- collects annotations sent back from the slide runtime
- triggers export rendering

Important design choice: slides are opened in their own document context so they keep their own stylesheet/runtime behavior without iframe weirdness.

### 4. Server / orchestration layer
The Fastify server is the bridge between the filesystem, the browser UI, and export tooling.

It:

- validates deck paths
- assigns a stable `deckId` per absolute deck path
- serves deck files through `/deck/:deckId/...`
- updates `slides/<id>.json` when a slide edit is submitted
- appends annotations to `annotationlog.txt`
- renders combined outputs

## Actual API surface

### General

- `GET /api/health`
- `GET /api/defaults`
- `GET /api/browse`

### Deck loading

- `POST /api/open-deck`
- `GET /api/decks/:deckId`

### Slide editing / collaboration

- `POST /api/update-slide-variable`
- `POST /api/send-annotations-to-agent`

### Export

- `POST /api/render-deck`

### Deck asset serving

- `GET /deck/:deckId/styles.css`
- `GET /deck/:deckId/manifest.json`
- `GET /slide-runtime.js`
- `GET /deck/:deckId/slide-runtime.js` (compat alias)
- `GET /deck/:deckId/assets/:assetName`
- `GET /deck/:deckId/slides/:slideName`

## Render/export pipeline

When `POST /api/render-deck` runs, the server:

1. loads the manifest
2. reads each slide HTML file and its matching `slides/<id>.json`
3. uses **Cheerio** to resolve `data-bind*` attributes into static content
4. removes runtime-only bits like the injected slide runtime and `<base>`
5. writes a combined `slides.html`
6. opens each slide in headless Chrome via **puppeteer-core**
7. screenshots every slide at `1920x1080`
8. assembles those screenshots into:
   - `slides.pdf` via **pdf-lib**
   - `slides.pptx` via **pptxgenjs**

So the export path is essentially:

```text
manifest + per-slide HTML
  -> fully rendered HTML
  -> slide screenshots
  -> PDF/PPTX
```

## Example deck

`examples/slide_deck_1` is the canonical reference implementation.

It demonstrates the repo's house pattern:

- per-slide JSON-driven slide content
- per-slide HTML templates
- stable DOM ids for editable/annotatable elements
- image bindings through per-slide JSON variables
- progressive-slide sequences by reusing layout and changing content/images

Generated outputs already present in the example directory include:

- `slides.html`
- `slides.pdf`
- `slides.pptx`
- `annotationlog.txt`

## Agent skills in this repo

Local skills live under `.agents/skills`.

Current notable ones:

- `build-slide-deck` — documents the current house style for manifest + per-slide-JSON decks
- `ai-image-gen` — image generation workflow for deck assets
- `_making-slides-for-john` — older collaborative workflow reference
- `_deck-open-slide-canvas` — older/defunct free-canvas reference

Most important: **`build-slide-deck` describes the intended default pattern for new decks in this repo.**

## Notes on status vs plans

`docs/proposed-architecture.md` is aspirational in places.

The current implementation is simpler than that proposal:

- no TanStack Router yet
- no test setup yet
- no full deck-initialization flow yet
- no thumbnail carousel yet
- browsing API exists, but the current UI mainly opens a deck by path

So if you are an agent modifying this repo, trust the source code first, and treat `docs/proposed-architecture.md` as direction, not exact truth.

## Run it

From repo root:

Production mode:

```bash
./scripts/start_prod.sh
```

Development mode with auto-reload/watch:

```bash
./scripts/start_dev.sh
```

`start_all.sh` remains as a compatibility alias for `start_prod.sh`.

Then open:

```text
prod: http://127.0.0.1:4312/
dev:  http://127.0.0.1:4311/
```

Example deck path:

```text
/Users/johnberryman/projects/github/the-rooks-nest/presentation-workbench/examples/slide_deck_1
```

## Key implementation ideas to preserve

- **Per-slide JSON is the source of truth for slide-visible content**
- **Slides remain standalone HTML documents**
- **Stable element ids matter** for annotation/edit targeting
- **Popup/tab rendering is intentional**
- **Exports are screenshot-based**, not semantic PPT reconstruction
- **Shared schema lives in `packages/deck-core`**
- **Agent workflows live in `.agents/skills`**
