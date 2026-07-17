# Creating a New Deck

Use this workflow when the user wants to start a new slide deck in this repository’s format.

This is a collaborative workflow. The user may arrive with a full outline, a pile of notes, a vague idea, a preferred style reference, or none of the above. Follow the numbered steps in order, but be ready to loop back when the conversation calls for it.

Also use:
- `references/style-considerations.md`

## Steps

1. **Ask where the deck should live.**
   - Do not assume the destination.
   - Ask for the target directory if it is not already clear.
   - Confirm the deck title and any deck-level metadata you need for `manifest.json`.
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
   - `rendered-slides/`
   - `slides/`
   - `manifest.json`
   - `styles.css`
   - `planning/outline.md`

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

   The usual progression inside `planning/outline.md` is:
   - a `# Brainstorming` section for raw ideas or a note that brainstorming was skipped
   - a `# Outline` section for the main talk structure
   - a `# Slide Level Outline` section that resolves the talk into actual slides

   The slide-level outline can be written in ordinary markdown, but YAML is often a better fit because it is easy to comment on and easy to reshape collaboratively.

   In the slide-level outline:
   - each item should correspond to one actual slide
   - if a point feels too dense, split it now
   - if two points really belong together, combine them now
   - do not leave the slide-level outline in a state where it still obviously needs splitting or merging later

   This section should capture all the content associated with a given slide, including spoken material that may not appear textually on the slide itself.

   A useful pattern is to distinguish between:
   - `spoken_points`
   - `on_slide`

   `spoken_points` can hold the fuller discussion associated with the slide.
   `on_slide` can hold the terse visible content.

   The schema does not need to be rigid. Be fluid and adapt it to the user’s needs.

   For example:

   ```yaml
   - slide: 10
     kind: pivot
     heading: "Let’s unharness the agents!"

     # This is the turn from coding agents to AI products.
     spoken_points:
       - "Claude Code only works on code and only lives in the terminal."
       - "But have you ever used it for other purposes, like helping you write a blog post?"
       - "Stop thinking, 'how do I improve my code harness?'"
       - "Start thinking, 'how do I build AI products?'"

     on_slide:
       title: "Let’s unharness the agents!"
       bullets:
         - "Code is just one job"
         - "The terminal is just one environment"
         - "Build AI products"

     # User comments can live directly in the YAML with # comments.
     # This makes back-and-forth review easy.
   ```

   The important thing is not the exact schema. The important thing is that the slide-level outline is easy for the user to review, comment on, and refine.

   A later pass can further refine:
   - terse on-slide content
   - fuller speaker notes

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
   - After drafting the slide-level outline, expect the user to interact with that document.
   - The user may add commentary, corrections, preferences, or pushback about what the slides should look like.
   - If the slide-level outline is in YAML, those comments can live directly in the file with `#` comments.
   - Use that back-and-forth to refine the slide-level outline until each item is the right single-slide unit before moving into actual slide construction.
   - After that, a later pass can split the material into terser on-slide content and fuller speaker notes.

9. **Stop at the right level unless the user asks for more.**
   Creating a new deck does not automatically mean building slides immediately.

   Often the right stopping point is:
   - the deck is scaffolded
   - goals are clearer
   - the outline is underway or in good shape
   - the visual direction is chosen

   From there, the next workflow is usually slide-by-slide deck development.
