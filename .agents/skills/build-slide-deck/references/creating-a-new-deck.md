# Creating a New Deck

Use this workflow when the user wants to start a new slide deck in this repository’s format.

This is a collaborative workflow. The user may arrive with a full outline, a pile of notes, a vague idea, a preferred style reference, or none of the above. Follow the numbered steps in order, but be ready to loop back when the conversation calls for it.

Also use:
- `references/content-planning.md`
- `references/style-considerations.md`

## Steps

1. **Ask where the deck should live.**
   - Do not assume the destination.
   - Ask for the target directory if it is not already clear.
   - Confirm the deck title and any deck-level metadata you need for `manifest.yaml`.
   - At minimum, collect the deck title.
   - Collect `deckDate` when the user has one.

2. **Understand the purpose of the talk or deck.**
   Ask what the user wants the deck to do.
   Useful questions include:
   - What is this talk or deck for?
   - Who is the audience?
   - What should the audience leave believing, feeling, or doing?
   - Is this for teaching, persuasion, recruiting, brand building, promotion, storytelling, or something else?
   - Is there a product, company, idea, or personal brand this should draw attention to?

3. **Run the scaffold script.**
   Use:
   - `scripts/create-new-deck`

   The script should create the base deck structure algorithmically and deterministically.

   The scaffold should include:
   - `assets/`
   - `planning/`
   - `slides/`
   - `manifest.yaml`
   - `styles.css`
   - `planning/outline.md`

   It should also create a sibling render output directory:
   - `../rendered-slides/`

   Notes:
   - `planning/outline.md` should usually exist from the start as a working document.
   - `planning/automated-analysis.md` is optional and should only be created later when it is useful.

4. **Choose how to begin planning.**
   There are a few common entry points.

   ### A. The user already has source material
   - read the material
   - summarize what matters
   - extract likely themes, tensions, claims, audience takeaways, and possible structure
   - if helpful, create `planning/automated-analysis.md`
   - clearly label that file at the top as automated, provisional, and likely to change
   - update or create `planning/outline.md` collaboratively

   ### B. The user has partial ideas and wants help shaping them
   - ask about goals first
   - brainstorm several possible directions
   - identify the strongest themes, stories, and claims
   - recommend a few possible organizational patterns
   - then shape those into `planning/outline.md`

   ### C. The user wants you to drive
   - ask what outcome matters most
   - ask what attention the talk should attract
   - propose several framing options
   - propose a structure with intro, middle, and outro
   - then turn that into `planning/outline.md`

5. **Develop the content track.**
   Content planning is usually conversational and iterative.

   Good content-planning moves include:
   - ideation / brainstorming
   - extracting major claims
   - finding the strongest examples and stories
   - arranging material into a sequence with motion
   - deciding what belongs in the intro, the middle, and the closing
   - helping the user sharpen what is meaningful, interesting, entertaining, or useful

   Common organizational patterns to suggest:
   - chronological / temporal
   - steps to build something
   - three major ideas
   - problem → insight → solution
   - old world → turning point → new world
   - case study → generalization → future

   For the fuller content-planning process, see:
   - `references/content-planning.md`

   That file covers:
   - brainstorming
   - outline development
   - rough slide level outline in YAML
   - refined slide level outline in YAML
   - iterative review at each stage
   - flexible schema guidance for YAML

6. **Develop the style track.**
   Style is a major part of the deck conversation, not an afterthought.

   Discuss:
   - the tone of the talk
   - the level of polish / drama / editorial feel
   - visual references from prior decks
   - whether the user wants to reuse another deck’s CSS
   - whether the user wants to start from one of the canned CSS references
   - whether the deck should combine several influences

   Use:
   - `references/style-considerations.md`

7. **Set the deck stylesheet direction.**
   There are several valid paths:
   - copy CSS from another deck the user wants to echo
   - choose one of the reference CSS files in `assets/`
   - create a hybrid `styles.css`
   - write a new `styles.css` guided by the user’s goals and the style philosophy

   The scaffold script should create only a placeholder `styles.css`.
   The real deck style is chosen or developed through the conversation.

8. **Keep planning files collaborative.**
   - Let the user replace or revise generated files.
   - Be open to the user bringing their own outline.
   - Keep `planning/outline.md` current as the main working narrative document.
   - Create `planning/automated-analysis.md` only when it is useful.
   - When creating automated analysis, clearly mark that it is automated and may be incomplete or wrong.
   - Work through the content stages strictly in order: brainstorming, outline, rough slide level outline, refined slide level outline.
   - At each stage, ask clarifying questions until you understand the universe of discourse well enough to help shape that stage.
   - Before moving to the next stage, explicitly confirm with the user that the current stage is ready.
   - Do not fill out later stages prematurely just because there is enough material to speculate.
   - After drafting the slide-level outline, expect the user to interact with that document.
   - The user may add commentary, corrections, preferences, or pushback about what the slides should look like.
   - If the slide-level outline is in YAML, those comments can live directly in the file with `#` comments.
   - Use that back-and-forth to refine the slide-level outline until each item is the right single-slide unit before moving into actual slide construction.
   - When actual slides are created, prefer human-readable kebab-case slide ids derived from the slide title instead of opaque random ids.
   - See `references/content-planning.md` for the staging from rough slide outline to refined slide outline.

9. **Stop at the right level unless the user asks for more.**
   Creating a new deck does not automatically mean building slides immediately.

   Often the right stopping point is:
   - the deck is scaffolded
   - goals are clearer
   - the outline is underway or in good shape
   - the visual direction is chosen

   From there, the next workflow is usually slide-by-slide deck development.
