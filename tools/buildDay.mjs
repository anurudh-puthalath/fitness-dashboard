// Turns a hand-written day source into a validated day document.
import { parseWorkout } from "../js/lib/parseLog.js";
import { validateDay } from "../js/lib/schema.js";

export function nowIST() {
  const t = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 19);
  return `${t}+05:30`;
}

export function buildDay(source) {
  const doc = {
    v: 1,
    date: source.date,
    session: source.session ?? null,
    weight: source.weight ? { kg: source.weight.kg, method: source.weight.method ?? "post-workout-gym" } : null,
    steps: source.steps ?? null,
    stepsPartial: source.stepsPartial ?? false,
    foodPartial: source.foodPartial ?? false,
    activities: source.activities ?? [],
    meals: source.meals ?? [],
    workout: source.workoutText ? parseWorkout(source.workoutText) : [],
    feedback: source.feedback ?? null,
    waistCm: source.waistCm ?? null,
    source: "chat",
    updatedAt: source.updatedAt ?? nowIST(),
  };
  const r = validateDay(doc);
  if (!r.ok) throw new Error(`${source.date}: ${r.errors.join("; ")}`);
  return r.day;
}
