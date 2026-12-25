// Figure registry and the #figures gallery.
import { build } from "./kit.js";
import { PUSH } from "./push.js";
import { PULL } from "./pull.js";
import { LEGS } from "./legs.js";
import { CATALOGUE, lookup } from "../../lib/exercises.js";
import { esc } from "../format.js";
import { ICONS } from "../icons.js";

const SPECS = { ...PUSH, ...PULL, ...LEGS };
const VIEWBOX = "0 0 120 100";

export const FIGURES = Object.fromEntries(Object.entries(SPECS).map(([id, spec]) => [id, { viewBox: VIEWBOX, svg: build(spec), css: "" }]));

const idFor = nameOrId => (SPECS[nameOrId] ? nameOrId : (lookup(nameOrId) || {}).figure || null);

// Markup for one figure, or null when the exercise has no drawing. still: the start pose only.
export function figureSVG(nameOrId, { still = false } = {}) {
  const id = idFor(nameOrId);
  if (!id || !SPECS[id]) return null;
  const inner = still ? build(SPECS[id], { still: true }) : FIGURES[id].svg;
  return `<svg class="figure" viewBox="${VIEWBOX}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function renderFigure(nameOrId) {
  return figureSVG(nameOrId, { still: reduced() });
}

export function renderGallery(el) {
  const plan = CATALOGUE.filter(e => e.session.length);
  const cards = plan.map(e => {
    const svg = renderFigure(e.figure);
    return `<figure class="card figcard">${svg || `<div class="figmissing sub">Drawing to come</div>`}<figcaption><strong>${esc(e.name)}</strong><span class="sub">${esc(e.session.join(" · "))}</span></figcaption></figure>`;
  });
  const drawn = plan.filter(e => SPECS[e.figure]).length;
  el.innerHTML = `<a class="iconbtn backlink" href="#training">${ICONS.back}<span>Training</span></a><div class="section first"><h2>Exercise figures</h2><p class="sub">${drawn} of ${plan.length} plan exercises drawn. Each one loops the movement from start to end.</p></div><div class="figgrid">${cards.join("")}</div>`;
}
