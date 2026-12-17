---
title: "Agent harness design: squeezing from two ends"
date: 2026-03-09
description: "Better models make sensible actions more likely; better harnesses make corrective actions more effective, and the two compound. As models keep improving rapidly, the harness techniques that last don't patch a model's mistakes; they shape the agent's environment."
image: /assets/figures/agent-harness-design/cover.png
banner: agent-harness-design/banner.svg
audience: "practicing engineers who design agent harnesses"
tags: [harness, agents, ai, llm]
updates:
  - Revised the original text to follow my new writing guide, with no change to its claims
  - Added references to related work published before the original post, and replaced a few links with dated or better-fitting sources
  - Added phone layouts of the two figures
---

Building capable agents is a game played from two ends: Better models generate sensible actions with higher probability; better harnesses induce corrective actions more effectively. This post is about the harness side: what it means to design one well, and what that looks like in practice.

## A mental picture for agent harnesses

To understand what a harness is doing, it helps to be precise about what an LLM is doing. Three ideas frame this:

1. The LLM is a probabilistic generator of reasoning tokens and actions, such as tool calls, structured responses and free-form text. These actions ultimately receive "feedback" from the external world: tool return values, errors, user responses, rewards.
2. That feedback takes many forms: syntactic errors from simple LLM mistakes, inconsistencies between new and previous results in a computational chain, rewards for achieving certain outcomes.
3. The harness is a [finite state machine](https://en.wikipedia.org/wiki/Finite-state_machine) (FSM) that controls all feedback paths and formats that feedback to steer the LLM's probabilistic generation toward desirable trajectories.[^stateflow][^manus]

If the harness can discourage undesirable trajectories more effectively than the underlying LLM's propensity to produce them, the agent makes meaningful progress. This is the squeeze: Every improvement to the harness buys capability independently of model quality, and the two compound.[^swe-agent][^deep-agents]

The harness designer has four levers to pull:

- **FSM design**: what states exist, what triggers transitions, and what the LLM sees at each state.
- **Schema design**: how LLM responses are structured and constrained to extract reliable signal.
- **Error surfacing**: how failures are detected, formatted, and fed back to steer recovery.
- **Reward design** (where applicable): how outcomes are scored to shape long-horizon behavior.

The rest of this post develops each of these in turn.

## FSM design

The FSM is the skeleton of the harness; it determines what states the agent can be in, what information is available at each state, and how the agent transitions between them. Two design decisions that pay off well in practice stand out:

1. The harness must render the agent's state into the context window at every thinking step. This is passive feedback that shapes every LLM call, and its quality is easy to underestimate.
2. Error recovery should be a first-class, well-thought-out FSM state rather than an inline step in the main loop. The distinction keeps recovery logic clean and independently evolvable, and makes it easier to categorize exceptional cases to steer the LLM effectively.

<figure class="diagram"><div class="scroll">{% include figures/harness-fsm.svg %}{% include figures/harness-fsm.narrow.svg %}</div>
<figcaption>A harness as an FSM. The state names are arbitrary, chosen for illustration. Errors never loop back inline: They pass through a dedicated recovery state, which either feeds them back to the LLM or stops.</figcaption></figure>

### State rendering

Feedback flows not just through error messages but through the LLM's view of the agent's state. At each thinking step, the harness renders that state into the context window: notes, stored objects ([more on this later](#interpreter-memory-as-the-agents-native-environment)), artifacts and so on. How the harness structures, orders or compacts that rendering directly influences the LLM's next action.

State rendering is a feedback design decision that is easy to overlook. A rendering that buries the most relevant information deep in a wall of text,[^lost][^context-rot] or that uses inconsistent formatting across sections, degrades the LLM's ability to reference its own work correctly. Conversely, a well-structured rendering is passive feedback that continuously orients the LLM. It has clear section boundaries and consistent representations, and its eviction and compaction policies preserve recency.[^memgpt] Because state rendering decides what the LLM sees in every state, it belongs to FSM design as a whole rather than to any single state.

### Error recovery as a first-class FSM state

When validation or execution fails, the simplest response is to append the error to the conversation and re-prompt. This works, but it conflates two distinct concerns: the main loop (think, act, observe)[^react] and the recovery logic (decide how to respond to failure). Inline handling becomes hard to reason about and extend as recovery logic grows more complex: Different error types warrant different responses, some failures should escalate to the user, and others should cause the agent to give up gracefully.[^effective-agents]

A cleaner design promotes error recovery to a dedicated FSM state. When a failure occurs, the FSM transitions to the recovery state, which formats the error, applies recovery-specific logic (retry, escalate, or abort), and transitions back to the appropriate next state. The main loop stays clean, and recovery strategies can evolve independently. Each failure mode that matters in practice (tool errors, LLM refusals, dependency failures, unrecoverable state) gets a well-defined path rather than ad-hoc branching in the middle of the main loop.

A dedicated recovery state is also the natural place to detect loops. The characteristic failure of a naive retry policy is an agent issuing the same broken call over and over, receiving the same error each time.[^stuck] Keeping separate error budgets per error type, and treating a repeated identical failure as a signal to change strategy or escalate rather than to retry, turns recovery from a blind loop into a decision.

## Schema design

Schema design is the harness designer's primary tool for expressing behavioral expectations. A well-designed schema eliminates entire error classes before any validation code runs, exposes the right abstractions to the LLM, and encodes contracts the LLM cannot violate structurally. Two aspects are worth developing: making interpreter memory a first-class schema concept to eliminate object conversion errors, and using schema constraints to enforce multi-state behavioral contracts precisely.

### Interpreter memory as the agent's native environment

Making interpreter memory the agent's native environment has two equally important benefits.[^python]

The first is eliminating *object conversion* errors. Tool functions take arguments as JSON (strings, numbers, nested objects), which the harness must convert into actual Python objects before calling the function, then serialize the return value back to JSON for the LLM. Each round trip is an opportunity for mistakes: the wrong type, a nested structure the LLM mis-specifies, a value that serializes differently than the LLM expects. The solution is to assign each stored object a string key, its *storage key*, and let tool arguments reference those keys directly.[^ml-tool-bench] The LLM then manipulates Python objects through [symbolic handles](https://en.wikipedia.org/wiki/Handle_(computing)), never touching their serialized form. This *structured pointer* pattern sits between raw JSON arguments and full code generation on the complexity spectrum: The LLM doesn't write code, yet it doesn't serialize everything just to call a function.

```python
# Tools are plain Python functions; type hints become the JSON schema.
def load_table(path: str) -> DataFrame: ...
def summarize(table: DataFrame, by: str) -> DataFrame: ...

# Without storage keys, the LLM must spell the table out as JSON:
{"name": "summarize",
 "arguments": {"by": "region",
               "table": [{"region": "EMEA", "q3": 1204331}, ...]}}

# With storage keys, results stay in interpreter memory
# and the LLM passes handles instead:
{"name": "load_table",
 "arguments": {"path": "sales/q3.parquet", "save_as": "sales"}}
{"name": "summarize",
 "arguments": {"by": "region", "substitutions": {"table": "sales"}}}

# A bad handle is caught before any tool runs:
# Storage key 'sales' not found for parameter 'table' in tool 'summarize'
```

The second benefit is that it unlocks non-serializable objects as first-class values. Many useful Python objects cannot survive a round trip through JSON at all: dataframes, model weights, database cursors, compiled graphs. With interpreter memory as the native environment, the LLM can receive, store, pass between tools, and compose these objects freely, limited only by what the tools themselves can do. That significantly expands the range of tasks an agent can handle without requiring the harness to flatten everything into a JSON-compatible representation.[^taskweaver]

Both benefits compound over long-horizon tasks: Conversion mistakes and representational limitations accumulate with every step, so eliminating both classes early keeps the agent on track. Making this work cleanly is a schema design problem: The tool schema must show where the LLM can save a result under a storage key and where it can pass a key in place of an argument, so the LLM knows the mechanism exists and how to use it.

### Schema as behavioral contract

A schema that is too permissive passes the burden of correctness onto later validation layers. The key principle for avoiding that is to make schema states *structurally* distinct, not conventionally distinct. Whenever a field has multiple meaningful states, the first instinct is often to overload a single type, say by using an empty string as a [sentinel](https://en.wikipedia.org/wiki/Sentinel_value) for "no value." But this forces the LLM to learn and respect a convention rather than encoding the distinction in the schema itself. A better design gives each state its own structural form,[^tagged] so that the schema can reject violations without any custom validation code, and the LLM can express intent precisely.

Schema expressiveness and model compatibility are often in tension. More expressive schemas, with disjunctive types such as [`oneOf`](https://json-schema.org/understanding-json-schema/reference/combining), per-value descriptions and rich constraints, give the LLM better guidance, but not every provider supports them the same way.[^jsonschemabench] Simpler, flatter schemas are more portable but shift the burden of disambiguation onto the LLM's training. The right balance depends on the models you target and how much precision you can encode elsewhere.

Finally, an agent harness has more than one schema surface: The LLM's structured reasoning response (what action it intends to take) and its tool call arguments are separate channels with separate validation concerns. Treating them as one problem leads to recovery logic that handles both failures the same way. That is a mistake, since a malformed reasoning response and a bad tool argument are fundamentally different error types that warrant different responses.

## Error surfacing

Error surfacing is where the harness does most of its active steering work. The goal is to catch failures as early as possible, with messages targeted enough to point the LLM toward a correction rather than merely reporting that something went wrong. Three distinct strategies contribute: exploiting the natural error output of code execution, layering validation across multiple phases before any tool runs, and enforcing tool scheduling and dependency constraints to prevent illegal execution orderings before they produce silent failures.

### Code generation

Whether due to inherent predictable structure, the abundance of training data, or some other fundamental reason, LLMs are *great* at generating code.[^codeact][^code-mode] More importantly for harness design, running code almost always produces concrete, actionable errors on failure. Even a syntax error tells the LLM exactly what went wrong and where. That makes code execution one of the most effective error surfacing strategies available.

Strictly speaking, choosing code over discrete tool calls is as much an *action space* decision as an error surfacing one: It changes what the LLM can express in a single thinking step, and how many tools it needs at all. But its biggest payoff for the harness designer is on the error side.

Frameworks that adopt code generation already need fewer tools: Vercel [removed 80% of its agent's tools](https://vercel.com/blog/we-removed-80-percent-of-our-agents-tools), and Anthropic offers [programmatic tool calling](https://www.anthropic.com/engineering/advanced-tool-use).

### Layered validation

Schema constraints are the first line of defense, but they cannot catch everything, particularly semantic errors that are contextually wrong but structurally fine. A simple example is a tool argument that references a storage key that does not exist yet. A well-designed harness adds validation in layers, each catching a different error class at the earliest possible moment:

1. **Schema enforcement**: The harness rejects structurally invalid responses immediately, before any processing.
2. **Parse-time checks**: When the harness parses the response as a whole, it catches values that are individually schema-valid but mutually contradictory, because they break a cross-field constraint that the schema cannot express.
3. **Pre-execution validation**: Before any tool runs, the harness checks that arguments are consistent with the current execution context: whether storage keys exist or a preceding call will create them, whether required parameters are present, and whether dependencies are acyclic.
4. **Type coercion and argument validation**: The harness converts tool arguments from JSON to the expected Python types and reports any mismatch.

Increasingly, there is a layer zero as well: constrained decoding.[^guided] When a provider's strict structured-output mode masks invalid tokens during generation, schema violations cannot occur at all, and the first layer becomes a guarantee rather than a check. The expressiveness tension from [Schema as behavioral contract](#schema-as-behavioral-contract) bites hardest here: Strict modes support only a subset of JSON Schema,[^strict] and constructs like `oneOf` are often outside it.

Catching errors early matters because tool calls may be expensive or have side effects: An error caught in pre-execution validation avoids running one or more tools only to fail partway through. More importantly, each layer can produce a precisely targeted error message: `storage key 'result' not found` is more corrective than `tool call failed`.[^tools-for-agents] The harness gets multiple opportunities to steer the LLM back toward a valid trajectory before anything expensive happens.

### Tool scheduling and concurrency

LLMs often issue bursts of tool calls in a single thinking step. If those calls are independent, running them concurrently reduces cycle time significantly; if they have dependencies, the harness must serialize them correctly or detect invalid orderings.[^llmcompiler] Functional programming offers a useful lens here: If each tool declares whether it is [pure](https://en.wikipedia.org/wiki/Pure_function) (no side effects, result depends only on inputs) and whether it writes to shared state, the harness can determine a valid execution order automatically.[^topo] When the LLM requests an ambiguous ordering, the harness can generate a precise, corrective error rather than silently producing a wrong result. Two tools that both write to the same storage key without a dependency between them are an example.[^waw]

<figure class="diagram"><div class="scroll">{% include figures/tool-dependencies.svg %}{% include figures/tool-dependencies.narrow.svg %}</div>
<figcaption>Three tool calls from one thinking step (names chosen for illustration). Calls 1 and 2 share no storage keys, so they run in parallel; call 3 reads both keys, so it waits.</figcaption></figure>

This is the error surfacing lever applied at the scheduling layer: The harness understands tool semantics well enough to catch a class of LLM mistakes before they cause silent failures downstream.

## Reward design

Reward design is the fourth lever: how outcomes are scored to shape long-horizon behavior. It is most visible in [reinforcement learning](https://en.wikipedia.org/wiki/Reinforcement_learning) settings, where the harness must define what constitutes progress and encode that as a signal the training process can act on. But it is not confined to training: Verifiers, test suites and LLM judges score outcomes at inference time too, and a harness can use those scores to choose between candidate attempts[^verifiers] or to trigger self-correction.[^reflexion] A thorough treatment deserves its own post and is outside the scope of this one; the three levers above apply regardless.

## Where this leaves us

The four levers compound. A more precise schema reduces the error rate before validation runs; layered validation catches what the schema misses; a dedicated recovery state handles what validation misses; and good state rendering maintains LLM orientation throughout. Each improvement is independent of model quality, and together they multiply the effect of model improvements.

Not every harness gain is permanent, though. The [bitter lesson](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) applies here too: Scaffolding that compensates for a specific model weakness (heavy validation of outputs that a newer model rarely gets wrong, for instance) tends to be absorbed as models improve.[^less-prescriptive] The levers that last are the ones that shape the agent's *environment* rather than patch its mistakes: what state it sees, how its actions are typed and scheduled, and how failures are routed.

Through this lens, the current trend toward code generation is a shift in which levers matter most: Code execution produces such high-quality error feedback that it partly compensates for weaker schema and validation design. However, it doesn't eliminate the other levers. State rendering, FSM structure and scheduling remain relevant whether the LLM calls tools or writes code.

Both ends of the squeeze have plenty of room to improve: Models will keep getting more capable, and harness design is still a relatively young "discipline" with open problems. As the two advance together, agents will be able to take on tasks of greater scope, duration[^metr] and consequence.

[^stateflow]: StateFlow frames LLM task solving the same way: as a state machine whose transitions follow heuristic rules or decisions made by the LLM. Wu et al., [StateFlow: Enhancing LLM Task-Solving through State-Driven Workflows](https://arxiv.org/abs/2403.11322), 2024.

[^manus]: Manus describes a production harness built this way: It "uses a context-aware state machine to manage tool availability". Yichao "Peak" Ji, [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus), Manus blog, 2025.

[^swe-agent]: SWE-agent is a clean demonstration: With the model held fixed, redesigning only the agent–computer interface (its commands, feedback format and guardrails) substantially improved results on software engineering tasks. Yang et al., [SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793), NeurIPS 2024.

[^deep-agents]: LangChain reports the same effect on a production coding agent: With the model fixed at GPT-5.2-Codex, harness changes alone raised its Terminal Bench 2.0 score from 52.8 to 66.5. Vivek Trivedy, [Improving Deep Agents with harness engineering](https://www.langchain.com/blog/improving-deep-agents-with-harness-engineering), LangChain blog, 2026.

[^lost]: Models are measurably worse at using information placed in the middle of a long context than at its beginning or end. Liu et al., [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172), TACL 2024.

[^context-rot]: Length alone hurts too: Across its experiments, "model performance consistently degrades with increasing input length". Hong et al., [Context Rot: How Increasing Input Tokens Impacts LLM Performance](https://www.trychroma.com/research/context-rot), Chroma Technical Report, 2025.

[^memgpt]: MemGPT is an early example of both: When the context fills up, it evicts the oldest messages from a queue of recent history and compresses them by recursive summarization. Packer et al., [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560), 2023.

[^react]: This interleaving of reasoning and acting was popularized by Yao et al., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629), ICLR 2023.

[^effective-agents]: Anthropic recommends both: Agents "can then pause for human feedback at checkpoints or when encountering blockers", and stopping conditions, such as a maximum number of iterations, keep them under control. Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), 2024.

[^stuck]: OpenHands detects this pattern explicitly: Its stuck detector looks for the same action repeated with the same observation, or with errors. OpenHands, [`stuck.py`](https://github.com/OpenHands/OpenHands/blob/0.9.0/openhands/controller/stuck.py), version 0.9.0, 2024.

[^python]: This post focuses on Python-based agents, but the pattern applies broadly.

[^ml-tool-bench]: ML-Tool-Bench uses a similar scheme for machine learning agents: Agents store intermediate results in memory under names they choose, and "pass complex objects to tools by specifying the name under which the object is stored". Chittepu et al., [ML-Tool-Bench: Tool-Augmented Planning for ML Tasks](https://arxiv.org/abs/2512.00672v1), 2025.

[^taskweaver]: TaskWeaver makes the same case for code-first agents: Most frameworks encode rich data structures as strings or JSON in the prompt, which can lead to "increased error rates", while TaskWeaver keeps native ones such as pandas DataFrames. Qiao et al., [TaskWeaver: A Code-First Agent Framework](https://arxiv.org/abs/2311.17541), 2023.

[^tagged]: In type-system terms, a [tagged union](https://en.wikipedia.org/wiki/Tagged_union) (sum type). The same principle is often summarized as "make illegal states unrepresentable": Yaron Minsky, [Effective ML Revisited](https://blog.janestreet.com/effective-ml-revisited/), Jane Street blog, 2011.

[^jsonschemabench]: A benchmark of structured-output engines finds significant differences in which JSON Schema features each supports; closed-source providers implement "only a subset of JSON Schema features that they can reliably support". Geng et al., [JSONSchemaBench: A Rigorous Benchmark of Structured Outputs for Language Models](https://arxiv.org/abs/2501.10868), 2025.

[^codeact]: Wang et al., [Executable Code Actions Elicit Better LLM Agents](https://arxiv.org/abs/2402.01030), ICML 2024. They find that letting agents act through executable Python outperforms JSON or text tool calls.

[^code-mode]: Cloudflare reports the same and points to training data: "LLMs are better at writing code to call MCP, than at calling MCP directly", and they "have an enormous amount of real-world TypeScript in their training set". Kenton Varda and Sunil Pai, [Code Mode: the better way to use MCP](https://blog.cloudflare.com/code-mode/), Cloudflare blog, 2025.

[^guided]: Willard and Louf, [Efficient Guided Generation for Large Language Models](https://arxiv.org/abs/2307.09702), 2023.

[^strict]: For example, OpenAI's strict mode constrains the model "to only tokens that would be valid according to the supplied schema" and "allows only a subset of JSON Schema". OpenAI, [Introducing Structured Outputs in the API](https://openai.com/index/introducing-structured-outputs-in-the-api/), 2024.

[^tools-for-agents]: Anthropic gives the same advice for tool design: "prompt-engineer your error responses to clearly communicate specific and actionable improvements, rather than opaque error codes or tracebacks". Anthropic, [Writing effective tools for agents — with agents](https://www.anthropic.com/engineering/writing-tools-for-agents), 2025.

[^llmcompiler]: LLMCompiler exploits this: It plans a burst of tool calls as a DAG of interdependent tasks and runs independent ones concurrently, with latency speedups of up to 3.7x. Unlike the harness here, it asks the LLM to plan the graph. Kim et al., [An LLM Compiler for Parallel Function Calling](https://arxiv.org/abs/2312.04511), ICML 2024.

[^topo]: Given declared dependencies, every [topological ordering](https://en.wikipedia.org/wiki/Topological_sorting) of the call graph is valid, and calls with no path between them can run concurrently.

[^waw]: Processor designers know this as a [write-after-write hazard](https://en.wikipedia.org/wiki/Data_dependency).

[^verifiers]: An early example: Generate many candidate solutions and "select the one ranked highest by the verifier". Cobbe et al., [Training Verifiers to Solve Math Word Problems](https://arxiv.org/abs/2110.14168), 2021.

[^reflexion]: Reflexion agents "verbally reflect on task feedback signals", scalar or free-form, and keep the reflections in memory for later trials. Shinn et al., [Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366), 2023.

[^less-prescriptive]: Anthropic observes the same in agent engineering: "smarter models require less prescriptive engineering, allowing agents to operate with more autonomy". Anthropic, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), 2025.

[^metr]: METR tracks this directly: The length of software tasks (measured by how long they take humans) that frontier agents can complete has been growing exponentially. Kwa et al., [Measuring AI Ability to Complete Long Software Tasks](https://arxiv.org/abs/2503.14499), NeurIPS 2025.
