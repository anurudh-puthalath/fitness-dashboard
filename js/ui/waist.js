// Waist: hidden until the first measurement; then the latest value and a weekly line.
import { weekStart, daysBetween } from "../lib/dates.js";
import { lineChartSVG } from "./charts.js";
import { esc, fmtShortDate } from "./format.js";
import { ICONS } from "./icons.js";

export function waistCard(state) {
  const readings = state.days.filter(d => typeof d.waistCm === "number").map(d => ({ date: d.date, cm: d.waistCm }));
  if (!readings.length) return "";
  const latest = readings[readings.length - 1];
  const weeks = new Map();
  for (const r of readings) {
    const wk = weekStart(r.date);
    weeks.set(wk, [...(weeks.get(wk) || []), r.cm]);
  }
  const keys = [...weeks.keys()].sort().slice(-12);
  const points = keys.map(k => { const cm = weeks.get(k).reduce((a, b) => a + b, 0) / weeks.get(k).length; return { x: daysBetween(keys[0], k) / 7, y: cm, tip: { t: `Week of ${fmtShortDate(k)}`, v: `${cm.toFixed(1)} cm` } }; });
  const change = points.length > 1 ? points[points.length - 1].y - points[0].y : null;
  const chart = points.length > 1 ? `<div class="chart-wrap">${lineChartSVG({ width: 300, height: 120, points, color: "var(--violet)", xLabels: [{ x: 0, label: fmtShortDate(keys[0]) }, { x: points[points.length - 1].x, label: fmtShortDate(keys[keys.length - 1]) }], yFmt: v => v.toFixed(0), ariaLabel: "Weekly average waist" })}</div>` : "";
  return `<section class="card tint violet waist"><div class="label"><span class="tile">${ICONS.ruler}</span>Waist</div>
<p class="big num">${esc(latest.cm.toFixed(1))}<small> cm on ${esc(fmtShortDate(latest.date))}</small></p>
${change == null ? `<p class="note">One measurement so far. Measure at the navel, same time each week.</p>` : `<p class="note">${esc(`${change <= 0 ? "▼" : "▲"} ${Math.abs(change).toFixed(1)} cm since ${fmtShortDate(keys[0])}`)}</p>`}${chart}</section>`;
}

export function renderWaist(el, state) {
  el.innerHTML = waistCard(state);
}
