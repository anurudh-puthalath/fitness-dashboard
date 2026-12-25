import { test } from "node:test";
import assert from "node:assert/strict";
import { workingSets, topSet, compareToLast, liftSeries } from "../js/lib/lifts.js";

const s = (w, r) => ({ w, r });
const ex = (name, sets, repsOnly = null) => ({ raw: name, name, sets, repsOnly });
const pullB8 = { date: "2026-12-08", session: "Pull B", workout: [ex("Lat pulldown machine", [s(45, 10), s(45, 10), s(45, 10)]), ex("Machine row (two-arm)", [s(35, 12), s(45, 10), s(45, 9)])] };
const pullB22 = { date: "2026-12-22", session: "Pull B", workout: [ex("Lat pulldown machine", [s(45, 10), s(50, 6), s(45, 10)]), ex("Machine row (two-arm)", [s(45, 10), s(45, 9), s(45, 9)]), ex("Face pull", [s(50, 12), s(50, 11), s(50, 10)])] };

test("working sets are within 10% of the top weight", () => {
  assert.deepEqual(workingSets([s(30, 15), s(40, 12), s(45, 8)]), [s(45, 8)]);
  assert.deepEqual(workingSets([s(0, 15), s(0, 20)]), [s(0, 15), s(0, 20)]);
  assert.deepEqual(workingSets([]), []);
});

test("top set and reps at the top weight", () => {
  assert.deepEqual(topSet(ex("x", [s(45, 10), s(50, 6), s(45, 10)])), { w: 50, r: 6, totalRepsAtTop: 6 });
  assert.deepEqual(topSet(ex("x", [s(45, 10), s(45, 9), s(45, 9)])), { w: 45, r: 10, totalRepsAtTop: 28 });
  assert.deepEqual(topSet(ex("Pull-up", [], [5, 5, 5])), { w: 0, r: 5, totalRepsAtTop: 15 });
  assert.equal(topSet(ex("Pull-up", [], [])), null);
});

test("compare with the last time the same session was done", () => {
  assert.equal(compareToLast(pullB22, pullB22.workout[1], [pullB8]), "up");   // more reps at 45
  assert.equal(compareToLast(pullB22, pullB22.workout[0], [pullB8]), "up");   // heavier top set
  assert.equal(compareToLast(pullB8, pullB8.workout[1], [{ ...pullB22, date: "2026-12-01" }]), "down");
  assert.equal(compareToLast(pullB22, pullB22.workout[2], [pullB8]), null);   // not done last time
  assert.equal(compareToLast(pullB22, pullB22.workout[1], []), null);
  const same = { ...pullB8, date: "2026-12-15" };
  assert.equal(compareToLast(same, same.workout[1], [pullB8]), "same");
});

test("comparison skips later days and other sessions", () => {
  const pullA = { date: "2026-12-20", session: "Pull A", workout: [ex("Machine row (two-arm)", [s(60, 10)])] };
  const later = { date: "2026-12-29", session: "Pull B", workout: [ex("Machine row (two-arm)", [s(60, 10)])] };
  assert.equal(compareToLast(pullB22, pullB22.workout[1], [pullB8, pullA, later]), "up");
});

test("lift series gives the top working weight per session, by date", () => {
  assert.deepEqual(liftSeries([pullB22, pullB8], "Machine row (two-arm)"), [{ date: "2026-12-08", w: 45, r: 10 }, { date: "2026-12-22", w: 45, r: 10 }]);
  assert.deepEqual(liftSeries([pullB22], "Back squat"), []);
});

test("reps-only exercises (pull-ups written 3, 4, 3) count as bodyweight sets", async () => {
  const { setsOf } = await import("../js/lib/lifts.js");
  const pu = { name: "Pull-up", sets: [], repsOnly: [3, 4, 3] };
  assert.deepEqual(setsOf(pu), [{ w: 0, r: 3 }, { w: 0, r: 4 }, { w: 0, r: 3 }]);
  assert.deepEqual(topSet(pu), { w: 0, r: 4, totalRepsAtTop: 10 });
  const days = [
    { date: "2026-12-01", session: "Pull A", workout: [{ name: "Pull-up", sets: [], repsOnly: [3, 3, 3] }] },
    { date: "2026-12-08", session: "Pull A", workout: [pu] },
  ];
  assert.deepEqual(liftSeries(days, "Pull-up"), [{ date: "2026-12-01", w: 0, r: 3 }, { date: "2026-12-08", w: 0, r: 4 }]);
  assert.equal(compareToLast(days[1], pu, days), "up");
});

import { compareWithLast } from "../js/lib/lifts.js";
test("the comparison names the session it compared with", () => {
  assert.deepEqual(compareWithLast(pullB22, pullB22.workout[0], [pullB8, pullB22]), { result: "up", date: "2026-12-08" });
  assert.equal(compareWithLast(pullB22, pullB22.workout[2], [pullB8, pullB22]), null);
});
