// Home: banner, weekly weight, today's four cards, last three days.
import { todayIST, weekStart, addDays, daysBetween, weekday } from "../lib/dates.js";
import { weekWeight, weekChange, dayTotals, latestKg } from "../lib/metrics.js";
import { renderBanner } from "./banner.js";
import { lineChartSVG } from "./charts.js";
import { esc, fmtInt, fmtDelta, fmtShortDate, fmtDay, fmtGrade } from "./format.js";
import { ICONS } from "./icons.js";
import { waistCard } from "./waist.js";

const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ctxFor(state, date) {
  const s = state.settings;
  return { heightCm: s.heightCm, age: s.age, kg: latestKg(state.days, date) };
}

function isSession(day) {
  return !!day.session && day.session !== "Rest" && (day.workout || []).length > 0;
}

// The latest week (from this one back) that has a weigh-in.
function weightWeek(days, today) {
  let wk = weekStart(today);
  for (let i = 0; i < 26; i++, wk = addDays(wk, -7)) if (weekWeight(days, wk).count) return wk;
  return null;
}

function weightCard(state, today) {
  const wk = weightWeek(state.days, today);
  if (!wk) {
    return `<section class="card tint teal weight"><div class="label"><span class="tile">${ICONS.scale}</span>Weight</div><p class="big num">Not logged</p></section>`;
  }
  const w = weekWeight(state.days, wk);
  const ch = weekChange(state.days, wk);
  const thisWeek = wk === weekStart(today);
  const first = addDays(wk, -7 * 11);
  const weeks = [];
  for (let k = first; k <= wk; k = addDays(k, 7)) weeks.push(k);
  const withData = weeks.filter(k => weekWeight(state.days, k).count);
  const start = withData[0] || wk;
  const idx = k => daysBetween(start, k) / 7;
  const points = withData.map(k => ({ x: idx(k) + 3 / 7, y: weekWeight(state.days, k).avg }));
  const dots = withData.flatMap(k => weekWeight(state.days, k).readings.map(r => ({ x: idx(k) + weekday(r.date) / 7, y: r.kg })));
  const span = idx(wk) + 1;
  const step = span > 8 ? 3 : span > 4 ? 2 : 1;
  const xLabels = [];
  for (let i = 0; i < span; i += step) xLabels.push({ x: i + 3 / 7, label: fmtShortDate(addDays(start, i * 7)) });
  const methods = new Set(withData.flatMap(k => weekWeight(state.days, k).readings.map(r => state.byDate.get(r.date)?.weight?.method)));
  const methodLabel = methods.size === 1 && methods.has("morning-home") ? "morning readings at home" : methods.size > 1 ? "mixed readings (gym and home)" : "post-workout readings at the gym";
  const delta = ch == null ? "" : `<span class="delta ${ch < 0 ? "good" : ch > 0 ? "bad" : ""}">${esc(fmtDelta(ch))} kg vs last week</span>`;
  // Drawn at the card's real width once it is on the page, so labels stay 11 px.
  state.view.weightChart = { points, dots, color: "var(--teal)", xLabels, yFmt: v => v.toFixed(1), ariaLabel: `Weekly average weight, ${points.length} weeks` };
  const chart = lineChartSVG({ width: 340, height: 160, ...state.view.weightChart });
  return `<section class="card tint teal weight">
<div class="label"><span class="tile">${ICONS.scale}</span>Weight · ${esc(thisWeek ? "this week" : `week of ${fmtShortDate(wk)}`)}</div>
<div class="weight-head"><p class="big num"><span data-count="${w.avg}" data-dp="2">${w.avg.toFixed(2)}</span><small> kg avg</small></p>${delta}${w.few ? `<span class="chip">few readings (${w.count})</span>` : ""}</div>
<div class="chart-wrap">${chart}</div>
<p class="sub">Line: weekly average. Dots: ${esc(methodLabel)}.</p>
</section>`;
}

function stat({ color, icon, title, value, unit, note, pct, chip }) {
  const val = value == null
    ? `<p class="big num muted">Not logged</p>`
    : `<p class="big num"><span data-count="${Number(value)}">${fmtInt(value)}</span>${unit ? `<small> ${esc(unit)}</small>` : ""}</p>`;
  const bar = value == null || pct == null ? "" : `<div class="bar"><i style="--w:${Math.max(0, Math.min(100, pct)).toFixed(0)}%"></i></div>`;
  return `<section class="card tint ${color} stat"><div class="label"><span class="tile">${icon}</span>${esc(title)}</div>${val}${chip ? `<span class="chip">${esc(chip)}</span>` : ""}<p class="note">${esc(note)}</p>${bar}</section>`;
}

function todayCards(state, today) {
  const t = state.settings.targets;
  const focus = state.byDate.get(today) || [...state.days].reverse().find(d => d.date <= today) || null;
  const heading = !focus ? "Today" : focus.date === today ? "Today" : fmtDay(focus.date);
  const tot = focus ? dayTotals(focus, ctxFor(state, focus.date)) : { kcal: null, protein: null, burn: null, balance: null };
  let kcalNote = "";
  if (tot.kcal != null) {
    if (focus.foodPartial) kcalNote = "est. · food partly logged, no balance";
    else if (tot.balance != null) kcalNote = `est. · burn ~${fmtInt(tot.burn)} · ${tot.balance <= 0 ? `${fmtInt(-tot.balance)} deficit` : `${fmtInt(tot.balance)} surplus`}`;
    else kcalNote = "est. · burn needs a weight";
  }
  const wk = weekStart(today);
  const sessions = state.days.filter(d => d.date >= wk && d.date <= addDays(wk, 5) && isSession(d)).length;
  const cards = [
    stat({ color: "amber", icon: ICONS.flame, title: "Calories", value: tot.kcal, unit: "kcal", note: kcalNote,
      pct: tot.burn ? (tot.kcal / tot.burn) * 100 : null }),
    stat({ color: "coral", icon: ICONS.egg, title: "Protein", value: tot.protein, unit: "g",
      note: tot.protein == null ? "" : `est. · target ${t.proteinMin}–${t.proteinMax} g`, pct: tot.protein == null ? null : (tot.protein / t.proteinMin) * 100,
      chip: focus && focus.foodPartial && tot.protein != null ? "partly logged" : "" }),
    stat({ color: "green", icon: ICONS.walk, title: "Steps", value: focus ? focus.steps : null, unit: "",
      note: focus && focus.steps != null ? `target ${fmtInt(t.steps)}` : "", pct: focus && focus.steps != null ? (focus.steps / t.steps) * 100 : null,
      chip: focus && focus.stepsPartial ? "watch off part of the day" : "" }),
    stat({ color: "violet", icon: ICONS.barbell, title: "Sessions this week", value: sessions, unit: `of ${t.sessionsPerWeek}`,
      note: "Mon–Sat · Sunday is rest", pct: (sessions / t.sessionsPerWeek) * 100 }),
  ];
  return `<div class="section"><h2>${esc(heading)}</h2><div class="grid2 grid4">${cards.join("")}</div></div>`;
}

function recent(state, today) {
  const last = [...state.days].filter(d => d.date <= today).reverse().slice(0, 3);
  if (!last.length) return "";
  const rows = last.map(d => {
    const tot = dayTotals(d, ctxFor(state, d.date));
    const grade = d.feedback && (d.feedback.diet || d.feedback.training);
    const right = [tot.kcal != null ? `${fmtInt(tot.kcal)} kcal est.` : "", grade ? `<span class="pill">${esc(fmtGrade(d.feedback.diet || "–"))}/${esc(fmtGrade(d.feedback.training || "–"))}</span>` : ""].filter(Boolean).join(" ");
    return `<a class="row-link" href="#day-${esc(d.date)}"><span><strong>${esc(fmtDay(d.date))}</strong> <span class="sub">· ${esc(d.session || "No session")}</span></span><span class="row-right">${right}${ICONS.next}</span></a>`;
  }).join("");
  return `<div class="section"><h2>Recent days</h2><div class="list">${rows}</div><p class="more"><a href="#history">All days</a></p></div>`;
}

function countUp(root) {
  const els = [...root.querySelectorAll("[data-count]")];
  const t0 = performance.now(), dur = 800;
  const tick = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
    for (const el of els) {
      const v = Number(el.dataset.count), dp = Number(el.dataset.dp || 0);
      el.textContent = dp ? (v * e).toFixed(dp) : fmtInt(v * e);
    }
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function fitChart(el, state) {
  const wrap = el && el.querySelector(".weight .chart-wrap");
  if (!wrap || !state.view.weightChart) return;
  const width = Math.round(wrap.clientWidth);
  if (width < 100) return;
  wrap.innerHTML = lineChartSVG({ width, height: Math.round(Math.max(150, Math.min(210, width * 0.32))), ...state.view.weightChart });
}

export function renderHome(el, state) {
  const today = todayIST(state.now);
  const banner = document.createElement("div");
  renderBanner(banner, state.now, state.settings, state.days);
  const body = document.createElement("div");
  body.className = "home-body";
  const waist = waistCard(state);
  body.innerHTML = `<div class="section${waist ? " withwaist" : ""}">${weightCard(state, today)}${waist}</div>${todayCards(state, today)}${recent(state, today)}`;
  el.append(banner, body);
  fitChart(el, state);
  if (!state.view.homeResize) {
    let t;
    state.view.homeResize = true;
    addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => fitChart(document.getElementById("view"), state), 150); });
  }
  const first = !state.view.homeShown;
  state.view.homeShown = true;
  // Count-up and bar fill play once per visit, not on every data update.
  if (!first) el.querySelectorAll(".home-body").forEach(n => n.classList.add("still"));
  else if (!reduceMotion()) countUp(body);
}
