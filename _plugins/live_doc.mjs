// Fills a live document's values, tables and figures with the defaults at build time, so the
// page reads the same without JavaScript. Called by _plugins/live_doc.rb:
//   node live_doc.mjs <page module> <lang>   (converted HTML on stdin, filled HTML on stdout)
import { pathToFileURL } from "node:url";
import { makeT, fillHtml, checkInputs } from "../assets/js/live-core.js";

const [mod, lang] = process.argv.slice(2);
const page = await import(pathToFileURL(mod).href);
let html = "";
for await (const chunk of process.stdin) html += chunk;
checkInputs(page);
const x = page.defaults(); // the first set
const r = page.compute(x, page.load ? await page.load() : null);
process.stdout.write(fillHtml(html, page, r, x, makeT(page, lang || "en")));
