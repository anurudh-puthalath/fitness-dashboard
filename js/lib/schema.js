// Checks a day document before it is saved or shown. Returns plain-sentence errors.

const GRADE = /^[A-D][+-]?$/;

export const SESSIONS = ["Push A", "Push B", "Pull A", "Pull B", "Legs A", "Legs B", "Push", "Pull", "Legs", "Rest", "Other"];
const METHODS = ["post-workout-gym", "morning-home"];

const isNum = v => typeof v === "number" && Number.isFinite(v);
const isStr = v => typeof v === "string";

function validDate(s) {
  if (!isStr(s) || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1) return false;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function validateDay(obj, opts = {}) {
  const errors = [];
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return { ok: false, errors: ["The day must be an object"], day: null };
  }
  const day = {
    v: 1,
    date: obj.date,
    session: obj.session ?? null,
    weight: obj.weight ?? null,
    steps: obj.steps ?? null,
    stepsPartial: obj.stepsPartial ?? false,
    foodPartial: obj.foodPartial ?? false,
    activities: obj.activities ?? [],
    meals: obj.meals ?? [],
    workout: obj.workout ?? [],
    feedback: obj.feedback ?? null,
    waistCm: obj.waistCm ?? null,
    source: obj.source ?? "chat",
    updatedAt: obj.updatedAt ?? null,
  };
  if (day.updatedAt == null) delete day.updatedAt;

  if (!validDate(day.date)) errors.push("Date must be a real date written YYYY-MM-DD");
  else if (opts.expectDate && day.date !== opts.expectDate) errors.push(`Date does not match the log (${opts.expectDate})`);

  if (day.session !== null && !SESSIONS.includes(day.session)) errors.push("Session is not a known session");

  if (day.weight !== null) {
    if (typeof day.weight !== "object" || !isNum(day.weight.kg)) errors.push("Weight must be a number of kg");
    else if (day.weight.kg < 30 || day.weight.kg > 200) errors.push("Weight must be between 30 and 200 kg");
    else {
      day.weight = { kg: day.weight.kg, method: day.weight.method ?? "post-workout-gym" };
      if (!METHODS.includes(day.weight.method)) errors.push("Weight method is not known");
    }
  }

  if (day.steps !== null) {
    if (!isNum(day.steps)) errors.push("Steps must be a number");
    else if (day.steps < 0 || day.steps > 100000) errors.push("Steps must be between 0 and 100,000");
  }
  if (typeof day.stepsPartial !== "boolean") errors.push("Steps partial must be true or false");
  if (typeof day.foodPartial !== "boolean") errors.push("Food partial must be true or false");

  if (!Array.isArray(day.activities)) errors.push("Activities must be a list");
  else day.activities = day.activities.map((a, i) => {
    if (!a || !isStr(a.name) || !isNum(a.minutes) || a.minutes < 0) errors.push(`Activity ${i + 1}: needs a name and minutes`);
    return a && { name: a.name, minutes: a.minutes, met: isNum(a.met) ? a.met : 4 };
  });

  if (!Array.isArray(day.meals)) errors.push("Meals must be a list");
  else day.meals.forEach((m, i) => {
    if (!m || typeof m !== "object") { errors.push(`Meal ${i + 1}: must be an object`); return; }
    if (!isStr(m.label)) errors.push(`Meal ${i + 1}: label must be text`);
    if (!isStr(m.text)) errors.push(`Meal ${i + 1}: text must be text`);
    if (!isNum(m.kcal) || m.kcal < 0) errors.push(`Meal ${i + 1}: kcal must be a number`);
    if (!isNum(m.protein) || m.protein < 0) errors.push(`Meal ${i + 1}: protein must be a number`);
  });

  if (!Array.isArray(day.workout)) errors.push("Workout must be a list");
  else (day.workout = day.workout.map(x => (x && typeof x === "object" ? { ...x } : x))).forEach((x, i) => {
    if (!x || !isStr(x.name) || !isStr(x.raw)) { errors.push(`Exercise ${i + 1}: needs a name`); return; }
    if (!Array.isArray(x.sets) || !x.sets.every(s => s && isNum(s.w) && isNum(s.r) && s.w >= 0 && s.r >= 0)) errors.push(`Exercise ${i + 1}: sets must be weight and reps numbers`);
    if (x.repsOnly !== null && x.repsOnly !== undefined && !(Array.isArray(x.repsOnly) && x.repsOnly.every(isNum))) errors.push(`Exercise ${i + 1}: reps must be numbers`);
    if (x.repsOnly === undefined) x.repsOnly = null;
  });

  if (day.feedback !== null) {
    const f = day.feedback;
    if (typeof f !== "object" || !isStr(f.summary)) errors.push("Feedback needs a summary");
    else for (const [key, label] of [["diet", "Diet"], ["training", "Training"], ["steps", "Steps"]]) {
      if (f[key] !== null && f[key] !== undefined && !(isStr(f[key]) && GRADE.test(f[key]))) errors.push(`${label} grade must be A to D (like "B+"), or empty`);
    }
  }

  if (day.waistCm !== null && (!isNum(day.waistCm) || day.waistCm < 40 || day.waistCm > 200)) errors.push("Waist must be between 40 and 200 cm");

  if (!["chat", "dashboard"].includes(day.source)) errors.push("Source must be chat or dashboard");

  return errors.length ? { ok: false, errors, day: null } : { ok: true, errors: [], day };
}

// Saved documents as the page reads them: [{id, data}] → valid days (sorted) and the ids skipped.
// A date saved twice is hidden too: both copies would count its food and weight twice.
// reasons[id] says why each skipped day was hidden.
export function readableDays(entries) {
  const days = [], reasons = {};
  const count = new Map();
  for (const { id } of entries) count.set(String(id), (count.get(String(id)) || 0) + 1);
  for (const { id, data } of entries) {
    const key = String(id);
    if (count.get(key) > 1) { reasons[key] = "it is in the Sheet twice"; continue; }
    const v = data && typeof data === "object" ? validateDay(data, { expectDate: id }) : { ok: false, errors: ["it is empty"] };
    if (v.ok) days.push(v.day); else reasons[key] = v.errors[0] || "it couldn't be read";
  }
  days.sort((a, b) => (a.date < b.date ? -1 : 1));
  return { days, skipped: Object.keys(reasons).sort(), reasons };
}
