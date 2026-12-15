---
title: "Sovereign AI with its own power, at two scales"
date: 2026-12-13
description: "What an air-gapped LLM service with a power plant of its own costs, worked out from headcount to hardware, power and money, with two reference cases in Turkey: Aselsan's 10,000 engineers and a group of defense companies. Every input is open to change."
audience: "individuals and organizations that design or aim for sovereign or independent AI deployments"
tags: [ai, infrastructure, energy, turkey]
updates:
  - Named the cost per engineer as the total cost of ownership and clarified several sentences
live: sovereign-ai-with-own-power
toc: true
---

*I compiled all the information and data in this post from [public sources](#control-panel).*

What does it cost an institution to run AI of its own? This post looks at a deployment that runs [open-weight](https://en.wikipedia.org/wiki/Open_weights) models on the institution's own hardware, has no connection to the internet and needs none, and makes its own power in a plant beside it, so it keeps running through grid outages.

With the default values, the [total cost of ownership](https://en.wikipedia.org/wiki/Total_cost_of_ownership) comes to {% live aselsan.own.perEngMonth usd 2 %} per engineer per month for an institution of {% live aselsan.engineers %} engineers and {% live group.own.perEngMonth usd 2 %} for a group of institutions with {% live group.engineers %}. Most of that is staff and servers, and power is only {% live aselsan.powerShare pct %} of it. {% liveif shift_sets_size %}How many servers an institution needs depends mostly on how much of its engineers' work can wait for quiet hours.{% endliveif %}{% liveif !shift_sets_size %}With the current values, demand is small enough that the number of servers hardly depends on how much of the engineers' work can wait for quiet hours.{% endliveif %}

An estimate like this needs concrete numbers at every step, so the analysis follows one country and two reference cases throughout: Turkey, whose AI policy names digital sovereignty as a principle; Aselsan, its largest defense electronics company, as one large institution; and seven of its large defense companies as a group sharing one deployment. They are here because their numbers are public, and the [control panel](#control-panel) lets you put in your own.

Both cases assume engineers use coding agents {% liveif usage_heavy %}as heavily as the busiest tenth of GitHub Copilot users do today{% endliveif %}{% liveif usage_typical %}as much as the median GitHub Copilot user does today{% endliveif %}{% liveif usage_between %}somewhere between the median GitHub Copilot user and the busiest tenth{% endliveif %}. The service then costs {% live aselsan.own.capexTotal usd auto %} up front for Aselsan and {% live group.own.capexTotal usd auto %} for the group. Both cases use the same building block, NVIDIA B300 servers in containers with their own cooling, set next to a plant of solar panels, batteries and a generator; only the number differs: {% live aselsan.n %} servers for Aselsan and {% live group.n %} for the group.

These sizes assume that the institutions move {% live x.shift pct %} of the work, such as long agent runs, out of the busy hours. Work bunches into {% live x.work_hours %} of the week's 168 hours, so a service sized for the busiest hour would sit {% live idleNoShift pct %} idle over the week if no work moved.

Independence from the grid costs {% live aselsan.premium usd auto %} more up front for Aselsan and {% live group.premium usd auto %} for the group. For Aselsan, the power the plant saves and sells {% liveif aselsan_plant_close %}about repays it over its life{% endliveif %}{% liveif aselsan_plant_cheaper %}repays it and more over its life{% endliveif %}{% liveif aselsan_plant_dearer %}repays only part of it over its life{% endliveif %}; for the group, it {% liveif group_plant_close %}about repays it too{% endliveif %}{% liveif group_plant_cheaper %}repays it and more{% endliveif %}{% liveif group_plant_dearer %}repays only part of it{% endliveif %}. What the plant buys is a service that keeps running through an outage. In short:

{% liveblock summary %}

Every number this post computes comes from an analysis model that runs in your browser; its code is in this site's [repository](https://github.com/ozankabak/ozankabak.github.io/tree/master/code/sovereign-ai-with-own-power). The control panel at the end lists every input with its source or the reason for my estimate. Changing an input recomputes the text, the tables and the figures. Where the text makes a judgment, it names the inputs the judgment rests on, so you can see when your values overturn it.

I wrote this for people who plan such builds, or who want to evaluate plans others make: someone comfortable with a spreadsheet and the basic vocabulary of LLMs and electricity, but not necessarily with either industry. The analysis covers inference only, not training, and leaves out what the air gap itself costs to run, such as carrying new model weights across it and accrediting the site's security.

The five sections from [From engineers to tokens per second](#from-engineers-to-tokens-per-second) to [Power of its own](#power-of-its-own) derive the numbers step by step. Clicking one of their headings folds that section. If you want only the results, go on at [What it costs](#what-it-costs).

## Why air-gapped

Governments and state-linked companies want AI, but much of their data can't leave their walls: citizens' records, defense designs, patient files. Sending it to a frontier lab's API isn't an option, so the alternative is a small data center that runs [open-weight models](https://en.wikipedia.org/wiki/Open-source_artificial_intelligence) on a network with no route to the internet, an [air gap](https://en.wikipedia.org/wiki/Air_gap_(networking)).

Turkish policy now points this way. The country's AI Action Plan for 2026–2030, in force by Presidential Circular 2026/9, lists "digital sovereignty" (*dijital egemenlik*) among its five principles,[^action-plan] and a December 2025 decree placed a new public-sector AI directorate inside the Presidency's cyber security directorate.[^directorates] Aselsan, the country's largest defense electronics company, already works this way: In February 2026 its general manager, Ahmet Akyol, said the company runs its high-performance computing "on a closed network" and has, as far as it knows, Turkey's largest data center.[^akyol-feb] What it hasn't described is an LLM service for its whole workforce.

Sovereignty has a second layer. An air gap keeps data in, but the service still depends on the electricity grid. A deployment that brings its own power, with solar panels, batteries and a generator, keeps running through a grid outage. Containers make that practical: They package compute and cooling in one box that an institution can set on its own land, with its power plant beside it, instead of in a data center that shares the building's supply. In an emergency such as an earthquake, several deployments, each with its own plant, have no single point of failure, unlike one large data center. The two reference cases ask what that independence costs at two scales: one large institution, and a group of them sharing one deployment.

## Two reference cases

For one large institution, I use Aselsan: Its numbers are public, and its workforce leans heavily toward engineering, which makes its demand for AI agents high. Aselsan had more than 14,000 employees at the end of 2025, according to its [February 2026 investor presentation](https://wwwcdn.aselsan.com/api/file/ASELSAN_Yat%C4%B1r%C4%B1mc%C4%B1_Sunumu_2512.pdf), and about 15,000 by December 2026, according to [Anadolu Agency](https://www.foreks.com/haber/detay/6b16760a02cc4f6e7349de84/AA/tr/aselsan-in-ihracat-yaptigi-ulke-sayisi-100-e-ulasti-07-12-26/). Akyol puts the number of engineers at about 10,000.[^akyol-aug] I use {% live x.aselsan_engineers %} engineers and {% live aselsan.others %} other staff. Aselsan's main campuses in Ankara have room for a container and a solar array,[^campuses] and the company is building the 650 ha Oğulbey Technology Base next to its Gölbaşı campus.[^ogulbey]

For a group of institutions, I use the seven companies that Haluk Görgün, the head of Turkey's Defense Industry Agency, names first among "our foundation companies" (*vakıf şirketleri*): Aselsan, TUSAŞ, Roketsan, TEI, HAVELSAN, ASPİLSAN and İŞBİR. He puts the staff of the foundation companies, led by these seven, at more than 42,000 in January 2026.[^ssb] If two thirds of them are engineers, as at Aselsan, the group has 28,000 engineers and 14,000 other staff; the panel lets you set any size. A shared deployment would also need a shared air-gapped network between its members, which I assume rather than examine.

## From engineers to tokens per second
{:.clamp .open}

The token rate at the busiest hour sets the hardware, and the rate averaged over the week sets the energy. Two measured datasets on coding agents make both concrete.

The larger one is Microsoft Research's trace of GitHub Copilot across 3.2 million users in the first week of June 2026.[^copilot] The median user sent 3.2 million prompt tokens and received 33,000 output tokens that week; the user at the 90th percentile (P90) sent 38 million and received 282,000. Most prompt tokens repeat earlier context: In the median call, 63,000 of 68,000 prompt tokens came from the cache. A server with [prefix caching](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching.html) skips most of the work for those, so I count only the uncached {% live x.uncached pct auto %} of prompt tokens, plus all output tokens, as load.

Jellyfish's telemetry of Cursor and Claude Code users serves as a check:[^jellyfish] It finds that organizations with more than 200 engineers reach half of the productivity gain they measure at about 70 million tokens per developer per week, of which 96% are cache reads.[^jellyfish-cache] That leaves 2.8 million uncached tokens a week, the same as the uncached prompt tokens of a Copilot P90 user. I take the Copilot median as *typical use* and the P90 as *heavy use*; the panel's usage setting moves between them. By default, I assume heavy use, since over the servers' life a typical user may well come to use as much as today's heavy user.

Turkish labor law caps the working week at 45 hours,[^labor] and engineers' traffic bunches up during those hours. The Copilot trace shows a daytime peak about four to five times the overnight trough. That ratio compares the peak with the night, when almost no one works. In this analysis, what sizes the servers is the peak against the average over working hours, which is much smaller. I assume the busiest hour carries {% live x.peak_factor num 1 %} times that average. The peak rate, in tokens per second, is then

$$
R = k \cdot \frac{N \, (u P + O)}{T}, \label{eq:demand}
$$

where $$N$$ is the number of engineers, $$P$$ and $$O$$ are each engineer's weekly prompt and output tokens, $$u$$ is the uncached share of prompt tokens, $$T$$ is the number of working seconds in a week and $$k$$ is the peak factor. In words: the weekly uncached load of all engineers, spread over working hours and raised to the busiest hour. For Aselsan's engineers, the demand formula \eqref{eq:demand} gives {% live aselsan.demand.agents round 2 %} tokens/s.

The other staff mostly chat rather than run agents, {% liveif chat_small %}and their load is small enough that a generous estimate suffices{% endliveif %}{% liveif !chat_small %}and I use a generous estimate for their load; at the current usage it makes up {% live chatShare pct %} of Aselsan's peak, so a closer estimate would lower the size somewhat{% endliveif %}. In the UK Department for Business and Trade's trial of its Redbox assistant, each active user sent about 11.5 prompts a week, or 2.3 a working day.[^redbox] That was an early trial of one tool at one department, so I take it as a lower bound and assume {% live x.chat_prompts %} prompts a working day. The panel's upper end, 50, assumes every other employee works like a heavy user; some power users of ChatGPT's most expensive plan send more than 200 messages a day.[^power-users] Even if every one of Aselsan's {% live aselsan.others %} other employees sent {% live x.chat_prompts %} prompts a working day with {% live x.chat_tokens %} tokens per prompt, a generous figure for chat, the same formula gives {% live aselsan.demand.chat round 2 %} tokens/s. Aselsan's peak demand is therefore {% live aselsan.demand.peak round 2 %} tokens/s, and the group's {% live group.demand.peak round 2 %}.

The week's average is much lower. The working hours are {% live workShare pct %} of the week's 168, and the busiest hour carries {% live x.peak_factor num 1 %} times their average, so the average over the whole week is {% live a pct 1 %} of the peak. That gap between the peak and the average decides most of what follows.

The tokens themselves come from two models, because no single open-weight model is the right choice for all of this work. A strong model is worth its cost for hard tasks, while most requests, such as a quick question or a routine edit, need far less. I chose the two models from [Artificial Analysis](https://artificialanalysis.ai/models/open-source), which runs the same evaluations on every model.[^aa]

The top model is Moonshot AI's Kimi K3.1 Pro, the highest-scoring open-weight model, at 47 on Artificial Analysis's Intelligence Index; the best closed models score 59–65. It has 2.8 trillion parameters, of which 104 billion are active for each token, so generating one token takes about $$2 \times 104 \times 10^9 \approx 2 \times 10^{11}$$ [floating-point operations](https://en.wikipedia.org/wiki/Floating-point_arithmetic). Its weights take about 1.56 TB at the 4-bit precision it ships in.[^kimi-amd]

The mid-size model is Alibaba's Qwen4-35B-A3B, released in December 2026 and the top-scoring small open model, with a score of 25. It has 35 billion parameters, 3 billion of them active, so a token costs about $$6 \times 10^9$$ operations, a thirty-fifth of Kimi's. Its weights fit in about 60 GB at 8-bit precision.[^qwen4] Qwen4 does, however, use more tokens for the same work: Artificial Analysis counts about 205,000 output tokens per task of its index for Qwen4 against 72,200 for Kimi. I assume that ratio, {% live x.mid_multiplier num 2 %}, holds for all of Qwen4's tokens.

One parameter, the *blend*, sets the share of the work that goes to Kimi; the rest goes to Qwen4. By default, 20% goes to Kimi, but no measurement says how much of an engineer's work a model scoring 25 can do well, so the blend is one of the main open choices of this analysis, and the [sensitivity table](#what-moves-the-answer) shows what it does.

## What a GPU serves
{:.clamp .open}

Kimi's 1.56 TB fits in one 8-GPU NVIDIA B300 server, whose GPUs hold 2.1 TB between them,[^hgx] so each server can serve a whole copy. Qwen4 fits on a single GPU, so each GPU can serve its own copy.

I found serving benchmarks for Kimi K3.1 Pro on only one workload, and none for Qwen4 at a comparable setting, so I estimate both from the closest measured cases and then check the Kimi estimate against that one. SemiAnalysis's [InferenceX](https://inferencex.semianalysis.com/run/deepseek-r1-on-mi300x) runs DeepSeek R1, a 671-billion-parameter model with 37 billion active, at 8 bits on standard servers with 8,000 input and 1,000 output tokens per request.[^inferencex] At 30 output tokens per second for each user, a B300 serves about 6,840 tokens/s and an AMD MI300X 629. It also runs OpenAI's gpt-oss-120b on the MI300X at 10,570 tokens/s per GPU. That model has 117 billion parameters with 5.1 billion active,[^gpt-oss] more on both counts than Qwen4, so its throughput is a lower bound for Qwen4's.

To get from R1 to Kimi, I use a [roofline model](https://en.wikipedia.org/wiki/Roofline_model) of one decoding step: the time to read the weights the step touches and the cache, plus the time to do its arithmetic, at a fixed efficiency. I set that efficiency for each GPU so the roofline model reproduces R1's measured throughput, then apply the ratio between Kimi's and R1's modeled throughput to R1's measurement. For Qwen4 on the B300, I scale the gpt-oss measurement on the MI300X by the roofline model's ratio between the two GPUs. The result, at {% live x.speed %} tokens/s per user, with the MI300X for the [section on the Exabox](#could-a-data-center-in-a-box-do-this):

{% liveblock throughput %}

At a blend of {% live x.blend pct %}, one server covers {% live cap round 2 %} tokens/s of the demand above, or {% live tokensPerMillion round 2 %} tokens/s per million dollars of servers and racks. One benchmark lets me check the Kimi estimate. InferenceX's [AgentX](https://inferencex.semianalysis.com/infx/agentx) replays real coding-agent sessions, whose requests carry about 140,000 prompt tokens on average, twice Copilot's median, almost all of them cached. A cached token skips prompt processing, but every new token still reads it and [attends](https://en.wikipedia.org/wiki/Attention_(machine_learning)) to it, so this workload is harder than the 8,000-token runs above. Counted in this post's unit, uncached prompt tokens plus output, AgentX's run of Kimi K3.1 Pro on one B300 server gives about 1,390 tokens/s per GPU at 30 tokens/s per user and 1,160 at 50,[^agentx] within 5% of my estimates of 1,430 and 1,220. The check covers one engine on one server, so the panel still offers a factor on Kimi, and the [sensitivity table](#what-moves-the-answer) shows what half my estimate does.

## A container of servers at each scale
{:.clamp .open}

The smallest unit that serves Kimi on NVIDIA hardware is one 8-GPU HGX B300 server, at about {% live x.server_price usd auto %}.[^b300] As of December 2026, US export rules require no license to ship these servers to Turkey,[^export] and GIGABYTE's authorized distributor there already sells them, built to order.[^toptel] At both scales, I put the servers in a container with its own cooling and power equipment, set on open ground next to its solar array. Lianli builds 20-foot containers for 8-GPU servers on request,[^lianli] and GIGABYTE sells whole containers of B300 servers,[^gadu] but neither publishes a price. For the container, I use {% live x.container_per_kw usd %} per kW of IT load, within the range of Duos Edge AI's 300 kW units without GPUs.[^modular] Each server draws about 14 kW,[^b300-power] for which I allow {% live x.server_kw num 1 %} kW, times {% live x.cooling num 2 %} for cooling with dry coolers, the upper end of ASHRAE's range for liquid-cooled sites.[^ashrae] I also allow {% live x.integration usd auto %} per server for racks, network and cabling.

Aselsan could instead put the servers in its existing data center and save the container, but then the service shares that building's power supply; a purpose-built room would cost $10,000–16,000 per kW of IT load, {% live roomRatio num 1 %} times the container.[^room]

{% liveif servers_small %}The same block serves both scales because a server is small next to either load: Aselsan's peak takes {% live aselsan.load num 1 %} servers' worth of capacity and the group's {% live group.load num 1 %}.{% endliveif %}{% liveif !servers_small %}The same block serves both scales, though at the current values a server is a large step next to the load: Aselsan's peak takes {% live aselsan.load num 1 %} servers' worth of capacity and the group's {% live group.load num 1 %}{% endliveif %}{% liveif coarse_min_both %}, so the minimum of {% live x.min_servers %} servers, kept so that one can fail, sets the size at both scales.{% endliveif %}{% liveif coarse_min_aselsan %}, so the minimum of {% live x.min_servers %} servers, kept so that one can fail, sets Aselsan's size.{% endliveif %}{% liveif coarse_min_group %}, so the minimum of {% live x.min_servers %} servers, kept so that one can fail, sets the group's size.{% endliveif %}{% liveif coarse_no_min %}.{% endliveif %} A data center in a box, such as a container with 256 GPUs, is another option when its size matches the load. The [section on the Exabox](#could-a-data-center-in-a-box-do-this) asks whether one fits this group.

## Fitting capacity and power to the week
{:.clamp .open}

A service sized for the busiest hour sits mostly idle, because the week's average is {% live a pct 1 %} of the peak. The institution can change that by moving work out of the busy hours. Long agent runs, batch reviews, test generation and document indexing don't need an answer within seconds, so a rule or a price can push them into evenings and weekends, while interactive work stays in the day. Let $$s$$ be the share of the work moved this way. The capacity must then cover the interactive peak and the week's total work:

$$
n = \max\left(n_{\min},\ \left\lceil \max\bigl((1 - s) L,\ a L\bigr) \right\rceil\right), \label{eq:units}
$$

where $$L$$ is the peak load in servers, $$a$$ is the ratio of the week's average to the peak and $$n_{\min}$$ is the smallest deployment, {% live x.min_servers %} servers so that one can fail. The share of capacity used over the week is then

$$
\text{utilization} = \frac{a L}{n} \approx \frac{a}{1 - s}, \label{eq:util}
$$

as long as servers are small compared with the load. Utilization reaches 100% only once $$s$$ reaches $$1 - a$$, {% live fullShift pct %}, when nearly all the work runs at whatever hour capacity is free. Below that, the interactive peak sets the size. Sizing the deployment to the scale only removes the waste of buying more than the peak needs; it can't remove the gap between the peak and the average.

<figure class="diagram"><div class="scroll">{% liveblock fig_util %}</div><figcaption>The share of capacity used over the week, against the share of work moved out of busy hours. The dashed line is the limit from the utilization formula; the steps come from whole servers. The vertical dotted line marks your current value.</figcaption></figure>

By default, 80% moves: Interactive work, a fifth of the total, stays in working hours; agent runs and other work that can wait move to the evenings, nights and weekends. No institution I know of has measured how much of its engineers' work can wait, so this is an open choice, and an institution sets it with its own rules. At {% live x.shift pct %}, Aselsan's interactive peak needs {% live aselsan.need num 1 %} servers, so {% live aselsan.n %} servers run at {% live aselsan.util pct %}{% liveif aselsan_at_min %}, a size set by the smallest deployment rather than the load{% endliveif %}; the group's needs {% live group.need num 1 %}, so {% live group.n %} run at {% live group.util pct %}{% liveif group_at_min %}, again the smallest deployment{% endliveif %}.

The rest of the capacity need not go to waste. Work that runs only when interactive load leaves room, such as evaluations, fine-tuning or indexing archives, can fill it, and that is the only way to bring utilization near 100%. Where no such work exists, servers can switch off: An idle server still draws power, but one that is off draws none.

Switching off also sets the energy. Hardware that serves people draws much less than its full power on average, because people mostly don't use it. I found no published idle draw for the B300, so I estimate it from close relatives: An AMD MI325X draws about 120 W idle against about 660 W under load,[^idle] and a whole 8-GPU NVIDIA H100 server draws 1.8 kW idle against 8.4 kW under a stress test, or 21%. I assume each server draws {% live x.idle_share pct %} of its full power when idle, and that the rest of its draw grows in proportion to its load. {% liveif powerdown %}I assume a scheduler packs the load onto as few servers as can run it at {% live x.on_util pct %}, never fewer than two, and switches off the rest.{% endliveif %}{% liveif !powerdown %}Every server stays on.{% endliveif %} The working hours start at 08:00 on each weekday and split the {% live x.work_hours %} hours a week evenly across the five days. They carry the interactive share of the work, at the peak factor in the busiest hour. The work that can wait spreads evenly over the non-working hours. Any excess runs in working hours, on the capacity the interactive work leaves free. The draw is then

$$
P = P_{\text{full}} \, \bigl(i \, o + (1 - i) \, \ell\bigr), \label{eq:power}
$$

where $$P_{\text{full}}$$ is the full draw, $$i$$ is the idle share, $$\ell$$ is the share of capacity in use and $$o$$ is the share of servers switched on: 1 without switching off, and $$\max(2/n, \ell / u)$$ with it, where $$u$$ is the load of the servers left on, {% live x.on_util pct %}.

The result is that energy follows the work. Aselsan's {% live aselsan.n %} servers draw up to {% live aselsan.kw %} kW in their container and average {% live aselsan.avgKw %} kW, {% live aselsan.mwhYear %} MWh a year; the group's {% live group.n %} draw up to {% live group.kw %} kW and average {% live group.avgKw %} kW, {% live group.mwhYear %} MWh a year. For comparison, Aselsan expected to use about 120 GWh in 2025.[^aselsan-energy] Switching off matters little: With every server left on and an idle share of 40%, Aselsan's cost per engineer would go from {% live sens.reference.aselsan.perEngMonth usd 2 %} to {% live sens.no_powerdown.aselsan.perEngMonth usd 2 %} a month.

{% liveblock sizing %}

## Power of its own
{:.clamp .open}

Air-gapping concerns only the data network, so a deployment can still take its power from the grid. Independence from the grid means a plant of its own that can carry the load through an outage: solar panels, batteries, and a generator for the hours they can't cover. I keep the grid connection for normal operation, since it is cheaper than the generator for those hours and it buys the plant's surplus. Grid power alone is the baseline that shows what the plant costs and what it saves.

The sun's output near Ankara varies with the season. The EU's [PVGIS](https://re.jrc.ec.europa.eu/pvg_tools/en/) model gives 1,484 kWh per kWp per year for a south-facing array tilted at 34°, from satellite data for 2005–2023.[^pvgis] December and January yield 2.43 kWh per kWp per day, July 5.39, a ratio of more than two to one.

The analysis model simulates the plant hour by hour over ten years of PVGIS data, 2014–2023, with the load profile above and batteries that return 85% of the energy put in,[^atb-battery] and chooses the panels and batteries that minimize the yearly cost of panels (over 30 years), batteries (15 years), generator (20 years) and diesel.

Diesel, at Ankara's December 2026 price of 87 TL per liter[^diesel] and 0.26 liters per kWh,[^genset] costs about {% live dieselKwh usd 2 %} per kWh, {% liveif diesel_dearer %}{% live dieselRatio num 1 %} times grid power{% endliveif %}{% liveif !diesel_dearer %}no more than grid power{% endliveif %}{% liveif generator_rare %}, so the cheapest plant leaves only the hardest hours to the generator.{% endliveif %}{% liveif !generator_rare %}, and at that price the cheapest plant leaves {% live aselsan.plant.unmet pct %} of Aselsan's yearly use to the generator.{% endliveif %} Covering every hour without one would take several times the batteries, sized for a run of cloudy December days, with panels that waste their output the rest of the year.

<figure class="diagram"><div class="scroll">{% liveblock fig_frontier %}</div><figcaption>The cheapest panels and batteries for each share of the year's use they carry without the grid, as a yearly cost per MWh used. The dots mark the plants the analysis model chooses once the generator and diesel count too.</figcaption></figure>

For Aselsan, the plant has {% live aselsan.plant.kwp %} kWp of panels and {% live aselsan.plant.kwh %} kWh of batteries, which carry {% live aselsan.plant.cover pct %} of the year's use on their own; the rest comes from the grid while it works, and from a {% live aselsan.plant.genKw %} kW generator during an outage. For the group, it has {% live group.plant.kwp %} kWp and {% live group.plant.kwh %} kWh, which carry {% live group.plant.cover pct %}, with a {% live group.plant.genKw %} kW generator.

{% liveblock plant %}

<figure class="diagram" data-tab="Aselsan"><div class="scroll">{% liveblock fig_monthly_aselsan %}</div><figcaption>Aselsan's plant: average solar output per day in each month, split into the part the servers use and the surplus sold, against the servers' use.</figcaption></figure>
<figure class="diagram" data-tab="Group"><div class="scroll">{% liveblock fig_monthly_group %}</div><figcaption>The group's plant: average solar output per day in each month, split into the part the servers use and the surplus sold, against the servers' use.</figcaption></figure>

{% liveif surplus_both %}Both plants produce more than their load in spring and summer, and Turkish rules decide what that surplus is worth.{% endliveif %}{% liveif !surplus_both %}With the current values, the plants produce more than their load only in a few hours, and Turkish rules decide what that surplus is worth.{% endliveif %} Since May 2026, a self-consumption plant nets its output against its use hour by hour, so a sunny afternoon can no longer offset the night.[^netting] Each hour's surplus is bought for ten years, at 2.25 TL/kWh (4.4 ¢) according to one source[^surplus-tariff] or 2.90 TL (5.7 ¢) according to another,[^yekdem] and after that at 90% of the renewables support price, capped at the hourly spot price.[^decree] I didn't find the primary price decision, so by default I use the midpoint, 5.05 ¢. Output above twice the facility's yearly use earns nothing,[^surplus] and neither does battery energy sent to the grid.[^storage-export] Each kWh used on site saves the industrial tariff of 7.8–9.4 ¢/kWh before taxes.[^tariff] So at the current tariff, self-consumed solar is worth {% liveif self_dearer %}{% live selfRatio num 1 %} times as much as exported solar{% endliveif %}{% liveif !self_dearer %}less than exported solar, {% live selfRatio num 1 %} times as much{% endliveif %}. The analysis model keeps the ten-year price for the plant's whole life, since the later price follows spot prices no one can forecast. Aselsan's plant sells {% live aselsan.plant.paidMwh %} MWh a year for about {% live aselsan.plant.sales usd auto %}, and the group's {% live group.plant.paidMwh %} MWh for about {% live group.plant.sales usd auto %}. A plant of 900 kW or more must also accept remote curtailment by the grid operator.[^curtail] {% liveif curtail_none %}At the current values, neither plant is that large.{% endliveif %}{% liveif curtail_group %}At the current values, the group's plant is that large, and Aselsan's is not.{% endliveif %}{% liveif curtail_aselsan %}At the current values, Aselsan's plant is that large, and the group's is not.{% endliveif %}{% liveif curtail_both %}At the current values, both plants are that large.{% endliveif %}

A consumer may add batteries behind the meter with the distribution company's approval.[^storage] No Turkish rule I found addresses running a site as an island during an outage, so the plant needs inverters that can form their own grid and a switch that separates the site from the distribution network, both of which belong in the connection approval.[^islanding] I price them within the integration allowance, which no source breaks down.

Land is the easy part: Lawrence Berkeley National Laboratory measures a median of 1.15 ha per MWp for fixed-tilt arrays in the US, and with roads and fences I allow up to 2 ha,[^land] so {% live aselsan.plant.ha num 1 %} ha for Aselsan's array, {% liveif temelli_corner %}a small corner of the roughly 35 ha of unbuilt land at the Temelli campus, the smaller of the two campuses' free areas{% endliveif %}{% liveif temelli_part %}{% live temelliShare pct %} of the roughly 35 ha of unbuilt land at the Temelli campus, the smaller of the two campuses' free areas{% endliveif %}{% liveif temelli_over %}more than the roughly 35 ha of unbuilt land at the Temelli campus, the smaller of the two campuses' free areas, so the array would go to Oğulbey{% endliveif %}, and {% live group.plant.ha num 1 %} ha for the group's.

## What it costs

The sections above size both deployments: With {% live x.shift pct %} of the work moved out of the busy hours, Aselsan needs {% live aselsan.n %} B300 servers and the group {% live group.n %}, in containers next to a plant of solar panels, batteries and a generator that carries {% live aselsan.plant.cover pct %} of Aselsan's yearly use and {% live group.plant.cover pct %} of the group's without the grid. Each deployment pays once for its hardware and its site, and every year for staff and power.

On the power side, I use {% live x.pv_capex usd %} per kWp of solar. Turkey's 2025 and 2026 solar auctions cleared at 3.25 euro cents per kWh,[^yeka] or 3.5 ¢/kWh at December 2026 exchange rates,[^fx] for plants of tens of megawatts with land and grid connections arranged by the state. The global average installed cost in 2025 was $667 per kW.[^irena] A small captive array pays more per kWp, and Turkey's anti-dumping duty of $25 per square meter on imported panels raises module prices further.[^duty] I didn't find a source that breaks down Turkish installed costs for an array this size, so the value is my estimate.

Batteries cost {% live x.bat_capex usd %} per kWh: BloombergNEF's 2025 global average for complete systems was $117,[^bnef] a Turkish vendor's planning range is €400–600 per kWh installed,[^maxxen] and Turkey's 30% duty on imported lithium iron phosphate cells is suspended only until the end of 2026.[^bess] Generators cost {% live x.gen_capex usd %} per kW.[^genset] Imports of computers carry no customs duty in Turkey under the WTO's Information Technology Agreement, and the 20% VAT is recoverable for a company like Aselsan.[^import]

The running costs are staff and power. I assume {% live x.ops_staff %} operations engineers keep a deployment running around the clock, at about {% live x.ops_cost usd auto %} a year each, the employer's cost of a senior DevOps or machine learning engineer in Turkey in 2026.[^salary] Grid power costs Aselsan {% live aselsan.grid.opex.power usd auto %} a year and the group {% live group.grid.opex.power usd auto %}. With the plant, Aselsan instead pays {% live aselsan.own.opexParts.maint usd auto %} a year of upkeep[^om] and {% live aselsan.own.opexParts.gridBought usd auto %} of grid power for the hours the plant can't cover, and earns {% live aselsan.own.opexParts.sales usd auto %} from sales.

I spread each purchase over its life as a loan would, at {% live x.interest pct %} a year in dollars: servers, racks and the container over {% live x.writeoff_years %} years, panels over thirty, batteries over fifteen and a generator over twenty. Large cloud providers write off their servers over five to six years, though some analysts argue that AI hardware earns its keep for only about three;[^writeoff] the [sensitivity table](#what-moves-the-answer) shows four and six.

The servers still retain some value at the end. An 8-GPU H100 server, a generation that first shipped in late 2022, was worth about 58% of its price new in August 2026.[^residual] I assume a B300 server keeps {% live x.residual pct %} of its price after {% live x.writeoff_years %} years, less than the H100's rate suggests, because by then newer generations will have replaced it, and because an air-gapped site would sell its servers without their drives, which hold its data.

The price of grid power changes over the years too. In dollars, Turkish industry's power hasn't grown dearer: It cost about 10.6 ¢/kWh in the first half of 2014 and 7.8–9.4 ¢ now, with a spike to about 14.6 ¢ in 2022.[^power-trend] I assume it changes by {% live x.power_trend pct 1 %} a year, and average the power bought and sold over the plant's thirty years at that rate. I quote costs per engineer, with the other staff's small share of the load included in them. The table gives amounts in thousands of dollars, except its last row:

{% liveblock costs %}

With these values, staff is {% live aselsan.staffShare pct %} of Aselsan's yearly cost on grid power and hardware {% live aselsan.hardwareShare pct %}; power is only {% live aselsan.powerShare pct %}, and {% live group.powerShare pct %} for the group. {% liveif power_small %}Because power is so small a share, the plant can't change the total much in either direction.{% endliveif %}{% liveif !power_small %}With power this large a share, the plant's price and output matter to the total.{% endliveif %} For Aselsan, the plant {% liveif aselsan_plant_close %}about pays for itself over its life{% endliveif %}{% liveif aselsan_plant_cheaper %}more than pays for itself over its life{% endliveif %}{% liveif aselsan_plant_dearer %}costs more over its life than it saves{% endliveif %}: {% live aselsan.grid.perEngMonth usd 2 %} per engineer per month on grid power against {% live aselsan.own.perEngMonth usd 2 %} with the plant. For the group, the two are {% live group.grid.perEngMonth usd 2 %} and {% live group.own.perEngMonth usd 2 %}. What the plant changes is when the money is spent: It moves {% live aselsan.premium usd auto %} of Aselsan's spending, and {% live group.premium usd auto %} of the group's, from the yearly power bill to the day of purchase{% liveif aselsan_cash_saving %}, and cuts the cash running cost by {% live aselsan.cashSaving usd auto %} a year for Aselsan and {% live group.cashSaving usd auto %} for the group{% endliveif %}. In return, the service keeps running when the grid doesn't.

The price of the same models over a public API puts these numbers in context. Kimi's own API charges $2 per million input tokens and $10 per million output tokens, and Artificial Analysis lists $0.06 and $0.36 for Qwen4.[^aa] At the current blend and usage, an engineer's tokens would cost {% live api usd 2 %} a month{% liveif api_range %}; the low end assumes cached prompt tokens are free and the high end that they cost as much as new ones{% endliveif %}{% liveif !api_range %}, since at the current values almost no prompt tokens come from the cache{% endliveif %}. {% liveif api_dearer %}At the current values, that is {% live apiRatio num 1 %} times what Aselsan's deployment with its own power costs.{% endliveif %}{% liveif api_mixed %}At the current values, depending on the price of cached tokens, that is less or more than Aselsan's deployment with its own power, at {% live aselsan.own.perEngMonth usd 2 %}.{% endliveif %}{% liveif api_cheaper %}At the current values, that is less than Aselsan's deployment with its own power, at {% live aselsan.own.perEngMonth usd 2 %}.{% endliveif %} Against closed frontier models, the comparison changes: Anthropic puts Claude Code at $150–250 per developer per month,[^claude-code] {% live claudeRatio %} times Aselsan's deployment with its own power, though for stronger models. For Aselsan itself, that deployment is {% live rdShare pct 1 %} of the $1.36B it spent on R&D in 2025.[^aselsan-fin]

## What moves the answer

The inputs differ widely in how much they matter. The table below changes one input at a time from your current values, on grid power, and gives the number of servers, their utilization and the cost per engineer per month at each scale.

{% liveblock sensitivity %}

{% liveif shift_sets_size %}How much work moves out of the busy hours matters most, because it sets the size at both scales: {% liveif cmp_half_only %}If only half moves{% endliveif %}{% liveif cmp_half %}If half moves{% endliveif %}{% liveif cmp_none %}If no work moves{% endliveif %}, Aselsan needs {% live sens.cmp.aselsan.n %} servers instead of {% live sens.reference.aselsan.n %}, and its cost per engineer goes from {% live sens.reference.aselsan.perEngMonth usd 2 %} to {% live sens.cmp.aselsan.perEngMonth usd 2 %}.{% endliveif %}{% liveif !shift_sets_size %}With the current values, how much work moves out of the busy hours hardly changes the number of servers at either scale; it starts to matter once demand needs more servers.{% endliveif %} The blend (the share of the work that goes to Kimi), the output speed per user, Kimi's real throughput and the peak factor (how much busier the busiest hour is than the working-hours average) act the same way, through the size. {% liveif pooled_group %}So does how the servers are run: AgentX measured Kimi on five B300 servers pooled, with prompt processing and generation on separate GPUs, at about 2,020 tokens/s per GPU at 71 tokens/s per user, about 1.7 times what one server serves alone at 50.[^pooled] If the group's servers did as well, it would need {% live pooled.n %} servers instead of {% live sens.reference.group.n %}, and its cost per engineer would go from {% live sens.reference.group.perEngMonth usd 2 %} to {% live pooled.perEngMonth usd 2 %}. Aselsan alone runs too few servers to pool them this way. {% endliveif %}Prices and staff move the cost without changing the size. {% liveif servers_small %}Because a server is a small step at either scale, the deployment follows each change closely; neither scale has to bet on one large unit.{% endliveif %}{% liveif !servers_small %}At the current values, though, a server is a large step next to the load, so the deployment follows these changes only coarsely.{% endliveif %}

The size of the group matters in a different way. A larger deployment spreads its fixed costs, staff above all, over more engineers, so the cost per engineer falls steeply up to a few thousand engineers and slowly after:

<figure class="diagram"><div class="scroll">{% liveblock fig_scale %}</div><figcaption>Cost per engineer per month on grid power, against the number of engineers one deployment serves, at your current values.</figcaption></figure>

## What decides the cost

Taken together, the numbers say that when the work happens decides the size, the size decides the compute cost, and staff and hardware, not power, decide the bill. {% liveif plant_close_both %}At both scales, the plant that makes the service independent of the grid about pays for itself over its life, because power is a small share of the cost.{% endliveif %}{% liveif plant_dearer_both %}The plant that makes the service independent of the grid adds {% live aselsan.annualDiffShare pct %} to the yearly cost at Aselsan's scale and {% live group.annualDiffShare pct %} at the group's: a small price for a service that keeps running through an outage, because power is a small share of the cost.{% endliveif %}{% liveif plant_mixed %}The plant that makes the service independent of the grid changes the yearly cost by {% live aselsan.annualDiffShare pct %} at Aselsan's scale and {% live group.annualDiffShare pct %} at the group's, so with these values whether independence costs or saves money depends on the scale.{% endliveif %} And because one kind of container serves both scales, an institution doesn't need partners to justify one: Aselsan alone needs {% live aselsan.n %} servers, and the group {% live group.n %}.

## Appendix 1: Could a data center in a box do this?
{:.clamp #could-a-data-center-in-a-box-do-this}

The deployments above are containers assembled from servers. [Tiny Corp](https://tinygrad.org) sells the other kind of product: the Exabox, a whole data center in one container, with 256 AMD MI300X GPUs in 32 nodes, 49 TB of memory and 500 kW "all in", including the external chiller, at 480 V, for $5M, with the first units promised for the second or third quarter of 2027.[^exabox-history] Tiny Corp says its own software, [tinygrad](https://github.com/tinygrad/tinygrad), runs it as one machine. It is the most concrete product of its kind with public specifications, so I use it to ask whether a data center in a box suits sovereign deployments with power of their own, and what it would take.

### Which scale it fits

With my throughput estimate for the MI300X, one Exabox would carry {% live exabox.cap round 2 %} tokens/s at the current blend, about {% live exabox.serversSame num 1 %} B300 servers' worth, enough for {% live exabox.engineers round 2 %} engineers at the current usage and share of moved work. {% liveif exabox_aselsan_fits %}Aselsan alone would use {% live exabox.aselsanShare pct %} of it, so the box fits the group scale{% endliveif %}{% liveif exabox_oversized %}Aselsan alone would use {% live exabox.aselsanShare pct auto %} of it and the group of {% live group.engineers %} engineers {% live exabox.groupBoxes pct auto %}, so at the current values the box is far larger than either scale needs{% endliveif %}{% liveif exabox_aselsan_over %}Aselsan alone would need {% live exabox.aselsanShare num 1 %} times its capacity, so at the current values the box is smaller than one large institution's load{% endliveif %}{% liveif exabox_group_fits %}, and the group of {% live group.engineers %} engineers fits in one{% endliveif %}{% liveif exabox_group_over_only %}, though the group of {% live group.engineers %} engineers would need more than one{% endliveif %}{% liveif exabox_group_over_both %}, and the group of {% live group.engineers %} engineers would need {% live exabox.groupBoxes num 1 %} times its capacity{% endliveif %}.

### Price and performance today

I add $1M for what the box needs around it: a transformer from Turkey's 400 V grid to its 480 V, a slab, storage servers, the network to its users and the work of bringing it up. No source quantifies these, so the figure is my estimate. On my throughput estimate, the Exabox then serves {% live exabox.perMillion round 2 %} tokens/s per million dollars, against {% live tokensPerMillion round 2 %} for B300 servers with their racks; at the rate AMD measured for Kimi on the MI300X (below), {% live exabox.perMillionAmd round 2 %}. Its silicon is cheap, about $7,500 per petaflop of 8-bit compute against $11,000–16,000 for B300 servers at their published prices, but serving these models turns little of that compute into tokens. Power matters more here than for the B300 servers: The Exabox draws {% live exabox.powerRatio times 1 %} the full power of B300 servers in a container for the same capacity on my estimate, and {% live exabox.powerRatioAmd times 1 %} at AMD's rate, and the panels, batteries and generator of a plant of its own grow in proportion.

### What I don't know

These are the Exabox's parameters that no public source gives, and that decide the answer:

- **Serving results.** I found no published LLM serving results for the Exabox or the 4×MI300X tinybox red, from Tiny Corp or anyone else; neither has shipped, and the Exabox's pre-order page gives only compute and memory figures.[^tinybox][^exabox-history] Tiny Corp's one published inference figure is for another box: it gives the tinybox Red Kimi, with four Radeon AI Pro R9700 cards, 40 tokens/s on Kimi K3 for a single user.[^redkimi] I couldn't find at what precision or context length it was measured, or how much of the model it keeps in GPU memory. On the software side, tinygrad's own LLM server answers requests one at a time; batching them is still a to-do in its code.[^tinygrad-serve] Its regular LLM benchmarks run only on consumer hardware, its one mixture-of-experts model on a Mac,[^tinygrad-ci] and its kernel tuning for the MI300X waits for more machines in its test setup.[^tinygrad]
- **Kimi at interactive speed.** AMD's own recipe for Kimi K3, the model K3.1 Pro builds on, reaches about 570 output tokens/s across four 8-GPU MI300X servers, at about 9 tokens/s per user, or about 18 per GPU; my estimate, at 30 tokens/s per user, is about {% live exabox.kimiMine30 round 2 %}.[^kimi-amd] AMD ran 64 users at once, and even a single user got only about 12 tokens/s, so that recipe can't reach 30 tokens/s per user at all. My estimate assumes software for this GPU that may not exist yet. This is one of the most important uncertainties in this appendix. At AMD's rate, one Exabox would serve {% live exabox.engineersAmd round 2 %} engineers{% liveif exabox_fits_amd %}, still enough for the group{% endliveif %}{% liveif !exabox_fits_amd %}, short of the group{% endliveif %}.
- **The interconnect.** The pre-order page says only that "the whole box will be connected at 400 Gbps",[^exabox-history] without saying whether that is per GPU, per node or the box's link to the outside.
- **Idle power, and whether nodes can switch off.** These set its energy at partial load and so the size of its plant.
- **The boards.** The tinybox red uses refurbished MI300X boards without AMD's warranty;[^tinybox] the Exabox page doesn't say which boards it uses.

### Where it may fall short

My throughput estimate is calibrated on standard 8-GPU MI300X servers, whose GPUs share AMD's XGMI links. If the Exabox's nodes are built like the tinybox red, which has "no XGMI links between the GPUs",[^tinybox] its real throughput is likely lower than my estimate, not higher:

- **Links between GPUs.** Every AMD result on large mixture-of-experts models I found relies on XGMI to send tokens to experts on other GPUs, at about 315–336 GB/s per GPU, against 128 GB/s for PCIe.[^xgmi] Without it, every layer of Kimi crosses the slower path.
- **Memory per node.** Kimi's 1.56 TB doesn't fit in eight GPUs of 192 GB, so each copy spans at least two nodes, and the traffic between experts crosses the network between them.
- **Number formats.** Kimi ships in a 4-bit floating-point format the MI300X can't compute, so its weights must be converted: AMD's recipe uses 4-bit integers, and 8 bits would take about 3 TB and a third node. AMD's launch support for new models such as Qwen4 and Kimi K3.1 Pro covers its MI350 series, not the MI300X.[^amd-gap]

### What would make it competitive

For this use case, four things would change the answer:

- {% liveif exabox_break_even %}**A serving result above a clear line.** To match B300 servers' tokens per dollar at the current blend, each MI300X in the Exabox must serve about {% live exabox.kimiBreakEven round 2 %} tokens/s of Kimi at {% live x.speed %} tokens/s per user, counted as in the [throughput table](#what-a-gpu-serves), {% live exabox.breakEvenVsAmd times 1 %} AMD's measured rate. Every gain toward that line also shrinks the plant in proportion.{% endliveif %}{% liveif !exabox_break_even %}**A serving result for Qwen4.** At the current blend, Qwen4's share alone costs more per token on the Exabox than on B300 servers, so no Kimi speed closes the gap.{% endliveif %}
- **Newer GPUs.** AMD's MI355X has none of the gaps above, and it serves Kimi about as fast as the B300. In AgentX's runs of Kimi K3.1 Pro with vLLM on one 8-GPU server, an MI355X serves about 1,000 tokens/s in this post's unit at 51 tokens/s per user, and a B300 about 1,090 at 56.[^mi355x]
- {% liveif !exabox_aselsan_over %}**A smaller box.** Aselsan's load would take about {% live exabox.aselsanGpus round 2 %} of the Exabox's GPUs on my estimate, so a unit of that size would fit one large institution; Tiny Corp sells nothing at that scale between the 4×MI300X tinybox red and the Exabox.[^tinybox]{% endliveif %}{% liveif exabox_aselsan_over %}**A larger box, or several run as one.** At the current values, Aselsan's load alone would take about {% live exabox.aselsanGpus round 2 %} MI300X on my estimate, more than the Exabox's 256.{% endliveif %}
- **A spec for running on its own power:** documented switching off of idle nodes, its draw at partial load, and an electrical input that suits a 400 V, 50 Hz site and the inverters of a plant that can run as an island.

## Appendix 2: Control panel
{:#control-panel}

Every input of the analysis model is below, in three classes. *Choices* are the institution's to make; no source can set them. *Estimates* are values no definitive measurement fixes, so each is my judgment with a plausible range. *Well-known values* are measured or published; you can change them, but they are solid. Changing any of them recomputes the whole post, and the address bar keeps your values, so a link shares them.

{% liveblock panel %}

[^export]: Turkey is in Country Groups A:1–A:5 and B and in no D or E group ([15 CFR Part 740, Supplement No. 1](https://www.ecfr.gov/current/title-15/subtitle-B/chapter-VII/subchapter-C/part-740/appendix-Supplement%20No.%201%20to%20Part%20740), eCFR, up to date as of 10 December 2026). The interim final rule of 19 November 2026 ([91 FR 74970](https://www.federalregister.gov/documents/2026/11/19/2026-23529/addressing-remote-access-to-advanced-semiconductors)) requires a license for advanced computing items, the ECCNs 3A090 and 4A090 that cover these GPUs and the servers built on them, only to Indonesia, Malaysia, Singapore, Thailand and Brazil, to the United Arab Emirates, and to Country Groups D:1, D:4 and D:5 except countries also in A:5 or A:6. Turkey is in none of these. The same rule rescinds the 2025 AI Diffusion Rule and its country tiers. Whether a license is needed also depends on who buys the hardware and for what use. I assume each institution can import it, and don't examine any institution's own case.

[^action-plan]: [DHA, 18 August 2026](https://www.dha.com.tr/yerel-haberler/ankara/turkiye-yapay-zeka-eylem-plani-2026-2030-yuru-2928881), on the plan's entry into force. A secondary summary on [turkiye.ai](https://turkiye.ai/turkiye-yapay-zeka-eylem-plani-aciklandi/) lists its targets: at least 1 GW of data center capacity and $10B of investment by 2030, and public institutions as the first customers of domestic AI. I didn't read the full plan.

[^directorates]: [Anadolu Agency, 25 December 2025](https://www.aa.com.tr/tr/ekonomi/bakan-kacir-milli-teknoloji-ve-yapay-zeka-genel-mudurlugu-veri-merkezi-ve-bulut-bilisim-altyapisini-gelistirecek/3780677). The same decrees gave the Ministry of Industry and Technology's renamed Milli Teknoloji ve Yapay Zeka Genel Müdürlüğü responsibility for data center standards.

[^akyol-feb]: [Anadolu Agency, 17 February 2026](https://www.aa.com.tr/tr/ekonomi/aselsan-yapay-zekayla-39-milyon-dolarlik-verimlilik-artisi-sagladi/3832327): "kapalı ağda çalışıyoruz" ("we work on a closed network") and "Türkiye'nin bilebildiğimiz kadarıyla en büyük veri merkezine sahibiz" ("as far as we know, we have Turkey's largest data center"). In the same interview, he credited AI with $39M a year in returns. He gave no GPU count or power rating.

[^akyol-aug]: [Midas, from Anadolu Agency, 22 August 2026](https://www.getmidas.com/midasin-kulaklari/aselsan-genel-muduru-ise-alinan-muhendislerin-yuzde-15i-yurt-disindan-donenlerden-olustu-p-707498). The investor presentation splits the workforce into 66% engineers, 26% technicians, 6% administrative and 2% support staff, which agrees with 10,000 of 15,000.

[^campuses]: Aselsan's [2024 annual report](https://cdn.aselsan.com/aselsanweb-prod/documents/investor-relations/reports/faaliyet/tr/report-faaliyet-2024-faaliyet-raporu-2025-tr.pdf): the Gölbaşı campus has 67 ha of land and 20 ha of buildings, the Temelli campus 38 ha of land and under 3 ha of buildings.

[^ogulbey]: [Anadolu Agency, August 2025](https://www.aa.com.tr/tr/gundem/savunma-sanayii-baskani-gorgun-ogulbey-teknoloji-ussu-oncu-bir-merkez-olacaktir/3670876): about 6.5 million m², a $1.5B investment and 8,000 planned jobs.

[^ssb]: [Bursa Hakimiyet, 14 January 2026](https://www.bursahakimiyet.com.tr/savunma-sanayi/ssb-baskani-gorgun-yetenek-havuzumuzu-stratejik-ongoruyle-buyutecegiz-1563345), from a speech by Haluk Görgün, the agency's head: "TUSAŞ, ASELSAN, ROKETSAN, TEI, HAVELSAN, ASPİLSAN ve İŞBİR başta olmak üzere vakıf şirketlerimizde" ("in our foundation companies, above all TUSAŞ, …") and "toplam 42 bini aşkın çalışanımız" ("more than 42,000 employees in total"). The number covers all the foundation companies these seven lead, so the seven alone may employ somewhat fewer.

[^copilot]: Microsoft Research, ["Agentic Coding in the Wild"](https://www.microsoft.com/en-us/research/wp-content/uploads/2026/08/ghcp_traces-6.pdf), August 2026, from 760.5 million LLM calls. The median call's input-to-output ratio exceeds 275 to 1, and the daytime peak is about four to five times the overnight trough.

[^jellyfish]: Jellyfish, ["Tokenomics for 2027"](https://jellyfish.co/blog/tokenomics-2027-rd-budget/), from 878,167 developer-weeks between May and August 2026.

[^jellyfish-cache]: Jellyfish, ["State of AI in software engineering"](https://jellyfish.co/state-of-ai-software-engineering/), H1 2026, for the 96% share of cache reads.

[^labor]: Ministry of Labour and Social Security, [*50 Soruda İş Kanunu'nda Çalışma Süreleri*](https://www.csgb.gov.tr/Media/fhlc3yej/50-soruda-iş-kanununda-çalışma-süreleri.pdf), question 5: "Genel bakımdan çalışma süresi haftada en çok kırk beş saattir" ("In general, working time is at most forty-five hours a week").

[^redbox]: Department for Business and Trade, [Redbox trial evaluation report](https://assets.publishing.service.gov.uk/media/6ab68885734e2435f202f0f3/redbox-department-business-trade-trial-evaluation-report.pdf), published September 2026, on a trial that began in December 2024: 1,162 prompts a week from an average of 101 weekly active users. No source I found gives tokens per prompt for enterprise chat, which is why I use a bound rather than an estimate.

[^power-users]: OpenAI, ["ChatGPT usage and adoption patterns at work"](https://openai.com/business/guides-and-resources/chatgpt-usage-and-adoption-patterns-at-work/), January 2026. The page says only that "Certain power-user segments of ChatGPT Pro subscribers send upwards of 200 messages to ChatGPT per day"; it doesn't say how many users these are or what kind of messages they send.

[^aa]: Artificial Analysis, Intelligence Index v5.0.2, retrieved 9–10 December 2026.

    - **From engineers to tokens per second:** the [open-weight ranking](https://artificialanalysis.ai/models/open-source) and [overall leaderboard](https://artificialanalysis.ai/leaderboards/models) for the scores, and the model pages for [Kimi K3.1 Pro](https://artificialanalysis.ai/models/kimi-k3-1-pro) and [Qwen4-35B-A3B](https://artificialanalysis.ai/models/qwen4-35b-a3b) for the parameters and tokens per task. MiniMax-M4 ties Kimi at 47, but its weights weren't out yet. Qwen4 is scored at its highest reasoning effort, which is what makes it use so many tokens. Kimi's license allows commercial use with restrictions, which a defense user would have to read; Qwen4's is Apache 2.0.
    - **What it costs:** the API prices on the same two model pages.

[^kimi-amd]: AMD, ["Disaggregated inference of Kimi K3 with MXFP4"](https://rocm.blogs.amd.com/software-tools-optimization/di-kimi-k3-mxfp4/README.html), October 2026, on Kimi K3: 570 output tokens/s with 64 requests at once, each of 1,024 input and 1,024 output tokens, and 82 ms per token for a single request. Kimi K3.1 Pro keeps K3's expert layers unchanged according to [vLLM](https://vllm.ai/blog/2026-11-04-kimi-k31-pro): weights of 1,453.7 GiB (1.56 TB), of which 92.7% are expert layers.

    - **From engineers to tokens per second:** the weight size.
    - **Appendix 1: Could a data center in a box do this?** The measured throughput on four 8-GPU MI300X servers, with requests of 1,024 input and 1,024 output tokens at 64 at a time, and the conversion of the 4-bit weights to int4, since the MI300X has no 4-bit floating-point arithmetic.

[^qwen4]: vLLM, ["Qwen4-35B-A3B"](https://vllm.ai/blog/2026-12-04-qwen4-35b-a3b), 4 December 2026: 39.7 GB of 8-bit weights plus a 20.5 GB n-gram table, which can also live in host memory.

[^inferencex]: The [R1 run on MI300X](https://inferencex.semianalysis.com/run/deepseek-r1-on-mi300x) (SGLang, 8-bit) and the [gpt-oss-120b run on MI300X](https://inferencex.semianalysis.com/run/gptoss-120b-on-mi300x) (vLLM) give their rates at 30 tokens/s per user directly. For the B300, the [comparison with the MI300X](https://inferencex.semianalysis.com/compare/deepseek-r1-b300-vs-mi300x), which interpolates the best 8-bit configurations, gives 7,185 tokens/s at 23 tokens/s per user and 6,695 at 33; I interpolate between them. The B300 run page lists only SGLang results, at 2,166, which would make the B300 look three times slower. The pages don't define "tokens/s per GPU", but the R1 page prices its run at "$0.87 per million total tokens", which matches 303 tokens/s at its $0.95 GPU-hour price, so the figures count input and output together. Their requests carry no cache, a mix close to the 7:1 to 10:1 of uncached input to output in the demand above. The site calls itself an unofficial deployment whose data may be out of date.

[^gpt-oss]: OpenAI, ["Introducing gpt-oss"](https://openai.com/index/introducing-gpt-oss/), August 2025.

[^agentx]: SemiAnalysis, InferenceX AgentX, Kimi K3.1 Pro on an 8-GPU HGX B300 server with vLLM and multi-token prediction, [run of 4 December 2026](https://github.com/SemiAnalysisAI/InferenceX/actions/runs/46839455148), read from its benchmark API on 13 December 2026. AgentX counts every prompt token, cached or not. I keep only the share the server reported as cache misses, about 3.5% at these loads, and add the output; a half-point change in that hit rate moves the result by about 13%. Speed is the median rate per user. The run's slowest points are 1,330 tokens/s per GPU at 35 tokens/s per user and 1,090 at 56, so the figure at 30 is extrapolated a little.

[^b300]: [VRLA Tech, 3 December 2026](https://vrlatech.com/how-much-does-an-ai-server-cost-2026/), a US system builder, from published market prices in the second half of 2026, and [GPUsmith](https://gpusmith.com/articles/en/nvidia-hgx-b300-price-specs), which lists resellers' prices of $420,000–485,000.

[^b300-power]: [GPUsmith](https://gpusmith.com/articles/en/nvidia-hgx-b300-price-specs), about 14 kW per server.

[^hgx]: [NVIDIA's HGX page](https://www.nvidia.com/en-us/data-center/hgx/), for the 2.1 TB of memory in an 8-GPU B300 server.

[^toptel]: TopTel, [NVIDIA HGX](https://toptel.com.tr/en/urunler/gigabyte/nvidia-hgx), retrieved 9 December 2026, with a "typical lead time" of 16 weeks or more and prices by quote.

[^lianli]: [Lianli](https://www.lianliwork.com/modular-data-center-container-for-ai): three 48U cabinets for 8-GPU servers in a 20-foot container, built in 4–8 weeks, with price and power set per project.

[^gadu]: GIGABYTE, [GADU](https://www.gigabyte.com/solutions/gadu), retrieved 10 December 2026. Its configurations are Vera Rubin NVL72, HGX Rubin NVL8, GB300 NVL72, HGX B300 and AMD MI355X; the last has 256 GPUs at 0.57 MW, an even closer match to the Exabox in size, but I found no price for MI355X servers. The page promises a unit "up and running within a year" and asks buyers to contact sales.

[^modular]: As compiled by [GR1D, 1 December 2026](https://gr1d.us/insights/modular-data-centers-explained), from Duos's own figures of February 2026: up to 300 kW for $1.0–1.2M per unit. The same compilation gives $6.5M per MW for Duos's larger units, so my range may be low for a container with chillers.

[^ashrae]: ASHRAE, [AI data center framework: integrated design principles](https://www.ashrae.org/technical-resources/ai-data-center-framework/integrated-design-principles), which gives a power usage effectiveness of 1.05–1.15 for dry-cooled liquid designs, against 1.40 for its chilled-water example.

[^room]: [Turner & Townsend, Data centre construction cost index 2026–27](https://www.turnerandtownsend.com/insights/data-centre-construction-cost-index-2026-27/): $12.08 per watt on average in the US and $14–16 for liquid-cooled AI builds. Those are large sites; a small room spreads its switchgear, generator and design over fewer kilowatts, so the range is my estimate.

[^idle]: [Vultr's inference cookbook](https://docs.vultr.com/inference-cookbook/rocm/benchmarks/gpu-monitoring), measured on an 8-GPU MI325X server serving Kimi K2.5, for the MI325X, and ["Empirically-calibrated H100 node power models"](https://arxiv.org/pdf/2506.14551) for the H100 server. A B200 draws 182–234 W idle, depending on whether a model is loaded ([Vadari, 2026](https://arxiv.org/pdf/2605.23918)). These leave out the chiller, whose idle draw I couldn't find for either container.

[^aselsan-energy]: As reported by [Endeks24](https://www.endeks24.com/aselsan-asels-iki-gesi-devreye-aldi-enerjisini-gunesten-karsilayacak) from Aselsan's 2025 integrated report, which I couldn't open. The same article covers the Niğde and Şanlıurfa solar plants Aselsan commissioned in November 2026, expected to produce 185–195 GWh a year. Over a year, those plants already produce more than Aselsan uses, so an array on campus adds a local supply rather than a cleaner one.

[^pvgis]: PVGIS 5.3, European Commission Joint Research Centre, [annual and monthly](https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?lat=39.93&lon=32.85&peakpower=1&loss=14&angle=34&aspect=0&outputformat=json) and [hourly](https://re.jrc.ec.europa.eu/api/v5_3/seriescalc?lat=39.93&lon=32.85&peakpower=1&loss=14&angle=34&aspect=0&pvcalculation=1&startyear=2014&endyear=2023&outputformat=json) output for central Ankara, crystalline silicon, free-standing, 14% system losses, SARAH3 radiation data. The two campuses lie within 25 km of that point.

[^atb-battery]: NREL, [Annual Technology Baseline 2025, utility-scale battery storage](https://atb.nlr.gov/electricity/2025/utility-scale_battery_storage): 85% round-trip efficiency and a 15-year life.

[^diesel]: [Foreks, 8 December 2026](https://www.foreks.com/haber/detay/6b1725285623134edb2d7f26/PICNEWS/tr/motorine-indirim-geldi-yeni-akaryakit-fiyatlari-tabelalara-yansidi-08-12-26/), a pump price.

[^genset]: ["Diesel generators"](https://uta.pressbooks.pub/poweringlargeloads/chapter/4-diesel-generators/), chapter 4 of *Powering Large Loads*, an open textbook published through the University of Texas at Arlington.

    - **Power of its own:** about 70 gallons of diesel per MWh at full load, from a Cummins data sheet; a 20-year life; $13,000 per MW per year of fixed maintenance.
    - **What it costs:** $650,000–1,035,000 per MW for a turnkey system, excluding fuel storage.

[^netting]: The April 2026 amendment to the unlicensed electricity generation regulation, which moved non-residential plants to hourly netting from 1 May 2026, as summarized by [Paksoy](https://paksoy.av.tr/2026/04/lisanssiz-elektrik-uretiminde-saatlik-mahsuplasma-donemine-gecildi/).

[^surplus-tariff]: The April 2026 single-time tariff for medium-voltage industrial users, 2.9097 TL, less the 0.6560 TL distribution fee, as computed by [GEM Kurumsal](https://www.gemkurumsal.com/saatlik-mahsuplasma-ges-geliri/).

[^yekdem]: The YEKDEM solar price from 1 October 2026, as given by [GENSED](https://gensed.org/23631-2/).

[^decree]: Presidential Decree 11415, as reported by [Enerji Günlüğü](https://www.enerjigunlugu.net/cati-geslerde-fazla-enerji-satilabilecek-68500h.htm).

[^surplus]: The regulation's [consolidated text of 19 October 2026](https://www.alomaliye.com/wp-content/uploads/2019/05/elektrik-piy-lisanssiz-19-10-2026.pdf), article 26(17), for the cap at twice the yearly use.

[^curtail]: The October 2026 amendments, as reported by [Hukukçular Evi](https://hukukcularevi.com/hukuk-gundemi/lisanssiz-elektrik-uretim-yonetmeligi-acil-durum-talimati-scada-33405-2026/), which also require these plants to connect to the operator's SCADA.

[^storage-export]: The storage regulation ([consolidated text](https://www.lexpera.com.tr/mevzuat/yonetmelikler/elektrik-piyasasinda-depolama-faaliyetleri-yonetmeligi-2)), article 6(3): a battery built into a consumer's facility may serve only that facility's needs, and energy it sends to the grid isn't counted in the supplier's settlement of injected energy, so it earns no credit.

[^tariff]: EPDK's April 2026 industrial tariffs, as tabulated by the [Istanbul Chamber of Industry](https://www.iso.org.tr/iso-enerji-masasi/docs/Enerji-verileri-temmuz-2026.pdf). About 2.9 TL of each kWh is the distribution fee.

[^storage]: The storage regulation as amended on 19 October 2026 ([Resmî Gazete](https://www.resmigazete.gov.tr/eskiler/2026/10/20261019-6.htm); summary by [Müşavirler Kulübü](https://musavirlerkulubu.com.tr/makale/elektrik-depolama-tesisi-kurulumu-tuketiciler-icin-yonetmelik-degisikligi)): The battery must sit at the same metering point, and one larger than the contract power needs equipment that prevents export.

[^islanding]: I found no regulation or EPDK decision on it. Inverters of ordinary grid-tied plants shut down when the grid fails, which is why the plant needs grid-forming inverters and a transfer switch; that part is my inference from standard practice.

[^land]: Lawrence Berkeley National Laboratory, ["Land requirements for utility-scale PV"](https://www.energy.gov/sites/default/files/2022-01/lbnl_ieee-land-requirements-for-utility-scale-pv.pdf), 2022: 0.87 MWdc per hectare for fixed-tilt plants built in 2019. It measures the area around the arrays, not the whole parcel.

[^yeka]: [PV Tech, November 2026](https://www.pv-tech.org/turkey-awards-785mw-solar-pv-in-latest-yeka-tender/), on the YEKA GES-2026 auction: 785 MW in 11 projects, one in Ankara province, with 20-year contracts.

[^fx]: $1 = 51.02 TL and €1 = 55.27 TL on 7 December 2026 ([Diken](https://www.diken.com.tr/dolar-ve-avro-gune-nasil-basladi-7-aralik-2026/)). I convert every Turkish lira and euro figure at these rates.

[^irena]: IRENA's 2025 figures, as reported by [PV Tech, 2 July 2026](https://www.pv-tech.org/solar-pv-lcoe-ticks-marginally-upwards-2025-irena/); the full report didn't load for me.

[^duty]: [Turkish Minute, 30 June 2025](https://turkishminute.com/2025/06/30/turkeys-solar-panel-production-underused-as-high-costs-block-access-to-european-market/amp/).

[^bnef]: BloombergNEF's survey as reported by [Energy-Storage.news, December 2025](https://www.energy-storage.news/battery-storage-system-prices-continue-to-fall-sharply-bnef-and-ember-reports-find/).

[^maxxen]: [Maxxen](https://www.maxxen.com/tr/industrial-energy-storage-turkish-factories-2026), a vendor, for €250,000–900,000 for 0.5–2 MWh installed in Turkish factories.

[^bess]: [Energy-Storage.news](https://www.energy-storage.news/turkey-pre-licenses-25-6gw-of-colocated-energy-storage-slaps-30-duties-on-imported-lfp/) on the 30% duty, and [ekoIQ](https://www.ekoiq.com/enerji-depolama-sistemlerinde-gumruk-vergisi-indirimi/) on its suspension until 31 December 2026.

[^import]: The US International Trade Administration's [country guide on Turkish import tariffs](https://www.trade.gov/country-commercial-guides/turkey-import-tariffs), January 2026, for VAT, and [Carraglobe](https://carraglobe.com/ship-it-equipment-to-turkey/), a freight guide, for the zero duty on computers (HS 8471). I didn't confirm the duty on an official tariff line.

[^salary]: My estimate from the [BT Maaş Endeksi](https://bt-maas-endeksi.pages.dev/) survey of March 2026 (5,002 respondents), where senior DevOps and machine learning engineers report a median net salary of ₺185,000 a month, grossed up with 2026 income tax brackets ([PwC Türkiye](https://www.pwc.com.tr/tr/hizmetlerimiz/vergi/bultenler/2026/2026-yili-bazi-gelir-vergisi-rakamlari.html)) and the employer's social security share of 18.75% for manufacturers ([Alomaliye](https://www.alomaliye.com/2025/12/21/2025-2026-isveren-tesvik-ve-sgk-prim-oranlari-karsilastirma-tablosu/)): about ₺4.3–4.4M a year. Allowances and bonuses come on top; R&D center incentives would reduce it. Four engineers is my assumption for round-the-clock care of one container.

[^om]: NREL, [Annual Technology Baseline 2024, utility-scale PV](https://atb.nrel.gov/electricity/2024/utility-scale_pv): $22 per kWac per year, which I convert to about $16 per kWp.

[^writeoff]: [Fortune, 15 April 2026](https://fortune.com/2026/04/15/data-centers-hyperscalers-spending-billions-on-hardware-thats-worthless-in-3-years/): Amazon's latest shareholder letter puts the useful life of AWS chips, servers and networking gear at five to six years, and Microsoft, Alphabet and Meta write off their GPUs and other hardware over roughly five or six; Research Affiliates' Chris Brightman argues that the economic life is about three years. [SiliconANGLE, 22 November 2025](https://siliconangle.com/2025/11/22/resetting-gpu-depreciation-ai-factories-bend-dont-break-useful-life-assumptions/) gives six years for CoreWeave.

[^residual]: American Compute's [Rack Report of October 2026](https://www.amcompute.com/gpu-server-values/h100) values a standard 8-GPU HGX H100 node at about $195,000, or 58% of its estimated price new, from listings of whole nodes through August 2026; it calls the figure indicative, not an appraisal, and puts the residual values of servers in 2026 at 27–53% of their price new. A [buyback firm's index](https://serverbuyback.com/resources/gpu-resale-value-index/) gives $15,000–28,000 for a used H100 SXM GPU against $27,000–40,000 new, in June 2026.

[^power-trend]: TurkStat's average electricity price for industry was about 23 kuruş/kWh in the first half of 2014 and 217 kuruş in the first half of 2022 ([Statista](https://statista.com/statistics/1297575/turkey-industry-electricty-prices)); 25.2 kuruş in the second half of 2016, 48.1 in the first half of 2019 and 96.8 in the second half of 2021 ([2016](https://www.alomaliye.com/2017/03/30/elektrik-dogal-gaz-fiyatlari-ii-donem-2016/), [2019](https://www.alomaliye.com/2019/09/27/ocak-haziran-2019-elektrik-ve-dogal-gaz-fiyatlari/), [2021](https://www.alomaliye.com/2022/03/31/temmuz-aralik-2021-elektrik-ve-dogal-gaz-fiyatlari/)). At each half-year's average exchange rate, 2.17, 3.12, 5.62, 9.84 and 14.85 TL/USD (the OECD's monthly averages of daily rates, from [FRED](https://fred.stlouisfed.org/series/CCUSMA02TRM618N)), they come to 10.6, 8.1, 8.6, 9.8 and 14.6 ¢/kWh. The sources don't say whether these averages include taxes, so the comparison with today's tariff before taxes is rough. The default, −1.7% a year, is the change from early 2014 to today's midpoint.

[^claude-code]: Anthropic, [Claude Code costs](https://code.claude.com/docs/en/costs), retrieved 9 December 2026.

[^pooled]: SemiAnalysis, InferenceX AgentX, the same [run](https://github.com/SemiAnalysisAI/InferenceX/actions/runs/46839455148) with NVIDIA Dynamo: 16 GPUs process prompts and 24 generate, at 264 concurrent sessions, counted the same way. It is one tuned configuration, measured faster per user than this post's default.

[^aselsan-fin]: [Anadolu Agency, February 2026](https://www.aa.com.tr/tr/ekonomi/aselsandan-2025te-180-4-milyar-liralik-ciro-/3839190), on 2025 results.

[^exabox-history]: Tiny Corp's [Exabox pre-order page](https://tinycorp.myshopify.com/products/exabox-preorder), read on 13 December 2026: 256 MI300X GPUs in "32 dual socket PCIe5 computers", "669 PFLOPS @ FP8", "49 TB of RAM @ 1.36 PB/s", "500 kW all in, 480V required", an external chiller "included in price", a full price of $5M, a fully refundable $100,000 deposit, and "Q2 or Q3 of 2027" for the first units. The original specification of April 2026, a $10M box with AMD or NVIDIA GPUs, is in [Phoronix, 6 April 2026](https://www.phoronix.com/news/Tiny-Corp-Exabox-Pre-Order).

[^tinybox]: The [tinybox red product page](https://tinycorp.myshopify.com/products/tinybox-red-4xmi300x): four refurbished MI300X GPUs with "no XGMI links between the GPUs", no AMD warranty, and a warning that the configuration isn't officially supported by AMD; it gives no figures for models or tokens per second, and batch 2 ships in "Q1 or Q2 2027".

[^redkimi]: Tiny Corp's [announcement on X](https://x.com/__tinygrad__/status/2115629981296726455), 29 October 2026: "Run Kimi K3 at home. 40 tok/s interactive. $30k." Its [next post](https://x.com/__tinygrad__/status/2115630970334490712) gives 128 GB of GPU memory. [TechRadar, 5 November 2026](https://www.techradar.com/pro/tinys-new-ai-workstation-is-anything-but-packing-in-16-tb-ssd-array-and-128-gb-gpu-memory-but-with-an-eye-watering-price-tag-to-boot) lists four AMD Radeon AI Pro R9700 cards and sixteen NVMe drives the GPUs read directly; I found no test of the figure from outside the company.

[^tinygrad-serve]: [tinygrad's LLM server](https://github.com/tinygrad/tinygrad/blob/de570cbedc5ecdf41b37e4ad8103406e9c545523/tinygrad/llm/serve.py#L221) takes requests from a queue and generates for one at a time; the line that does it carries the note "TODO: batch decodes across requests".

[^tinygrad-ci]: [tinygrad's benchmark workflow](https://github.com/tinygrad/tinygrad/blob/de570cbedc5ecdf41b37e4ad8103406e9c545523/.github/workflows/benchmark.yml#L89-L131): its LLM benchmarks run on a Mac, an AMD Radeon RX 7900 XTX and an NVIDIA RTX 4090, and OLMoE, its one mixture-of-experts model there, only on the Mac.

[^tinygrad]: tinygrad's [slopkernels README](https://github.com/tinygrad/tinygrad/blob/de570cbedc5ecdf41b37e4ad8103406e9c545523/slopkernels/README.md), for its new AMD kernels for language models: their benchmarks on real GPUs run on two consumer Radeon cards, the 7900 XTX and the 9060 XT. [AlphaSignal, 25 November 2026](https://alphasignal.ai/news/tiny-corp-moves-amd-llm-kernels-into-dedicated-slopkernels-module) reports the team's plan to tune them for the MI300X once more machines join its continuous integration (CI).

[^amd-gap]: AMD's [Qwen4 day-0 article](https://www.amd.com/en/developer/resources/technical-articles/2026/day-0-support-for-qwen-4-0-on-amd-instinct-gpus.html), whose fastest path "refuses to start on GPUs other than the MI350 Series", and its [Kimi K3.1 Pro day-0 article](https://www.amd.com/en/developer/resources/technical-articles/2026/kimi-k3-1-pro-on-amd-instinct-gpus.html), 4 November 2026, which covers only the MI350 series.

[^xgmi]: AMD, [MI300X RCCL and xGMI](https://rocm.blogs.amd.com/software-tools-optimization/mi300x-rccl-xgmi/README.html), March 2025, and the [MI300X data sheet](https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/data-sheets/amd-instinct-mi300x-data-sheet.pdf) for PCIe Gen 5 x16 at 128 GB/s.

[^mi355x]: SemiAnalysis, InferenceX AgentX, the MI355X [run of 3 December 2026](https://github.com/SemiAnalysisAI/InferenceX/actions/runs/47089346632) and the B300 run of 4 December, both at 48 concurrent sessions, counted as in the B300 check above.
