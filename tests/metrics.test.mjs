import { test } from "node:test";
import assert from "node:assert/strict";
import { bmr, burnEstimate, dayTotals, weekWeight, weekChange, weekBalance } from "../js/lib/metrics.js";

// Made-up person: 175 cm, 30 years, 80 kg.
const P = { heightCm: 175, age: 30 };
const d = (date, kg) => ({ date, weight: kg == null ? null : { kg, method: "post-workout-gym" }, meals: [], workout: [], activities: [], steps: null });

test("bmr is Mifflin-St Jeor for a man", () => {
  assert.equal(Math.round(bmr({ kg: 80, ...P })), 1749);
});

test("burn estimate matches the chat's method", () => {
  // 1748.75 × 1.1 + steps × 0.035 × kg/70 + 220 if lifted + (MET − 2) × kg × hours + 10% of intake
  assert.equal(burnEstimate({ kg: 80, ...P, steps: 12000, lifted: true, activities: [], intakeKcal: 2400 }), 2864);
  assert.equal(burnEstimate({ kg: 80, ...P, steps: 6000, lifted: false, activities: [], intakeKcal: 2000 }), 2364);
  assert.equal(burnEstimate({ kg: 80, ...P, steps: 0, lifted: false, activities: [{ name: "Box cricket", minutes: 120, met: 5 }], intakeKcal: 0 }), 2404);
});

test("a day with nothing logged has no totals", () => {
  assert.deepEqual(dayTotals({ meals: [], weight: null, steps: null, workout: [], activities: [] }, { kg: null, ...P }),
    { kcal: null, protein: null, burn: null, balance: null });
});

test("a logged day has totals and a balance", () => {
  const day = { ...d("2026-12-23", 80), steps: 9000, session: "Legs B", workout: [{ name: "Back squat", sets: [{ w: 40, r: 10 }] }],
    meals: [{ label: "Lunch", text: "", kcal: 1200, protein: 60 }, { label: "Dinner", text: "", kcal: 800, protein: 40 }] };
  assert.deepEqual(dayTotals(day, { kg: null, ...P }), { kcal: 2000, protein: 100, burn: 2704, balance: -704 });
});

test("a day with food but no weight uses the latest known weight", () => {
  const day = { ...d("2026-12-20", null), steps: 9000, session: "Rest", meals: [{ label: "Lunch", text: "", kcal: 2000, protein: 100 }] };
  assert.equal(dayTotals(day, { kg: 80, ...P }).burn, 2484);
});

const days = [d("2026-12-21", 80.4), d("2026-12-22", 80.0), d("2026-12-23", 80.2), d("2026-12-19", 80.8), d("2026-12-18", 80.8)];

test("weekly average weight and few-readings flag", () => {
  assert.equal(weekWeight(days, "2026-12-21").avg, 80.2);
  assert.equal(weekWeight(days, "2026-12-21").count, 3);
  assert.equal(weekWeight(days, "2026-12-21").few, false);
  assert.equal(weekWeight(days, "2026-12-14").few, true);
  assert.deepEqual(weekWeight(days, "2026-12-07"), { avg: null, count: 0, few: true, readings: [] });
});

test("weekly change is hidden when either week has no readings", () => {
  assert.equal(weekChange(days, "2026-12-21"), -0.6);
  assert.equal(weekChange(days, "2026-12-07"), null);
  assert.equal(weekChange(days, "2026-12-14"), null);
});

test("weekly balance sums the logged days only", () => {
  const week = [
    { ...d("2026-12-21", 80), steps: 9000, session: "Push A", workout: [{ name: "Dips", sets: [] }], meals: [{ label: "All", text: "", kcal: 2000, protein: 130 }] },
    { ...d("2026-12-22", null), steps: 5000 },
  ];
  assert.deepEqual(weekBalance(week, "2026-12-21", P), { kcal: -704, kg: -0.09, daysCounted: 1 });
  assert.deepEqual(weekBalance(week, "2026-12-14", P), { kcal: null, kg: null, daysCounted: 0 });
});

test("a day with only part of its food logged has no balance", () => {
  const day = { ...d("2026-11-26", 80), steps: 2000, foodPartial: true, meals: [{ label: "Lunch", text: "", kcal: 400, protein: 40 }] };
  const t = dayTotals(day, { kg: null, ...P });
  assert.equal(t.kcal, 400);
  assert.equal(t.balance, null);
  assert.deepEqual(weekBalance([day], "2026-11-23", P), { kcal: null, kg: null, daysCounted: 0 });
});
