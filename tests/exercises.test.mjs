import { test } from "node:test";
import assert from "node:assert/strict";
import { CATALOGUE, canonicalName, lookup, isPlanExercise } from "../js/lib/exercises.js";

test("aliases resolve to standard names", () => {
  assert.equal(canonicalName("BB press"), "Flat bench press (big bar)");
  assert.equal(canonicalName("Chest press"), "Flat bench press (big bar)");
  assert.equal(canonicalName("lat pulldown default"), "Lat pulldown machine"); // the pin-loaded machine (he said so on 26 Dec)
  assert.equal(canonicalName("Lat pulldown m"), "Lat pulldown machine");
  assert.equal(canonicalName("Hammer TW"), "Hammer rope curl");
  assert.equal(canonicalName("Machine pull back"), "Machine curl");
  assert.equal(canonicalName("Forearms back"), "Behind-the-back barbell wrist curl");
  assert.equal(canonicalName("Face away machine"), "Face-away cable curl");
  assert.equal(canonicalName("Push down machine"), "Cable pushdown");
  assert.equal(canonicalName("Tricep push away"), "Overhead rope triceps extension");
});

test("matching ignores case, checkbox prefixes, parentheses and trailing weights", () => {
  assert.equal(canonicalName("- [ ] Peck deck"), "Pec deck");
  assert.equal(canonicalName("Russian with ball 2.5"), "Russian twists");
  assert.equal(canonicalName("Russian decline 5kg"), "Russian twists");
  assert.equal(canonicalName("Ab extension (vertical knee up)"), "Vertical knee raise");
  assert.equal(canonicalName("Adv Incline Leg raise (5)"), "Incline leg raise");
  assert.equal(canonicalName("  squats "), "Back squat");
});

test("unknown names are kept as written", () => {
  assert.equal(canonicalName("Zercher squat"), "Zercher squat");
  assert.equal(lookup("Zercher squat"), null);
});

test("catalogue has 39 plan exercises, each with a figure", () => {
  assert.equal(CATALOGUE.filter(e => e.session.length).length, 39);
  assert.ok(CATALOGUE.every(e => !e.session.length || e.figure));
  assert.equal(isPlanExercise("Back squat"), true);
  assert.equal(isPlanExercise("Front raise"), false);
});

test("no alias or name appears in two entries", () => {
  const norm = s => s.toLowerCase();
  const all = CATALOGUE.flatMap(e => [e.name, ...e.aliases].map(norm));
  assert.equal(new Set(all).size, all.length);
});

test("names found in the November and December logs", () => {
  assert.equal(canonicalName("Incline Cable"), "Incline cable press");
  assert.equal(canonicalName("Overhead DB triceps"), "Overhead DB triceps extension");
  assert.equal(canonicalName("Peck fly machine"), "Pec deck");
  assert.equal(canonicalName("DB shoulder"), "DB shoulder press");
});

test("hyphens between words don't matter", () => {
  assert.equal(canonicalName("Single arm cable pushdown"), "Single-arm cable pushdown");
  assert.equal(canonicalName("Face away cable curl"), "Face-away cable curl");
  assert.equal(canonicalName("pull up"), "Pull-up");
});

test("leg curls are machines (no ankle strap): Nov–Dec single-leg machine is the plan lift, October's machine stays its own", () => {
  for (const raw of ["Leg curl", "Leg curl single", "Cable leg curl"]) assert.equal(lookup(raw).name, "Single-leg curl machine");
  assert.ok(isPlanExercise("Leg curl"));
  assert.equal(lookup("Leg curl machine").name, "Leg curl machine");
  assert.equal(lookup("Leg curl").figure, "single-leg-curl-machine");
});

test("today's single-arm cable kickback is a known history lift, not a new name", () => {
  for (const raw of ["Kickback", "Cable kickback", "Single arm kickback", "Tricep kickback", "Single arm cable kickback"]) assert.equal(lookup(raw).name, "Single-arm cable kickback");
  assert.equal(isPlanExercise("Kickback"), false);
});

test("\"Decline cable\" (24 Dec) is the decline cable press", () => {
  assert.equal(lookup("Decline cable").name, "Decline cable press");
});

test("25 Dec's \"Single arm\" and \"Machine forearms curl\" are the Pull A row and wrist curl", () => {
  assert.equal(lookup("Single arm").name, "Single-arm machine row");
  assert.equal(lookup("Machine forearms curl").name, "DB wrist curl");
});

test("\"Lat pulldown default\" is the pin-loaded lat machine; plain \"Lat pulldown\" is the plate-loaded one", () => {
  assert.equal(lookup("Lat pulldown default").name, "Lat pulldown machine");
  assert.equal(lookup("Lat machine").name, "Lat pulldown machine");
  assert.equal(lookup("Lat pulldown").name, "Lat pulldown");
});

test("26 Dec's \"Leg curl together\" is the two-legged leg curl machine, not the plan's single-leg curl", () => {
  assert.equal(lookup("Leg curl together").name, "Leg curl machine");
  assert.equal(lookup("Leg curl").name, "Single-leg curl machine");
});

test("29 Dec names: the row machine and the DB forearm rotation", () => {
  assert.equal(canonicalName("Row machine"), "Machine row (two-arm)");
  assert.equal(canonicalName("DB rotate"), "Wrist rotation");
});

test("30 Dec: single-leg extension is its own lift, not the two-legged one", () => {
  assert.equal(canonicalName("Single leg extension"), "Single-leg extension");
  assert.equal(canonicalName("Leg extension"), "Leg extension");
});

test("30 Dec: Romanian DB is the DB Romanian deadlift", () => {
  assert.equal(canonicalName("Romanian DB"), "DB Romanian deadlift");
});

test("31 Dec: Single pushdown is the single-arm cable pushdown", () => {
  assert.equal(canonicalName("Single pushdown"), "Single-arm cable pushdown");
});
