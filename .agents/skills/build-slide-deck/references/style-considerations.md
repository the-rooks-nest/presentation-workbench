# Style Considerations

This file describes the general approach to styling slide decks in this repository.

Style decisions should support the talk’s goals, audience, pacing, and tone. A deck does not need to look flashy to be effective, but it should look intentional, readable, and consistent.

Reference CSS starting points live in:
- `assets/style-01-cosmic-editorial.css`
- `assets/style-02-paper-notebook.css`
- `assets/style-03-signal-on-dark.css`
- `assets/style-04-gallery-minimal.css`
- `assets/style-05-warm-keynote.css`

The user may choose to:
- adopt one of these directly
- copy the style from another talk or deck
- blend parts of several styles
- create a fresh `styles.css` guided by the same principles

## General philosophy

1. **Make the hierarchy obvious.**
   The audience should know what to read first, second, and third.

2. **Keep one dominant idea per slide.**
   A slide can have supporting detail, but the main point should be unmistakable.

3. **Prefer rhythm over sameness.**
   Decks benefit from consistency, but not every slide should feel identical. Vary scale, density, and pacing on purpose.

4. **Use slides to pace attention.**
   Sometimes a single conceptual point should unfold over several physical slides. Reveals, reframes, and visual step-throughs can be strong pacing tools.

5. **Make text readable at distance.**
   The deck should work for a room, a livestream, or a recording.

6. **Let visuals serve the story.**
   Diagrams, screenshots, quotes, and images should help the audience understand or feel something, not just decorate.

7. **Respect the talk’s intent.**
   A recruiting talk, product vision talk, technical walkthrough, keynote, and workshop deck may all need different energy.

## Common slide types

Most talks draw from a recurring set of slide types. These are not rigid templates, but useful categories:

- opener / title slide
- thesis slide
- section divider
- big statement / claim slide
- quote slide
- image + text slide
- diagram / system slide
- comparison slide
- code / technical slide
- example / case-study slide
- list / bullet slide
- progressive reveal slide
- closing / CTA slide

One logical moment in the talk may span multiple physical slides. This is especially useful when:
- revealing one bullet or concept at a time
- walking through a system or process step by step
- swapping visuals while the left-side framing stays stable
- keeping audience attention on the current idea rather than the whole list

## Text hierarchy

Deck styles should define a clear hierarchy for text such as:
- eyebrow / kicker
- hero title
- section title
- supporting body text
- bullets
- captions
- metadata / footnotes
- mono / technical text

Guidelines:
- hero text should feel obviously different from body text
- body text should not be oversized just because there is room
- captions and footnotes should be visually quiet but still legible
- if mono text is used, keep it purposeful and restrained

## Panels, cards, and containers

Many decks need reusable container ideas, such as:
- speaker card
- quote card
- comparison panel
- code block panel
- image frame
- metadata strip
- callout chip / label

A good stylesheet should make these feel related without making every slide look boxed-in.

## Images and diagrams

Think about:
- whether images should float freely or sit inside frames/panels
- whether screenshots get borders/shadows
- whether diagrams should feel crisp and technical or soft and editorial
- how much visual weight an image should carry relative to text
- how to handle portraits, logos, and QR codes consistently

## Layout behavior

Useful layout tendencies to define in CSS include:
- full-bleed hero slides
- two-column text/image layouts
- three-up comparisons
- centered editorial layouts
- top-aligned reveal layouts
- generous whitespace slides for strong statements

For reveal sequences, layout stability matters. If a bullet list unfolds over several physical slides, try to keep the placement of the existing text stable unless movement is part of the point.

## Color and accent strategy

A good deck style usually has:
- a clear background strategy
- a primary text color
- one or two accent colors used deliberately
- quiet supporting colors for lines, panels, and metadata

Avoid letting accents compete with the content.

## Choosing a starting point

When helping the user choose a deck style, consider:
- audience expectations
- talk venue
- whether the talk is technical, visionary, playful, severe, sales-oriented, or reflective
- whether the speaker already has a recognizable visual identity
- whether the deck should echo an earlier talk

Common paths:
- **Direct adoption**: copy one reference CSS file into the deck as a starting point.
- **Deck echo**: copy CSS from another talk the user likes, often with a header comment noting the source.
- **Hybrid**: combine structure from one style with typography or tone from another.
- **New style**: write a custom `styles.css` using these principles and the user’s preferences.

## Relationship to the deck directory

The deck’s own `styles.css` is the active stylesheet.

The files in `assets/` are style references and starting points. They are not the deck stylesheet until copied or adapted into the deck directory.
