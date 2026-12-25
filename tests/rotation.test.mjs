import { test } from "node:test";
import assert from "node:assert/strict";
import { nextSession } from "../js/lib/rotation.js";

const day = (date, session) => ({ date, session, workout: [] });

test("next session follows push, pull, legs and alternates versions", () => {
  assert.equal(nextSession([day("2026-12-21", "Push A"), day("2026-12-22", "Pull B"), day("2026-12-23", "Legs B"), day("2026-12-11", "Push B")]), "Push B");
  assert.equal(nextSession([day("2026-12-18", "Pull A"), day("2026-12-19", "Legs A"), day("2026-12-11", "Push B")]), "Push A");
  assert.equal(nextSession([day("2026-12-21", "Push A"), day("2026-12-08", "Pull B")]), "Pull A");
});

test("rest days and October sessions without a version", () => {
  assert.equal(nextSession([]), "Push A");
  assert.equal(nextSession([day("2026-12-20", "Rest"), day("2026-12-19", "Legs A"), day("2026-12-18", "Pull A"), day("2026-12-11", "Push B")]), "Push A");
  assert.equal(nextSession([day("2026-10-30", "Pull")]), "Legs A");
});
