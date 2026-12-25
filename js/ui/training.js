// Training: one lift over time, this week's sessions, what's next.
import { todayIST, weekStart, addDays, daysBetween } from "../lib/dates.js";
import { liftSeries, setsOf } from "../lib/lifts.js";
import { nextSession } from "../lib/rotation.js";
import { CATALOGUE, lookup } from "../lib/exercises.js";
import { lineChartSVG } from "./charts.js";
import { esc, fmtShortDate, fmtDay } from "./format.js";
import { ICONS } from "./icons.js";

const GROUPS = ["Push A", "Push B", "Pull A", "Pull B", "Legs A", "Legs B"];
const DEFAULT_LIFT = "Flat bench press (big bar)";

// Names that appear in the logs: catalogue names, plus unknown raw names kept as their own lift.
function loggedNames(days) {
  const names = new Set();
  for (const d of days) for (const x of d.workout || []) if (x && x.name) names.add(x.name);
  return names;
}

function picker(days, current) {
  const logged = loggedNames(days);
  const groups = GROUPS.map(g => {
    const opts = CATALOGUE.filter(e => e.session[0] === g)
      .map(e => `<option value="${esc(e.name)}"${e.name === current ? " selected" : ""}>${esc(e.name)}${logged.has(e.name) ? "" : " (not logged yet)"}</option>`);
    return opts.length ? `<optgroup label="${esc(g)}">${opts.join("")}</optgroup>` : "";
  });
  const others = [...logged].filter(n => { const e = lookup(n); return !e || !e.session.length; }).sort((a, b) => a.localeCompare(b));
  const otherOpts = others.map(n => `<option value="${esc(n)}"${n === current ? " selected" : ""}>${esc(n)}${lookup(n) ? "" : " (new name)"}</option>`);
  if (otherOpts.length) groups.push(`<optgroup label="Other lifts in your logs">${otherOpts.join("")}</optgroup>`);
  return `<label class="visually-hidden" for="lift">Lift</label><select id="lift">${groups.join("")}</select>`;
}

// Chart options for one lift at a given width; null when nothing is logged.
function liftChartOpts(days, name, width) {
  const series = liftSeries(days, name);
  if (!series.length) return null;
  const body = series.every(p => p.w === 0);
  const start = series[0].date;
  const points = series.map(p => ({ x: daysBetween(start, p.date), y: body ? p.r : p.w, tip: { t: fmtDay(p.date), v: body ? `${p.r} reps` : `${p.w} kg × ${p.r}` } }));
  // Rep labels, thinned so they stay readable: about one per 36 px, always the latest.
  const keep = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(width / 36))));
  const labels = body ? [] : series
    .map((p, i) => ({ x: points[i].x, y: points[i].y, text: `×${p.r}` }))
    .filter((_, i) => (series.length - 1 - i) % keep === 0);
  const span = points[points.length - 1].x || 1;
  const every = Math.max(7, Math.ceil(span / Math.max(2, Math.floor(width / 110)) / 7) * 7);
  const xLabels = [];
  for (let d = 0; d <= span; d += every) xLabels.push({ x: d, label: fmtShortDate(addDays(start, d)) });
  return {
    series, body,
    chart: { width, height: Math.round(Math.max(180, Math.min(240, width * 0.36))), points, labels, color: "var(--blue)", xLabels,
      ariaLabel: `${name}: ${body ? "reps" : "top working weight"} per session` },
  };
}

function liftChart(days, name) {
  const o = liftChartOpts(days, name, 340);
  if (!o) return `<p class="empty small">No sets logged for this lift yet.</p>`;
  const first = o.series[0], last = o.series[o.series.length - 1];
  const fmtSet = p => (o.body ? `${p.r} reps` : `${p.w} kg × ${p.r}`);
  return `<p class="sub">${esc(o.body ? "Bodyweight: reps per session" : "Top working weight per session in kg, labelled with the reps at that weight")}</p>
<div class="chart-wrap">${lineChartSVG(o.chart)}</div>
<p class="sub">${esc(`${o.series.length} session${o.series.length === 1 ? "" : "s"}. First, ${fmtShortDate(first.date)}: ${fmtSet(first)}. Latest, ${fmtShortDate(last.date)}: ${fmtSet(last)}.`)}</p>`;
}

function recentSets(days, name) {
  const rows = [...days].reverse().map(d => ({ d, x: (d.workout || []).find(w => w.name === name) })).filter(r => r.x).slice(0, 5);
  if (!rows.length) return "";
  return `<div class="list liftlog">${rows.map(({ d, x }) => `<a class="row-link" href="#day-${esc(d.date)}"><span><strong>${esc(fmtDay(d.date))}</strong><br><span class="sub">${esc(setsOf(x).map(s => (s.w ? `${s.w}×${s.r}` : `${s.r}`)).join(", ") || "no sets")}</span></span>${ICONS.next}</a>`).join("")}</div>`;
}

function week(state) {
  const today = todayIST(state.now);
  const wk = weekStart(today);
  const t = state.settings.targets;
  let count = 0;
  const slots = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((dow, i) => {
    const date = addDays(wk, i);
    const d = state.byDate.get(date);
    const done = !!(d && d.session && d.session !== "Rest" && (d.workout || []).length);
    if (done) count++;
    const cls = done ? "done" : date < today ? "missed" : date === today ? "today" : "";
    return `<li class="slot ${cls}"><span class="sub">${dow}</span><strong>${esc(done ? d.session : date < today ? "Off" : date === today ? "Today" : "")}</strong></li>`;
  });
  return `<section class="card"><div class="label">${esc(`This week: ${count} of ${t.sessionsPerWeek} sessions`)}</div>
<ol class="slots">${slots.join("")}</ol><p class="next">Next: <strong>${esc(nextSession(state.days))}</strong></p></section>`;
}

// Re-draw at the card's real width so labels stay 11 px.
function fit(el, state) {
  const wrap = el.querySelector(".lift .chart-wrap");
  const width = wrap ? Math.round(wrap.clientWidth) : 0;
  if (width < 100) return;
  const o = liftChartOpts(state.days, state.view.lift, width);
  if (o) wrap.innerHTML = lineChartSVG(o.chart);
}

export function renderTraining(el, state) {
  if (!state.view.lift) state.view.lift = DEFAULT_LIFT;
  const name = state.view.lift;
  el.innerHTML = `<div class="section first"><h2>Lifts</h2>${picker(state.days, name)}<p class="more"><a href="#figures">See every exercise figure</a></p></div>
<section class="card lift"><h3>${esc(name)}</h3>${liftChart(state.days, name)}</section>
${recentSets(state.days, name) ? `<div class="section"><h2>Recent sessions</h2>${recentSets(state.days, name)}</div>` : ""}
<div class="section">${week(state)}</div>`;
  fit(el, state);
  el.querySelector("#lift").addEventListener("change", e => {
    state.view.lift = e.target.value;
    el.innerHTML = "";
    renderTraining(el, state);
  });
}
