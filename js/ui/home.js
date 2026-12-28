// Home: banner, weekly weight, today's four cards, last three days.
import { todayIST, weekStart, addDays, daysBetween, weekday } from "../lib/dates.js";
import { weekWeight, weekChange, dayTotals, latestKg } from "../lib/metrics.js";
import { heroHTML } from "./banner.js";
import { weekMuscles } from "../lib/muscles.js";
import { anatomyHTML, muscleDetail } from "./anatomy.js";
import { paintFigures, muscleAt } from "./bodyRender.js";
import { weekStrip } from "../lib/week.js";
import { nextSession } from "../lib/rotation.js";
import { lineChartSVG } from "./charts.js";
import { esc, fmtInt, fmtShortDate, fmtDay, fmtGrade } from "./format.js";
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

function since(state, wk) {
  const start = state.settings.cutStart;
  if (!start || wk <= weekStart(start)) return "";
  const first = weekWeight(state.days, weekStart(start));
  const now = weekWeight(state.days, wk);
  if (!first.count || !now.count) return "";
  const d = now.avg - first.avg;
  return Math.abs(d) < 0.005 ? "Same as when the cut began" : `${d < 0 ? "Down" : "Up"} ${Math.abs(d).toFixed(2)} kg since the cut began`;
}

function weightCard(state, today) {
  const wk = weightWeek(state.days, today);
  if (!wk) {
    return `<section class="card tint teal weight"><div class="label">Weight</div><p class="big num">Not logged</p></section>`;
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
  const points = withData.map(k => { const ww = weekWeight(state.days, k); return { x: idx(k) + 3 / 7, y: ww.avg, tip: { t: `Week of ${fmtShortDate(k)}`, v: `${ww.avg.toFixed(2)} kg average, ${ww.count} weigh-in${ww.count === 1 ? "" : "s"}` } }; });
  const dots = withData.flatMap(k => weekWeight(state.days, k).readings.map(r => ({ x: idx(k) + weekday(r.date) / 7, y: r.kg, tip: { t: fmtDay(r.date), v: `${r.kg.toFixed(2)} kg` } })));
  const span = idx(wk) + 1;
  const step = span > 8 ? 3 : span > 4 ? 2 : 1;
  const xLabels = [];
  for (let i = 0; i < span; i += step) xLabels.push({ x: i + 3 / 7, label: fmtShortDate(addDays(start, i * 7)) });
  const methods = new Set(withData.flatMap(k => weekWeight(state.days, k).readings.map(r => state.byDate.get(r.date)?.weight?.method)));
  const methodLabel = methods.size === 1 && methods.has("morning-home") ? "morning readings at home" : methods.size > 1 ? "readings at the gym and at home" : "post-workout readings at the gym";
  const delta = ch == null ? "" : Math.abs(ch) < 0.005 ? `<span class="delta">Same as last week</span>`
    : `<span class="delta">${esc(Math.abs(ch).toFixed(2))} kg ${ch < 0 ? "lighter" : "heavier"}</span> <span>than last week</span>`;
  // Drawn at the sheet's real width once it is on the page, so labels stay 12 px.
  state.view.weightChart = { points, dots, pulse: true, color: "var(--field-ink)", xLabels, yFmt: v => v.toFixed(1), ariaLabel: `Weekly average weight, ${points.length} weeks` };
  const chart = lineChartSVG({ width: 340, height: 160, ...state.view.weightChart });
  const sinceLine = since(state, wk);
  return `<section class="card tint teal weight">
<div class="label">${esc(thisWeek ? "Weight, average this week" : `Weight, average for the week of ${fmtShortDate(wk)}`)}</div>
<div class="weight-head"><p class="big num"><span data-count="${w.avg}" data-dp="2">${w.avg.toFixed(2)}</span><small> kg</small></p>${w.few ? `<span class="chip">${esc(`${w.count} reading${w.count === 1 ? "" : "s"} so far`)}</span>` : ""}</div>
${delta ? `<p class="sub" style="opacity:1;margin-top:4px">${delta}</p>` : ""}
<div class="chart-wrap">${chart}</div>
<p class="sub">${esc(`${sinceLine ? `${sinceLine}. ` : ""}The line is the weekly average; dots are ${methodLabel}.`)}</p>
</section>`;
}

function weekTiles(state, today) {
  const tiles = weekStrip(state.days, today).map((t, i) => {
    const label = t.isToday ? "Today" : t.dow;
    const ses = t.session || "Off";
    const href = t.state === "done" ? ` href="#day-${esc(t.date)}"` : "";
    const inner = `<span class="dow">${esc(label)}</span><span class="ses">${esc(ses)}</span>`;
    const desc = { done: "done", today: "today", planned: "planned", rest: "rest", off: "no session" }[t.state];
    const aria = `aria-label="${esc(`${fmtDay(t.date)}: ${ses}, ${desc}`)}"`;
    return `<li style="--i:${i}">${href ? `<a class="wk ${t.state}"${href} ${aria}>${inner}</a>` : `<span class="wk ${t.state}" role="img" ${aria}>${inner}</span>`}</li>`;
  }).join("");
  return `<ol class="week" aria-label="This week">${tiles}</ol>`;
}

function muscleCard(state, today) {
  const week = weekMuscles(state.days, today);
  state.view.muscleWeek = week;
  return `<section class="card tint teal musclemap"><div class="label">This week’s muscles</div>
<p class="sub">Gold where you’ve trained since Monday, brighter the more days. Tap a muscle for its days.</p>
${anatomyHTML(week)}
<ul class="mlegend" aria-label="Key"><li><i class="sw lv-0"></i>Not yet</li><li><i class="sw lv-1"></i>Helper only</li><li><i class="sw lv-2"></i>1 day</li><li><i class="sw lv-3"></i>2 or more</li></ul>
<div class="mdetail" aria-live="polite"></div></section>`;
}

// A tap on a figure (or a muscle button, for keyboards) outlines that muscle on both figures and
// shows its days below; tapping it again hides them.
function wireMuscles(root, state) {
  const card = root.querySelector(".musclemap");
  if (!card) return;
  const week = state.view.muscleWeek, box = card.querySelector(".mdetail");
  let current = null;
  paintFigures(card, week);
  const pick = id => {
    current = id === current ? null : id;
    card.querySelectorAll(".mbtn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.m === current)));
    paintFigures(card, week, current ? [current] : []);
    box.innerHTML = current ? muscleDetail(current, week) : "";
    box.classList.toggle("on", !!current);
  };
  card.addEventListener("click", e => {
    const btn = e.target.closest(".mbtn");
    if (btn) return pick(btn.dataset.m);
    const c = e.target.closest("canvas.body");
    if (!c) return;
    const r = c.getBoundingClientRect(), id = muscleAt(c.closest("[data-view]").dataset.view, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    if (id) pick(id);
  });
}

function stat({ color, title, value, unit, note, pct, chip, cls = "" }) {
  const val = value == null
    ? `<p class="big num muted">Not logged</p>`
    : `<p class="big num"><span data-count="${Number(value)}">${fmtInt(value)}</span>${unit ? `<small> ${esc(unit)}</small>` : ""}</p>`;
  const bar = value == null || pct == null ? "" : `<div class="bar"><i style="--w:${Math.max(0, Math.min(100, pct)).toFixed(0)}%"></i></div>`;
  return `<section class="card ${color ? `tint ${color}` : "amber"} stat ${cls}"><div class="label">${esc(title)}</div>${val}${chip ? `<span class="chip">${esc(chip)}</span>` : ""}<p class="note">${esc(note)}</p>${bar}</section>`;
}

const gradeText = f => [f.diet, f.training, f.steps].filter(Boolean).map(fmtGrade).join(" ");

function todayCards(state, today) {
  const t = state.settings.targets;
  const focus = state.byDate.get(today) || [...state.days].reverse().find(d => d.date <= today) || null;
  const when = !focus || focus.date === today ? "Today" : focus.date === addDays(today, -1) ? "Yesterday" : fmtDay(focus.date);
  const heading = focus && isSession(focus) ? `${when}, ${focus.session}` : when;
  const tot = focus ? dayTotals(focus, ctxFor(state, focus.date)) : { kcal: null, protein: null, burn: null, balance: null };
  let kcalNote = "";
  if (tot.kcal != null) {
    if (focus.foodPartial) kcalNote = "Food partly logged, so no balance";
    else if (tot.balance != null) kcalNote = tot.balance <= 0 ? `${fmtInt(-tot.balance)} under a ${fmtInt(tot.burn)} burn` : `${fmtInt(tot.balance)} over a ${fmtInt(tot.burn)} burn`;
    else kcalNote = "The burn needs a weigh-in";
  }
  const grades = focus && focus.feedback ? gradeText(focus.feedback) : "";
  const cards = [
    stat({ title: "Eaten", value: tot.kcal, unit: "kcal", note: kcalNote, pct: tot.burn ? (tot.kcal / tot.burn) * 100 : null }),
    stat({ color: "protein", title: "Protein", value: tot.protein, unit: "g",
      note: tot.protein == null ? "" : `Target ${t.proteinMin} to ${t.proteinMax} g`, pct: tot.protein == null ? null : (tot.protein / t.proteinMin) * 100,
      chip: focus && focus.foodPartial && tot.protein != null ? "partly logged" : "" }),
    stat({ color: "green", title: "Steps", value: focus ? focus.steps : null, unit: "",
      note: focus && focus.steps != null ? (focus.steps >= t.steps ? `Past ${fmtInt(t.steps)}` : `Target ${fmtInt(t.steps)}`) : "", pct: focus && focus.steps != null ? (focus.steps / t.steps) * 100 : null,
      chip: focus && focus.stepsPartial ? "watch off part of the day" : "" }),
    `<section class="card amber stat grades"><div class="label">Grades</div>${grades ? `<p class="big num">${esc(grades)}</p><p class="note">Diet, training, steps</p>` : `<p class="big num muted">None yet</p><p class="note">Given with the day’s feedback</p>`}</section>`,
  ];
  const open = focus ? `<a href="#day-${esc(focus.date)}">Open the day</a>` : "";
  return `<div><div class="side-head"><h2>${esc(heading)}</h2>${open}</div><div class="grid2" style="margin-top:8px">${cards.join("")}</div></div>`;
}

function lastOfNext(state, today) {
  const next = nextSession(state.days.filter(d => d.date <= today));
  const last = [...state.days].reverse().find(d => d.session === next && d.date < today);
  return last ? `<a class="btn cta" href="#day-${esc(last.date)}">${esc(`See last ${next}, ${fmtShortDate(last.date)}`)}</a>` : "";
}

function recent(state, today) {
  const last = [...state.days].filter(d => d.date <= today).reverse().slice(0, 3);
  if (!last.length) return "";
  const rows = last.map(d => {
    const tot = dayTotals(d, ctxFor(state, d.date));
    const line = [d.session || "No session", tot.kcal != null ? `${fmtInt(tot.kcal)} kcal` : ""].filter(Boolean).join(", ");
    const grades = d.feedback ? gradeText(d.feedback) : "";
    return `<a class="row-link" href="#day-${esc(d.date)}"><span><strong>${esc(fmtDay(d.date))}</strong><br><span class="sub">${esc(line)}</span></span><span class="row-right">${grades ? `<span class="pill">${esc(grades)}</span>` : ""}${ICONS.next}</span></a>`;
  }).join("");
  return `<div><div class="list">${rows}</div><p class="more"><a href="#history">All days</a></p></div>`;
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
  const body = document.createElement("div");
  body.className = "home home-body";
  const waist = waistCard(state);
  const hero = document.getElementById("hero");
  if (hero) {
    const h = heroHTML(state.now, state.settings, weekTiles(state, today));
    hero.className = h.cls;
    hero.classList.toggle("rise", el.classList.contains("enter"));
    hero.innerHTML = h.html;
    hero.hidden = false;
    document.body.classList.add("has-hero");
  }
  body.innerHTML = `<div class="home-main"><div class="${waist ? "withwaist" : ""}">${weightCard(state, today)}${waist}</div>${muscleCard(state, today)}</div>
<div class="home-side">${todayCards(state, today)}${lastOfNext(state, today)}${recent(state, today)}</div>`;
  el.append(body);
  wireMuscles(body, state);
  fitChart(el, state);
  if (!state.view.homeResize) {
    let t;
    state.view.homeResize = true;
    addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => fitChart(document.getElementById("view"), state), 150); });
  }
  const first = !state.view.homeShown;
  state.view.homeShown = true;
  // Count-up and bar fill play once per visit, not on every data update.
  if (!first) body.classList.add("still");
  else if (!reduceMotion()) countUp(body);
}
