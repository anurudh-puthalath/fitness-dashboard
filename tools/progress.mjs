// The summary holds only weekly-average weights and plan-lift series: no food, feedback,
// grades, steps or daily weights.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { weekStart, addDays, isoIST } from "../js/lib/dates.js";
import { weekWeight } from "../js/lib/metrics.js";
import { liftSeries } from "../js/lib/lifts.js";
import { CATALOGUE } from "../js/lib/exercises.js";
import { tabsToEntries } from "../js/lib/sheetRows.js";
import { readableDays } from "../js/lib/schema.js";

export function buildProgress(days, now = new Date()) {
  const sorted = [...days].sort((a, b) => (a.date < b.date ? -1 : 1));
  const weeks = [];
  if (sorted.length) {
    for (let wk = weekStart(sorted[0].date); wk <= weekStart(sorted[sorted.length - 1].date); wk = addDays(wk, 7)) {
      const w = weekWeight(sorted, wk);
      if (w.count) weeks.push({ weekStart: wk, avgKg: w.avg, count: w.count });
    }
  }
  const lifts = {};
  for (const e of CATALOGUE.filter(c => c.session.length)) {
    const pts = liftSeries(sorted, e.name).map(p => ({ date: p.date, w: p.w, r: p.r }));
    if (pts.length) lifts[e.name] = pts;
  }
  return { updatedAt: isoIST(now), weeks, lifts };
}

// node tools/progress.mjs <tabs.json | days-folder> [out.json] — writes the shareable summary (default out/progress.json).
// tabs.json = the Sheet's rows ({Days, Lifts, …}, header first), as tools/sheetjson.mjs saves them.
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const src = process.argv[2] || "data/days";
  let days;
  if (src.endsWith(".json")) days = readableDays(tabsToEntries(JSON.parse(readFileSync(src, "utf8")))).days;
  else days = readdirSync(src).filter(f => f.endsWith(".json")).map(f => JSON.parse(readFileSync(`${src}/${f}`, "utf8")));
  const summary = buildProgress(days);
  const out = process.argv[3] || "out/progress.json";
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(summary));
  console.log(`${out}: ${summary.weeks.length} weeks, ${Object.keys(summary.lifts).length} lifts, last week ${JSON.stringify(summary.weeks[summary.weeks.length - 1])}`);
}
