// Which muscles each exercise works, and how much of this week each muscle has had.
// A day counts once per muscle: 1 when it was a main target that day, 0.5 when it only helped.
import { weekStart } from "./dates.js";
import { lookup } from "./exercises.js";

export const MUSCLES = [
  { id: "chest", label: "Chest", view: "front" },
  { id: "front-delts", label: "Front shoulders", view: "front" },
  { id: "side-delts", label: "Side shoulders", view: "both" },
  { id: "rear-delts", label: "Rear shoulders", view: "back" },
  { id: "biceps", label: "Biceps", view: "front" },
  { id: "triceps", label: "Triceps", view: "back" },
  { id: "forearms", label: "Forearms", view: "both" },
  { id: "abs", label: "Abs", view: "front" },
  { id: "obliques", label: "Obliques", view: "front" },
  { id: "quads", label: "Quads", view: "front" },
  { id: "adductors", label: "Inner thighs", view: "front" },
  { id: "traps", label: "Traps", view: "back" },
  { id: "upper-back", label: "Upper back", view: "back" },
  { id: "lats", label: "Lats", view: "back" },
  { id: "lower-back", label: "Lower back", view: "back" },
  { id: "glutes", label: "Glutes", view: "back" },
  { id: "hamstrings", label: "Hamstrings", view: "back" },
  { id: "calves", label: "Calves", view: "back" },
];

const T = (main, help = []) => ({ main, help });
const PRESS = T(["chest"], ["front-delts", "triceps"]);
const PULLDOWN = T(["lats"], ["biceps", "upper-back"]);
const ROW = T(["upper-back", "lats"], ["biceps", "rear-delts"]);
const CURL = T(["biceps"], ["forearms"]);
const TRI = T(["triceps"]);
const WRIST = T(["forearms"]);

const TARGETS = {
  "Flat bench press (big bar)": PRESS, "Incline bar press": PRESS, "Incline DB press": PRESS,
  "Incline cable press": T(["chest"], ["front-delts"]), "Pec deck": T(["chest"], ["front-delts"]),
  "Decline cable press": T(["chest"], ["triceps"]), "Dips": T(["chest"], ["triceps", "front-delts"]),
  "DB shoulder press": T(["front-delts"], ["side-delts", "triceps"]), "Shoulder machine": T(["front-delts"], ["side-delts", "triceps"]),
  "DB lateral raise": T(["side-delts"], ["traps"]), "Cable lateral raise": T(["side-delts"]), "Lateral machine": T(["side-delts"]),
  "Front raise": T(["front-delts"]), "Upright row": T(["side-delts"], ["traps"]),
  "Rear delt DB fly": T(["rear-delts"], ["upper-back"]), "Face pull": T(["rear-delts"], ["upper-back", "traps"]),
  "Overhead DB triceps extension": TRI, "Cable pushdown": TRI, "Single-arm cable pushdown": TRI, "Skull crusher (EZ bar)": TRI,
  "Overhead rope triceps extension": TRI, "Single-arm cable kickback": TRI,
  "Pull-up": PULLDOWN, "Lat pulldown": PULLDOWN, "Lat pulldown machine": PULLDOWN, "Standing cable lat pulldown": PULLDOWN,
  "Low row": ROW, "Machine row (two-arm)": ROW, "Single-arm machine row": ROW, "Chest-supported DB row": ROW,
  "Back extension": T(["lower-back"], ["glutes", "hamstrings"]), "Shrugs": T(["traps"]),
  "Preacher curl (barbell)": CURL, "Face-away cable curl": CURL, "Seated DB curl": CURL, "Machine curl": CURL,
  "Preacher DB curl": CURL, "Concentration curl": CURL, "Hammer curl (DB)": CURL, "Hammer rope curl": CURL,
  "Reverse curl (EZ bar)": T(["forearms"], ["biceps"]), "Cable reverse curl": T(["forearms"], ["biceps"]),
  "DB wrist curl": WRIST, "Behind-the-back barbell wrist curl": WRIST, "Barbell wrist curl": WRIST, "Wrist rotation": WRIST,
  "Back squat": T(["quads"], ["glutes", "adductors"]), "Bulgarian split squat (DB)": T(["quads", "glutes"], ["hamstrings"]),
  "DB Romanian deadlift": T(["hamstrings"], ["glutes", "lower-back"]),
  "Single-leg curl machine": T(["hamstrings"], ["calves"]), "Leg curl machine": T(["hamstrings"], ["calves"]),
  "Leg extension": T(["quads"]), "Single-leg extension": T(["quads"]), "Standing calf raise": T(["calves"]),
  "Cable crunch": T(["abs"]), "Vertical knee raise": T(["abs"], ["obliques"]), "Incline leg raise": T(["abs"], ["obliques"]),
  "Decline crunches": T(["abs"]), "Russian twists": T(["obliques"], ["abs"]), "Side crunches": T(["obliques"], ["abs"]),
  "Adductor": T(["adductors"]), "Abductor": T(["glutes"]),
};

// {main, help} for an exercise by its standard name or any alias, or null for an unknown one.
export function targetsOf(name) {
  const entry = lookup(name);
  return entry ? TARGETS[entry.name] || null : null;
}

const levelOf = score => (score >= 2 ? 3 : score >= 1 ? 2 : score > 0 ? 1 : 0);
const done = x => (x.sets || []).length > 0 || (x.repsOnly || []).length > 0;

// Every muscle for the week (Monday to Sunday) holding today, up to and including today:
// {score, level 0–3, days: [dates], hits: [{date, session, exercise, role}]}.
export function weekMuscles(days, today) {
  const start = weekStart(today);
  const out = Object.fromEntries(MUSCLES.map(m => [m.id, { score: 0, level: 0, days: [], hits: [] }]));
  for (const d of days) {
    if (d.date < start || d.date > today) continue;
    const best = {};
    for (const x of d.workout || []) {
      if (!x || !x.name || !done(x)) continue;
      const t = targetsOf(x.name);
      if (!t) continue;
      for (const [list, role, credit] of [[t.main, "main", 1], [t.help, "help", 0.5]]) {
        for (const m of list) {
          out[m].hits.push({ date: d.date, session: d.session || "", exercise: x.name, role });
          best[m] = Math.max(best[m] || 0, credit);
        }
      }
    }
    for (const [m, credit] of Object.entries(best)) { out[m].score += credit; out[m].days.push(d.date); }
  }
  for (const m of Object.values(out)) m.level = levelOf(m.score);
  return out;
}
