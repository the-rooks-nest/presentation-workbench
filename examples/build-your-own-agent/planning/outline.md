# Brainstorming

We skipped the brainstorming step today.

# Outline

- Intro (what we're going to learn)
  - Takeaways 
    - Think simpler about agents - they're not as complex as you think (Claude/Codex). In some way or another you need to start building them now.
    - Think bigger - agents shouldn't be constrained to doing only software engineering - I hope your thinking about how what we talk about can be used to build AI products, because that's the killer skillset going forward
  - Lessons we'll learn along the way
    - Anatomy of an agent
    - Build a few.
- Agents are easy
  - I have a beef w/ claude code's seeming complexity
  - I have a beef w/ "agent harness" as a term
  - Anatomy of an agent (include hooks this time)
- Let's build some
  - PydanticAI (best for being imbedded inside an application)
  - Flue?! (lego blocks)
  - Pi (make an extension)
- Think big
  - English is a programming language - and that's a great thing (SMEs can read it)
  - Agents don't have to do just software - Agents don't have to live in terminal; I hope you didn't come to this talk just thinking "how can I make my code harness better" but instead think "how can I build AI products" because that's the skill-set of the future
  - The near term future is imbedding agents into software – 5 years from now agents will be your guide through software (you'll work with them)
- Wrapup (w/ QR codes again pointing to resources)

# Slide Level Outline

Note: this is a first-pass split. The bullets in the outline above do not map neatly one-to-one to slides. Some big bullets probably want several slides; some bullets and sub-bullets probably belong on a single slide. I am making a best guess for now.

1. **Opening / promise of the talk**
   - Set expectation: we are going to simplify agents, build a few mentally, and then widen the frame beyond coding.
   - Main emotional goal: make the audience feel that agents are understandable and that the horizon is bigger than they thought.

2. **Takeaways up front**
   - Think simpler about agents.
   - Think bigger about where they belong.
   - In some way or another, start building them now.

3. **Why people think agents are complicated**
   - Claude Code / Codex / harness vibes make agents feel like proprietary machinery.
   - This is partly a framing problem, not just a technical one.

4. **My beef with “agent harness”**
   - The term makes the thing seem narrower and stranger than it is.
   - The harness is basically the agent runtime.

5. **Anatomy of an agent: the core loop**
   - Model call
   - Tool call
   - Loop
   - The simplest version that still counts as an agent

6. **Anatomy of an agent: the practical extras**
   - Hooks
   - Memory/context retrieval
   - Compaction/summarization
   - Session handling
   - This is where the harness starts to emerge, but it is still understandable parts.

7. **Agents are easy — the thesis slide**
   - Restate the key claim clearly: agents are much simpler than their branding suggests.
   - This is probably a strong statement slide, maybe mostly text.

8. **Let’s build some: why build at all?**
   - You do not need to start from raw API purity.
   - But building helps demystify the pieces.
   - Understanding the pieces gives you control.

9. **Build example 1: PydanticAI**
   - Why it matters
   - Why it is good for embedding inside an application
   - What it teaches about the underlying agent pieces

10. **Build example 2: Flue**
   - Present as lego blocks / composable pieces
   - Emphasize assembling what you need rather than renting a mystery box

11. **Build example 3: Pi / extensions**
   - Show how the same ideas can be extended in a practical environment
   - This is maybe less about “here is a product” and more about “look how modular this is”

12. **Compare the builds**
   - Different surfaces, same underlying idea
   - A short synthesis slide may help here
   - This might also be merged into one of the build slides if time is tight

13. **English is the programming language**
   - Skills / instructions in English
   - Behavior becomes transparent and editable
   - This is a major idea and may want more than one slide

14. **Why English matters organizationally**
   - SMEs can read it
   - SMEs can spot problems
   - SMEs can fix behavior directly
   - This removes some of the engineer/domain-expert translation loss

15. **Don’t think only about coding**
   - Pivot slide
   - The audience should stop thinking “how do I improve my code harness?”
   - Start thinking “how do I build AI products?”

16. **Agents do more than software engineering**
   - Researcher
   - Workflow assistant
   - Notes / browser / email / meetings
   - The point is not a big exhaustive list, but a widening of imagination

17. **Agents do not have to live in the terminal**
   - Separate the agent from the terminal/IDE as its permanent home
   - The current coding environment is just one environment

18. **Near-term future: embedded agents in software**
   - Agents increasingly live inside applications
   - You work with them in context
   - They help mediate and guide work inside software

19. **Longer-term future: your agent as guide**
   - Five-year framing
   - Agents know you, move with you, and help across environments
   - This probably wants a vivid example or two, not just abstraction

20. **Think big — closing synthesis**
   - Simpler than you thought
   - Broader than you thought
   - More important than just coding tools

21. **Wrap-up / resources / QR codes**
   - Point to repos, slides, resources, examples, whatever the CTA is
   - End with where to go next if someone wants to start building

## Places that may want to compress

- Slides 3 and 4 may become one slide.
- Slides 5 and 6 may become one slide if the anatomy is presented compactly.
- Slides 10 and 11 may become one shared “other build paths” slide.
- Slides 13 and 14 may become one slide if the English-programming-language point is kept tight.
- Slides 18 and 19 may become one future-looking slide if time is short.

## Places that may want to expand

- The anatomy section could easily become a short sequence.
- The “English is the programming language” section could become a short sequence.
- The “agents beyond coding / beyond terminal” section could become a short sequence with examples.

## Current guess about pacing

- **Intro / framing**: slides 1-4
- **How agents actually work**: slides 5-7
- **Build some / compare some**: slides 8-12
- **Think bigger**: slides 13-19
- **Wrap-up**: slides 20-21
