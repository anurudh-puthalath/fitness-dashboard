import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRoute, shouldRender } from "../js/lib/route.js";

const NAMES = ["home", "food", "training", "history", "day", "add", "figures"];

test("routes come from the hash; unknown hashes go home", () => {
  assert.deepEqual(parseRoute("#day-2026-12-23", NAMES), { name: "day", arg: "2026-12-23" });
  assert.deepEqual(parseRoute("#food", NAMES), { name: "food", arg: null });
  assert.deepEqual(parseRoute("#nope", NAMES), { name: "home", arg: null });
  assert.deepEqual(parseRoute("", NAMES), { name: "home", arg: null });
});

test("a data update never redraws the paste box under a read or a save", () => {
  const add = { name: "add", arg: null }, home = { name: "home", arg: null };
  assert.equal(shouldRender(add, add, "data"), false);
  assert.equal(shouldRender(add, home, "data"), true);
  assert.equal(shouldRender(add, add, "nav"), true);
  assert.equal(shouldRender(home, home, "data"), true);
});
