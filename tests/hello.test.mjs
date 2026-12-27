import { test } from "node:test";
import assert from "node:assert/strict";
import { heroHTML } from "../js/ui/banner.js";

// 25 Dec 2026, 14:30 IST, and 21:30 IST.
const afternoon = new Date("2026-12-25T09:00:00Z"), night = new Date("2026-12-25T16:00:00Z");

test("the hero carries the greeting, the week strip on glass and a sky for the time of day", () => {
  const a = heroHTML(afternoon, { cutStart: "2026-11-17" }, "<ol class=\"week\"></ol>");
  assert.match(a.cls, /^hero tod-afternoon$/);
  assert.match(a.html, /<h1>Good afternoon, Anurudh<\/h1>/);
  assert.match(a.html, /Friday 25 December, week 6 of the cut/);
  assert.match(a.html, /class="hero-glass"><ol class="week"><\/ol>/);
  assert.match(a.html, /class="hero-scene" aria-hidden="true"/);
  assert.match(a.html, /class="sun"/);
  assert.ok(!a.html.includes('class="stars"'));
  const n = heroHTML(night, { cutStart: "2026-11-17" }, "");
  assert.equal(n.cls, "hero tod-night");
  assert.match(n.html, /class="moon"/);
  assert.match(n.html, /class="stars"/);
});
