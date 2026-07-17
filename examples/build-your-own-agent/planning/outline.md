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

The user will make commentary as /* comments */ (and //) below and we need to rework them one by one.

Note that a lot of the ideas below will be spoken, we don't have to have all of this content textually on the slide. /* this is a good think to keep track of in our skill - when designing the Slide Level Outline, we are just clustering the content together as it will be associated with slides. This outline needs that level of detail, but the slides should get the idea across simply and tersely. Maybe we can put the rest in speaker notes associated with each slide. */

/* I think... Slide one is going to basically be the title slide that shows the name and myself and then Then title slide two is going to be the takeaways up front. That's good. */
1. **Opening / promise of the talk**
   - Set expectation: we are going to simplify agents, build a few mentally, and then widen the frame beyond coding. // "we are going to simplify agents" -> Really, we're going to explain how simple they actually are. It's not that they're complicated and we simplify them. They just already were easy. we're going to reveal how easy they were compared to the feeling we have of like claw code and how complex it seems.
   - Main emotional goal: make the audience feel that agents are understandable and that the horizon is bigger than they thought.

// I guess let's frame it as three takeaways. One thing is understanding how simple agents are. (Here we learn their anatomy.) Next is thinking bigger about agents and breaking them out of the harness. That's actually a key phrase because it's part of the title. We're escaping the harness. (This is a bit of play on words because the agent harness is what we've come to call the coding assistant that we used inside cloud code or as cloud code is the agent harness codex and similar things and what I mean by escaping the harness is realizing that these agents don't have to just do coding tasks, they can do anything. And realizing that They don't just have to live in the terminal. They can go anywhere. they can be present in a lot more places than we've been giving them access to. ). The third takeaway is that we're going to learn how to build some of these by example. I've got three different implementations in mind, but I got to see how much time I have. 
2. **Takeaways up front**
   - Think simpler about agents.
   - Think bigger about where they belong.
   - In some way or another, start building them now.

// Slides 3 and 4 need to be collapsed together. The overall theme is... my beef with Agent Harness. because this notion of an agent harness makes us think that it's more complicated than it really is. It's claude code and codex. feel very complicated. And they also kind of pigeonhole the agent. And we have, with the exceptions of like Open Claw and Hermes, we have kind of come to think of these agents is being only for developing software and we think about them as just being an entity that lives inside the terminal. 
3. **Why people think agents are complicated**
   - Claude Code / Codex / harness vibes make agents feel like proprietary machinery.
   - This is partly a framing problem, not just a technical one. // This is an empty phrase that sounds like AI - let's not use cliched ChatGPT constructions like this

4. **My beef with “agent harness”**
   - The term makes the thing seem narrower and stranger than it is. // ChatGPT cliche
   - The harness is basically the agent runtime.

5. **Anatomy of an agent: the core** // changed
   - Model call
   - User call loop // see the corresponding slides in the other example deck which explain this in detail. This deck won't go into the same amount of detail because we have more ground to cover. But you can kind of see the structure there. 
   - Tool call loop // Did this, this explained well in the other slides.  
   - The agent is really this simple, it's been this way since literally 2023, but now they are dependable // changed

6. **Anatomy of an agent: the evolution** // changed a lot with this slide - the idea is that from the simple foundation above - the features that emerged became really useful
   - Better tools  // I'm thinking about moving this bullet to the previous slide because it's still about tools
     - read, write, edit, shell - they become general agents
     - Skills - they become smarter
   - Hooks (give examples - on session start, on tool call, on model request, etc.)
     - Memory/context retrieval
     - Compaction/summarization
   - Session handling syntactic sugar - like forking, and conversation search, and switching models and stuff - this is complex, but it's all traditional stuff
   - This is where the harness starts to emerge, but the parts are still understandable. // Some of my slides that have a last bullet like this that are kind of a wrap up or like I I don't know what to call them. are they reveal or what I think I'm a previous slide deck had a word for this it's like after the bullets you like in summary and it didn't appear as a bullet. It appears like a summary call-out. 

// I think let's combine slides 7 and 8 here. I like the idea of restating agents are not that hard and then it's kind of a splash text. Let's build some and then we'll have a bulleted list of the agents that we'll build. One, two, three. 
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
   - Note how English has become a sort of language of AI Software - the benefit is that the SME can read the "code" adn debug it themsleves, and the engineering of AI software is getting simpler - no more bespoke workflows. // This is a complex enough thought that it probably belongs in his own card. 

10. **Build example 2: Flue**
   - Present as lego blocks / composable pieces
   - Emphasize assembling what you need rather than renting a mystery box

11. **Build example 3: Pi / extensions**
   - Show how the same ideas can be extended in a practical environment
   - This is maybe less about “here is a product” and more about “look how modular this is”

// We can omit this slide. I'll be making commentary along the way as I build them. 
12. **Compare the builds**
   - Different surfaces, same underlying idea
   - A short synthesis slide may help here
   - This might also be merged into one of the build slides if time is tight

// We're going to completely remove the English commentary from here forward except for the round up at the very end. Instead, we'll stick this commentary in the first demonstration when we're talking about PydanticAI 
13. **English is the programming language**
   - Skills / instructions in English
   - Behavior becomes transparent and editable
   - This is a major idea and may want more than one slide

// yup - no english
14. **Why English matters organizationally**
   - SMEs can read it
   - SMEs can spot problems
   - SMEs can fix behavior directly
   - This removes some of the engineer/domain-expert translation loss

15. **Let's unharness the agents!** // this is a Pivot slide where  
   - Claude Code only works on code and only* lives in the terminal
   - But have you ever used it for other purposes - like helping you write a blog post?
   - I hope You (the audience) stop thinking “how do I improve my code harness?” and start thinking “how do I build AI products?”

16. **How do we free the agents** // needs better title - also, this should probably be broken up into 2 slides
   - Direction 1: give them a new job
     - They can do any job addressable via APIs quite well
     - Research things for us from the internet or from accessible documentation
     - Take care of small tasks like reviewing emails, writing email drafts
     - Helping us plan and manage our homes - shopping lists and todos
     - Creative assistance - writing, video editing
   - Direction 2: let them roam outside of the terminal
     - Agent need to be with you in any application, website, and even real life. They should be able to see what you see and be able to interact and modify the environments
       - Website - website assistants suck because they aren't you're assistant and you have to explain everything to them - BYOA - bring your own agent which knows about you and it can interact w/ the website and even elicit behaviors of the website on your behalf.
       - BYOA IRL - If I go into Kroger's, then I want my agent to immediately understand how Kroger's works. It'll download skills, and I can vet them. But since it's my agent, it knows my shopping list. Since it has the skills of Kroger, it knows how to navigate through this real life environment and find me the best deals, make substitutions, and help me navigate the aisles as quickly as possible. I want my agent to help me in any environment that I enter. I want it to feel like it's there with me. 
   - The point is not a big exhaustive list, but a widening of imagination

// I covered this in the last slide (which probably needs to be split again ... oops), so we can remove it from here
17. **Agents do not have to live in the terminal**
   - Separate the agent from the terminal/IDE as its permanent home
   - The current coding environment is just one environment

// again, coered above - delete this   
18. **Near-term future: embedded agents in software**
   - Agents increasingly live inside applications
   - You work with them in context
   - They help mediate and guide work inside software

// again, coered above - delete this
19. **Longer-term future: your agent as guide**
   - Five-year framing // I do like the 5 year framing - effectively that the internet will be for agents, not humans, and agents will interact w/ us as assistants and a dominant UX experience
   - Agents know you, move with you, and help across environments
   - This probably wants a vivid example or two, not just abstraction

// Here again, look at the way that examples/english-is-ai-software was structured in its last slides - I summarized the learnings and along with that pointed at resources to check in on - so we're getting rid of these slides
/*
20. **Think big — closing synthesis**
   - Simpler than you thought
   - Broader than you thought
   - More important than just coding tools

21. **Wrap-up / resources / QR codes**
   - Point to repos, slides, resources, examples, whatever the CTA is
   - End with where to go next if someone wants to start building
   */ 
// instead this
20. **Wrap-up**
   - /* you take the next swing at this - re-iterate the points and talk about what we should refer to related to each one. */

/* I deleted the whole bottom - we don't need that - if its written aboutin the SKILL.md then remove it (and don't reference the removal!!!). Bbut if it's not written about already, then make no changes to SKILL.md.