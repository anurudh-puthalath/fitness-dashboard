// Food and steps: one week, Monday to Sunday.
import { todayIST, weekStart, addDays } from "../lib/dates.js";
import { dayTotals, weekBalance, weekWeight, weekChange } from "../lib/metrics.js";
import { ctxFor } from "./home.js";
import { esc, fmtInt, fmtShortDate } from "./format.js";
import { ICONS } from "./icons.js";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pct = (v, max) => `${Math.max(0, Math.min(100, (v / max) * 100)).toFixed(1)}%`;

function weekRange(days) {
  const keys = days.map(d => weekStart(d.date));
  return { first: keys[0], last: keys[keys.length - 1] };
}

function header(state, wk, rows) {
  const full = rows.filter(r => r.day && r.t.kcal != null && !r.day.foodPartial);
  const avg = k => (full.length ? Math.round(full.reduce((s, r) => s + r.t[k], 0) / full.length) : null);
  const bal = weekBalance(state.days, wk, { heightCm: state.settings.heightCm, age: state.settings.age });
  const w = weekWeight(state.days, wk);
  const ch = weekChange(state.days, wk);
  const kcal = avg("kcal"), protein = avg("protein");
  const balText = bal.kcal == null ? "No fully logged days" :
    `${bal.kcal <= 0 ? "−" : "+"}${fmtInt(Math.abs(bal.kcal))} kcal ≈ ${bal.kg <= 0 ? "−" : "+"}${Math.abs(bal.kg).toFixed(2)} kg over ${bal.daysCounted} day${bal.daysCounted === 1 ? "" : "s"}`;
  const scale = w.avg == null ? "No weigh-ins" : ch == null ? `${w.avg.toFixed(2)} kg avg` : `${w.avg.toFixed(2)} kg, ${Math.abs(ch).toFixed(2)} ${ch < 0 ? "lighter" : ch > 0 ? "heavier" : "same"}`;
  return `<div class="grid2 food-head">
<section class="card tint amber"><div class="label"><span class="tile">${ICONS.flame}</span>Average intake</div><p class="big num">${kcal == null ? "–" : fmtInt(kcal)}<small> kcal</small></p><p class="note">${esc(full.length ? `${full.length} fully logged day${full.length === 1 ? "" : "s"}` : "No fully logged days")}</p></section>
<section class="card tint coral"><div class="label"><span class="tile">${ICONS.egg}</span>Average protein</div><p class="big num">${protein == null ? "–" : fmtInt(protein)}<small> g</small></p><p class="note">${esc(`Target ${state.settings.targets.proteinMin} to ${state.settings.targets.proteinMax} g`)}</p></section>
<section class="card tint teal span2"><div class="label"><span class="tile">${ICONS.scale}</span>Week balance and the scale</div>
<p class="balance"><span><span class="sub">Estimated balance</span><br><strong>${esc(balText)}</strong></span><span><span class="sub">Scale</span><br><strong class="${ch == null ? "" : ch < 0 ? "up" : ch > 0 ? "down" : ""}">${esc(scale)}</strong>${w.count && w.few ? ` <span class="chip">few readings</span>` : ""}</span></p></section>
</div>`;
}

function row(state, r, maxKcal, maxSteps) {
  const t = state.settings.targets;
  const label = `<div class="d"><strong>${DOW[r.i]}</strong><span class="sub">${esc(fmtShortDate(r.date))}</span></div>`;
  if (!r.day) return `<div class="frow${r.i >= 5 ? " wkend" : ""}">${label}<div class="fcell muted">not logged</div></div>`;
  const { day, t: tot } = r;
  let food;
  if (tot.kcal == null) food = `<div class="fcell"><span class="muted">food not logged</span></div>`;
  else {
    const burnMark = tot.burn ? `<b class="mark" style="left:${pct(tot.burn, maxKcal)}" title="burn"></b>` : "";
    const over = tot.burn && tot.kcal > tot.burn && !day.foodPartial;
    const txt = day.foodPartial ? `${fmtInt(tot.kcal)} kcal, partly logged` : `${fmtInt(tot.kcal)} of ${tot.burn ? fmtInt(tot.burn) : "?"} kcal`;
    const prot = day.foodPartial ? `<span class="muted">${fmtInt(tot.protein)} g</span>` :
      `<span class="${tot.protein >= t.proteinMin ? "up" : "down"}">${fmtInt(tot.protein)} g ${tot.protein >= t.proteinMin ? "✓" : "✗"}</span>`;
    food = `<div class="fcell"><div class="ftext"><span>${esc(txt)}</span>${prot}</div><div class="hbar amber${over ? " over" : ""}${day.foodPartial ? " partial" : ""}"><i style="width:${pct(tot.kcal, maxKcal)}"></i>${burnMark}</div></div>`;
  }
  const steps = day.steps == null ? `<div class="fcell"><span class="muted">steps not logged</span></div>` :
    `<div class="fcell"><div class="ftext"><span>${fmtInt(day.steps)} steps${day.stepsPartial ? ", watch off part of the day" : ""}</span><span class="${day.steps >= t.steps ? "up" : "sub"}">${day.steps >= t.steps ? "✓" : ""}</span></div><div class="hbar green"><i style="width:${pct(day.steps, maxSteps)}"></i><b class="mark" style="left:${pct(t.steps, maxSteps)}" title="${esc(`${fmtInt(t.steps)} steps`)}"></b></div></div>`;
  const acts = (day.activities || []).map(a => `${a.name} ${a.minutes} min`).join(", ");
  return `<a class="frow${r.i >= 5 ? " wkend" : ""}" href="#day-${esc(r.date)}">${label}<div class="fcells">${food}${steps}${acts ? `<div class="sub act">${esc(acts)}</div>` : ""}</div></a>`;
}

export function renderFood(el, state) {
  const { first, last } = weekRange(state.days);
  const today = todayIST(state.now);
  let wk = state.view.foodWeek || (state.byDate.has(today) ? weekStart(today) : last);
  if (wk < first) wk = first;
  if (wk > last) wk = last;
  state.view.foodWeek = wk;
  const rows = DOW.map((_, i) => {
    const date = addDays(wk, i);
    const day = state.byDate.get(date) || null;
    return { i, date, day, t: day ? dayTotals(day, ctxFor(state, date)) : null };
  });
  const maxKcal = Math.max(2600, ...rows.filter(r => r.t).flatMap(r => [r.t.kcal || 0, r.t.burn || 0])) * 1.05;
  const maxSteps = Math.max(12000, ...rows.filter(r => r.day && r.day.steps).map(r => r.day.steps)) * 1.05;
  el.innerHTML = `<div class="weeknav"><button class="iconbtn" data-step="-7" aria-label="Previous week"${wk <= first ? " disabled" : ""}>${ICONS.back}</button>
<h2>Week of ${esc(fmtShortDate(wk))}</h2><button class="iconbtn" data-step="7" aria-label="Next week"${wk >= last ? " disabled" : ""}>${ICONS.next}</button></div>
${header(state, wk, rows)}
<div class="section"><h2>Day by day</h2><div class="list flist">${rows.map(r => row(state, r, maxKcal, maxSteps)).join("")}</div>
<p class="sub legend"><span class="key amber"></span> eaten, coral when over the burn. <b class="mark inline"></b> estimated burn. <span class="key green"></span> steps, the line at ${fmtInt(state.settings.targets.steps)}. All kcal and protein are estimates.</p></div>`;
  for (const b of el.querySelectorAll("[data-step]")) {
    b.addEventListener("click", () => {
      state.view.foodWeek = addDays(wk, Number(b.dataset.step));
      el.innerHTML = "";
      renderFood(el, state);
    });
  }
}
