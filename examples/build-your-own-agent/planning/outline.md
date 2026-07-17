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

1. **Title slide**
   - Talk title.
   - My name and affiliation.

2. **Takeaways up front**
   - First: agents are much simpler than they feel when you use things like Claude Code or Codex, and by the end you'll understand their anatomy well.
   - Second: We have a very limited understanding of what an agent is and can do. We need to think bigger about agents and about escaping the harness.
   - Third: we are going to learn how to build some of these by example.

3. **My beef with “agent harness”**
   - coding agents (Claude Code, Codex, and similar) feel much more complicated than they really are.
   - We mostly think of the coding assistant is not just for coding tasks - they can be an assistant for anything in our lives which is addressable by an API or text.
   - The agent does not have to live only in the terminal - it can follow us wherever we go. 
   - Takeaway: "we need unharness the agent"
   
4. **Anatomy of an agent**
   - The Core (really simple)
     - Model call.
     - User call loop.
     - Tool call loop.
   - been this way since 2023
   - The big change is that the models became dependable enough for this to work well.
     - read, write, edit, shell (once you give the model those tools, it becomes a general agent)
     - MCP servers allow the agent better access to the outside world
     - skills serve as instruction manuals for how to perform certain tasks

/* This content is too abstract - I need to fit it into the demos where it will be easier ot underssatnd - saves this content below and make a reminder that we need to fit it into the demo
5. **The "Agent Harness"** 
   - Hooks.
     - on session start
     - on tool call
     - on model request
     - and so on
     - this is where you start hanging useful behavior
   - Memory / context retrieval.
   - Compaction / summarization.
   - Session handling syntactic sugar.
     - forking
     - conversation search
     - switching models
     - related conveniences
   - This is where the harness starts to emerge, but the parts are still understandable.
   */
   
6. **Agents are easy / let’s build some**
   - Agents are not that hard.
   - Let’s build some.
   - PydanticAI.
   - Flue.
   - Pi / extensions.

7. **Build example 1: PydanticAI**
   - Why it matters.
   - Why it is good for embedding inside an application.
   - What it teaches about the underlying agent pieces.
   - English has become a sort of programming language for AI software.
   - The SME can read the “code” and debug it themselves.
   - AI software engineering is getting simpler.
   - We do not always need bespoke workflows any more.

8. **Build example 2: Flue**
   - Lego blocks / composable pieces.
   - Assemble what you need rather than renting a mystery box.
   - Modularity and composition.

9. **Build example 3: Pi / extensions**
   - The same ideas extended in a practical environment.
   - Less “here is a finished product” and more “look how modular this is.”

10. **Let’s unharness the agents!** (pivot slide)
   - Claude Code only works on code and only lives in the terminal.
   - But have you ever used it for other purposes, like helping you write a blog post? (John gives example)
   - Stop thinking, “how do I improve my code harness?”
   - Start thinking, “how do I build AI products?”

11. **Give agents a new job**
   - Agents can do any job that is addressable via APIs quite well.
   - Examples:
     - researching things from the internet or from accessible documentation
     - reviewing emails and writing email drafts
     - helping plan and manage our homes with shopping lists and todos
     - creative assistance, including writing and video editing
   - Coding is just one job among many.

12. **Let them roam outside the terminal**
   - Agents need to be with you in any application, website, and even in real life.
   - They should be able to see what you see and interact with or modify the environment.
   - Website example.
     - ordinary website assistants are weak because they are not your assistant and you have to explain everything to them
     - BYOA — bring your own agent — means bringing the assistant that already knows you
     - that agent can interact with the website and even elicit behaviors from it on your behalf
   - BYOA IRL example.
     - if I walk into Kroger, I want my agent to understand how Kroger works
     - it downloads skills and I can vet them
     - because it is my agent, it already knows my shopping list and my preferences
     - because it understands Kroger, it can find the best deals, make substitutions, and help me navigate the aisles quickly
     - I want my agent to help me in any environment I enter
     - I want it to feel like it is there with me

13. **Five-year framing** // I'm considering dropping this slide
   - The internet starts becoming more for agents than for humans.
   - Agents interact with us as assistants and become a dominant UX experience.
   - Your agent knows you, moves with you, and helps across environments.

14. **Wrap-up**
   - Agents are simpler than they seem.
   - The “agent harness” framing has made us think too narrowly about both their complexity and their role.
   - We should understand how these systems work well enough to build or adapt them.
   - We should think beyond coding and beyond the terminal.
   - Point to resources related to each of those ideas.
   - End by giving people somewhere concrete to go next if they want to start building.
   - Links as labeled QR codes
     - the codebase with the agents I make
     - Rook live streams
     - Arcturus labs blog
