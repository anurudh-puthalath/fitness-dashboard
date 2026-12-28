import { test } from "node:test";
import assert from "node:assert/strict";
import { anatomyHTML, muscleDetail } from "../js/ui/anatomy.js";
import { weekMuscles } from "../js/lib/muscles.js";

const ex = name => ({ name, sets: [{ w: 20, r: 10 }] });
const days = [
  { date: "2026-12-21", session: "Push A", workout: [ex("Incline bar press"), ex("Cable lateral raise")] },
  { date: "2026-12-23", session: "Push B", workout: [ex("Incline bar press")] },
];
const w = weekMuscles(days, "2026-12-25");

test("front and back figures draw every muscle at its level, each one a button", () => {
  const html = anatomyHTML(w);
  assert.equal((html.match(/<svg/g) || []).length, 2);
  assert.match(html, /data-m="chest" class="mus lv-3"/);
  assert.match(html, /data-m="quads" class="mus lv-0"/);
  assert.match(html, /data-m="front-delts" class="mus lv-2"/);
  assert.equal((html.match(/data-m="side-delts"/g) || []).length, 2);   // on both views
  assert.match(html, /aria-label="Chest: trained 2 days this week"/);
  assert.match(html, /aria-label="Quads: not trained yet this week"/);
  assert.match(html, /role="button" tabindex="0"/);
});

test("a tapped muscle lists its days and exercises", () => {
  const d = muscleDetail("chest", w);
  assert.match(d, /<strong>Chest<\/strong>/);
  assert.match(d, /Mon 21 Dec, Push A: Incline bar press/);
  assert.match(d, /Wed 23 Dec, Push B: Incline bar press/);
  assert.match(muscleDetail("triceps", w), /helper/);
  assert.match(muscleDetail("quads", w), /Not trained yet this week/);
});
