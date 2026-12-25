import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE } from "../js/lib/exercises.js";
import { FIGURES, figureSVG } from "../js/ui/figures/index.js";

const withSession = prefix => CATALOGUE.filter(e => e.session.some(s => s.startsWith(prefix)));

function safe(svg) {
  assert.ok(!/<script/i.test(svg), "no script");
  assert.ok(!/\son\w+\s*=/i.test(svg), "no event handlers");
  assert.ok(!/href\s*=\s*["'](?!#)/i.test(svg), "no external href");
  assert.ok(!/NaN|undefined/.test(svg), "no NaN or undefined");
}

test("every Push exercise has a safe figure", () => {
  for (const e of withSession("Push")) {
    assert.ok(FIGURES[e.figure], `missing figure for ${e.name}`);
    safe(FIGURES[e.figure].svg);
  }
});

test("every plan exercise (39) has a safe figure", () => {
  const plan = CATALOGUE.filter(e => e.session.length);
  assert.equal(plan.length, 39);
  for (const e of plan) {
    assert.ok(FIGURES[e.figure], `missing figure for ${e.name}`);
    safe(FIGURES[e.figure].svg);
  }
});

test("figureSVG accepts a figure id or an exercise name, and unknown names give null", () => {
  assert.ok(figureSVG("pec-deck").startsWith("<svg"));
  assert.ok(figureSVG("Pec deck").startsWith("<svg"));
  assert.equal(figureSVG("Landmine press"), null);
});

test("a still figure has no animation", () => {
  const still = figureSVG("pec-deck", { still: true });
  assert.ok(!still.includes("<animate"));
  assert.ok(figureSVG("pec-deck").includes("<animate"));
});
