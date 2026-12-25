// Shareable progress: weekly-average weight and lift progress, from progress.json beside this page
// (weekly averages and lift numbers only: no food, feedback, grades, steps or daily weights).
import { lineChartSVG, initChartTips } from "../js/ui/charts.js";
initChartTips();
import { esc, fmtShortDate } from "../js/ui/format.js";
import { daysBetween, addDays } from "../js/lib/dates.js";

const page = document.getElementById("page");
let data = null, lift = null;

function monthYear(key) {
  const [y, m] = key.split("-").map(Number);
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`;
}

function weightCard(width) {
  const weeks = data.weeks || [];
  if (!weeks.length) return `<section class="card tint teal weight"><div class="label">Weight</div><p class="big num">No weigh-ins yet</p></section>`;
  const first = weeks[0], last = weeks[weeks.length - 1];
  const change = last.avgKg - first.avgKg;
  const points = weeks.map(w => ({ x: daysBetween(first.weekStart, w.weekStart) / 7, y: w.avgKg, tip: { t: `Week of ${fmtShortDate(w.weekStart)}`, v: `${w.avgKg.toFixed(2)} kg average` } }));
  const span = points[points.length - 1].x;
  const step = Math.max(1, Math.ceil(span / Math.max(2, Math.floor(width / 110))));
  const xLabels = [];
  for (let i = 0; i <= span; i += step) xLabels.push({ x: i, label: fmtShortDate(addDays(first.weekStart, i * 7)) });
  const chart = lineChartSVG({ width, height: Math.round(Math.max(160, Math.min(240, width * 0.32))), points, pulse: true, color: "var(--field-ink)", xLabels, yFmt: v => v.toFixed(1), ariaLabel: "Weekly average weight" });
  const moved = Math.abs(change) < 0.005 ? "Same as" : `${Math.abs(change).toFixed(2)} kg ${change < 0 ? "lighter than" : "heavier than"}`;
  return `<section class="card tint teal weight"><div class="label">${esc(`Weight, average for the week of ${fmtShortDate(last.weekStart)}`)}</div>
<div class="weight-head"><p class="big num">${esc(last.avgKg.toFixed(2))}<small> kg</small></p>${last.count < 3 ? `<span class="chip">${esc(`${last.count} reading${last.count === 1 ? "" : "s"} that week`)}</span>` : ""}</div>
<p class="sub" style="opacity:1;margin-top:4px"><span class="delta">${esc(moved)}</span> ${esc(`the week of ${fmtShortDate(first.weekStart)}`)}</p>
<div class="chart-wrap">${chart}</div><p class="sub">Each point is one week’s average of that week’s weigh-ins.</p></section>`;
}

function liftCard(width) {
  const names = Object.keys(data.lifts || {});
  if (!names.length) return "";
  if (!names.includes(lift)) lift = names.includes("Flat bench press (big bar)") ? "Flat bench press (big bar)" : names[0];
  const series = data.lifts[lift];
  const body = series.every(p => p.w === 0);
  const start = series[0].date;
  const points = series.map(p => ({ x: daysBetween(start, p.date), y: body ? p.r : p.w, tip: { t: fmtShortDate(p.date), v: body ? `${p.r} reps` : `${p.w} kg × ${p.r}` } }));
  const keep = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(width / 36))));
  const labels = body ? [] : series.map((p, i) => ({ x: points[i].x, y: points[i].y, text: `×${p.r}` })).filter((_, i) => (series.length - 1 - i) % keep === 0);
  const span = points[points.length - 1].x || 1;
  const every = Math.max(7, Math.ceil(span / Math.max(2, Math.floor(width / 110)) / 7) * 7);
  const xLabels = [];
  for (let d = 0; d <= span; d += every) xLabels.push({ x: d, label: fmtShortDate(addDays(start, d)) });
  const chart = lineChartSVG({ width, height: Math.round(Math.max(180, Math.min(240, width * 0.36))), points, labels, color: "var(--blue)", xLabels, ariaLabel: `${lift} per session` });
  const f = series[0], l = series[series.length - 1];
  const fmt = p => (body ? `${p.r} reps` : `${p.w} kg × ${p.r}`);
  return `<section class="card lift lifts"><h2>Strength</h2>
<label for="lift">Exercise</label>
<select id="lift">${names.map(n => `<option value="${esc(n)}"${n === lift ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
<p class="sub" style="margin-top:10px">${esc(body ? "Reps per session." : "Top working weight per session in kg, labelled with the reps at that weight.")}</p>
<div class="chart-wrap">${chart}</div>
<p class="sub">${esc(`First, ${fmtShortDate(f.date)}: ${fmt(f)}. Latest, ${fmtShortDate(l.date)}: ${fmt(l)}.`)}</p></section>`;
}

function render() {
  if (!data) return;
  const width = Math.max(260, Math.min(940, page.clientWidth - 64));
  const firstWeek = (data.weeks[0] || {}).weekStart || (Object.values(data.lifts)[0] || [{}])[0].date;
  const updated = data.updatedAt ? `Updated ${fmtShortDate(data.updatedAt.slice(0, 10))}.` : "";
  page.innerHTML = `<section class="hello"><h1>${esc(firstWeek ? `Progress since ${monthYear(firstWeek)}` : "Progress")}</h1><p>${esc(`Weight and strength, week by week. ${updated}`)}</p></section>
${weightCard(width)}${liftCard(width)}<footer>Weekly averages only. Weigh-ins are taken after training at the gym.</footer>`;
  const sel = page.querySelector("#lift");
  if (sel) sel.addEventListener("change", e => { lift = e.target.value; render(); });
}

function accept(next) {
  if (!next || !Array.isArray(next.weeks) || typeof next.lifts !== "object") return;
  data = next;
  render();
}

fetch("progress.json", { cache: "no-cache" }).then(r => (r.ok ? r.json() : null)).then(accept).catch(() => {}).finally(() => {
  if (!data) page.innerHTML = `<p class="empty">Progress isn't available right now.</p>`;
});
let t;
addEventListener("resize", () => { clearTimeout(t); t = setTimeout(render, 150); });
