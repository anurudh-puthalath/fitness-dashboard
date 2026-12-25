import { test } from "node:test";
import assert from "node:assert/strict";
import { weekStrip } from "../js/lib/week.js";

const day = (date, session, lifted = true) => ({ date, session, workout: lifted && session && session !== "Rest" ? [{ name: "x", sets: [{ w: 10, r: 10 }] }] : [] });
const history = [day("2026-12-18", "Pull A"), day("2026-12-19", "Legs A"), day("2026-12-20", "Rest"),
  day("2026-12-21", "Push A"), day("2026-12-22", "Pull B"), day("2026-12-23", "Legs B"), day("2026-12-24", "Push B")];

test("the week runs Monday to Sunday: done, today's next session, the plan after it, Sunday rest", () => {
  const w = weekStrip(history, "2026-12-25");
  assert.deepEqual(w.map(x => x.date), ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
  assert.deepEqual(w.map(x => x.state), ["done", "done", "done", "done", "today", "planned", "rest"]);
  assert.deepEqual(w.map(x => x.session), ["Push A", "Pull B", "Legs B", "Push B", "Pull A", "Legs A", "Rest"]);
  assert.deepEqual(w.map(x => x.dow), ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  assert.equal(w.filter(x => x.isToday).length, 1);
});

test("a session logged today is done, and a missed weekday is off", () => {
  const w = weekStrip([...history.filter(d => d.date !== "2026-12-22"), day("2026-12-25", "Pull A")], "2026-12-25");
  assert.equal(w[1].state, "off");
  assert.equal(w[1].session, "");
  assert.equal(w[4].state, "done");
  assert.equal(w[4].isToday, true);
  assert.equal(w[5].session, "Legs A");
});

test("Sunday is rest, and a rest logged on a weekday stays rest", () => {
  const w = weekStrip([...history, day("2026-12-26", "Rest")], "2026-12-27");
  assert.equal(w[5].state, "rest");
  assert.equal(w[6].state, "today");
  assert.equal(w[6].session, "Rest");
});
