// History: every date from the first log to the latest, grouped by week, newest first.
import { weekStart, addDays, weekday } from "../lib/dates.js";
import { esc, fmtDay, fmtShortDate, fmtGrade } from "./format.js";
import { ICONS } from "./icons.js";

function grades(f) {
  if (!f) return "";
  const parts = [["Diet", f.diet], ["Training", f.training], ["Steps", f.steps]].filter(([, g]) => g);
  return parts.length ? `<span class="pill" title="${esc(parts.map(([k, g]) => `${k} ${fmtGrade(g)}`).join(", "))}">${esc(parts.map(([, g]) => fmtGrade(g)).join(" · "))}</span>` : "";
}

function row(state, date) {
  const d = state.byDate.get(date);
  const sunday = weekday(date) === 6;
  if (!d) {
    return `<div class="row-link hrow off"><span><strong>${esc(fmtDay(date))}</strong> <span class="sub">· ${sunday ? "Rest" : "Not logged"}</span></span></div>`;
  }
  const trained = d.session && d.session !== "Rest" && (d.workout || []).length;
  const session = trained ? d.session : sunday || d.session === "Rest" ? "Rest" : d.session || "No session";
  const kg = d.weight && typeof d.weight.kg === "number" ? `${d.weight.kg.toFixed(1)} kg` : "";
  return `<a class="row-link hrow" href="#day-${esc(date)}"><span><strong>${esc(fmtDay(date))}</strong> <span class="sub">· ${esc(session)}</span></span><span class="row-right">${kg ? `<span>${esc(kg)}</span>` : ""}${grades(d.feedback)}${ICONS.next}</span></a>`;
}

export function renderHistory(el, state) {
  const first = state.days[0].date, last = state.days[state.days.length - 1].date;
  const weeks = [];
  for (let wk = weekStart(last); wk >= weekStart(first); wk = addDays(wk, -7)) {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDays(wk, i);
      if (date >= first && date <= last) dates.push(date);
    }
    const logged = dates.filter(dt => state.byDate.has(dt)).length;
    if (!logged) { weeks.push(`<p class="sub gapweek">Week of ${esc(fmtShortDate(wk))} · nothing logged</p>`); continue; }
    weeks.push(`<section class="section"><h2>Week of ${esc(fmtShortDate(wk))} <span class="sub">· ${logged} of ${dates.length} days logged</span></h2><div class="list">${dates.map(dt => row(state, dt)).join("")}</div></section>`);
  }
  el.innerHTML = `<div class="section first"><h2>History</h2><p class="sub">Tap a day for its workout, food and feedback.</p></div>${weeks.join("")}`;
}
