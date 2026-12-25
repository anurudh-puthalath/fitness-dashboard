// Greeting banner with a drawn scene for the time of day (IST).
import { todayIST, hourIST, timeOfDay, cutWeek } from "../lib/dates.js";
import { nextSession } from "../lib/rotation.js";
import { esc, fmtDay } from "./format.js";

const GREETING = { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Good evening" };
// Sun position per scene, in the 400×140 scene.
const SUN = { morning: [318, 68, 16], afternoon: [336, 42, 15], evening: [300, 90, 19] };

function cloud(cls, x, y, s) {
  return `<g class="cloud ${cls}"><g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="22" ry="9"/><ellipse cx="14" cy="-6" rx="14" ry="10"/><ellipse cx="-10" cy="-4" rx="11" ry="8"/></g></g>`;
}
function tree(x, base, h, delay) {
  return `<g class="tree" style="transform-origin:${x}px ${base}px;animation-delay:${delay}s"><rect x="${x - 1.5}" y="${base - h * 0.45}" width="3" height="${h * 0.45}" rx="1"/><path d="M${x} ${base - h} L${x + h * 0.32} ${base - h * 0.35} L${x - h * 0.32} ${base - h * 0.35} Z"/></g>`;
}

function scene(tod) {
  const stars = tod === "night"
    ? [[40, 22], [92, 40], [150, 16], [205, 34], [250, 12], [290, 46], [352, 20], [380, 52]]
        .map(([x, y], i) => `<circle class="star" cx="${x}" cy="${y}" r="${i % 3 ? 1.2 : 1.7}" style="animation-delay:${(i * 0.37).toFixed(2)}s"/>`).join("")
    : "";
  const body = tod === "night"
    ? `<g class="moon"><circle cx="318" cy="38" r="15"/><circle class="moon-cut" cx="326" cy="33" r="13"/></g>`
    : `<circle class="sun" cx="${SUN[tod][0]}" cy="${SUN[tod][1]}" r="${SUN[tod][2]}"/><circle class="sun-glow" cx="${SUN[tod][0]}" cy="${SUN[tod][1]}" r="${SUN[tod][2] + 9}"/>`;
  return `<svg class="scene" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
<defs><linearGradient id="fd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--b-sky1)"/><stop offset="1" style="stop-color:var(--b-sky2)"/></linearGradient></defs>
<rect width="400" height="140" fill="url(#fd-sky)"/>${stars}${body}
${cloud("c1", 0, 30, 1)}${cloud("c2", 0, 52, 0.7)}
<g class="bird"><path d="M0 0 q5 -5 10 0 q5 -5 10 0"/></g>
<path class="h3" d="M150 140 C200 92 262 86 320 104 C352 114 380 102 400 92 L400 140 Z"/>
<path class="h2" d="M120 140 C190 108 250 112 300 122 C340 130 372 118 400 112 L400 140 Z"/>
${tree(346, 104, 26, 0)}${tree(362, 106, 20, -1.4)}${tree(388, 100, 22, -2.6)}
<path class="h1" d="M180 140 C240 124 300 126 340 132 C368 136 386 130 400 128 L400 140 Z"/>
</svg>`;
}

export function renderBanner(el, now, settings, days) {
  const today = todayIST(now);
  const tod = timeOfDay(hourIST(now));
  const week = cutWeek(today, settings.cutStart);
  const next = nextSession(days);
  const parts = [fmtDay(today)];
  if (week >= 1) parts.push(`Week ${week} of the cut`);
  parts.push(`${next} next`);
  el.innerHTML = `<section class="banner scene-${tod}">${scene(tod)}<div class="banner-text"><h1>${esc(GREETING[tod])}, Anurudh.</h1><p>${parts.map(esc).join(" · ")}</p></div></section>`;
}
