---
name: build-slide-deck
description: Capture and apply the house pattern for building slide decks: one manifest.json for deck-level metadata and slide ordering, one self-templating HTML file plus one JSON data file per slide, and a tiny JavaScript runtime that interpolates variables and magic values.
---

# Build Slide Deck

This skill captures the current house pattern for building slide decks in this repository.

## Core pattern

- A deck lives in one directory.
- The deck has a single `manifest.json`.
- The deck has a shared `styles.css`.
- Each slide lives at `slides/<10-hex-id>.html`.
- Each slide also has a sibling data file at `slides/<10-hex-id>.json`.
- Each slide HTML file is itself a **template**.
- The manifest contains deck-level metadata and the ordered list of slide ids.
- All per-slide text belongs in that slide's JSON file.
- All per-slide image locations also belong in that slide's JSON file.
- Slides load deck metadata from the manifest and slide-specific data from their own JSON file at render time.
- Text- and image-bearing elements should have stable DOM ids.

## What belongs where

### In `manifest.json`

- deck title and other deck-level metadata
- slide size
- shared styles path / assets directory
- the ordered list of slide ids

### In `slides/<id>.json`

- every text fragment shown on that slide
- every rich-text / inline-HTML fragment shown on that slide
- every image location for that slide
- image alt text when present

Use `type: text` for plain text and `type: html` for trusted inline HTML.

## References

- Manifest format: `references/manifest-format.md`
- Magic variables: `references/magic-variables.md`
- Slide runtime / templating JavaScript snippet: `references/slide-runtime-pattern.md`

## Current status

This skill is still evolving, but this manifest-driven self-templating pattern is now the default approach for building decks here.
