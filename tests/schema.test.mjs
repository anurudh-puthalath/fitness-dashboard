import { test } from "node:test";
import assert from "node:assert/strict";
import { validateDay } from "../js/lib/schema.js";

const good = {
  v: 1, date: "2026-12-23", session: "Legs B",
  weight: { kg: 80.2, method: "post-workout-gym" }, steps: 10000, stepsPartial: false, foodPartial: false,
  activities: [{ name: "Box cricket", minutes: 120, met: 5 }],
  meals: [{ label: "Lunch", text: "rice and dal", kcal: 500, protein: 20 }],
  workout: [{ raw: "Squats", name: "Back squat", sets: [{ w: 40, r: 10 }], repsOnly: null }],
  feedback: { diet: "B", training: "A", steps: "B", summary: "Good day." },
  waistCm: null, source: "chat", updatedAt: "2026-12-24T17:30:00+05:30",
};

test("a full day is valid", () => {
  const r = validateDay(good);
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.day, good);
});

test("wrong types and ranges give plain errors", () => {
  assert.deepEqual(validateDay({ date: "2026-12-23", steps: "13k" }).errors, ["Steps must be a number"]);
  assert.equal(validateDay({ date: "2026-13-01" }).ok, false);
  assert.equal(validateDay({ date: "2026-02-30" }).ok, false);
  assert.deepEqual(validateDay({ date: "2026-12-23", weight: { kg: 700 } }).errors, ["Weight must be between 30 and 200 kg"]);
  assert.deepEqual(validateDay({ date: "2026-12-23", session: "Arms" }).errors, ["Session is not a known session"]);
  assert.deepEqual(validateDay({ date: "2026-12-23", meals: [{ label: "Lunch", text: "", kcal: "500", protein: 20 }] }).errors, ["Meal 1: kcal must be a number"]);
  assert.equal(validateDay("not a day").ok, false);
  assert.equal(validateDay(null).ok, false);
});

test("the date must match the log's date when one is expected", () => {
  const r = validateDay(good, { expectDate: "2026-12-22" });
  assert.equal(r.ok, false);
  assert.deepEqual(r.errors, ["Date does not match the log (2026-12-22)"]);
});

test("a short day gets defaults", () => {
  const r = validateDay({ date: "2026-12-20", meals: [{ label: "Dinner", text: "shawarma", kcal: 620, protein: 33 }] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.day.activities, []);
  assert.deepEqual(r.day.workout, []);
  assert.equal(r.day.stepsPartial, false);
  assert.equal(r.day.waistCm, null);
  assert.equal(r.day.weight, null);
  assert.equal(r.day.steps, null);
  assert.equal(r.day.session, null);
  assert.equal(r.day.feedback, null);
  assert.equal(r.day.v, 1);
});

test("October sessions without a version are accepted", () => {
  assert.equal(validateDay({ date: "2026-10-09", session: "Push" }).ok, true);
});

test("foodPartial marks a day whose food log is incomplete", () => {
  assert.equal(validateDay({ date: "2026-12-20" }).day.foodPartial, false);
  assert.equal(validateDay({ date: "2026-12-20", foodPartial: true }).day.foodPartial, true);
  assert.deepEqual(validateDay({ date: "2026-12-20", foodPartial: "yes" }).errors, ["Food partial must be true or false"]);
});

test("feedback grades must be grade strings (a Claude answer with objects is refused)", () => {
  const base = { v: 1, date: "2026-12-23", source: "dashboard", feedback: { diet: "A-", training: "B+", steps: null, summary: "ok" } };
  assert.equal(validateDay(base).ok, true);
  const bad = validateDay({ ...base, feedback: { diet: { grade: "A" }, training: "A", steps: "Z", summary: "ok" } });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some(e => e.includes("Diet grade")));
  assert.ok(bad.errors.some(e => e.includes("Steps grade")));
});

test("readableDays keeps valid saved days and skips broken ones (never rendered as markup)", async () => {
  const { readableDays } = await import("../js/lib/schema.js");
  const ok = { v: 1, date: "2026-12-23", source: "chat", steps: 9000 };
  const r = readableDays([
    { id: "2026-12-23", data: ok },
    { id: "2026-12-22", data: { ...ok, date: "2026-12-22", steps: '"><img src=x onerror=alert(1)>' } },
    { id: "2026-12-21", data: { ...ok, date: "2026-12-21", meals: "forgot" } },
    { id: "2026-12-20", data: { ...ok, date: "2026-12-19" } },
  ]);
  assert.deepEqual(r.days.map(d => d.date), ["2026-12-23"]);
  assert.deepEqual(r.skipped, ["2026-12-20", "2026-12-21", "2026-12-22"]);
});

test("validation never changes the document it reads (database snapshots are frozen)", () => {
  const ex = Object.freeze({ raw: "Dips", name: "Dips", sets: Object.freeze([]) });
  const doc = Object.freeze({ v: 1, date: "2026-12-23", source: "chat", workout: Object.freeze([ex]) });
  const r = validateDay(doc);
  assert.equal(r.ok, true);
  assert.equal(r.day.workout[0].repsOnly, null);
  assert.equal("repsOnly" in ex, false);
});
