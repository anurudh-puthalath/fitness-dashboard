// The Google Sheet layout, both ways: day documents ⇄ rows on the Days, Meals, Lifts and
// Activities tabs, and settings ⇄ the Settings tab. Columns are found by their header, so
// extra columns (like the kcal formulas on Days) are ignored.

export const HEADERS = {
  Days: ["Date", "Session", "Weight (kg)", "Weigh-in", "Steps", "Steps partial", "Food partial", "Waist (cm)", "Diet grade", "Training grade", "Steps grade", "Feedback", "Source", "Updated"],
  Meals: ["Date", "#", "Meal", "What", "kcal (est.)", "Protein g (est.)"],
  Lifts: ["Date", "#", "Exercise", "Written as", "Sets (kg x reps)", "Reps only"],
  Activities: ["Date", "Activity", "Minutes", "MET"],
};

const SETTINGS = [
  ["Cut start", "cutStart"], ["Height (cm)", "heightCm"], ["Age", "age"], ["Sex", "sex"],
  ["Protein min (g)", "targets.proteinMin"], ["Protein max (g)", "targets.proteinMax"], ["Steps target", "targets.steps"],
  ["Deficit min (kcal)", "targets.deficitMin"], ["Deficit max (kcal)", "targets.deficitMax"], ["Sessions per week", "targets.sessionsPerWeek"],
];

const blank = v => v === null || v === undefined || String(v).trim() === "";
const str = v => (blank(v) ? "" : String(v).trim());
// A number from a cell; text that isn't a number is passed on as it is, so validation names it.
const num = v => { if (blank(v)) return null; const n = Number(String(v).trim()); return Number.isFinite(n) ? n : String(v).trim(); };
const bool = v => v === true || /^(true|yes|y|1)$/i.test(str(v));
const fmtSets = sets => (sets || []).map(s => `${s.w}x${s.r}`).join(", ");
const parseSets = v => str(v) ? str(v).split(/\s*,\s*/).map(p => {
  const m = /^(\d+(?:\.\d+)?)\s*[x×X]\s*(\d+)$/.exec(p);
  return m ? { w: Number(m[1]), r: Number(m[2]) } : { w: p, r: null };
}) : [];
const parseReps = v => str(v) ? str(v).split(/\s*,\s*/).map(x => num(x)) : null;

export function daysToTabs(days) {
  const tabs = { Days: [HEADERS.Days], Meals: [HEADERS.Meals], Lifts: [HEADERS.Lifts], Activities: [HEADERS.Activities] };
  for (const d of [...days].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    const f = d.feedback || {};
    tabs.Days.push([d.date, d.session || "", d.weight ? d.weight.kg : "", d.weight ? d.weight.method || "" : "", d.steps ?? "",
      !!d.stepsPartial, !!d.foodPartial, d.waistCm ?? "", f.diet || "", f.training || "", f.steps || "", f.summary || "", d.source || "chat", d.updatedAt || ""]);
    (d.meals || []).forEach((m, i) => tabs.Meals.push([d.date, i + 1, m.label || "", m.text || "", m.kcal, m.protein]));
    (d.workout || []).forEach((x, i) => tabs.Lifts.push([d.date, i + 1, x.name, x.raw || "", fmtSets(x.sets), x.repsOnly ? x.repsOnly.join(", ") : ""]));
    (d.activities || []).forEach(a => tabs.Activities.push([d.date, a.name, a.minutes, a.met ?? ""]));
  }
  return tabs;
}

// Rows → [{id, data}] for readableDays (which validates every day).
function table(rows, name) {
  const [head = [], ...body] = rows || [];
  const at = HEADERS[name].map(h => head.findIndex(x => str(x).toLowerCase() === h.toLowerCase()));
  return body.filter(r => r && !blank(r[at[0]])).map(r => at.map(i => (i < 0 ? "" : r[i])));
}

export function tabsToEntries(tabs) {
  const byDate = (rows, name) => {
    const m = new Map();
    for (const r of table(rows, name)) { const k = str(r[0]); m.set(k, [...(m.get(k) || []), r]); }
    return m;
  };
  const meals = byDate(tabs.Meals, "Meals"), lifts = byDate(tabs.Lifts, "Lifts"), acts = byDate(tabs.Activities, "Activities");
  const order = rows => [...rows].sort((a, b) => (Number(a[1]) || 0) - (Number(b[1]) || 0));
  return table(tabs.Days, "Days").map(([date, session, kg, method, steps, sp, fp, waist, diet, training, sgrade, summary, source, updated]) => {
    const id = str(date);
    const day = {
      v: 1, date: id, session: str(session) || null,
      weight: blank(kg) ? null : { kg: num(kg), method: str(method) || "post-workout-gym" },
      steps: num(steps), stepsPartial: bool(sp), foodPartial: bool(fp), waistCm: num(waist), source: str(source) || "chat",
      activities: (acts.get(id) || []).map(([, name, minutes, met]) => ({ name: str(name), minutes: num(minutes), met: num(met) ?? 4 })),
      meals: order(meals.get(id) || []).map(([, , label, text, kcal, protein]) => ({ label: str(label), text: str(text), kcal: num(kcal), protein: num(protein) })),
      workout: order(lifts.get(id) || []).map(([, , name, raw, sets, reps]) => ({ raw: str(raw) || str(name), name: str(name), sets: parseSets(sets), repsOnly: parseReps(reps) })),
      feedback: [diet, training, sgrade, summary].every(blank) ? null
        : { diet: str(diet) || null, training: str(training) || null, steps: str(sgrade) || null, summary: str(summary) },
    };
    if (!blank(updated)) day.updatedAt = str(updated);
    return { id, data: day };
  });
}

export function settingsToRows(s) {
  const get = path => path.split(".").reduce((o, k) => (o ? o[k] : undefined), s);
  return [["Setting", "Value"], ...SETTINGS.map(([label, path]) => [label, get(path)])];
}

// Allowed range per number setting; Cut start is a date, Sex is text.
const RANGE = { heightCm: [100, 250], age: [10, 100], "targets.proteinMin": [0, 400], "targets.proteinMax": [0, 400], "targets.steps": [0, 100000],
  "targets.deficitMin": [0, 2000], "targets.deficitMax": [0, 2000], "targets.sessionsPerWeek": [1, 7] };
const fromSerial = n => new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 86400000).toISOString().slice(0, 10);

// Settings, null when the tab or a row is missing, or {error} naming the first bad value.
export function settingsFromRows(rows) {
  const map = new Map((rows || []).slice(1).map(r => [str(r && r[0]).toLowerCase(), r && r[1]]));
  if (!SETTINGS.every(([label]) => map.has(label.toLowerCase()))) return null;
  const out = { targets: {} };
  for (const [label, path] of SETTINGS) {
    const v = map.get(label.toLowerCase());
    let val;
    if (path === "cutStart") {
      val = typeof v === "number" ? fromSerial(v) : str(v);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return { error: `Settings: ${label} must be a date like 2026-11-17.` };
    } else if (path === "sex") val = str(v);
    else {
      val = num(v);
      const [lo, hi] = RANGE[path];
      if (typeof val !== "number" || val < lo || val > hi) return { error: `Settings: ${label} must be a number from ${lo} to ${hi}.` };
    }
    const [a, b] = path.split(".");
    if (b) out[a][b] = val; else out[a] = val;
  }
  return out;
}

// What is wrong with the Sheet's layout. errors stop the page; warnings are shown above it.
export function sheetProblems(tabs) {
  const errors = [], warnings = [];
  const headerOf = name => (tabs[name] && tabs[name][0] ? tabs[name][0].map(h => str(h).toLowerCase()) : null);
  const days = headerOf("Days");
  if (!days || !days.includes("date")) { errors.push('The Days tab needs a "Date" header in its first row.'); return { errors, warnings }; }
  const known = new Set(table(tabs.Days, "Days").map(r => str(r[0])));
  for (const name of ["Days", "Meals", "Lifts", "Activities"]) {
    const head = headerOf(name);
    if (!head) { warnings.push(`There is no ${name} tab, so no ${name.toLowerCase()} are shown.`); continue; }
    const missing = HEADERS[name].filter(h => !head.includes(h.toLowerCase()));
    if (missing.length) warnings.push(`The ${name} tab has no ${missing.map(h => `"${h}"`).join(", ")} column, so ${missing.length === 1 ? "it is" : "they are"} left out.`);
    if (name !== "Days" && head.includes("date")) {
      const orphans = [...new Set(table(tabs[name], name).map(r => str(r[0])).filter(d => !known.has(d)))];
      if (orphans.length) warnings.push(`${name} rows for ${orphans.slice(0, 5).join(", ")}${orphans.length > 5 ? ` and ${orphans.length - 5} more` : ""} have no matching row on Days, so they are left out.`);
    }
  }
  return { errors, warnings };
}
