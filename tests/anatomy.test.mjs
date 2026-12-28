import { test } from "node:test";
import assert from "node:assert/strict";
import { anatomyHTML, muscleDetail, REGIONS } from "../js/ui/anatomy.js";
import { weekMuscles, MUSCLES } from "../js/lib/muscles.js";

const ex = name => ({ name, sets: [{ w: 20, r: 10 }] });
const days = [
  { date: "2026-12-21", session: "Push A", workout: [ex("Incline bar press"), ex("Cable lateral raise")] },
  { date: "2026-12-23", session: "Push B", workout: [ex("Incline bar press")] },
];
const w = weekMuscles(days, "2026-12-25");

test("every muscle has a place on the front or back figure", () => {
  const drawn = new Set(Object.values(REGIONS).flatMap(v => Object.values(v)).flat());
  for (const m of MUSCLES) assert.ok(drawn.has(m.id), `${m.id} is not drawn`);
});

test("front and back figures draw each region at its brightest muscle's level, each one a button", () => {
  const html = anatomyHTML(w);
  assert.equal((html.match(/<svg/g) || []).length, 2);
  assert.match(html, /data-m="chest" class="mus lv-3"/);
  assert.match(html, /data-m="quads" class="mus lv-0"/);
  assert.match(html, /data-m="front-delts side-delts" class="mus lv-2"/);   // front shoulder: front and side delts
  assert.match(html, /data-m="rear-delts side-delts" class="mus lv-2"/);    // back shoulder: side delts lit it
  assert.match(html, /aria-label="Chest: trained 2 days this week"/);
  assert.match(html, /aria-label="Quads: not trained yet this week"/);
  assert.match(html, /role="button" tabindex="0"/);
  assert.match(html, /<filter id="lit-front"/);                              // the 3D lighting
  assert.ok(!/data-m="(HEAD|KNEES|NECK)/.test(html));                        // head, neck and knees aren't buttons
});

test("a tapped region lists its days and exercises, muscle by muscle", () => {
  const d = muscleDetail("chest", w);
  assert.match(d, /<strong>Chest<\/strong>/);
  assert.match(d, /Mon 21 Dec, Push A: Incline bar press/);
  assert.match(d, /Wed 23 Dec, Push B: Incline bar press/);
  const s = muscleDetail("front-delts side-delts", w);
  assert.match(s, /Front shoulders/);
  assert.match(s, /Side shoulders/);
  assert.match(s, /Incline bar press \(helper\)/);
  assert.match(muscleDetail("quads", w), /Not trained yet this week/);
});
