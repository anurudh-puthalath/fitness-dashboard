// Estimates and weekly figures. Every number here is an estimate except logged weights.

import { weekStart, addDays } from "./dates.js";

const round2 = n => Math.round(n * 100) / 100;

// Mifflin-St Jeor, male.
export function bmr({ kg, heightCm, age }) {
  return 10 * kg + 6.25 * heightCm - 5 * age + 5;
}

// Resting burn with light daily movement, plus steps, lifting, sport and digestion.
export function burnEstimate({ kg, heightCm, age, steps, lifted, activities, intakeKcal }) {
  const base = bmr({ kg, heightCm, age }) * 1.1;
  const walking = (steps || 0) * 0.035 * kg / 70;
  const lifting = lifted ? 220 : 0;
  const sport = (activities || []).reduce((sum, a) => sum + Math.max(0, (a.met || 0) - 2) * kg * (a.minutes || 0) / 60, 0);
  const digestion = 0.10 * (intakeKcal || 0);
  return Math.round(base + walking + lifting + sport + digestion);
}

function lifted(day) {
  return (day.workout || []).length > 0 && day.session !== "Rest";
}

export function dayTotals(day, ctx) {
  const meals = day.meals || [];
  const kcal = meals.length ? meals.reduce((s, m) => s + (m.kcal || 0), 0) : null;
  const protein = meals.length ? meals.reduce((s, m) => s + (m.protein || 0), 0) : null;
  const kg = (day.weight && day.weight.kg) || ctx.kg || null;
  const burn = kg
    ? burnEstimate({ kg, heightCm: ctx.heightCm, age: ctx.age, steps: day.steps, lifted: lifted(day), activities: day.activities, intakeKcal: kcal || 0 })
    : null;
  const balance = kcal != null && burn != null && !day.foodPartial ? kcal - burn : null;
  return { kcal, protein, burn, balance };
}

function readingsIn(days, weekKey) {
  return days
    .filter(day => day.weight && typeof day.weight.kg === "number" && weekStart(day.date) === weekKey)
    .map(day => ({ date: day.date, kg: day.weight.kg }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

function rawAverage(readings) {
  return readings.length ? readings.reduce((s, r) => s + r.kg, 0) / readings.length : null;
}

export function weekWeight(days, weekKey) {
  const readings = readingsIn(days, weekKey);
  const avg = rawAverage(readings);
  return { avg: avg == null ? null : round2(avg), count: readings.length, few: readings.length < 3, readings };
}

export function weekChange(days, weekKey) {
  const now = rawAverage(readingsIn(days, weekKey));
  const before = rawAverage(readingsIn(days, addDays(weekKey, -7)));
  return now == null || before == null ? null : round2(now - before);
}

// The latest logged weight on or before a date, for days logged without one.
export function latestKg(days, date) {
  let best = null;
  for (const day of days) {
    if (day.date <= date && day.weight && typeof day.weight.kg === "number" && (!best || day.date > best.date)) best = day;
  }
  return best ? best.weight.kg : null;
}

export function weekBalance(days, weekKey, ctx) {
  let kcal = 0;
  let daysCounted = 0;
  for (const day of days) {
    if (weekStart(day.date) !== weekKey) continue;
    const t = dayTotals(day, { ...ctx, kg: latestKg(days, day.date) });
    if (t.balance == null) continue;
    kcal += t.balance;
    daysCounted++;
  }
  if (!daysCounted) return { kcal: null, kg: null, daysCounted: 0 };
  return { kcal, kg: round2(kcal / 7700), daysCounted };
}
