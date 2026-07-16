---
name: build-slide-deck
description: Capture and apply the house pattern for building slide decks: one manifest.json, one self-templating HTML file per slide, manifest-backed text and image locations, and a tiny JavaScript runtime that interpolates variables and magic values.
---

# Build Slide Deck

This skill captures the current house pattern for building slide decks in this repository.

## Core pattern

- A deck lives in one directory.
- The deck has a single `manifest.json`.
- The deck has a shared `styles.css`.
- Each slide lives at `slides/<10-hex-id>.html`.
- Each slide HTML file is itself a **template**.
- All slide text belongs in `manifest.json`.
- All image locations also belong in `manifest.json`.
- Slides load their own data from the manifest at render time.
- Text- and image-bearing elements should have stable DOM ids.

## What belongs in the manifest

For every slide:

- every text fragment shown on the slide
- every rich-text / inline-HTML fragment shown on the slide
- every image location
- image alt text when present
- stable element ids for text/image-bearing elements in the slide HTML

Use `type: text` for plain text and `type: html` for trusted inline HTML.

## References

- Manifest format: `references/manifest-format.md`
- Magic variables: `references/magic-variables.md`
- Slide runtime / templating JavaScript snippet: `references/slide-runtime-pattern.md`

## Current status

This skill is still evolving, but this manifest-driven self-templating pattern is now the default approach for building decks here.
