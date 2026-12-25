import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDate, toKey, addDays, weekday, weekStart, daysBetween, cutWeek, todayIST, hourIST, timeOfDay } from "../js/lib/dates.js";

test("weekStart is the Monday of the week, Sunday belongs to the week before", () => {
  assert.equal(weekStart("2026-12-23"), "2026-12-21");
  assert.equal(weekStart("2026-12-20"), "2026-12-14");
  assert.equal(weekStart("2026-12-21"), "2026-12-21");
});

test("weekday counts Monday as 0", () => {
  assert.equal(weekday("2026-12-20"), 6);
  assert.equal(weekday("2026-12-21"), 0);
});

test("addDays crosses month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("parseDate and toKey round-trip", () => {
  assert.deepEqual(parseDate("2026-12-09"), { y: 2026, m: 12, d: 9 });
  assert.equal(toKey({ y: 2026, m: 1, d: 5 }), "2026-01-05");
});

test("daysBetween and cutWeek", () => {
  assert.equal(daysBetween("2026-11-17", "2026-12-24"), 37);
  assert.equal(cutWeek("2026-11-17", "2026-11-17"), 1);
  assert.equal(cutWeek("2026-11-23", "2026-11-17"), 1);
  assert.equal(cutWeek("2026-11-24", "2026-11-17"), 2);
  assert.equal(cutWeek("2026-12-24", "2026-11-17"), 6);
});

test("todayIST and hourIST use UTC+05:30", () => {
  assert.equal(todayIST(new Date("2026-12-23T19:10:00Z")), "2026-12-24");
  assert.equal(todayIST(new Date("2026-12-23T18:00:00Z")), "2026-12-23");
  assert.equal(hourIST(new Date("2026-12-23T19:10:00Z")), 0);
});

test("timeOfDay boundaries", () => {
  assert.equal(timeOfDay(5), "morning");
  assert.equal(timeOfDay(11), "morning");
  assert.equal(timeOfDay(12), "afternoon");
  assert.equal(timeOfDay(17), "evening");
  assert.equal(timeOfDay(20), "night");
  assert.equal(timeOfDay(4), "night");
});

test("isoIST writes a timestamp in IST with its offset", async () => {
  const { isoIST } = await import("../js/lib/dates.js");
  assert.equal(isoIST(new Date("2026-12-23T19:05:30.123Z")), "2026-12-24T00:35:30+05:30");
});
