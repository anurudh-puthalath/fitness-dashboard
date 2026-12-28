// The gold figures on Home. Each view is a render of the open anatomy model (Z-Anatomy, CC BY-SA 4.0)
// plus a grey-step colour map saying which tracked muscle every pixel belongs to. The page shades the
// render pixel by pixel from this week's levels: dark bronze where untrained, gold where trained, and a
// warm glow on muscles trained 2 or more days.
import { GROUP_ORDER } from "../lib/bodyParts.js";

// Colour map: grey (index + 1) × 12, black where empty.
export function decodeIds(rgba) {
  const n = rgba.length / 4, idx = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const v = rgba[i * 4];
    idx[i] = rgba[i * 4 + 3] === 0 || v < 6 ? -1 : Math.round(v / 12) - 1;
  }
  return idx;
}

// Level per colour-map index: -1 for the plain body (face, hands, feet, bone), else the muscle's 0 to 3.
export function levelsFor(week) {
  return GROUP_ORDER.map((id, i) => (i === 0 ? -1 : week[id]?.level ?? 0));
}

// Brightness, saturation and a warm tint per level. The plain body matches untrained muscle.
const LOOK = {
  "-1": [0.36, 0.85, 1, 1, 1],
  0: [0.36, 0.85, 1, 1, 1],
  1: [0.66, 1, 1, 1, 1],
  2: [1, 1, 1, 1, 1],
  3: [1.06, 1.1, 1.04, 0.93, 0.78],
};
const CH = 5;

// Box blur of the per-pixel look over body pixels only, so muscle borders blend like the render does.
function soften(maps, idx, w, h, r) {
  const tmp = new Float32Array(maps.length), acc = new Float32Array(CH);
  const pass = (src, dst, dx, dy) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, v = idx[i];
      if (v < 0) continue;
      let same = true;
      for (let k = -r; k <= r && same; k++) {
        const xx = x + k * dx, yy = y + k * dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && idx[yy * w + xx] !== v) same = false;
      }
      if (same) { for (let c = 0; c < CH; c++) dst[i * CH + c] = src[i * CH + c]; continue; }
      acc.fill(0);
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = x + k * dx, yy = y + k * dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = yy * w + xx;
        if (idx[j] < 0) continue;
        for (let c = 0; c < CH; c++) acc[c] += src[j * CH + c];
        n++;
      }
      for (let c = 0; c < CH; c++) dst[i * CH + c] = acc[c] / n;
    }
  };
  pass(maps, tmp, 1, 0);
  pass(tmp, maps, 0, 1);
}

// Writes the shaded figure into out (RGBA). selected: colour-map indexes to brighten and outline.
export function shadeBody(px, idx, levels, w, h, out, { smooth = 1, selected = new Set() } = {}) {
  const n = w * h, maps = new Float32Array(n * CH);
  for (let i = 0; i < n; i++) {
    if (idx[i] < 0) continue;
    const look = LOOK[levels[idx[i]] ?? 0];
    for (let c = 0; c < CH; c++) maps[i * CH + c] = look[c];
  }
  if (smooth > 0) soften(maps, idx, w, h, smooth);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    out[o + 3] = px[o + 3];
    if (idx[i] < 0) { out[o] = px[o]; out[o + 1] = px[o + 1]; out[o + 2] = px[o + 2]; continue; }
    const m = i * CH, k = maps[m], s = maps[m + 1];
    const r = px[o], g = px[o + 1], b = px[o + 2], lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    out[o] = (lum + (r - lum) * s) * k * maps[m + 2];
    out[o + 1] = (lum + (g - lum) * s) * k * maps[m + 3];
    out[o + 2] = (lum + (b - lum) * s) * k * maps[m + 4];
  }
  if (selected.size) markSelected(out, idx, w, h, selected);
  return out;
}

// Brightens the selected muscles in an already shaded figure and outlines them in white, 3 px wide.
export function markSelected(out, idx, w, h, selected) {
  const n = w * h, sel = i => i >= 0 && i < n && selected.has(idx[i]);
  for (let i = 0; i < n; i++) {
    if (!selected.has(idx[i])) continue;
    const o = i * 4, x = i % w;
    const edge = [1, 2, 3].some(d => x - d < 0 || !sel(i - d) || x + d >= w || !sel(i + d) || !sel(i - d * w) || !sel(i + d * w));
    if (edge) { out[o] = out[o + 1] = out[o + 2] = 255; out[o + 3] = Math.max(out[o + 3], 220); }
    else { out[o] *= 1.15; out[o + 1] *= 1.15; out[o + 2] *= 1.15; }
  }
  return out;
}

// The glow drawn (blurred, screen-blended) over the figure: soft on 1 day, strong and warm on 2 or more.
export function glowLayer(idx, levels, w, h) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const lv = idx[i] < 0 ? -1 : levels[idx[i]];
    const c = lv === 3 ? [255, 122, 46, 165] : lv === 2 ? [255, 198, 98, 60] : null;
    if (c) out.set(c, i * 4);
  }
  return out;
}

// The tracked muscle at a tapped pixel, or the nearest within radius when the tap lands just off one.
export function pickMuscle(idx, w, h, x, y, radius = 6) {
  x = Math.round(x); y = Math.round(y);
  let best = null, bestD = Infinity;
  for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
    const xx = x + dx, yy = y + dy, d = dx * dx + dy * dy;
    if (xx < 0 || yy < 0 || xx >= w || yy >= h || d > radius * radius || d >= bestD) continue;
    const v = idx[yy * w + xx];
    if (v > 0) { best = v; bestD = d; }
  }
  return best == null ? null : GROUP_ORDER[best];
}

// Browser side: load each view's render and colour map once, then paint both canvases per figure.
const ASSETS = { front: ["img/body/front.webp", "img/body/front-ids.png"], back: ["img/body/back.webp", "img/body/back-ids.png"] };
const loading = new Map(), loaded = new Map();
const image = src => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = src; });
function pixels(im) {
  const c = document.createElement("canvas");
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(im, 0, 0);
  return x.getImageData(0, 0, c.width, c.height).data;
}
function figureData(view) {
  if (!loading.has(view)) loading.set(view, Promise.all(ASSETS[view].map(image)).then(([b, m]) => {
    const d = { w: b.naturalWidth, h: b.naturalHeight, px: pixels(b), idx: decodeIds(pixels(m)) };
    loaded.set(view, d);
    return d;
  }));
  return loading.get(view);
}

// The muscle under a tap on a figure, from where it landed as fractions of the canvas.
export function muscleAt(view, fx, fy) {
  const d = loaded.get(view);
  return d ? pickMuscle(d.idx, d.w, d.h, fx * d.w, fy * d.h, Math.round(d.w / 45)) : null;
}

const shadedCache = new Map();   // view → { key, data }: the figure shaded for one week, before any selection
export async function paintFigures(root, week, selectedIds = []) {
  const levels = levelsFor(week), key = levels.join(","), selected = new Set(selectedIds.map(id => GROUP_ORDER.indexOf(id)).filter(i => i > 0));
  await Promise.all([...root.querySelectorAll(".anatomy [data-view]")].map(async fig => {
    let d;
    try { d = await figureData(fig.dataset.view); } catch { fig.classList.add("failed"); return; }
    const [body, glow] = fig.querySelectorAll("canvas");
    for (const c of [body, glow]) if (c.width !== d.w) { c.width = d.w; c.height = d.h; }
    const view = fig.dataset.view, fresh = shadedCache.get(view)?.key !== key;
    if (fresh) shadedCache.set(view, { key, data: shadeBody(d.px, d.idx, levels, d.w, d.h, new Uint8ClampedArray(d.w * d.h * 4)) });
    const shaded = new ImageData(d.w, d.h);
    shaded.data.set(shadedCache.get(view).data);
    if (selected.size) markSelected(shaded.data, d.idx, d.w, d.h, selected);
    body.getContext("2d").putImageData(shaded, 0, 0);
    if (fresh || !fig.classList.contains("ready")) glow.getContext("2d").putImageData(new ImageData(glowLayer(d.idx, levels, d.w, d.h), d.w, d.h), 0, 0);
    fig.classList.add("ready");
  }));
}
