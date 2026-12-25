// Small hand-drawn SVG charts. lineChartSVG returns markup so it can be tested without a DOM.
import { esc } from "./format.js";

export function scaleLinear([d0, d1], [r0, r1]) {
  if (d1 === d0) return () => (r0 + r1) / 2;
  const k = (r1 - r0) / (d1 - d0);
  return v => r0 + (v - d0) * k;
}

function decimals(step) {
  const s = String(step);
  return s.includes(".") ? s.split(".")[1].length : 0;
}

// Round steps (1, 2, 5 × 10^n) whose first and last ticks cover [min, max].
export function niceTicks(min, max, count) {
  if (!(Number.isFinite(min) && Number.isFinite(max))) return [];
  if (max < min) [min, max] = [max, min];
  if (max === min) { min -= 1; max += 1; }
  const raw = (max - min) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const dp = Math.max(0, decimals(Number(step.toPrecision(12))));
  const first = Math.floor(min / step + 1e-9), last = Math.ceil(max / step - 1e-9);
  const out = [];
  for (let i = first; i <= last; i++) out.push(Number((i * step).toFixed(dp)));
  return out;
}

// points: the line (x numeric, y numeric); dots: faint markers; xLabels: [{x, label}].
export function lineChartSVG({ width, height, points, dots = [], labels = [], color, xLabels = [], yFmt = v => String(v), ariaLabel = "", pulse = false }) {
  const pad = { l: 38, r: 12, t: labels.length ? 22 : 10, b: 22 };
  const ys = [...points, ...dots].map(p => p.y).filter(Number.isFinite);
  const xs = [...points, ...dots, ...xLabels].map(p => p.x).filter(Number.isFinite);
  const ticks = ys.length ? niceTicks(Math.min(...ys), Math.max(...ys), 3) : [];
  const x = scaleLinear([Math.min(...xs, 0), Math.max(...xs, 1)], [pad.l, width - pad.r]);
  const y = scaleLinear([ticks[0] ?? 0, ticks[ticks.length - 1] ?? 1], [height - pad.b, pad.t]);
  const grid = ticks.map(t => `<line class="grid" x1="${pad.l}" x2="${width - pad.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text class="ytick" x="${pad.l - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end">${esc(yFmt(t))}</text>`).join("");
  const xl = xLabels.map(l => `<text class="xtick" x="${x(l.x).toFixed(1)}" y="${height - 6}" text-anchor="middle">${esc(l.label)}</text>`).join("");
  const dotEls = dots.map(p => `<circle class="dot" cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="2.5"/>`).join("");
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)}`).join(" ");
  const line = points.length > 1 ? `<path class="line" pathLength="1" d="${path}"/>` : "";
  const lab = labels.map(l => `<text class="plabel" x="${x(l.x).toFixed(1)}" y="${(y(l.y) - 8).toFixed(1)}" text-anchor="middle">${esc(l.text)}</text>`).join("");
  const pts = points.map(p => `<circle class="pt" cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="3.5"/>`).join("");
  const lastPt = points[points.length - 1];
  // A slow ring around the latest point: the "you are here" of the chart.
  const ring = pulse && lastPt ? `<circle class="pulse" cx="${x(lastPt.x).toFixed(1)}" cy="${y(lastPt.y).toFixed(1)}" r="6" aria-hidden="true"/>` : "";
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(ariaLabel)}" style="--stroke:${esc(color)}">${grid}${xl}${dotEls}${line}${ring}${pts}${lab}</svg>`;
}

export function lineChart(el, opts) {
  el.innerHTML = lineChartSVG(opts);
  return el.firstElementChild;
}
