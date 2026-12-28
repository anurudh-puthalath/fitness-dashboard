// The body map on Home: a front and a back figure whose muscles glow gold by how much of this
// week they've had. Shapes are drawn for the figure's left half on a 200 × 410 canvas and mirrored.
import { MUSCLES } from "../lib/muscles.js";
import { esc, fmtDay } from "./format.js";

const MIRROR = 'transform="matrix(-1 0 0 1 200 0)"';
const pair = shape => `${shape}${shape.replace("/>", ` ${MIRROR}/>`)}`;

// The body under the muscles: same outline front and back.
const BODY = `<g class="body">
<circle cx="100" cy="32" r="20"/><rect x="91" y="48" width="18" height="18" rx="6"/>
<path d="M68 70 Q100 60 132 70 L138 118 Q134 168 126 196 L74 196 Q66 168 62 118 Z"/>
<path d="M75 190 L125 190 L130 216 L70 216 Z"/>
${pair('<ellipse cx="56" cy="112" rx="12" ry="30"/>')}${pair('<ellipse cx="50" cy="168" rx="10" ry="28"/>')}
${pair('<circle cx="47" cy="202" r="8"/>')}${pair('<ellipse cx="86" cy="262" rx="17" ry="54"/>')}
${pair('<ellipse cx="86" cy="350" rx="11" ry="38"/>')}${pair('<ellipse cx="86" cy="396" rx="11" ry="6"/>')}
</g>`;

// Muscle id → shape markup, per view. "pair" shapes are mirrored to the right side.
const FRONT = {
  chest: pair('<path d="M99 76 Q86 71 74 80 Q69 94 76 106 Q89 113 99 108 Z"/>'),
  "front-delts": pair('<ellipse cx="70" cy="84" rx="7.5" ry="11"/>'),
  "side-delts": pair('<ellipse cx="60" cy="89" rx="6.5" ry="12"/>'),
  biceps: pair('<ellipse cx="57" cy="121" rx="8" ry="18"/>'),
  forearms: pair('<ellipse cx="50" cy="167" rx="8" ry="22"/>'),
  abs: '<rect x="89" y="113" width="22" height="70" rx="8"/><path class="lines" d="M100 116 V180 M90 136 H110 M90 156 H110"/>',
  obliques: pair('<path d="M79 116 Q86 118 87 125 L87 176 Q80 172 76 160 Q74 136 79 116 Z"/>'),
  quads: pair('<ellipse cx="85" cy="258" rx="13" ry="44"/>'),
  adductors: pair('<ellipse cx="97" cy="238" rx="3.5" ry="18"/>'),
};
const BACK = {
  traps: '<path d="M100 54 L114 64 L127 74 Q112 82 106 104 L100 124 L94 104 Q88 82 73 74 L86 64 Z"/>',
  "rear-delts": pair('<ellipse cx="70" cy="86" rx="7.5" ry="10"/>'),
  "side-delts": pair('<ellipse cx="60" cy="89" rx="6.5" ry="12"/>'),
  "upper-back": pair('<path d="M84 88 Q92 92 96 108 L96 124 Q88 122 80 112 Q80 98 84 88 Z"/>'),
  lats: pair('<path d="M76 106 Q84 122 96 130 L98 160 Q88 160 80 150 Q71 130 76 106 Z"/>'),
  "lower-back": '<rect x="91" y="150" width="18" height="34" rx="6"/>',
  triceps: pair('<ellipse cx="56" cy="119" rx="8" ry="18"/>'),
  forearms: pair('<ellipse cx="50" cy="167" rx="8" ry="22"/>'),
  glutes: pair('<ellipse cx="88" cy="208" rx="14" ry="14"/>'),
  hamstrings: pair('<ellipse cx="86" cy="262" rx="12" ry="40"/>'),
  calves: pair('<ellipse cx="86" cy="342" rx="9" ry="24"/>'),
};
const LABEL = Object.fromEntries(MUSCLES.map(m => [m.id, m.label]));

function aria(id, m) {
  const n = m.days.length;
  if (!n) return `${LABEL[id]}: not trained yet this week`;
  const main = m.hits.some(h => h.role === "main");
  return `${LABEL[id]}: trained ${n} day${n === 1 ? "" : "s"} this week${main ? "" : ", as a helper"}`;
}

function figure(view, shapes, week) {
  const groups = Object.entries(shapes).map(([id, shape]) =>
    `<g data-m="${id}" class="mus lv-${week[id].level}" role="button" tabindex="0" aria-label="${esc(aria(id, week[id]))}">${shape}</g>`).join("");
  return `<figure class="fig-${view}"><svg viewBox="0 0 200 410" focusable="false">${BODY}${groups}</svg><figcaption>${view === "front" ? "Front" : "Back"}</figcaption></figure>`;
}

// Both figures for a week from weekMuscles().
export function anatomyHTML(week) {
  return `<div class="anatomy">${figure("front", FRONT, week)}${figure("back", BACK, week)}</div>`;
}

// What a tapped muscle shows: its days, sessions and exercises this week.
export function muscleDetail(id, week) {
  const m = week[id];
  if (!m) return "";
  if (!m.days.length) return `<strong>${esc(LABEL[id])}</strong> <span>Not trained yet this week.</span>`;
  const lines = m.days.map(date => {
    const hits = m.hits.filter(h => h.date === date);
    const names = [...new Set(hits.map(h => h.exercise + (h.role === "help" ? " (helper)" : "")))].join(", ");
    return `<li>${esc(`${fmtDay(date)}, ${hits[0].session}: ${names}`)}</li>`;
  }).join("");
  return `<strong>${esc(LABEL[id])}</strong> <span>${esc(`${m.days.length} day${m.days.length === 1 ? "" : "s"} this week`)}</span><ul>${lines}</ul>`;
}
