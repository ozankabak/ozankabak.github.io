// Rebuilds pvgis-ankara-2014-2023.u16 from the PVGIS API: hourly output of 1 kWp in central
// Ankara, 2014-2023 (87,648 hours from 2014-01-01 00:10 UTC), as little-endian 16-bit watts.
//   node fetch-pvgis.mjs [saved-response.json]
import fs from "node:fs";

const URL_ = "https://re.jrc.ec.europa.eu/api/v5_3/seriescalc?lat=39.93&lon=32.85&peakpower=1&loss=14"
  + "&angle=34&aspect=0&pvcalculation=1&startyear=2014&endyear=2023&outputformat=json";
const json = process.argv[2]
  ? JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
  : await (await fetch(URL_)).json();
const hours = json.outputs.hourly;
if (hours.length !== 87648 || hours[0].time !== "20140101:0010") throw new Error("unexpected PVGIS series");
const out = Buffer.alloc(2 * hours.length);
// Round half to even, as the first version of the file did (it was written with Python's round).
const round = (v) => { const f = Math.floor(v); return v - f === 0.5 ? (f % 2 ? f + 1 : f) : Math.round(v); };
hours.forEach((h, i) => out.writeUInt16LE(round(h.P), 2 * i));
fs.writeFileSync(new URL("./pvgis-ankara-2014-2023.u16", import.meta.url), out);
console.log(`${hours.length} hours, ${(hours.reduce((a, h) => a + h.P, 0) / 10 / 1000).toFixed(1)} kWh/kWp per year`);
