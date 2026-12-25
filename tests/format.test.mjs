import { test } from "node:test";
import assert from "node:assert/strict";
import { esc, fmtInt, fmtKg, fmtDelta, fmtDay, fmtGrade, fmtShortDate } from "../js/ui/format.js";

test("esc makes any value safe to put in HTML", () => {
  assert.equal(esc('<b>&"\''), "&lt;b&gt;&amp;&quot;&#39;");
  assert.equal(esc(null), "");
  assert.equal(esc(42), "42");
});

test("numbers", () => {
  assert.equal(fmtInt(13968), "13,968");
  assert.equal(fmtInt(2420.4), "2,420");
  assert.equal(fmtKg(80.2), "80.2 kg");
  assert.equal(fmtKg(80.17), "80.2 kg");
});

test("weight change arrows", () => {
  assert.equal(fmtDelta(-0.53), "▼ 0.5");
  assert.equal(fmtDelta(0.3), "▲ 0.3");
  assert.equal(fmtDelta(0), "= 0.0");
  assert.equal(fmtDelta(-0.04), "= 0.0");
});

test("dates and grades", () => {
  assert.equal(fmtDay("2026-12-22"), "Tue 22 Dec");
  assert.equal(fmtDay("2026-12-20"), "Sun 20 Dec");
  assert.equal(fmtShortDate("2026-10-09"), "9 Oct");
  assert.equal(fmtGrade("A-"), "A−");
  assert.equal(fmtGrade("B+"), "B+");
});
