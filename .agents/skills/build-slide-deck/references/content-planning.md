# Content Planning

This file describes the content-development process that typically happens before building actual slides.

This process is collaborative and iterative. The user and agent should ask questions, react to drafts, and reshape the material together. The stages below are useful, but they are not rigid. You may loop back at any time.

Writing rule:
- do not use em dashes in planning documents, YAML outlines, slide copy, or speaker notes
- prefer commas, periods, parentheses, colons, or a simple hyphen when needed

## 1. Brainstorming

This is the loosest stage.

Typical characteristics:
- rough ideas
- themes
- examples
- claims
- tensions
- audience considerations
- goals for the talk
- possible stories or demos

Formatting guidance:
- keep it loose
- simple bullets are fine
- fragments are fine
- this is not yet a polished structure

Example shape:

```md
# Brainstorming

- agents seem more complicated than they are
- build from examples, not abstractions
- escaping the harness means more than just coding
- examples: browser, obsidian, phone, store
- audience should leave thinking about AI products, not just code assistants
```

Iterative review:
- ask what is most important
- ask what the speaker wants attention drawn to
- ask what the audience should leave believing, feeling, or doing
- prune weak ideas and strengthen promising ones

## 2. Outline

This is the talk-level structure.

Typical characteristics:
- more ordered than brainstorming
- grouped into sections
- has some narrative motion
- still not yet slide-by-slide

Formatting guidance:
- use a normal outline
- ordered or semi-ordered bullets
- sub-bullets are expected
- focus on the vehicle for presenting the important points
- not every small thought needs to appear here

Example shape:

```md
# Outline

- Intro
  - what we are going to learn
  - key takeaways
- Agents are easy
  - why they seem complicated
  - what is actually inside them
- Let's build some
  - PydanticAI
  - Flue
  - Pi / extensions
- Think big
  - agents beyond coding
  - agents beyond the terminal
- Wrap-up
```

Iterative review:
- adjust ordering
- improve transitions
- combine or split major sections
- make sure the outline actually supports the goals of the talk

## 3. Rough Slide Level Outline

This is where the talk becomes slide-by-slide.

Typical characteristics:
- one item corresponds to one actual slide
- written in YAML inside the planning document
- gathers together the thoughts associated with each card/slide
- does not yet worry too much about what appears on screen versus what is spoken

Formatting guidance:
- use a YAML block
- each slide gets one item
- the schema is flexible
- do not force a rigid structure if a looser one works better
- at this stage, prioritize grouping the right thoughts with the right slide

Common fields might include:
- `slide`
- `heading` or `title`
- `speaker_notes`
- `note`
- `hidden`

Example shape:

```yaml
- slide: 9
  heading: "Let's unharness the agents!"
  note: "pivot slide"
  speaker_notes:
    - "Claude Code only works on code and only lives in the terminal."
    - "But have you ever used it for other purposes, like helping you write a blog post?"
    - "Stop thinking, 'how do I improve my code harness?'"
    - "Start thinking, 'how do I build AI products?'"
```

Iterative review:
- make sure each item is truly one slide
- split dense slides
- combine thin slides
- reorder slides for better pacing
- let the user comment directly in or around the YAML

## 4. Refined Slide Level Outline

This is still planning, but it becomes more slide-shaped.

Typical characteristics:
- still YAML
- still flexible schema
- now begins distinguishing the major visible parts of the slide
- moves closer to actual slide construction

Formatting guidance:
- use more explicit slide-like fields when helpful
- common fields may include:
  - `title`
  - `bullets`
  - `image`
  - `speaker_notes`
  - `layout`
  - `left_bullets`
  - `right_bullets`
  - `links`
- use bullets sparingly, but do not forbid them
- images can be a simple description, including a composition of several images
- speaker notes can remain fuller than the visible slide content

Example shape:

```yaml
- slide: 4
  title: "Anatomy of an agent"
  layout: "three-column: left bullets, center diagram, right bullets"
  left_bullets:
    - "Model call"
    - "User call loop"
    - "Tool call loop"
  image: "Simple agent diagram in the center: core model, user loop, tool loop."
  right_bullets:
    - "Better tools"
    - "MCP servers"
    - "Agent skills"
  speaker_notes:
    - "The core is really simple."
    - "It has been this way since 2023."
    - "The big change is that the models became dependable enough for this to work well."
```

Iterative review:
- refine titles
- refine bullets
- refine image ideas
- clarify which content belongs visibly on the slide
- keep speaker notes fuller where useful

## YAML flexibility

For both slide-level outline stages:
- the schema is intentionally flexible
- do not force every slide into the same fields
- use a flatter structure when that is enough
- use nested structures when the content clearly has substructure

For example, either of these may be appropriate:

```yaml
spoken_points:
  - "Agents can do many jobs."
  - "Research."
  - "Email drafting."
```

or

```yaml
speaker_notes:
  - heading: "Examples"
    bullets:
      - "Internet research"
      - "Email drafting"
      - "Home management"
```

Choose the shape that makes review and revision easiest.

## What comes next

After the refined slide level outline, the next step is usually turning those slide plans into actual slides.

That means:
- creating or refining slide HTML / JSON pairs
- deciding what visible content actually goes on each card
- carrying forward the image, layout, and speaker-note ideas from the refined outline
