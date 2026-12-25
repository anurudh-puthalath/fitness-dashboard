import { test } from "node:test";
import assert from "node:assert/strict";
import { helloHTML } from "../js/ui/banner.js";

// 25 Dec 2026, 14:30 IST, and 21:30 IST.
const afternoon = new Date("2026-12-25T09:00:00Z"), night = new Date("2026-12-25T16:00:00Z");

test("the greeting carries a drawn sky for the time of day", () => {
  const a = helloHTML(afternoon, { cutStart: "2026-11-17" });
  assert.match(a, /Good afternoon, Anurudh/);
  assert.match(a, /Friday 25 December, week 6 of the cut/);
  assert.match(a, /class="sky sky-afternoon"/);
  assert.match(a, /class="sun"/);
  const n = helloHTML(night, { cutStart: "2026-11-17" });
  assert.match(n, /class="sky sky-night"/);
  assert.match(n, /class="moon"/);
  assert.match(n, /aria-hidden="true"/);
});
