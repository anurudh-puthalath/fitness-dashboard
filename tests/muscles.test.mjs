import { test } from "node:test";
import assert from "node:assert/strict";
import { weekMuscles, MUSCLES, targetsOf } from "../js/lib/muscles.js";

const ex = (name, sets = [{ w: 20, r: 10 }]) => ({ name, sets });
const day = (date, session, workout) => ({ date, session, workout });
const days = [
  day("2026-12-20", "Legs B", [ex("Back squat")]),                                   // last week: ignored
  day("2026-12-21", "Push A", [ex("Incline bar press"), ex("Dips"), ex("Cable lateral raise")]),
  day("2026-12-23", "Push B", [ex("Incline bar press"), ex("Decline cable press")]),
  day("2026-12-24", "Pull A", [{ name: "Pull-up", sets: [], repsOnly: [9, 7, 5] }, ex("Unknown machine"), { name: "Face pull", sets: [] }]),
  day("2026-12-26", "Legs A", [ex("Back squat")]),                                   // after "today": ignored
];

test("every exercise in the catalogue names its main muscles", async () => {
  const { CATALOGUE } = await import("../js/lib/exercises.js");
  const ids = new Set(MUSCLES.map(m => m.id));
  for (const e of CATALOGUE) {
    const t = targetsOf(e.name);
    assert.ok(t && t.main.length, `${e.name} has no main muscle`);
    for (const m of [...t.main, ...t.help]) assert.ok(ids.has(m), `${e.name}: unknown muscle ${m}`);
  }
});

test("a day counts once per muscle: full as a main muscle, half as a helper", () => {
  const w = weekMuscles(days, "2026-12-25");
  assert.equal(w.chest.score, 2);          // Mon and Wed, main both days
  assert.equal(w.chest.level, 3);
  assert.equal(w.triceps.score, 1);        // a helper on two days: half + half
  assert.equal(w.triceps.level, 2);
  assert.equal(w["side-delts"].score, 1);  // laterals, main once
  assert.equal(w["front-delts"].score, 1); // a helper on Monday and Wednesday
  assert.equal(w.biceps.score, 0.5);       // helped on pull-ups once
  assert.equal(w.biceps.level, 1);
  assert.equal(w.lats.score, 1);           // pull-ups on Thursday
  assert.equal(w["rear-delts"].score, 0);  // a face pull with no sets written doesn't count
  assert.equal(w.quads.score, 0);          // Saturday's squats are after today, Sunday's last week
  assert.equal(w.quads.level, 0);
});

test("each muscle lists the days and exercises that hit it", () => {
  const w = weekMuscles(days, "2026-12-25");
  assert.deepEqual(w.chest.hits.map(h => [h.date, h.session, h.exercise, h.role]), [
    ["2026-12-21", "Push A", "Incline bar press", "main"], ["2026-12-21", "Push A", "Dips", "main"],
    ["2026-12-23", "Push B", "Incline bar press", "main"], ["2026-12-23", "Push B", "Decline cable press", "main"]]);
  assert.deepEqual(w.chest.days, ["2026-12-21", "2026-12-23"]);
});

test("single-leg extension trains the quads", async () => {
  const { targetsOf } = await import("../js/lib/muscles.js");
  assert.deepEqual(targetsOf("Single leg extension").main, ["quads"]);
});
