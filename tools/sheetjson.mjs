// node tools/sheetjson.mjs <out.json> Days=<file> Lifts=<file> [Meals=<file> Activities=<file> Settings=<file>]
// Joins saved results of the Sheets connector's get_values (one per tab, read as "Days!A:P" etc.)
// into one {Days: rows, …} file for tools/progress.mjs.
import { readFileSync, writeFileSync } from "node:fs";

const [out, ...pairs] = process.argv.slice(2);
const tabs = {};
for (const p of pairs) {
  const [name, file] = p.split("=");
  const text = readFileSync(file, "utf8");
  const j = JSON.parse(text.slice(text.indexOf("{")));
  tabs[name] = (j.values || j.content?.values || []);
}
writeFileSync(out, JSON.stringify(tabs));
console.log(Object.entries(tabs).map(([k, v]) => `${k}: ${Math.max(0, v.length - 1)} rows`).join(", "));
