# Sovereign AI with its own power, at two scales

The model behind the post [Sovereign AI with its own power, at two scales](/blog/2026/sovereign-ai-with-own-power/). The post is a live document: the build fills its numbers, tables and figures with the defaults, and the reader's browser recomputes them when an input changes in the control panel. `assets/js/live-core.js` describes how a live post works; `_plugins/live_doc.rb` lists the Liquid tags.

- `inputs.js`: every input, with its class (choice, estimate, well-known value), default, range, unit, label and the post's footnote that gives its source; plus the fixed constants.
- `model.js`: demand, throughput, sizing, power and cost for both scales, the curves for the figures and the sensitivity table. Pure functions of the inputs and the solar data.
- `solar.js`: the hour-by-hour plant simulation and the search for the cheapest panels, batteries and generator.
- `charts.js`: the figures, as SVG drawn from the model's results.
- `page.js`: what the post uses: data loading, derived values, conditions for the text, tables, figures and words.
- `data/pvgis-ankara-2014-2023.u16`: PVGIS hourly output of 1 kWp in central Ankara, 2014–2023. `node data/fetch-pvgis.mjs` rebuilds it from the PVGIS API.

To print the results for the default inputs, from the repository root:

```sh
node -e 'import("./code/sovereign-ai-with-own-power/page.js").then(async (p) => console.log(p.compute(p.defaults(), await p.load())))'
```

It needs Node 18 or later and nothing else.
