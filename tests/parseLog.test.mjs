import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHeader, parseWorkout } from "../js/lib/parseLog.js";

test("headers give date, session and weight", () => {
  assert.deepEqual(parseHeader("Wednesday 9 Leg B 80.50kg", "2026-12"), { date: "2026-12-09", session: "Legs B", kg: 80.5 });
  assert.deepEqual(parseHeader("Monday (19) 80.9kg", "2026-10"), { date: "2026-10-19", session: null, kg: 80.9 });
  assert.deepEqual(parseHeader("Tuesday Pull B 80.05kg", "2026-12"), { date: null, session: "Pull B", kg: 80.05 });
  assert.deepEqual(parseHeader("Friday 11 Push B", "2026-12"), { date: "2026-12-11", session: "Push B", kg: null });
  assert.deepEqual(parseHeader("Friday (30)  79.9kg", "2026-10"), { date: "2026-10-30", session: null, kg: 79.9 });
  assert.equal(parseHeader("Squats - 25-10", "2026-12"), null);
});

test("weight-reps sets, reps-only lists and checkbox prefixes", () => {
  const w = parseWorkout("Squats - 25-10, 25-10, 25-8\n- [ ] Back extension - 10-10 x 3\nPull-ups - 5,5,5\nForearms back - 50\nCalf raise - 10-20, 15-20, 15,20\nLeg raise - 10, 9 x");
  assert.deepEqual(w[0], { raw: "Squats", name: "Back squat", sets: [{ w: 25, r: 10 }, { w: 25, r: 10 }, { w: 25, r: 8 }], repsOnly: null });
  assert.deepEqual(w[1].sets, [{ w: 10, r: 10 }, { w: 10, r: 10 }, { w: 10, r: 10 }]);
  assert.equal(w[1].name, "Back extension");
  assert.deepEqual(w[2], { raw: "Pull-ups", name: "Pull-up", sets: [], repsOnly: [5, 5, 5] });
  assert.deepEqual(w[3].repsOnly, [50]);
  assert.deepEqual(w[4].sets[2], { w: 15, r: 20 });
  assert.deepEqual(w[5].repsOnly, [10, 9]);
});

test("messy lines in the style of the Notes logs", () => {
  const w = parseWorkout([
    "Face away machine 10-10, 10-10, 15-10",
    "Reverse curl z- 0-10, 0-15, 5-5, 0-7",
    "Decline crunches - 3 x 12",
    "Skull crusher - sb5-13, lb - 5-12, 5-12",
    "Russian with ball 2.5 - 10, 11,  12",
    "Bulgarian DB - 7.5-8, 7.5-10, 7.5-8",
    "Lat pulldown m - 35-15, 40-12, 45-8, ",
    "Chest press - 0-15, 5-15, 10-15, 12.5-12",
  ].join("\n"));
  assert.deepEqual(w.map(x => x.name), ["Face-away cable curl", "Reverse curl (EZ bar)", "Decline crunches", "Skull crusher (EZ bar)", "Russian twists", "Bulgarian split squat (DB)", "Lat pulldown machine", "Flat bench press (big bar)"]);
  assert.equal(w[0].sets.length, 3);
  assert.deepEqual(w[1].sets[0], { w: 0, r: 10 });
  assert.deepEqual(w[2].sets, [{ w: 0, r: 12 }, { w: 0, r: 12 }, { w: 0, r: 12 }]);
  assert.deepEqual(w[3].sets, [{ w: 5, r: 13 }, { w: 5, r: 12 }, { w: 5, r: 12 }]);
  assert.deepEqual(w[4].repsOnly, [10, 11, 12]);
  assert.deepEqual(w[5].sets[0], { w: 7.5, r: 8 });
  assert.equal(w[6].sets.length, 3);
  assert.deepEqual(w[7].sets[3], { w: 12.5, r: 12 });
});

test("headers, food lines and notes are not exercises", () => {
  const w = parseWorkout("Tuesday 8 Pull B 80.6kg\nB - 40g oats, 20g peanut butter\nL - 200g cooked rice, 3 eggs\n12000 steps so far\nI did squats at 40 only\nFace pull - 30-12, 30-11, 30-10");
  assert.deepEqual(w.map(x => x.name), ["Face pull"]);
});
