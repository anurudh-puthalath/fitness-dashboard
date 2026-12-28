// The body map on Home: lifelike gold front and back figures (renders of the open Z-Anatomy model,
// CC BY-SA 4.0) shaded by bodyRender.js from how much of this week each muscle has had.
import { MUSCLES } from "../lib/muscles.js";
import { esc, fmtDay } from "./format.js";

const LABEL = Object.fromEntries(MUSCLES.map(m => [m.id, m.label]));

function aria(id, week) {
  const m = week[id];
  if (!m.days.length) return `${LABEL[id]}: not trained yet this week`;
  const main = m.hits.some(h => h.role === "main");
  return `${LABEL[id]}: trained ${m.days.length} day${m.days.length === 1 ? "" : "s"} this week${main ? "" : ", as a helper"}`;
}

const figure = view => `<figure data-view="${view}"><div class="bodyfig"><canvas class="body" aria-hidden="true"></canvas><canvas class="glow" aria-hidden="true"></canvas></div><figcaption>${view === "front" ? "Front" : "Back"}</figcaption></figure>`;

// Both figures for a week from weekMuscles(), plus one button per muscle for keyboards and screen
// readers (hidden until one has focus).
export function anatomyHTML(week) {
  const buttons = MUSCLES.map(m => `<li><button type="button" class="mbtn" data-m="${m.id}" aria-label="${esc(aria(m.id, week))}">${esc(m.label)}</button></li>`).join("");
  return `<div class="anatomy">${figure("front")}${figure("back")}</div><ul class="mbtns" aria-label="Muscles">${buttons}</ul>`;
}

// What a tapped region shows: for each of its muscles, the days, sessions and exercises this week.
// key is a muscle id, or several separated by spaces.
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
