// One day: header, feedback, workout with comparisons, food, steps.
import { compareToLast, setsOf } from "../lib/lifts.js";
import { dayTotals } from "../lib/metrics.js";
import { lookup } from "../lib/exercises.js";
import { weekday } from "../lib/dates.js";
import { ctxFor } from "./home.js";
import { esc, fmtInt, fmtDay, fmtGrade } from "./format.js";
import { ICONS } from "./icons.js";

const ARROW = { up: ["▲", "up", "better than last time"], down: ["▼", "down", "below last time"], same: ["=", "same", "same as last time"] };
const METHOD = { "post-workout-gym": "post-workout at the gym", "morning-home": "morning at home" };

function figureSlot(name) {
  const entry = lookup(name);
  return `<span class="fig" data-fig="${esc(entry && entry.figure ? entry.figure : "")}" data-group="${esc(entry ? entry.group : "")}" aria-hidden="true">${ICONS.muscle}</span>`;
}

function exercises(state, day) {
  const list = (day.workout || []).filter(x => x && x.name);
  if (!list.length) return "";
  const rows = list.map(x => {
    const cmp = compareToLast(day, x, state.days);
    const arrow = cmp ? `<span class="arrow ${ARROW[cmp][1]}" role="img" title="${ARROW[cmp][2]}" aria-label="${ARROW[cmp][2]}">${ARROW[cmp][0]}</span>` : "";
    const known = !!lookup(x.name);
    const sets = setsOf(x).map(s => `<span class="setchip">${esc(s.w ? `${s.w}×${s.r}` : `${s.r}`)}</span>`).join("") || `<span class="sub">no sets written</span>`;
    const raw = x.raw && x.raw.trim() && x.raw.trim().toLowerCase() !== x.name.toLowerCase() ? `<span class="sub"> · wrote “${esc(x.raw.trim())}”</span>` : "";
    return `<li class="ex">${figureSlot(x.name)}<div class="exbody"><div class="exname"><strong>${esc(x.name)}</strong>${known ? "" : ` <span class="chip">new name</span>`}${raw}${arrow}</div><div class="sets">${sets}</div></div></li>`;
  }).join("");
  return `<section class="section"><h2>Workout</h2><ul class="list exlist">${rows}</ul><p class="sub legend">Arrows compare the top working set with the last ${esc(day.session || "")} session: ▲ more weight or reps, ▼ less, = same.</p></section>`;
}

function food(state, day) {
  const meals = day.meals || [];
  if (!meals.length) return `<section class="section"><h2>Food</h2><p class="sub">Food not logged.</p></section>`;
  const t = dayTotals(day, ctxFor(state, day.date));
  const rows = meals.map(m => `<li class="meal"><div><strong>${esc(m.label || "Meal")}</strong><p>${esc(m.text || "")}</p></div><span class="mealnum">${esc(fmtInt(m.kcal || 0))} kcal<br><span class="sub">${esc(fmtInt(m.protein || 0))} g</span></span></li>`).join("");
  const total = `${fmtInt(t.kcal)} kcal · ${fmtInt(t.protein)} g protein (est.)`;
  const bal = day.foodPartial ? "Food partly logged — no balance for this day." :
    t.balance == null ? "" : `Estimated burn ~${fmtInt(t.burn)} kcal · ${t.balance <= 0 ? `${fmtInt(-t.balance)} kcal deficit` : `${fmtInt(t.balance)} kcal surplus`} (est.)`;
  return `<section class="section"><h2>Food <span class="sub">· kcal and protein are estimates (est.)</span></h2><ul class="list meals">${rows}</ul><p class="total"><strong>${esc(total)}</strong>${bal ? `<br><span class="sub">${esc(bal)}</span>` : ""}</p></section>`;
}

function movement(day) {
  const acts = (day.activities || []).map(a => `<li>${esc(a.name)} · ${esc(String(a.minutes))} min</li>`).join("");
  const steps = day.steps == null ? "Steps not logged" : `${fmtInt(day.steps)} steps${day.stepsPartial ? " · watch off part of the day" : ""}`;
  return `<section class="section"><h2>Movement</h2><div class="card tint green"><div class="label"><span class="tile">${ICONS.walk}</span>${esc(steps)}</div>${acts ? `<ul class="acts">${acts}</ul>` : ""}</div></section>`;
}

function feedback(day) {
  const f = day.feedback;
  if (!f) return "";
  const pills = [["Diet", f.diet], ["Training", f.training], ["Steps", f.steps]].filter(([, g]) => g)
    .map(([k, g]) => `<span class="gpill"><span class="sub">${k}</span><strong class="num">${esc(fmtGrade(g))}</strong></span>`).join("");
  return `<section class="section"><h2>Feedback</h2><div class="card fb">${pills ? `<div class="gpills">${pills}</div>` : ""}${f.summary ? `<p>${esc(f.summary)}</p>` : ""}</div></section>`;
}

// Feedback, workout, food and movement for one day (also the paste box's preview).
export function dayBody(state, day) {
  return `${feedback(day)}${exercises(state, day)}${food(state, day)}${movement(day)}`;
}

export async function swapFigures(el) {
  const slots = [...el.querySelectorAll(".fig[data-fig]")].filter(s => s.dataset.fig);
  if (!slots.length) return;
  try {
    const mod = await import("./figures/index.js");
    for (const s of slots) {
      const svg = mod.renderFigure && mod.renderFigure(s.dataset.fig);
      if (svg) { s.innerHTML = svg; s.classList.add("drawn"); }
    }
  } catch { /* figures not available: the icon stays */ }
}

export function renderDay(el, state, date) {
  const day = state.byDate.get(date);
  const back = `<a class="iconbtn backlink" href="#history">${ICONS.back}<span>History</span></a>`;
  if (!day) {
    el.innerHTML = `${back}<p class="empty">Nothing logged for ${esc(fmtDay(date))}.</p>`;
    return;
  }
  const trained = day.session && day.session !== "Rest" && (day.workout || []).length;
  const kg = day.weight && typeof day.weight.kg === "number" ? `${day.weight.kg.toFixed(1)} kg · ${METHOD[day.weight.method] || "weigh-in"}` : "No weigh-in";
  el.innerHTML = `${back}
<section class="card tint violet dayhead"><div class="label"><span class="tile">${ICONS.barbell}</span>${esc(fmtDay(date))}</div>
<p class="big num">${esc(trained ? day.session : day.session === "Rest" || weekday(date) === 6 ? "Rest" : "No workout logged")}</p><p class="note">${esc(kg)}</p></section>
${dayBody(state, day)}`;
  swapFigures(el);
}
