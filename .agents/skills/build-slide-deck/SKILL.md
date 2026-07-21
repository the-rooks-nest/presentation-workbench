---
name: build-slide-deck
description: Build and evolve slide decks in this repository’s manifest-driven format. Use for creating a new deck, shaping content and outline, choosing or creating deck styles, and later for editing and refining slide decks.
---

# Build Slide Deck

This skill covers the house workflow for working on slide decks in this repository.

The most developed workflow right now is **creating a new slide deck**.

This workflow must be handled as a slow, collaborative, stage-by-stage process.
Do not race ahead by filling out later planning stages prematurely.
At each stage, ask questions, build a strong mental model of the subject matter, and confirm with the user before moving to the next stage.

## Core format

A deck lives in one directory and follows this pattern:

- `manifest.yaml` for deck-level metadata and slide ordering
- `styles.css` for deck-level styling
- `assets/` for deck assets
- `planning/` for outline and analysis files
- sibling `../rendered-slides/` directory for render output
- `slides/<slide-id>.html` for slide templates
- `slides/<slide-id>.json` for per-slide content/state

Important modeling rules:
- Deck-level metadata belongs in `manifest.yaml`.
- Per-slide text belongs in `slides/<id>.json`.
- Per-slide image paths and alt text belong in `slides/<id>.json`.
- Slide ids should be human-readable kebab-case mnemonics derived from the slide title, not random hex strings.
- The same slide id must be used consistently in the file names, JSON `id`, HTML metadata, and bound DOM ids.
- Slide HTML files should be valid standalone documents.
- Text- and image-bearing elements should have stable DOM ids.
- Fit-to-screen behavior is owned by the shared runtime. Do not rely on per-slide custom scaling logic.

## Main workflow: creating a new slide deck

When the user wants to start a new deck, follow:
- `references/creating-a-new-deck.md`

This workflow is collaborative, not one-shot.

In short:
1. ask where the deck should live
2. gather the talk/project goals
3. run the scaffold script to create the deck structure
4. work through planning on both the content and style tracks
5. choose, copy, or create the deck `styles.css`
6. proceed into slide-building later

For style guidance, also use:
- `references/style-considerations.md`

## Scripted scaffolding

Do not manually assemble a new deck directory when this skill applies.

Use:
- `scripts/create-new-deck`

That script deterministically creates the starter directory structure and starter files.

## Planning guidance

Planning usually splits into two parallel threads:

Important process rule for the content track:
- work through the planning stages one at a time
- the stages are: brainstorming, outline, rough slide level outline, refined slide level outline
- at each stage, ask clarifying questions about meaning, intent, examples, and scope
- do not draft the next stage until the user confirms the current stage is ready
- do not auto-populate all later stages just because earlier raw material exists

### 1. Content
This includes:
- research
- automated summaries of source material when helpful
- ideation / brainstorming
- organizing ideas into an outline
- drafting a rough slide level outline
- refining that into a more slide-shaped plan
- iterative commentary with the user about what the slides should actually look like
- later separating fuller speaker notes from terser on-slide content
- `planning/outline.md`
- optionally `planning/automated-analysis.md`

For the detailed content-planning workflow, see:
- `references/content-planning.md`

### 2. Style
This includes:
- visual references
- talk tone
- audience expectations
- choosing a canned CSS starting point
- copying a prior deck’s CSS when asked
- creating a hybrid or new `styles.css`

## Style references

See:
- `references/style-considerations.md`

Reference CSS starting points live in:
- `assets/`

These are examples to copy from, adapt, or combine depending on the user’s goals.

## Future workflows

The following workflows belong in this skill but are only placeholders for now:

- **Editing an existing deck**
  - pick up from an existing deck directory
  - inspect the current manifest / slide HTML / slide JSON / styles
  - revise slides incrementally

- **Slide-by-slide deck development**
  - turn an outline into a sequence of slides
  - create a slide-level outline that maps ideas to likely slides
  - use user commentary in that planning document to refine what each slide should look like
  - treat the refined slide-level outline as the source of truth while initially building the slides
  - when first building slides, the visible text that appears in slide HTML/JSON should match the refined slide-level outline unless the user explicitly asks for a change
  - preserve field-name alignment between the refined outline and the slide JSON / HTML bindings whenever practical
  - prefer semantic names from the outline such as `title`, `kicker`, `footnote`, `left_panel.title`, `right_panel.items`, etc., instead of inventing alternate names like `main_statement` unless the user specifically wants that distinction
  - once the user is happy with the refined slide-level outline and slide construction begins, treat the actual slide files as the source of truth for subsequent revisions
  - after that point, do not keep the refined slide-level outline in sync with slide edits unless the user explicitly asks for outline updates
  - create individual slide HTML/JSON pairs
  - iterate with the user on pacing and transitions

- **Images and visual assets**
  - create or refine diagrams, screenshots, portraits, and illustrations
  - prepare images for use in `assets/`

- **Deck refinement and export prep**
  - tighten copy
  - improve hierarchy and consistency
  - prepare for render / export / rehearsal

## Writing rule

- Do not use em dashes in slide copy, planning docs, speaker notes, or skill examples.
- Prefer commas, periods, parentheses, colons, or a simple hyphen when needed.

## References

- Manifest format: `references/manifest-format.md`
- Magic variables: `references/magic-variables.md`
- Slide runtime / templating JavaScript snippet: `references/slide-runtime-pattern.md`
- New deck workflow: `references/creating-a-new-deck.md`
- Content planning workflow: `references/content-planning.md`
- Style workflow and philosophy: `references/style-considerations.md`
