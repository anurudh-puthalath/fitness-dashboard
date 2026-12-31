// Standard exercise names. Every way Anurudh has written an exercise maps to one
// standard name, so charts and comparisons treat it as one lift.

const kebab = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// [name, group, sessions, aliases]
const PLAN = [
  ["Flat bench press (big bar)", "chest", ["Push A"], ["Chest press", "Bench press", "Chest press big bar", "BB chest press", "BB press", "Flat bench press bb"]],
  ["Incline bar press", "chest", ["Push B"], ["Incline barbell", "Incline bar", "Incline press", "Incline"]],
  ["Incline DB press", "chest", ["Push A"], ["Incline DB", "DB incline"]],
  ["Pec deck", "chest", ["Push A"], ["Peck deck", "Peck fly", "Peck", "Peck fly machine"]],
  ["Decline cable press", "chest", ["Push B"], ["Cable decline", "Decline cable"]],
  ["DB shoulder press", "shoulders", ["Push A"], ["Shoulder DB", "Shoulder press", "Shoulder press DB", "DB shoulder"]],
  ["DB lateral raise", "shoulders", ["Push A"], ["Lateral DB", "Lateral raise"]],
  ["Cable lateral raise", "shoulders", ["Push B"], ["Cable lateral"]],
  ["Rear delt DB fly", "shoulders", ["Push A"], ["Rear DB", "Rear delt", "Rear DB fly", "Rear delt DB"]],
  ["Dips", "chest", ["Push B"], ["Dip"]],
  ["Overhead DB triceps extension", "triceps", ["Push A"], ["Single overhead Tricep DB", "Overhead DB", "Single overhead DB", "Overhead DB triceps"]],
  ["Cable pushdown", "triceps", ["Push A"], ["Tricep push down", "Tricep push down cable", "Push down", "Push down machine"]],
  ["Single-arm cable pushdown", "triceps", ["Push B"], ["Single arm tricep pushdown", "Single push down", "Single pushdown cable", "Single cable pushdown", "Single tricep pushdown cable", "Single pushdown"]],
  ["Skull crusher (EZ bar)", "triceps", ["Push B"], ["Skullcrusher", "Skull crusher Z bar", "Skull crusher"]],
  ["Pull-up", "back", ["Pull A"], ["Pull-ups", "Pull up", "Pull ups"]],
  ["Lat pulldown", "back", ["Pull A"], ["Pull down bb", "Lat pulldown bb", "Pull down", "Plate loaded lat pulldown", "Lat pulldown plate"]],
  ["Lat pulldown machine", "back", ["Pull B"], ["Lat pulldown m", "Lat machine", "Lat pulldown default", "Lat pulldown pin"]],
  ["Standing cable lat pulldown", "back", ["Pull B"], ["Standing cable"]],
  ["Low row", "back", ["Pull A"], []],
  ["Machine row (two-arm)", "back", ["Pull B"], ["Machine row", "Machine rowing together", "Row machine"]],
  ["Single-arm machine row", "back", ["Pull A"], ["Single row machine", "Single arm row machine", "Single arm row", "Single arm"]],
  ["Chest-supported DB row", "back", ["Pull B"], ["Chest support DB row", "Chest supported DB row", "Chest supported DB", "Chest support DB"]],
  ["Face pull", "shoulders", ["Pull A", "Pull B"], []],
  ["Back extension", "back", ["Pull A"], []],
  ["Preacher curl (barbell)", "biceps", ["Pull A"], ["Preacher BB", "Preacher"]],
  ["Hammer curl (DB)", "biceps", ["Pull A"], ["Hammer", "Hammer DB"]],
  ["Face-away cable curl", "biceps", ["Pull B"], ["Face away", "Face away cable", "Face away machine"]],
  ["Seated DB curl", "biceps", ["Pull B"], ["Seated DB"]],
  ["Reverse curl (EZ bar)", "forearms", ["Pull B"], ["Reverse curl z bar", "Reverse curl z", "Z-bar", "Reverse curl"]],
  ["DB wrist curl", "forearms", ["Pull A"], ["Forearms curl", "Forearms curl machine", "Forearms machine curl", "DB forearms curl", "Machine forearms curl"]],
  ["Back squat", "quads", ["Legs A", "Legs B"], ["Squats", "Squat"]],
  ["DB Romanian deadlift", "hamstrings", ["Legs A", "Legs B"], ["RDL", "RDL DB", "Romanian DB"]],
  ["Bulgarian split squat (DB)", "quads", ["Legs B"], ["Bulgarian DB", "Bulgarian"]],
  ["Single-leg curl machine", "hamstrings", ["Legs A", "Legs B"], ["Leg curl single", "Leg curl", "Cable leg curl", "Single leg curl"]],
  ["Leg extension", "quads", ["Legs A", "Legs B"], []],
  ["Standing calf raise", "calves", ["Legs A", "Legs B"], ["Calf raise", "Calf raise bar", "Standing calf"]],
  ["Cable crunch", "abs", ["Legs A"], ["Cable crunches", "Abs pull"]],
  ["Vertical knee raise", "abs", ["Legs A"], ["Vertical knee up", "Vertical ups", "Ab extension"]],
  ["Incline leg raise", "abs", ["Legs B"], ["Adv incline leg raise", "Leg raise"]],
];

// Exercises that only appear in older logs. No figure; shown with a muscle-group icon.
const HISTORY = [
  ["Overhead rope triceps extension", "triceps", ["Tricep push away", "Rope push away", "Push away rope"]],
  ["Single-arm cable kickback", "triceps", ["Kickback", "Cable kickback", "Single arm kickback", "Tricep kickback", "Triceps kickback", "Kickback cable"]],
  ["Behind-the-back barbell wrist curl", "forearms", ["Forearms back"]],
  ["Barbell wrist curl", "forearms", ["Forearms bb curl"]],
  ["Leg curl machine", "hamstrings", ["Leg curl together", "Leg curl both legs", "Leg curl both"]],
  ["Single-leg extension", "quads", ["Single leg extension", "Leg extension single", "Single leg ext"]],
  ["Hammer rope curl", "biceps", ["Hammer TW"]],
  ["Machine curl", "biceps", ["Machine pull back"]],
  ["Preacher DB curl", "biceps", ["Preacher DB"]],
  ["Concentration curl", "biceps", ["Concentration"]],
  ["Cable reverse curl", "forearms", []],
  ["Wrist rotation", "forearms", ["Forearms rotate db", "DB rotation forearms", "DB wrist rotation", "DB rotate"]],
  ["Incline cable press", "chest", ["Incline cable"]],
  ["Front raise", "shoulders", ["Front raise barbell", "Cable front raise"]],
  ["Upright row", "shoulders", []],
  ["Shrugs", "back", ["Shrugs weights"]],
  ["Shoulder machine", "shoulders", []],
  ["Lateral machine", "shoulders", []],
  ["Adductor", "glutes", []],
  ["Abductor", "glutes", []],
  ["Decline crunches", "abs", []],
  ["Russian twists", "abs", ["Russian with ball", "Russian decline", "Decline Russian twists", "Russian twist"]],
  ["Side crunches", "abs", ["Side crunches DB"]],
];

export const CATALOGUE = [
  ...PLAN.map(([name, group, session, aliases]) => ({ name, group, session, aliases, figure: kebab(name) })),
  ...HISTORY.map(([name, group, aliases]) => ({ name, group, session: [], aliases, figure: null })),
];

// "- [ ] Russian with ball 2.5" → "russian with ball"
export function normalize(raw) {
  return String(raw)
    .replace(/^\s*-\s*\[[ xX]?\]\s*/, "")
    .replace(/^\s*-\s+/, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/([a-z])-(?=[a-z])/gi, "$1 ")
    .replace(/\s+\d+(\.\d+)?\s*(kg)?\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const INDEX = new Map();
for (const entry of CATALOGUE) {
  for (const n of [entry.name, ...entry.aliases]) INDEX.set(normalize(n), entry);
}

export function lookup(name) {
  return INDEX.get(normalize(name)) || null;
}

export function canonicalName(raw) {
  const entry = lookup(raw);
  return entry ? entry.name : String(raw).replace(/^\s*-\s*\[[ xX]?\]\s*/, "").trim();
}

export function isPlanExercise(name) {
  const entry = lookup(name);
  return !!(entry && entry.session.length);
}
