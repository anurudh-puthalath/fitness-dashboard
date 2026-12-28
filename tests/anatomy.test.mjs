import { test } from "node:test";
import assert from "node:assert/strict";
import { anatomyHTML, muscleDetail } from "../js/ui/anatomy.js";
import { weekMuscles, MUSCLES } from "../js/lib/muscles.js";

const ex = name => ({ name, sets: [{ w: 20, r: 10 }] });
const days = [
  { date: "2026-12-21", session: "Push A", workout: [ex("Incline bar press"), ex("Cable lateral raise")] },
  { date: "2026-12-23", session: "Push B", workout: [ex("Incline bar press")] },
];
const w = weekMuscles(days, "2026-12-25");

test("front and back renders, with a button for every muscle for keyboards and screen readers", () => {
  const html = anatomyHTML(w);
  assert.equal((html.match(/<canvas/g) || []).length, 4);    // a body and a glow layer per figure
  assert.match(html, /data-view="front"/);
  assert.match(html, /data-view="back"/);
  for (const m of MUSCLES) assert.match(html, new RegExp(`data-m="${m.id}"`));
  assert.match(html, /aria-label="Chest: trained 2 days this week"/);
  assert.match(html, /aria-label="Quads: not trained yet this week"/);
  assert.match(html, /aria-label="Front shoulders: trained 2 days this week, as a helper"/);
});

test("a tapped muscle lists its days and exercises", () => {
  const d = muscleDetail("chest", w);
  assert.match(d, /<strong>Chest<\/strong>/);
  assert.match(d, /Mon 21 Dec, Push A: Incline bar press/);
  assert.match(d, /Wed 23 Dec, Push B: Incline bar press/);
  assert.match(muscleDetail("front-delts", w), /Incline bar press \(helper\)/);
  assert.match(muscleDetail("quads", w), /Not trained yet this week/);
});
