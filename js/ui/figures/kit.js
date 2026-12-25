// Drawing kit for the exercise figures: a stick body posed by joints, and equipment.
// A figure is two poses (start, end). The page loops start → end → start in 2 s by
// morphing every path between frames sampled along an ease-in-out curve.

const R = n => Math.round(n * 10) / 10;
const rad = d => (d * Math.PI) / 180;
const dir = d => [Math.cos(rad(d)), Math.sin(rad(d))];
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const lerp = (a, b, u) => a + (b - a) * u;
export const pt = p => `${R(p[0])} ${R(p[1])}`;

export const LEN = { torso: 24, head: 8, headR: 5, upper: 14, fore: 13, thigh: 20, shin: 20 };

// Two-bone reach: from root towards target with bend +1/-1; or an explicit middle joint.
function limb(root, target, l1, l2, bend) {
  if (Array.isArray(bend)) return [bend, target];
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, Math.hypot(dx, dy)));
  const th = Math.atan2(dy, dx);
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const mid = [root[0] + l1 * Math.cos(th + (bend || 1) * a), root[1] + l1 * Math.sin(th + (bend || 1) * a)];
  return [mid, [root[0] + d * Math.cos(th), root[1] + d * Math.sin(th)]];
}

// Pose spec: H hip centre, t spine angle (deg, 0 = right, -90 = up), tl spine length,
// w half shoulder width and hw half hip width (front views), h1/h2 hands, b1/b2 elbow bend
// (+1/-1 or an [x,y] elbow), f1/f2 feet, k1/k2 knee bend (+1/-1 or [x,y]), ht head tilt (deg), hl neck-to-head length.
export function solve(s) {
  const t = s.t ?? -90;
  const N = add(s.H, dir(t), s.tl ?? LEN.torso);
  const head = add(N, dir(t + (s.ht || 0)), s.hl ?? LEN.head);
  const perp = dir(t + 90);
  const S1 = add(N, perp, -(s.w || 0)), S2 = add(N, perp, s.w || 0);
  const H1 = add(s.H, perp, -(s.hw || 0)), H2 = add(s.H, perp, s.hw || 0);
  const [e1, h1] = limb(S1, s.h1, LEN.upper, LEN.fore, s.b1);
  const [k1, f1] = limb(H1, s.f1, LEN.thigh, LEN.shin, s.k1);
  const arm2 = s.h2 ? limb(S2, s.h2, LEN.upper, LEN.fore, s.b2) : null;
  const leg2 = s.f2 ? limb(H2, s.f2, LEN.thigh, LEN.shin, s.k2) : null;
  return { H: s.H, N, head, S1, S2, H1, H2, e1, h1, k1, f1, e2: arm2 && arm2[0], h2: arm2 && arm2[1], k2: leg2 && leg2[0], f2: leg2 && leg2[1] };
}

function mix(a, b, u) {
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? b[k], y = b[k] ?? a[k];
    out[k] = Array.isArray(x) ? [lerp(x[0], y[0], u), lerp(x[1], y[1], u)] : typeof x === "number" ? lerp(x, y, u) : x;
  }
  return out;
}

export const circle = (c, r) => `M${R(c[0] - r)} ${R(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
export const line = (...ps) => `M${ps.map(pt).join("L")}`;

// Moving equipment, each a function of the solved pose returning one path.
export const GEAR = {
  plate: (hand, r = 7, dx = 0, dy = 0) => p => { const c = [p[hand][0] + dx, p[hand][1] + dy]; return `${circle(c, r)}${circle(c, 1.6)}`; },
  dbEnd: (hand, r = 3.6) => p => circle(p[hand], r),
  db: hand => p => { const [x, y] = p[hand]; return `${circle([x - 5, y], 2.6)}${circle([x + 5, y], 2.6)}M${R(x - 2.4)} ${R(y)}L${R(x + 2.4)} ${R(y)}`; },
  dbV: hand => p => { const [x, y] = p[hand]; return `${circle([x, y - 5], 2.6)}${circle([x, y + 5], 2.6)}M${R(x)} ${R(y - 2.4)}L${R(x)} ${R(y + 2.4)}`; },
  cable: (from, hand) => p => line(from, p[hand]),
  handle: hand => p => { const [x, y] = p[hand]; return `M${R(x - 4.5)} ${R(y)}L${R(x + 4.5)} ${R(y)}`; },
  pad: (a, b) => p => line(p[a], p[b]),
  arm: (pivot, hand) => p => line(pivot, p[hand]),
};

// Mark a moving part as part of the body (drawn in the body's colour), e.g. a foot.
export const asBody = fn => Object.assign(fn, { cls: "fg-body" });

// Still equipment drawn behind the body.
export const STILL = {
  floor: (y = 92) => `<path class="fg-floor" d="M6 ${y}H114"/>`,
  bench: (x1, x2, y) => `<path class="fg-gear thick" d="M${x1} ${y}H${x2}"/><path class="fg-gear" d="M${x1 + 6} ${y + 2}V92M${x2 - 6} ${y + 2}V92"/>`,
  incline: (top, seat, end) => `<path class="fg-gear thick" d="${line(top, seat, end)}"/><path class="fg-gear" d="M${seat[0]} ${seat[1] + 2}V92M${end[0] - 4} ${end[1] + 2}V92"/>`,
  tower: (x, top = 10) => `<path class="fg-gear" d="M${x - 4} 92V${top}H${x + 4}V92"/>`,
  pulley: c => `<path class="fg-gear" d="${circle(c, 2.4)}"/>`,
  rack: x => `<path class="fg-gear" d="M${x} 92V22M${x} 32h5"/>`,
  seat: (x1, x2, y) => `<path class="fg-gear thick" d="M${x1} ${y}H${x2}"/><path class="fg-gear" d="M${(x1 + x2) / 2} ${y + 2}V92M${(x1 + x2) / 2 - 10} 92H${(x1 + x2) / 2 + 10}"/>`,
  backpad: (x1, y1, x2, y2) => `<rect class="fg-pad" x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="4"/>`,
  path: d => `<path class="fg-gear" d="${d}"/>`,
  thick: d => `<path class="fg-gear thick" d="${d}"/>`,
};

const FRAMES = 9;
const ease = u => (1 - Math.cos(Math.PI * u)) / 2;

function bodyPaths(p, front) {
  const torso = front ? `${line(p.H1, p.H2)}${line(p.S1, p.S2)}${line(p.H, p.N)}` : line(p.H, p.N);
  return {
    far: [p.h2 ? line(p.S2, p.e2, p.h2) : null, p.f2 ? line(p.H2, p.k2, p.f2) : null],
    near: [torso, circle(p.head, LEN.headR), line(p.H1, p.k1, p.f1), line(p.S1, p.e1, p.h1)],
  };
}

function animated(cls, values, still) {
  const first = values[0];
  if (still || values.every(v => v === first)) return `<path class="${cls}" d="${first}"/>`;
  return `<path class="${cls}" d="${first}"><animate attributeName="d" dur="2s" repeatCount="indefinite" values="${values.join(";")}"/></path>`;
}

// spec: { label, view: "side"|"front", still: markup, a: pose, b: pose, gear: [fn], gearFront: [fn] }
export function build(spec, { still = false } = {}) {
  const front = spec.view === "front";
  const us = [];
  for (let i = 0; i < FRAMES; i++) us.push(ease(i / (FRAMES - 1)));
  const loop = [...us, ...us.slice(0, -1).reverse()];
  const frames = loop.map(u => solve(mix(spec.a, spec.b, u)));
  const series = f => frames.map(f);
  const parts = frames.map(p => bodyPaths(p, front));
  const out = [spec.still || ""];
  const farOp = front ? "fg-body" : "fg-body far";
  parts[0].far.forEach((d, i) => { if (d) out.push(animated(farOp, parts.map(x => x.far[i]), still)); });
  (spec.gearBack || []).forEach(g => out.push(animated(g.cls || "fg-move", series(g), still)));
  parts[0].near.forEach((_, i) => out.push(animated(i === 1 ? "fg-body head" : "fg-body", parts.map(x => x.near[i]), still)));
  (spec.gear || []).forEach(g => out.push(animated(g.cls || "fg-move", series(g), still)));
  return out.join("");
}
