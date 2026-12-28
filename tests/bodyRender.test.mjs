import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeIds, levelsFor, shadeBody, glowLayer, pickMuscle } from "../js/ui/bodyRender.js";
import { GROUP_ORDER } from "../js/lib/bodyParts.js";
import { weekMuscles } from "../js/lib/muscles.js";

const I = id => GROUP_ORDER.indexOf(id);
const ex = name => ({ name, sets: [{ w: 20, r: 10 }] });
const week = weekMuscles([
  { date: "2026-12-21", session: "Push A", workout: [ex("Incline bar press"), ex("Cable lateral raise")] },
  { date: "2026-12-23", session: "Push B", workout: [ex("Incline bar press")] },
], "2026-12-25");

// A 4 x 1 strip: background, chest, quads, plain body.
const strip = () => {
  const idx = new Int16Array([-1, I("chest"), I("quads"), 0]);
  const px = new Uint8ClampedArray([0, 0, 0, 0, 200, 150, 60, 255, 200, 150, 60, 255, 200, 150, 60, 255]);
  return { idx, px };
};

test("the colour map's grey steps decode to body parts, with 0 as empty background", () => {
  const rgba = new Uint8ClampedArray([0, 0, 0, 0, 12, 12, 12, 255, 24, 24, 24, 255, 228, 228, 228, 255, 25, 25, 25, 255]);
  assert.deepEqual([...decodeIds(rgba)], [-1, 0, 1, 18, 1]);
});

test("each part's level comes from this week, and the plain body is its own kind", () => {
  const lv = levelsFor(week);
  assert.equal(lv[0], -1);
  assert.equal(lv[I("chest")], 3);
  assert.equal(lv[I("side-delts")], 2);
  assert.equal(lv[I("quads")], 0);
  assert.equal(lv.length, GROUP_ORDER.length);
});

test("trained muscles keep their gold, untrained ones and the body go dark, empty pixels stay empty", () => {
  const { idx, px } = strip(), out = new Uint8ClampedArray(px.length);
  shadeBody(px, idx, levelsFor(week), 4, 1, out, { smooth: 0 });
  assert.equal(out[3], 0);                                   // background untouched
  assert.ok(out[4] >= 200 && out[4 + 3] === 255);            // chest, 2 days: as bright as the render or brighter
  assert.ok(out[8] < 110 && out[8 + 1] < 85);                // quads, not trained: dark bronze
  assert.ok(out[12] < 110);                                  // face, hands, feet: dark too
  assert.ok(out[4] / out[6] > px[4] / px[6]);                // 2 or more days turns warmer
});

test("a selected muscle is outlined in white where it meets anything else", () => {
  const { idx, px } = strip(), out = new Uint8ClampedArray(px.length);
  shadeBody(px, idx, levelsFor(week), 4, 1, out, { smooth: 0, selected: new Set([I("quads")]) });
  assert.deepEqual([...out.slice(8, 11)], [255, 255, 255]);
});

test("the glow layer lights muscles trained 1 day softly and 2 or more strongly, nothing else", () => {
  const { idx } = strip(), lv = levelsFor(week), g = glowLayer(idx, lv, 4, 1);
  assert.ok(g[4 + 3] > 150);                                 // chest
  assert.equal(g[8 + 3], 0);                                 // quads
  assert.equal(g[12 + 3], 0);                                // body
  lv[I("quads")] = 2;
  const g2 = glowLayer(idx, lv, 4, 1);
  assert.ok(g2[8 + 3] > 0 && g2[8 + 3] < g2[4 + 3]);
});

test("a tap picks the muscle under it, or the nearest one when it lands just off a muscle", () => {
  const w = 20, h = 1, idx = new Int16Array(w).fill(-1);
  idx[3] = I("biceps"); idx[8] = 0;
  assert.equal(pickMuscle(idx, w, h, 3, 0), "biceps");
  assert.equal(pickMuscle(idx, w, h, 6, 0), "biceps");       // 3 px off the edge
  assert.equal(pickMuscle(idx, w, h, 17, 0), null);          // too far
});
