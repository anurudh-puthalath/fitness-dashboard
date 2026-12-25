import { test } from "node:test";
import assert from "node:assert/strict";
import { scaleLinear, niceTicks, lineChartSVG } from "../js/ui/charts.js";

test("linear scale maps a domain onto a range", () => {
  assert.equal(scaleLinear([0, 10], [0, 100])(5), 50);
  assert.equal(scaleLinear([70, 72], [200, 0])(71), 100);
  assert.equal(scaleLinear([5, 5], [0, 100])(5), 50);   // flat domain sits in the middle
});

test("nice ticks cover the data with round steps", () => {
  assert.deepEqual(niceTicks(79.8, 81.6, 4), [79.5, 80, 80.5, 81, 81.5, 82]);
  assert.deepEqual(niceTicks(0, 45, 4), [0, 10, 20, 30, 40, 50]);
  assert.deepEqual(niceTicks(20, 20, 4), [19, 19.5, 20, 20.5, 21]);
});

test("line chart SVG escapes its labels and draws every point", () => {
  const svg = lineChartSVG({ width: 300, height: 120, points: [{ x: 0, y: 70 }, { x: 7, y: 71 }], dots: [{ x: 1, y: 70.5 }], color: "var(--teal)", xLabels: [{ x: 0, label: "<b>" }], yFmt: v => v.toFixed(1) });
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes("&lt;b&gt;"));
  assert.ok(!svg.includes("<b>"));
  assert.equal((svg.match(/class="pt"/g) || []).length, 2);
  assert.equal((svg.match(/class="dot"/g) || []).length, 1);
});

test("line chart labels sit above their points and are escaped", () => {
  const svg = lineChartSVG({ width: 300, height: 120, points: [{ x: 0, y: 20 }, { x: 5, y: 25 }], labels: [{ x: 0, y: 20, text: "10" }, { x: 5, y: 25, text: "<8>" }], color: "red" });
  assert.equal((svg.match(/class="plabel"/g) || []).length, 2);
  assert.ok(svg.includes("&lt;8&gt;"));
});

test("a single point draws without a line and without NaN", () => {
  const svg = lineChartSVG({ width: 300, height: 120, points: [{ x: 0, y: 40 }], color: "red" });
  assert.ok(!svg.includes("NaN"));
  assert.ok(!svg.includes('class="line"'));
  assert.equal((svg.match(/class="pt"/g) || []).length, 1);
});

test("a pulse ring marks the latest point only when asked", () => {
  const opts = { width: 300, height: 120, points: [{ x: 0, y: 70 }, { x: 7, y: 71 }], color: "red" };
  assert.ok(!lineChartSVG(opts).includes('class="pulse"'));
  const svg = lineChartSVG({ ...opts, pulse: true });
  assert.equal((svg.match(/class="pulse"/g) || []).length, 1);
  const last = /class="pt" cx="([\d.]+)" cy="([\d.]+)"[^>]*\/>(?!.*class="pt")/.exec(svg);
  const ring = /class="pulse" cx="([\d.]+)" cy="([\d.]+)"/.exec(svg);
  assert.deepEqual([ring[1], ring[2]], [last[1], last[2]]);
});

import { nearestIndex } from "../js/ui/charts.js";
test("points and dots with a tip carry it for the overlay, escaped", () => {
  const svg = lineChartSVG({ width: 300, height: 120, color: "red",
    points: [{ x: 0, y: 70, tip: { t: "Week of 14 Dec", v: "70.70 kg average" } }, { x: 7, y: 71 }],
    dots: [{ x: 1, y: 70.5, tip: { t: "Tue <15>", v: "70.50 kg" } }] });
  assert.match(svg, /class="chart tippable"/);
  assert.match(svg, /data-tip-t="Week of 14 Dec" data-tip-v="70.70 kg average"/);
  assert.match(svg, /data-tip-t="Tue &lt;15&gt;"/);
  assert.match(svg, /tabindex="0"/);
  assert.equal((svg.match(/data-tip-t=/g) || []).length, 2);
  assert.ok(!lineChartSVG({ width: 300, height: 120, color: "red", points: [{ x: 0, y: 1 }] }).includes("tippable"));
});

test("the overlay picks the point nearest the finger or pointer", () => {
  const pts = [{ x: 10, y: 50 }, { x: 60, y: 40 }, { x: 110, y: 90 }];
  assert.equal(nearestIndex(pts, 12, 0), 0);
  assert.equal(nearestIndex(pts, 70, 45), 1);
  assert.equal(nearestIndex(pts, 300, 300), 2);
  assert.equal(nearestIndex([], 1, 1), -1);
});
