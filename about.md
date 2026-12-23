---
title: About
# Who I am in one line, for search results and the Person structured data
# (_includes/person.html).
description: >-
  Engineer and researcher in AI and data systems. Apache DataFusion PMC member,
  co-founder and former CEO of Synnada, and Stanford Ph.D.
permalink: /about/
collapse_sublists: true
---

{% include portrait.html class="portrait-about" sizes="(max-width: 34rem) 112px, 160px" %}Hello 👋 I'm [{{ site.author.name }}]({{ site.resume.url | relative_url }} "Resume (PDF)")<span class="file-note">(resume, updated {{ site.resume.updated | date: "%b %-d, %Y" }})</span>. Most recently, I was co-founder and CEO of [Synnada](https://www.synnada.ai/), where we built data and AI infrastructure: [ML model compilers](https://patents.google.com/patent/US12705037B1/en), SQL query engines and execution harnesses for agents. I'm a PMC member of [Apache DataFusion](https://datafusion.apache.org/), and a co-author of its [SIGMOD 2024 paper](https://dl.acm.org/doi/10.1145/3626246.3653368). I hold a [Ph.D.](https://searchworks.stanford.edu/view/11061412) from Stanford, and I like working where research meets systems that people actually run. I'm taking a few months off before what's next.

## Work

- **Co-founder and CEO, Synnada** (2022–2026). Built data and AI infrastructure across query engines, ML compilers and agents.
  - **Apache DataFusion:** Brought streaming execution to DataFusion, with [pruning symmetric hash joins](https://synnada.medium.com/general-purpose-stream-joins-via-pruning-symmetric-hash-joins-94cc69a4847) and [streaming window queries](https://synnada.medium.com/running-windowing-queries-in-stream-processing-93068d3a5). Led an [overhaul of its equivalence and ordering system](https://github.com/apache/datafusion/pull/16217).
  - **Aras:** Synnada's streaming-first extension of DataFusion. It runs ordinary PostgreSQL-style SQL over both static data and live streams like Kafka and Kinesis, with no special dialect, and adds [order-preserving sliding window joins](https://synnada.medium.com/the-sliding-window-hash-join-algorithm-efficiently-joining-infinite-streams-with-order-preservation-379d115c8499), checkpointing and recovery, watermarks and cost-based join ordering for bounded-memory streaming. Its novel *aggregative joins*[^aggjoin] fuse aggregations into joins, making hard aggregate-over-join queries cheap.
  - **Mithril:** An ML compiler that treats models the way a query engine treats queries. It optimizes one logical model (inferring static values, pruning unused paths, removing duplicate computations), flattens it, and lowers it to JAX, PyTorch, NumPy, MLX, GGML, C or CUDA as standalone, readable code. It generates gradients itself where the backend has none, drives symbolic shape and type inference with a constraint solver, and supports unified model/data parallelism. Granted [U.S. Patent 12,705,037](https://patents.google.com/patent/US12705037B1/en).
  - **Agentia:** An agent harness in which tools pass native Python objects to each other by reference, so the model sees short previews instead of full printouts. Each call sends a stable, cacheable prefix plus a small state tail, and only the chat log rolls over, so Agentia never needs compaction. It schedules each batch of tool calls by analyzing data flow and resource access, runs them along the critical path with maximal parallelism, rejects nondeterministic writes, and catches agents stuck in loops.
  - **Recurse:** A serverless platform for verification-driven discovery, such as auto-research, design search and performance tuning. It takes a set of Python functions with type annotations, a system prompt and independent verifiers, runs the resulting agent on Agentia in a sandbox, and feeds measurements back until a check accepts a result. The platform deploys the agent as an MCP server for use by other agents[^mcp]. Coding agents build these agents themselves using the Recurse skill.
- **Senior Software Engineer, Meta** (2020–2021). Worked on Instagram's ML signals for content ranking and for detecting policy-violating content, and on Meta's content taxonomy and labeling.
  - **Reels diversity:** Reels, Instagram's then-new answer to TikTok, struggled with content diversity. Designed a *knob* in Instagram's ranking that trades diversity off against content already known to interest each user.
  - **Drift detection for safety models:** Bad actors adapt to Meta's safety models, so Instagram needed to know when a model stops tracking the real distribution of policy-violating content and needs retraining. Shipped Online Score Distribution Tracking (OSDT), which applies [conformal prediction](https://en.wikipedia.org/wiki/Conformal_prediction) to a model's live scores to produce a reliable decorrelation signal.
  - **Soft labels and labeler quality:** Before LLMs, Meta labeled large amounts of data against a concept taxonomy to train its ranking models, but human labelers made enough errors to hurt those models. Developed a Bayesian method that pools several labelers per item to learn soft labels and each labeler's accuracy at the same time.
- **Founder, Gordius Technologies** (2019–2021). Built an algorithmic trading system for arbitrage, ML-driven market making and short-term speculative trading across multiple currencies and exchanges, on streaming-first data and ML infrastructure.
- **Staff Software Engineer, Naver Labs** (2018–2019). Worked on [SLAM](https://en.wikipedia.org/wiki/Simultaneous_localization_and_mapping) for safety-critical autonomous urban air vehicles.
- **Member of the Technical Staff, OptumSoft** (2016–2018). Built time-series analytics, anomaly detection, and fault detection/diagnosis with semi-supervised and unsupervised ML for industrial IoT.
- **Software Engineer, Striim** (2014–2016). Built online (incremental) ML for streaming data: forecasting, classification, recommendation, clustering and hyperparameter optimization.
- **Education:** M.S. (2010) and Ph.D. (2015) in Electrical Engineering at Stanford (with [Mark Horowitz](https://profiles.stanford.edu/mark-horowitz)). Thesis: [*Analog Circuit Start-up Behavior Analysis: An Interval Arithmetic Based Approach*](https://purl.stanford.edu/bq661ps6144). B.S. in Electrical/Electronics Engineering and in Computer Engineering at METU (2008).

## Elsewhere

You can find me on [GitHub](https://github.com/{{ site.social.github }}), [LinkedIn](https://www.linkedin.com/in/{{ site.social.linkedin }}) and [X](https://x.com/{{ site.social.x }}).

Some talks, interviews and writing:

- [Building a Unified Compute Engine with Apache DataFusion](https://www.youtube.com/watch?v=GruBeVDoWq4), a talk at the DataFusion meetup in Amsterdam, part of Xomnia's Data & Drinks series (2025). The recording covers the whole evening; my talk is the second one.
- [Towards "Unified" Compute Engines: Opportunities and Challenges](https://db.cs.cmu.edu/events/building-blocks-synnada-mehmet-ozan-kabak), a talk at the CMU Database Group's Building Blocks seminar (2024).
- [One Compute to Rule Them All: Unifying Data & AI Workflows with DataFusion](https://www.youtube.com/watch?v=qnorYSe7hFE), a talk at the first European DataFusion meetup in Belgrade (2024). [Slides](https://docs.google.com/presentation/d/1i7l7bslZp3rRx0_S9ejFTC5ChyvS2bYS).
- [Apache Arrow DataFusion: A Fast, Embeddable, Modular Analytic Query Engine](https://dl.acm.org/doi/10.1145/3626246.3653368), SIGMOD 2024.
- [AI application development and risk management](https://www.striim.com/blog/unraveling-a-complex-world-of-ai-application-development-and-risk-management-with-mehmet-ozan-kabak/), an interview on Striim's *What's New in Data* podcast (2024).
- [Ozan from Synnada, about Arrow DataFusion, Rust, databases, SQL and AI](https://www.youtube.com/watch?v=EBRZfN5eEi8), an interview with Jove Zhong on the *Streaming Caffeine* podcast (2023).

In Turkish:

- [Kurumlar için egemen yapay zekâ](https://www.youtube.com/watch?v=B_3TkiqZBwE&t=1860s), my segment on journalist Nevşin Mengü's daily news show *Bugün Ne Oldu?*, on what it takes for an institution in Turkey to run AI in a small data center of its own, and what it costs (2026).
- [Yapay zeka insanlığı böldü](https://www.nefes.com.tr/yapay-zeka-insanligi-boldu-150488), a *Nefes* newspaper story on fears that AI could end humanity, with me among the experts it asked (2026).
- [From San Francisco Bay Area to Ankara: Story of Synnada.ai](https://luma.com/cox5p483), a talk at AI Meetup Ankara #3 (2024).
- [Ozan ve Samican ile Synnada'nın Var Olma Yolculuğu](https://www.spreaker.com/episode/ozan-ve-samican-ile-synnada-nin-var-olma-yolculugu--48535544), with my Synnada co-founder Samican Tandoğdu on the *Üretim Bandı* podcast (2022).
- [Synnada ekibiyle gerçek zamanlı veri sistemleri ve yapay zekâ](https://www.spreaker.com/episode/2-13-synnada-ekibiyle-gercek-zamanli-veri-sistemleri-ve-yapay-zekayi-konustuk--48386423), with Samican on the *Girişimci Muhabbeti* podcast (2022).
- [Silikon Vadisi'ndeki Türkler anlattı](https://www.indyturk.com/node/37941), an *Independent Türkçe* interview series with Turks in Silicon Valley about how they got there and what the move meant to them (2019).

[^aggjoin]: Similar to [groupjoins](https://www.vldb.org/pvldb/vol4/p843-moerkotte.pdf), an aggregative join fuses an aggregation into the join below it: the join folds rows into running aggregate states and drops them, so it never materializes the join result. This makes hard aggregate-over-join queries cheap, and keeps them in bounded memory even when Aras can prune only one side of a streaming join.

[^mcp]: In the sense of exposing an agent itself as an MCP server, so that other agents and MCP clients can call it as a tool. For an example of this approach, see [Agent as MCP server](https://adk.dev/tools-custom/mcp-tools/agent-as-server/) in Google's Agent Development Kit docs.
