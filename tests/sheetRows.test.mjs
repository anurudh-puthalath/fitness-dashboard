import { test } from "node:test";
import assert from "node:assert/strict";
import { HEADERS, daysToTabs, tabsToEntries, settingsFromRows, settingsToRows } from "../js/lib/sheetRows.js";
import { readableDays } from "../js/lib/schema.js";

const day = {
  v: 1, date: "2026-12-24", session: "Push B", weight: { kg: 80.4, method: "post-workout-gym" }, steps: 11000,
  stepsPartial: false, foodPartial: false, waistCm: null, source: "chat", updatedAt: "2026-12-25T10:45:00+05:30",
  activities: [{ name: "Box cricket", minutes: 120, met: 5 }],
  meals: [{ label: "Breakfast", text: "2 dosa", kcal: 300, protein: 8 }, { label: "Dinner", text: "rice and dal", kcal: 700, protein: 30 }],
  workout: [
    { raw: "Incline bar", name: "Incline bar press", sets: [{ w: 30, r: 10 }, { w: 30, r: 9 }], repsOnly: null },
    { raw: "Dips", name: "Dips", sets: [], repsOnly: [12, 10, 10] },
    { raw: "Plank 1 min", name: "Plank 1 min", sets: [], repsOnly: null },
  ],
  feedback: { diet: "B", training: "B+", steps: "A", summary: "Good day." },
};
const rest = { v: 1, date: "2026-12-20", session: "Rest", weight: null, steps: 6000, stepsPartial: true, foodPartial: true, waistCm: 84.5, source: "chat", activities: [], meals: [], workout: [], feedback: null };

test("days become rows on five tabs and come back unchanged", () => {
  const tabs = daysToTabs([day, rest]);
  assert.deepEqual(tabs.Days[0], HEADERS.Days);
  assert.equal(tabs.Days.length, 3);
  assert.equal(tabs.Meals.length, 3);
  assert.deepEqual(tabs.Lifts[1].slice(0, 6), ["2026-12-24", 1, "Incline bar press", "Incline bar", "30x10, 30x9", ""]);
  assert.deepEqual(tabs.Lifts[2].slice(4, 6), ["", "12, 10, 10"]);
  const back = readableDays(tabsToEntries(tabs));
  assert.deepEqual(back.skipped, []);
  const byDate = new Map(back.days.map(d => [d.date, d]));
  assert.deepEqual(byDate.get("2026-12-24"), day);
  assert.deepEqual(byDate.get("2026-12-20"), rest);
});

test("rows typed by hand: numbers as text, blank cells, half kg and comma-separated sets", () => {
  const tabs = {
    Days: [HEADERS.Days, ["2026-12-26", "Pull A", "80.1", "", "8500", "", "", "", "", "", "", "", "", ""]],
    Meals: [HEADERS.Meals, ["2026-12-26", "1", "Lunch", "rice", "400", "20"]],
    Lifts: [HEADERS.Lifts, ["2026-12-26", "1", "Face pull", "Face pull", "52.5 x 12, 52.5x10", ""]],
    Activities: [HEADERS.Activities],
  };
  const { days, skipped } = readableDays(tabsToEntries(tabs));
  assert.deepEqual(skipped, []);
  const d = days[0];
  assert.deepEqual(d.weight, { kg: 80.1, method: "post-workout-gym" });
  assert.equal(d.steps, 8500);
  assert.deepEqual(d.meals[0], { label: "Lunch", text: "rice", kcal: 400, protein: 20 });
  assert.deepEqual(d.workout[0].sets, [{ w: 52.5, r: 12 }, { w: 52.5, r: 10 }]);
});

test("a broken row is reported by its date, never drawn", () => {
  const tabs = { Days: [HEADERS.Days, ["2026-12-27", "Pull A", "heavy", "", "", "", "", "", "", "", "", "", "", ""]], Meals: [HEADERS.Meals], Lifts: [HEADERS.Lifts], Activities: [HEADERS.Activities] };
  assert.deepEqual(readableDays(tabsToEntries(tabs)).skipped, ["2026-12-27"]);
});

test("settings round-trip through two columns", () => {
  const s = { cutStart: "2026-01-05", heightCm: 175, age: 30, sex: "male", targets: { proteinMin: 130, proteinMax: 140, steps: 9000, deficitMin: 400, deficitMax: 500, sessionsPerWeek: 6 } };
  assert.deepEqual(settingsFromRows(settingsToRows(s)), s);
  assert.deepEqual(settingsFromRows([["Setting", "Value"]]), null);
});

import { sheetProblems } from "../js/lib/sheetRows.js";

test("a date that is in the Days tab twice is hidden, with the reason", () => {
  const row = d => [d, "Rest", "", "", "", "", "", "", "", "", "", "", "", ""];
  const tabs = { Days: [HEADERS.Days, row("2026-12-24"), row("2026-12-24"), row("2026-12-25")], Meals: [HEADERS.Meals], Lifts: [HEADERS.Lifts], Activities: [HEADERS.Activities] };
  const r = readableDays(tabsToEntries(tabs));
  assert.deepEqual(r.days.map(d => d.date), ["2026-12-25"]);
  assert.deepEqual(r.skipped, ["2026-12-24"]);
  assert.match(r.reasons["2026-12-24"], /twice/);
});

test("missing tabs, renamed headers and orphan rows are reported, not silently lost", () => {
  const days = [HEADERS.Days.map(h => (h === "Weight (kg)" ? "Weight" : h)), ["2026-12-24", "Rest", "", "", "", "", "", "", "", "", "", "", "", ""]];
  const p = sheetProblems({ Days: days, Meals: [HEADERS.Meals, ["2026-12-23", 1, "Lunch", "rice", 400, 20]], Lifts: [HEADERS.Lifts] });
  assert.ok(p.errors.length === 0);
  assert.ok(p.warnings.some(w => /Days.*Weight \(kg\)/.test(w)));
  assert.ok(p.warnings.some(w => /Activities/.test(w)));
  assert.ok(p.warnings.some(w => /Meals.*2026-12-23/.test(w)));
  const noDate = sheetProblems({ Days: [HEADERS.Days.map(h => (h === "Date" ? "Day" : h))] });
  assert.ok(noDate.errors.some(e => /Date/.test(e)));
});

test("settings are checked: text and impossible values are refused, a cut start typed as a date is read", () => {
  const base = settingsToRows({ cutStart: "2026-01-05", heightCm: 175, age: 30, sex: "male", targets: { proteinMin: 130, proteinMax: 140, steps: 9000, deficitMin: 400, deficitMax: 500, sessionsPerWeek: 6 } });
  const set = (label, v) => base.map(r => (r[0] === label ? [label, v] : r));
  assert.match(settingsFromRows(set("Height (cm)", "175 cm")).error, /Height/);
  assert.match(settingsFromRows(set("Protein min (g)", "<img src=x onerror=alert(1)>")).error, /Protein min/);
  assert.match(settingsFromRows(set("Cut start", "soon")).error, /Cut start/);
  assert.equal(settingsFromRows(set("Cut start", 46027)).cutStart, "2026-01-05");
});
