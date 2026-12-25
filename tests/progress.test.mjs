import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProgress } from "../tools/progress.mjs";

const mk = (date, kg, extra = {}) => ({ v: 1, date, session: "Push A", weight: kg == null ? null : { kg, method: "post-workout-gym" }, steps: 10000, meals: [{ label: "Lunch", text: "chicken biryani", kcal: 900, protein: 40 }],
  workout: [{ raw: "Bench", name: "Flat bench press (big bar)", sets: [{ w: 20, r: 10 }], repsOnly: null }, { raw: "Pull up", name: "Pull-up", sets: [], repsOnly: [5, 4] }, { raw: "Mystery", name: "Mystery machine", sets: [{ w: 10, r: 10 }], repsOnly: null }],
  feedback: { diet: "A", training: "B", steps: "A", summary: "private words" }, ...extra });

test("the shareable summary holds weekly averages and plan lifts only", () => {
  const p = buildProgress([mk("2026-12-21", 70.3), mk("2026-12-22", 70.1), mk("2026-12-23", null)]);
  const text = JSON.stringify(p);
  for (const w of ["biryani", "private words", "meals", "feedback", "steps", "kcal", "protein", "\"weight\""]) assert.ok(!text.includes(w), w);
  assert.deepEqual(p.weeks, [{ weekStart: "2026-12-21", avgKg: 70.2, count: 2 }]);
  assert.deepEqual(Object.keys(p.lifts).sort(), ["Flat bench press (big bar)", "Pull-up"]);
  assert.deepEqual(p.lifts["Pull-up"][0], { date: "2026-12-21", w: 0, r: 5 });
});
