// The body map on Home: realistic front and back figures whose muscles glow gold by how much of
// this week they've had. Outlines come from bodyShapes.js; the shading is per muscle (a gradient lit
// from the top left) plus one lighting filter over each figure for a sculpted sheen.
import { MUSCLES } from "../lib/muscles.js";
import { esc, fmtDay } from "./format.js";
import { FRONT_SHAPES, BACK_SHAPES } from "./bodyShapes.js";

// Outline name → the muscles it shows. Names left out (head, neck, knees) are drawn as body only.
export const REGIONS = {
  front: {
    CHEST: ["chest"], FRONT_DELTOIDS: ["front-delts", "side-delts"], BICEPS: ["biceps"], TRICEPS: ["triceps"],
    FOREARM: ["forearms"], ABS: ["abs"], OBLIQUES: ["obliques"], QUADRICEPS: ["quads"], ABDUCTORS: ["adductors"], CALVES: ["calves"],
  },
  back: {
    TRAPEZIUS: ["traps"], BACK_DELTOIDS: ["rear-delts", "side-delts"], UPPER_BACK: ["upper-back", "lats"], LOWER_BACK: ["lower-back"],
    TRICEPS: ["triceps"], FOREARM: ["forearms"], GLUTEAL: ["glutes"], ABDUCTOR: ["glutes"], HAMSTRING: ["hamstrings"],
    CALVES: ["calves"], LEFT_SOLEUS: ["calves"], RIGHT_SOLEUS: ["calves"],
  },
};
const LABEL = Object.fromEntries(MUSCLES.map(m => [m.id, m.label]));
const regionLabel = ids => (ids.length === 1 ? LABEL[ids[0]] : ids[0] === "upper-back" ? "Upper back and lats"
  : ids[0] === "front-delts" ? "Shoulders, front and side" : "Shoulders, rear and side");

function aria(ids, week) {
  const days = new Set(ids.flatMap(id => week[id].days));
  const label = regionLabel(ids);
  if (!days.size) return `${label}: not trained yet this week`;
  const main = ids.some(id => week[id].hits.some(h => h.role === "main"));
  return `${label}: trained ${days.size} day${days.size === 1 ? "" : "s"} this week${main ? "" : ", as a helper"}`;
}

// Per-level fills: a highlight up and to the left, falling to a shadowed edge. Gradients are sized
// to each muscle, so every one reads as a rounded volume.
const STOPS = {
  body: ["--steel-hi", "--steel", "--steel-lo"],
  0: ["--steel-hi", "--steel", "--steel-lo"],
  1: ["--gold1-hi", "--gold1", "--gold1-lo"],
  2: ["--gold2-hi", "--gold2", "--gold2-lo"],
  3: ["--gold3-hi", "--gold3", "--gold3-lo"],
};
function defs(view) {
  const grads = Object.entries(STOPS).map(([k, [a, b, c]]) =>
    `<radialGradient id="${view}-${k}" cx=".36" cy=".26" r=".9" fx=".3" fy=".2"><stop offset="0" style="stop-color:var(${a})"/><stop offset=".55" style="stop-color:var(${b})"/><stop offset="1" style="stop-color:var(${c})"/></radialGradient>`).join("");
  // Specular light from above the left shoulder, on a softened copy of the shapes' alpha as height.
  const lit = `<filter id="lit-${view}" x="-8%" y="-4%" width="116%" height="108%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="0.8" result="h"/>
<feSpecularLighting in="h" surfaceScale="2.4" specularConstant="0.85" specularExponent="20" lighting-color="#ffffff" result="s"><fePointLight x="18" y="-24" z="70"/></feSpecularLighting>
<feComposite in="s" in2="SourceAlpha" operator="in" result="sp"/>
<feComposite in="SourceGraphic" in2="sp" operator="arithmetic" k1="0" k2="1" k3="0.6" k4="0"/></filter>`;
  return `<defs>${grads}${lit}</defs>`;
}

function figure(view, shapes, week) {
  const regions = REGIONS[view];
  const parts = shapes.map(({ muscle, points }) => {
    const ids = regions[muscle];
    const polys = lv => points.map(p => `<polygon points="${p}" fill="url(#${view}-${lv})"/>`).join("");
    if (!ids) return `<g class="bodypart">${polys("body")}</g>`;
    const level = Math.max(...ids.map(id => week[id].level));
    return `<g data-m="${ids.join(" ")}" class="mus lv-${level}" role="button" tabindex="0" aria-label="${esc(aria(ids, week))}">${polys(level)}</g>`;
  }).join("");
  return `<figure class="fig-${view}"><svg viewBox="0 0 100 200" focusable="false">${defs(view)}<g filter="url(#lit-${view})">${parts}</g></svg><figcaption>${view === "front" ? "Front" : "Back"}</figcaption></figure>`;
}

// Both figures for a week from weekMuscles().
export function anatomyHTML(week) {
  return `<div class="anatomy">${figure("front", FRONT_SHAPES, week)}${figure("back", BACK_SHAPES, week)}</div>`;
}

// What a tapped region shows: for each of its muscles, the days, sessions and exercises this week.
// key is the region's data-m: one muscle id, or several separated by spaces.
export function muscleDetail(key, week) {
  const ids = String(key).split(" ").filter(id => week[id]);
  if (!ids.length) return "";
  return ids.map(id => {
    const m = week[id];
    if (!m.days.length) return `<div><strong>${esc(LABEL[id])}</strong> <span>Not trained yet this week.</span></div>`;
    const lines = m.days.map(date => {
      const hits = m.hits.filter(h => h.date === date);
      const names = [...new Set(hits.map(h => h.exercise + (h.role === "help" ? " (helper)" : "")))].join(", ");
      return `<li>${esc(`${fmtDay(date)}, ${hits[0].session}: ${names}`)}</li>`;
    }).join("");
    return `<div><strong>${esc(LABEL[id])}</strong> <span>${esc(`${m.days.length} day${m.days.length === 1 ? "" : "s"} this week`)}</span><ul>${lines}</ul></div>`;
  }).join("");
}
