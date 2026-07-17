# Proposed architecture

## Recommended stack

- Package manager: **pnpm**
- Runtime: **Node.js 24+**
- Frontend: **React 19 + TypeScript + Vite**
- Routing/state: **TanStack Router** and light local state
- Styling/app shell: **Tailwind CSS v4** + small custom CSS
- Server: **Fastify + TypeScript**
- Validation: **Zod**
- Testing: **Vitest** + **Playwright**

## Repo shape

- `apps/web` – UI for browsing/editing decks
- `apps/server` – filesystem-backed deck loader/saver API
- `packages/deck-core` – shared deck manifest/types/parser
- `examples/english-is-ai-software` – canonical example deck
- `skills` – slide-related agent skills

## Suggested deck format

```
slide_deck_X/
  manifest.json
  styles.css
  assets/
  slides/
    slide-001.html
    slide-002.html
    ...
```

## App behavior

1. Open a directory.
2. If `manifest.json` exists in the expected shape, load it as a deck.
3. Otherwise offer to initialize a new deck in that directory.
4. Render one main slide, with prev/next navigation.
5. Render a left-rail vertical thumbnail carousel for quick slide selection.

## Key implementation idea

Keep slide HTML files individually renderable and also embeddable inside the app through a consistent shared stylesheet and a deck manifest.
