# presentation-workbench

A TypeScript slide-deck workbench for loading local HTML slide decks and previewing them in an app UI.

## What is in here

- `apps/web` – React + Vite frontend
- `apps/server` – Fastify server for deck loading and file serving
- `packages/deck-core` – shared deck manifest/types/helpers
- `examples/slide_deck_1` – example deck split into standalone slides
- `skills` – intended home for slide-related agent skills

## Run it

From the repo root:

```bash
./scripts/start_all.sh
```

Then open:

```text
http://127.0.0.1:4312/
```

In the app, open the example deck at:

```text
/Users/johnberryman/projects/github/the-rooks-nest/presentation-workbench/examples/slide_deck_1
```

## Deck format

```text
slide_deck_x/
  manifest.json
  styles.css
  assets/
  slides/
    slide-001.html
    slide-002.html
    ...
```
