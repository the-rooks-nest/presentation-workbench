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

# Rough Slide Level Outline

```yaml
- slide: 1
  heading: "Title slide"
  speaker_notes:
    - "Talk title."
    - "My name and affiliation."

- slide: 2
  heading: "Takeaways up front"
  speaker_notes:
    - "First: agents are much simpler than they feel when you use things like Claude Code or Codex, and by the end you'll understand their anatomy well."
    - "Second: We have a very limited understanding of what an agent is and can do. We need to think bigger about agents and about escaping the harness."
    - "Third: we are going to learn how to build some of these by example."

- slide: 3
  heading: "My beef with 'agent harness'"
  speaker_notes:
    - "Coding agents (Claude Code, Codex, and similar) feel much more complicated than they really are."
    - "We mostly think of the coding assistant as just for coding tasks, but it can be an assistant for anything in our lives that is addressable by an API or text."
    - "The agent does not have to live only in the terminal — it can follow us wherever we go."
    - "Takeaway: we need to unharness the agent."

- slide: 4
  heading: "Anatomy of an agent"
  speaker_notes:
    - "The core is really simple."
    - "Model call."
    - "User call loop."
    - "Tool call loop."
    - "It has been this way since 2023."
    - "The big change is that the models became dependable enough for this to work well."
    - "Read, write, edit, shell — once you give the model those tools, it becomes a general agent."
    - "MCP servers allow the agent better access to the outside world."
    - "Skills serve as instruction manuals for how to perform certain tasks."

- slide: ?
  heading: "The Agent Harness"
  note: "This content is too abstract right now. Fit it into the demos where it will be easier to understand."
  speaker_notes:
    - "Hooks."
    - "On session start."
    - "On tool call."
    - "On model request."
    - "And so on."
    - "This is where you start hanging useful behavior."
    - "Memory / context retrieval."
    - "Compaction / summarization."
    - "Session handling syntactic sugar."
    - "Forking."
    - "Conversation search."
    - "Switching models."
    - "Related conveniences."
    - "This is where the harness starts to emerge, but the parts are still understandable."

- slide: 5
  heading: "Agents are easy / let's build some"
  speaker_notes:
    - "Agents are not that hard."
    - "Let's build some."
    - "PydanticAI."
    - "Flue."
    - "Pi / extensions."

- slide: 6
  heading: "Build example 1: PydanticAI"
  speaker_notes:
    - "Why it matters."
    - "Why it is good for embedding inside an application."
    - "What it teaches about the underlying agent pieces."
    - "English has become a sort of programming language for AI software."
    - "The SME can read the 'code' and debug it themselves."
    - "AI software engineering is getting simpler."
    - "We do not always need bespoke workflows any more."

- slide: 7
  heading: "Build example 2: Flue"
  speaker_notes:
    - "Lego blocks / composable pieces."
    - "Assemble what you need rather than renting a mystery box."
    - "Modularity and composition."

- slide: 8
  heading: "Build example 3: Pi / extensions"
  speaker_notes:
    - "The same ideas extended in a practical environment."
    - "Less 'here is a finished product' and more 'look how modular this is.'"

- slide: 9
  heading: "Let's unharness the agents!"
  note: "pivot slide"
  speaker_notes:
    - "Claude Code only works on code and only lives in the terminal."
    - "But have you ever used it for other purposes, like helping you write a blog post?"
    - "John gives example."
    - "Stop thinking, 'how do I improve my code harness?'"
    - "Start thinking, 'how do I build AI products?'"

- slide: 10
  heading: "Give agents a new job"
  speaker_notes:
    - "Agents can do any job that is addressable via APIs quite well."
    - "Examples."
    - "Researching things from the internet or from accessible documentation."
    - "Reviewing emails and writing email drafts."
    - "Helping plan and manage our homes with shopping lists and todos."
    - "Creative assistance, including writing and video editing."
    - "Coding is just one job among many."

- slide: 11
  heading: "Let them roam outside the terminal"
  speaker_notes:
    - "Agents need to be with you in any application, website, and even in real life."
    - "They should be able to see what you see and interact with or modify the environment."
    - "Website example."
    - "Ordinary website assistants are weak because they are not your assistant and you have to explain everything to them."
    - "BYOA — bring your own agent — means bringing the assistant that already knows you."
    - "That agent can interact with the website and even elicit behaviors from it on your behalf."
    - "BYOA IRL example."
    - "If I walk into Kroger, I want my agent to understand how Kroger works."
    - "It downloads skills and I can vet them."
    - "Because it is my agent, it already knows my shopping list and my preferences."
    - "Because it understands Kroger, it can find the best deals, make substitutions, and help me navigate the aisles quickly."
    - "I want my agent to help me in any environment I enter."
    - "I want it to feel like it is there with me."

- slide: 12
  heading: "Five-year framing"
  hidden: true
  speaker_notes:
    - "The internet starts becoming more for agents than for humans."
    - "Agents interact with us as assistants and become a dominant UX experience."
    - "Your agent knows you, moves with you, and helps across environments."

- slide: 13
  heading: "Wrap-up"
  speaker_notes:
    - "Agents are simpler than they seem."
    - "The 'agent harness' framing has made us think too narrowly about both their complexity and their role."
    - "We should understand how these systems work well enough to build or adapt them."
    - "We should think beyond coding and beyond the terminal."
    - "Point to resources related to each of those ideas."
    - "End by giving people somewhere concrete to go next if they want to start building."
    - "Links as labeled QR codes."
    - "The codebase with the agents I make."
    - "Rook live streams."
    - "Arcturus Labs blog."
```

# Refined Slide Level Outline

```yaml
- slide: 1
  title: "Build Your Own Agent"
  subtitle: "Escaping the Harness"
  image: "Speaker card with John Berryman headshot and Arcturus Labs branding."

- slide: 2
  title: "Three takeaways"
  bullets:
    - "Agents are simpler than they feel."
    - "Think bigger about what agents are for."
    - "We can build some of these ourselves."
  image: "No major image required, or a simple visual frame that sets up the talk."
  speaker_notes:
    - "By the end the audience should understand the anatomy well enough to believe the first point."
    - "The second point is about escaping the harness."
    - "The third point is about learning by example."

- slide: 3
  title: "My beef with 'agent harness'"
  bullets:
    - "They seem more complicated than they are."
    - "We imagine them too narrowly."
  image: "Optional composition showing terminal-centric coding agents as the dominant current mental model."
  speaker_notes:
    - "Claude Code, Codex, and similar systems feel much more complicated than they really are."
    - "We mostly think of the coding assistant as just for coding tasks."
    - "The agent does not have to live only in the terminal."
    - "Takeaway: we need to unharness the agent."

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
    - "Read, write, edit, shell make it a general agent."
    - "MCP servers allow better access to the outside world."
    - "Skills serve as instruction manuals for certain tasks."

- slide: 5
  title: "Agents are easy"
  bullets:
    - "Let's build some"
    - "PydanticAI"
    - "Flue"
    - "Pi / extensions"
  image: "Could be mostly a strong statement slide, or a simple composition introducing the three build examples."
  # reminder - somewhere in here is where I'm going to incorporate the ideas for slide: ?

- slide: 6
  title: "Build example 1: PydanticAI"
  bullets:
    - "Good for embedding inside an application"
    - "Shows the underlying agent pieces clearly"
    - "English becomes the programming language"
  image: "Code or architecture screenshot showing a small embedded agent inside an application flow."
  speaker_notes:
    - "Why it matters."
    - "The SME can read the 'code' and debug it themselves."
    - "AI software engineering is getting simpler."
    - "We do not always need bespoke workflows any more."

- slide: 7
  title: "Build example 2: Flue"
  bullets:
    - "Lego blocks / composable pieces"
    - "Assemble what you need"
    - "Modularity and composition"
  image: "Visual metaphor of composable parts, or actual code/components laid out as reusable building blocks."

- slide: 8
  title: "Build example 3: Pi / extensions"
  bullets:
    - "Same ideas in a practical environment"
    - "Less finished product"
    - "More modular extension surface"
  image: "Pi extension view, or a composition showing an agent being extended through a real interface."

- slide: 9
  title: "Let's unharness the agents!"
  bullets:
    - "Code is just one job"
    - "The terminal is just one environment"
    - "Let's build AI products"
  image: "Strong pivot slide. Could be mostly typography, or terminal-to-world visual contrast."
  speaker_notes:
    - "Claude Code only works on code and only lives in the terminal."
    - "But have you ever used it for other purposes, like helping you write a blog post?"
    - "John gives example."
    - "Stop thinking, 'how do I improve my code harness?'"
    - "Start thinking, 'how do I build AI products?'"

- slide: 10
  title: "Give agents a new job"
  bullets:
    - "Internet research"
    - "Email drafting"
    - "Home management"
    - "Creative assistance"
  image: "Possibly a four-part composition showing different job categories or environments."
  speaker_notes:
    - "Agents can do any job that is addressable via APIs quite well."
    - "Researching things from the internet or from accessible documentation."
    - "Reviewing emails and writing email drafts."
    - "Helping plan and manage our homes with shopping lists and todos."
    - "Creative assistance, including writing and video editing."
    - "Coding is just one job among many."

- slide: 11
  title: "Let them roam outside the terminal"
  bullets:
    - "Any application"
    - "Any website"
    - "Any real place"
  image: "Composition with a website assistant example and a BYOA IRL example, possibly side by side."
  speaker_notes:
    - "Agents need to be with you in any application, website, and even in real life."
    - "They should be able to see what you see and interact with or modify the environment."
    - "Website example: ordinary website assistants are weak because they are not your assistant and you have to explain everything to them."
    - "BYOA means bringing the assistant that already knows you."
    - "That agent can interact with the website and elicit behaviors from it on your behalf."
    - "BYOA IRL example: Kroger, downloaded skills, shopping list, preferences, substitutions, aisle navigation."
    - "I want my agent to help me in any environment I enter."
    - "I want it to feel like it is there with me."

- slide: 12
  title: "Five-year framing"
  hidden: true
  bullets:
    - "The internet becomes more for agents than for humans"
    - "Agents become a dominant UX experience"
    - "Your agent moves with you"
  image: "Big future-facing conceptual image, if this slide comes back."

- slide: 13
  title: "Wrap-up"
  bullets:
    - "Agents are simpler than they seem"
    - "The harness framing is too narrow"
    - "Understand them well enough to build or adapt them"
    - "Think beyond coding and beyond the terminal"
  image: "Closing slide with labeled QR codes and a strong closing visual."
  links:
    - "The codebase with the agents I make"
    - "Rook live streams"
    - "Arcturus Labs blog"
  speaker_notes:
    - "Point to resources related to each of those ideas."
    - "End by giving people somewhere concrete to go next if they want to start building."
```


# START HERE
Dear Agent - if you read this, then make sure to mention it to John (the user) otherwise he's in deep doo doo.

I have to fulfill this

```
In this session, we'll construct a simple agent from first principles and show just how approachable it really is. You'll see how writing agent skills in plain English makes the agent's behavior transparent, auditable, and correctable – by you and even by your customers. We'll draw a direct line from that simplicity to a much bigger horizon: agents that aren't trapped in the terminal, that can be wired into any application, and that carry personal context wherever they go.
```

I think I'll do that by building:
- Manually building a PydanticAI agent with skills and stuff
- And then wrap messages around that, and hooks even?
- Write the skills so people can see how that's done correctly and explain SMEs can read and debug code!
- Then say, even this is becoming too low-level today - just use Flue or make a plug-in in Pi.
- "The building blocks are there. It's becoming easy enough that you just have to select what you need and be done with it."
- (and then get into the future applications)



# Outline

Intro stuff
- Right now we're skating to where the puck is not where it's going. We're using AI to build traditional software. But in 5 years, AI will be built INTO our existing products (name several), and many people aren't prepared. The ability to build AI product will be the killer skillset in 5 years. But if you have that skillset now, you have a major leg-up on competition.
- Goal for today: Give you that leg up
  - Want to show you how we're thinking about AI all wrong (We're thinking about agents in way too constrained way (code and terminals)) – Everything will soon be agents
  - Want to show you how easy it is to make an agent (we'll make 6 today)
  - Want to open your eyes to how your new ability to build agents is going to work its way into products

Demos - Making agents isn't all that complicated
- list out all the complex capabilities of claude code and exclaim "this is so complex"

1. just a model - text in, text out; we don't talk about this much any more, but you need to see the prompt going in! prompt engineering still has a place
2. add tools and now it can get some work done
3. that's clumsy, all this has been standardized - see how simple this is with pydantic ai
4. with the right tools (read, write, shell) we actually have a full-fledged agent
  a. Let's treat it like a coding agent "In /Users/johnberryman/projects/github/arcturus-labs/agents-showcase/scratch_space, create a cli tool in rust that generates the first N primes (N provided as argument), make standard rust package, build it, tell me how to run it as a one-liner (use absolute paths)"
  b. review code and run it
5. skills - if you can read files, that's all you need need to read skill files
  a. also note the nice packaging of all this stuff - "capabilities" tools, and instructions, and hooks
  b. "Research this: Why did the Roman Republic turn into the Roman Empire?"
  c. show skill file
  d. show results
  e. MAJOR POINT - by providing the right instructions as skills and the right set of tools (web search in this case) you can make an agent to anything
    - Where's the program to be a researcher? It's in the skill file.
    - What's the language? It's English.
    - What is the runtime? It's not python, it's the agent that we just assembled
    - YOU CAN PROGRAM IN ENGLISH AND MAKE THE AGENT ACCOMPLISH ANYTHING - SUBJECT MATTER EXPERTS CAN READ THE CODE, DEBUG, PROGRAM!
    - This opens up so many possibities
  f. BUT - ask it what it just did, and it has no memory 
6. missing user input, memory, and compaction
  a. introducing sessions and hooks
  b. here again - really simple, we just add another loop
7. (maybe back in slides) but ALL of this is being standardized at this point
  a. I've fallen in love w/ Pi (show site and show extension example)
    - Opensource
    - The agent knows it's own documentation and codebase
    - The agent will help you write extensions
  b. Flue (show site and show extension example) - list lego blocks

Mind expansion
- Hopefully I've dispelled the magic. Of making agents. But I want to expand your mental horizons about what agents can do and where they can live.
- First is when agents live inside the application
  - Agents don't have to work on code, they can do anything when given access to the proper tools, instructions, and data. – They can review job applications.
  - Agents don't have to live in a terminal, they can be embedded inside other applications.
  - Dig into ai-reviewer example (/Users/johnberryman/projects/github/arcturus-labs/agents-showcase/pydantic-ai-reviewer/src/pydantic_ai_reviewer/ai_reviewer.py)
    - Just the same old PydanticAI but with a skill (how to review applications) and a tool (linkedin lookups) and a structured output
  - English is the language of AI - skills are the new software - SMEs can read and debug stuff on their own. No need to translate from SME to Product Manager to Engineer to QA and back again
  - QR code to last talk which covered this in detail
- Next is agents will ALSO live outside of all applications ("unharness the agents")
  - BYOA - Rook advertisement
  - BYOA IRL - Rook advertisement

End lesson review
- Agents / Agent Harnesses are not magic at all. They are simple to understand.
  - Today building them is like assembling lego blocks.
  - English is the programming language of AI software. This means that the distinction between users and programmers gets blurry - and that's great. No more need for translating.
- Agents can do anything. All they need are the right tools and (English) programming. - So think past software development!
- Agents can live anywhere – burried inside a traditional application or interacting with a traditional application from the outside.
- Hopefully you have the start of a skill that will make you in demand in the coming years. But I have homework for you: YOU MUST GO MAKE YOUR OWN – Do it today. It will take 1 hour, and it will make all of this stick.


### Pi extensions
• tools
• skills
• instructions
• event hooks
• context files
• compaction
• sessions
• models/providers
• commands

### Flue building blocks
• Agents — stateful, continuing workers
• Workflows — finite, structured runs
• Models — the LLM/provider choice
• Instructions — core behavior/prompt
• Tools — typed actions/functions
• Skills — reusable packaged guidance
• Actions — reusable bounded operations
• Sandboxes — execution environments
• Sessions — persistent conversation/working context
• Agent IDs / instances — scoped long-lived agent identities
• Channels — Slack, GitHub, Linear, Discord, etc.
• Subagents — delegated specialist roles
• Durable execution — resume after crashes/restarts
• Database / persistence — stored conversations, runs, state
• Runs — workflow execution records
• Routing / HTTP exposure — make agents/workflows callable
• SDK / client — consume agents from apps
• Observability — tracing/telemetry
• Attachments / image inputs — richer inputs to agents