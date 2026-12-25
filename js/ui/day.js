// One day: header, feedback, workout with comparisons, food, steps.
import { compareWithLast, setsOf } from "../lib/lifts.js";
import { dayTotals } from "../lib/metrics.js";
import { lookup } from "../lib/exercises.js";
import { weekday } from "../lib/dates.js";
import { ctxFor } from "./home.js";
import { esc, fmtInt, fmtDay, fmtGrade, fmtShortDate } from "./format.js";
import { longDate } from "./banner.js";
import { ICONS } from "./icons.js";

const TAG = { up: "Up", down: "Down", same: "Same" };
const METHOD = { "post-workout-gym": "weighed after training", "morning-home": "weighed in the morning at home" };

function figureSlot(name) {
  const entry = lookup(name);
  return `<span class="fig" data-fig="${esc(entry && entry.figure ? entry.figure : "")}" data-group="${esc(entry ? entry.group : "")}" aria-hidden="true">${ICONS.muscle}</span>`;
}

function exercises(state, day) {
  const list = (day.workout || []).filter(x => x && x.name);
  if (!list.length) return "";
  const rows = list.map(x => {
    const cmp = compareWithLast(day, x, state.days);
    const tag = cmp ? `<span class="tag ${cmp.result}" title="${esc(`Top working set compared with ${day.session} on ${fmtShortDate(cmp.date)}`)}">${esc(`${TAG[cmp.result]} on ${fmtShortDate(cmp.date)}`)}</span>` : "";
    const known = !!lookup(x.name);
    const sets = setsOf(x).map((st, i) => `<span class="setchip">${esc(st.w ? (i === 0 ? `${st.w} kg × ${st.r}` : `${st.w} × ${st.r}`) : (i === 0 ? `${st.r} reps` : `${st.r}`))}</span>`).join("") || `<span class="sub">No sets written</span>`;
    return `<li class="ex">${figureSlot(x.name)}<div class="exbody"><div class="exname"><strong>${esc(x.name)}</strong>${known ? "" : `<span class="chip">New name</span>`}${tag}</div><div class="sets">${sets}</div></div></li>`;
  }).join("");
  return `<section class="section"><h2>Workout</h2><ul class="exlist">${rows}</ul><p class="sub legend">${esc(`Up, down and same compare the top working set with the last ${day.session || "session"}.`)}</p></section>`;
}

function food(state, day) {
  const meals = day.meals || [];
  if (!meals.length) return `<section class="section"><h2>Food</h2><p class="sub">Food not logged.</p></section>`;
  const t = dayTotals(day, ctxFor(state, day.date));
  const rows = meals.map(m => `<li class="meal"><div><strong>${esc(m.label || "Meal")}</strong><p>${esc(m.text || "")}</p></div><span class="mealnum">${esc(fmtInt(m.kcal || 0))}<br><span class="p">${esc(fmtInt(m.protein || 0))} g</span></span></li>`).join("");
  const total = `<li class="mealtotal"><strong>Total, estimated</strong><span class="t">${esc(`${fmtInt(t.kcal)} kcal`)}, <span style="color:var(--coral)">${esc(`${fmtInt(t.protein)} g`)}</span></span></li>`;
  const energy = day.foodPartial ? `<p class="sub energy">Food partly logged, so there is no balance for this day.</p>`
    : t.balance == null ? "" : `<div class="grid2 energy"><div class="card amber stat"><div class="label">Burned, estimated</div><p class="big num">${esc(fmtInt(t.burn))}</p></div><div class="card tint ${t.balance <= 0 ? "green" : "coral"} stat"><div class="label">${t.balance <= 0 ? "Under burn" : "Over burn"}</div><p class="big num">${esc(fmtInt(Math.abs(t.balance)))}</p></div></div>`;
  return `<section class="section"><h2>Food <span class="sub">kcal and protein, estimated</span></h2><ul class="meals">${rows}${total}</ul>${energy}</section>`;
}

function movement(day) {
  const acts = (day.activities || []).map(a => `<li>${esc(`${a.name}, ${a.minutes} min`)}</li>`).join("");
  const steps = day.steps == null ? "Steps not logged" : `${fmtInt(day.steps)} steps${day.stepsPartial ? ", watch off part of the day" : ""}`;
  return `<section class="section"><h2>Movement</h2><div class="card tint green"><div class="label">${esc(steps)}</div>${acts ? `<ul class="acts">${acts}</ul>` : ""}</div></section>`;
}

function feedback(day) {
  const f = day.feedback;
  if (!f || !f.summary) return "";
  return `<section class="section"><div class="card fb"><p>${esc(f.summary)}</p></div></section>`;
}

function gradeTiles(day) {
  const f = day.feedback;
  if (!f) return "";
  const tiles = [["Diet", f.diet], ["Training", f.training], ["Steps", f.steps]].filter(([, g]) => g)
    .map(([k, g]) => `<div class="gtile"><span>${k}</span><strong>${esc(fmtGrade(g))}</strong></div>`).join("");
  return tiles ? `<div class="gtiles">${tiles}</div>` : "";
}

// Feedback, workout, food and movement for one day.
export function dayBody(state, day) {
  return `${feedback(day)}<div class="day-cols"><div>${exercises(state, day)}</div><div>${food(state, day)}${movement(day)}</div></div>`;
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
  const kg = day.weight && typeof day.weight.kg === "number" ? `${day.weight.kg.toFixed(2)} kg, ${METHOD[day.weight.method] || "weighed"}` : "No weigh-in";
  el.innerHTML = `${back}
<section class="card tint teal dayhead"><p class="when">${esc(longDate(date))}</p>
<h1 class="big num">${esc(trained ? day.session : day.session === "Rest" || weekday(date) === 6 ? "Rest" : "No workout logged")}</h1><p class="note">${esc(kg)}</p>${gradeTiles(day)}</section>
${dayBody(state, day)}`;
  swapFigures(el);
}
