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
  const tipAttr = p => (p.tip ? ` data-tip-t="${esc(p.tip.t)}" data-tip-v="${esc(p.tip.v)}"` : "");
  const tippable = [...points, ...dots].some(p => p.tip);
  const dotEls = dots.map(p => `<circle class="dot" cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="2.5"${tipAttr(p)}/>`).join("");
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)}`).join(" ");
  const line = points.length > 1 ? `<path class="line" pathLength="1" d="${path}"/>` : "";
  const lab = labels.map(l => `<text class="plabel" x="${x(l.x).toFixed(1)}" y="${(y(l.y) - 8).toFixed(1)}" text-anchor="middle">${esc(l.text)}</text>`).join("");
  const pts = points.map(p => `<circle class="pt" cx="${x(p.x).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="3.5"${tipAttr(p)}/>`).join("");
  const lastPt = points[points.length - 1];
  // A slow ring around the latest point: the "you are here" of the chart.
  const ring = pulse && lastPt ? `<circle class="pulse" cx="${x(lastPt.x).toFixed(1)}" cy="${y(lastPt.y).toFixed(1)}" r="6" aria-hidden="true"/>` : "";
  const open = tippable ? `<svg class="chart tippable" viewBox="0 0 ${width} ${height}" role="img" tabindex="0" aria-label="${esc(`${ariaLabel}. Use the arrow keys to read each point.`)}"` : `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(ariaLabel)}"`;
  return `${open} style="--stroke:${esc(color)}">${grid}${xl}${dotEls}${line}${ring}${pts}${lab}</svg>`;
}

export function lineChart(el, opts) {
  el.innerHTML = lineChartSVG(opts);
  return el.firstElementChild;
}

// Index of the point nearest (px, py), or -1 for none. Points are in the chart's own units.
export function nearestIndex(points, px, py) {
  let best = -1, bestD = Infinity;
  points.forEach((p, i) => {
    const d = (p.x - px) ** 2 + (p.y - py) ** 2;
    if (d <= bestD) { best = i; bestD = d; }
  });
  return best;
}

// The value overlay for every chart with tips, wired once for the whole page: hover with a
// mouse, tap or drag with a finger, or focus the chart and use the arrow keys.
export function initChartTips(root = document) {
  if (root.__chartTips) return;
  root.__chartTips = true;
  const state = new WeakMap();
  const targets = svg => [...svg.querySelectorAll("[data-tip-t]")].map(el => ({ el, x: Number(el.getAttribute("cx")), y: Number(el.getAttribute("cy")) })).sort((a, b) => a.x - b.x);
  const NS = "http://www.w3.org/2000/svg";

  function show(svg, i) {
    const list = targets(svg);
    if (!list.length) return;
    i = Math.max(0, Math.min(list.length - 1, i));
    const wrap = svg.parentElement;
    let box = wrap.querySelector(":scope > .tipbox");
    if (!box) {
      box = document.createElement("div");
      box.className = "tipbox";
      box.setAttribute("aria-live", "polite");
      box.innerHTML = `<span class="tt"></span><strong class="tv"></strong>`;
      wrap.append(box);
    }
    let guide = svg.querySelector(".guide"), hot = svg.querySelector(".hot");
    if (!guide) {
      guide = document.createElementNS(NS, "line"); guide.setAttribute("class", "guide");
      hot = document.createElementNS(NS, "circle"); hot.setAttribute("class", "hot"); hot.setAttribute("r", "6");
      svg.append(guide, hot);
    }
    const p = list[i], vb = svg.viewBox.baseVal;
    guide.setAttribute("x1", p.x); guide.setAttribute("x2", p.x); guide.setAttribute("y1", 0); guide.setAttribute("y2", vb.height);
    hot.setAttribute("cx", p.x); hot.setAttribute("cy", p.y);
    box.querySelector(".tt").textContent = p.el.getAttribute("data-tip-t");
    box.querySelector(".tv").textContent = p.el.getAttribute("data-tip-v");
    const sr = svg.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    const k = sr.width / vb.width;
    const left = sr.left - wr.left + p.x * k, top = sr.top - wr.top + p.y * k;
    box.classList.add("on");
    svg.classList.add("tipping");
    const half = box.offsetWidth / 2;
    box.style.left = `${Math.max(half, Math.min(wr.width - half, left))}px`;
    const above = top - box.offsetHeight - 12;
    box.style.top = `${above >= -8 ? above : top + 14}px`;
    state.set(svg, i);
  }

  function hide(svg) {
    const box = svg.parentElement && svg.parentElement.querySelector(":scope > .tipbox");
    if (box) box.classList.remove("on");
    svg.classList.remove("tipping");
    svg.querySelector(".guide")?.remove();
    svg.querySelector(".hot")?.remove();
    state.delete(svg);
  }

  function at(svg, e) {
    const m = svg.getScreenCTM();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    show(svg, nearestIndex(targets(svg), pt.x, pt.y));
  }

  const chartOf = e => e.target && e.target.closest && e.target.closest("svg.chart.tippable");
  let current = null;
  root.addEventListener("pointermove", e => { const svg = chartOf(e); if (svg) { current = svg; at(svg, e); } });
  root.addEventListener("pointerdown", e => {
    const svg = chartOf(e);
    if (current && current !== svg) { hide(current); current = null; }
    if (svg) { current = svg; at(svg, e); }
  });
  root.addEventListener("pointerout", e => {
    const svg = chartOf(e);
    if (svg && e.pointerType === "mouse" && !svg.contains(e.relatedTarget)) { hide(svg); current = null; }
  });
  // Keyboard focus starts on the latest point; a tap or click already placed the overlay.
  root.addEventListener("focusin", e => { const svg = chartOf(e); if (svg && svg.matches(":focus-visible")) show(svg, targets(svg).length - 1); });
  root.addEventListener("focusout", e => { const svg = chartOf(e); if (svg) hide(svg); });
  root.addEventListener("keydown", e => {
    const svg = chartOf(e);
    if (!svg || !["ArrowLeft", "ArrowRight", "Home", "End", "Escape"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "Escape") return hide(svg);
    const n = targets(svg).length, i = state.has(svg) ? state.get(svg) : n - 1;
    show(svg, e.key === "Home" ? 0 : e.key === "End" ? n - 1 : i + (e.key === "ArrowLeft" ? -1 : 1));
  });
  addEventListener("scroll", () => { if (current) { hide(current); current = null; } }, { passive: true });
}
