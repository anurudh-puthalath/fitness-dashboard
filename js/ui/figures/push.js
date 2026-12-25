// Push A / Push B figures. Coordinates in a 120 × 100 box, floor at y 92.
import { GEAR, STILL } from "./kit.js";

const legsLying = { f1: [92, 91], k1: [90, 70] };
const standing = (x, lean = -90) => ({ H: [x, 52], t: lean, f1: [x + 3, 91.5], k1: -1, f2: [x - 4, 91.5], k2: -1 });

export const PUSH = {
  "flat-bench-press-big-bar": {
    view: "side",
    still: STILL.floor() + STILL.rack(36) + STILL.bench(26, 84, 66),
    a: { H: [72, 62], t: 180, ...legsLying, h1: [47, 36], b1: -1 },
    b: { H: [72, 62], t: 180, ...legsLying, h1: [50, 55], b1: -1 },
    gear: [GEAR.plate("h1")],
  },
  "incline-bar-press": {
    view: "side",
    still: STILL.floor() + STILL.rack(34) + STILL.incline([40, 38], [62, 66], [80, 66]),
    a: { H: [64, 62], t: -128, f1: [88, 91], k1: -1, h1: [52, 16], b1: -1 },
    b: { H: [64, 62], t: -128, f1: [88, 91], k1: -1, h1: [56, 38], b1: -1 },
    gear: [GEAR.plate("h1")],
  },
  "incline-db-press": {
    view: "side",
    still: STILL.floor() + STILL.incline([40, 38], [62, 66], [80, 66]),
    a: { H: [64, 62], t: -128, f1: [88, 91], k1: -1, h1: [52, 16], b1: -1 },
    b: { H: [64, 62], t: -128, f1: [88, 91], k1: -1, h1: [58, 40], b1: -1 },
    gear: [GEAR.db("h1")],
  },
  "pec-deck": {
    view: "front",
    still: STILL.floor() + STILL.backpad(48, 26, 72, 64) + STILL.seat(44, 76, 66) + STILL.path("M30 92V12H90V92"),
    a: { H: [60, 64], t: -90, w: 8, hw: 4, h1: [84, 26], b1: [83, 40], h2: [36, 26], b2: [37, 40], f1: [70, 91], k1: [70, 70], f2: [50, 91], k2: [50, 70] },
    b: { H: [60, 64], t: -90, w: 8, hw: 4, h1: [63, 28], b1: [64, 42], h2: [57, 28], b2: [56, 42], f1: [70, 91], k1: [70, 70], f2: [50, 91], k2: [50, 70] },
    gear: [GEAR.pad("e1", "h1"), GEAR.pad("e2", "h2"), GEAR.arm([82, 12], "h1"), GEAR.arm([38, 12], "h2")],
  },
  "decline-cable-press": {
    view: "side",
    still: STILL.floor() + STILL.tower(20) + STILL.pulley([24, 16]),
    a: { H: [56, 56], t: -75, f1: [72, 91], k1: -1, f2: [42, 91], k2: -1, h1: [66, 40], b1: 1 },
    b: { H: [56, 56], t: -75, f1: [72, 91], k1: -1, f2: [42, 91], k2: -1, h1: [82, 54], b1: 1 },
    gearBack: [GEAR.cable([24, 16], "h1")],
    gear: [GEAR.dbEnd("h1", 2.4)],
  },
  "db-shoulder-press": {
    view: "front",
    still: STILL.floor() + STILL.backpad(48, 24, 72, 64) + STILL.seat(44, 76, 66),
    a: { H: [60, 66], t: -90, w: 8, hw: 4, h1: [80, 32], b1: [80, 46], h2: [40, 32], b2: [40, 46], f1: [70, 91], k1: [70, 72], f2: [50, 91], k2: [50, 72] },
    b: { H: [60, 66], t: -90, w: 8, hw: 4, h1: [71, 14], b1: [71, 28], h2: [49, 14], b2: [49, 28], f1: [70, 91], k1: [70, 72], f2: [50, 91], k2: [50, 72] },
    gear: [GEAR.db("h1"), GEAR.db("h2")],
  },
  "db-lateral-raise": {
    view: "front",
    still: STILL.floor(),
    a: { H: [60, 56], t: -90, w: 8, hw: 4, h1: [72, 57], b1: [71, 44], h2: [48, 57], b2: [49, 44], f1: [66, 91], k1: [65, 74], f2: [54, 91], k2: [55, 74] },
    b: { H: [60, 56], t: -90, w: 8, hw: 4, h1: [94, 34], b1: [81, 33], h2: [26, 34], b2: [39, 33], f1: [66, 91], k1: [65, 74], f2: [54, 91], k2: [55, 74] },
    gear: [GEAR.dbEnd("h1"), GEAR.dbEnd("h2")],
  },
  "cable-lateral-raise": {
    view: "front",
    still: STILL.floor() + STILL.tower(16, 40) + STILL.pulley([22, 86]),
    a: { H: [62, 56], t: -90, w: 8, hw: 4, h1: [58, 60], b1: [70, 46], h2: [48, 57], b2: [51, 44], f1: [68, 91], k1: [67, 74], f2: [56, 91], k2: [57, 74] },
    b: { H: [62, 56], t: -90, w: 8, hw: 4, h1: [96, 34], b1: [83, 33], h2: [48, 57], b2: [51, 44], f1: [68, 91], k1: [67, 74], f2: [56, 91], k2: [57, 74] },
    gearBack: [GEAR.cable([22, 86], "h1")],
    gear: [GEAR.dbEnd("h1", 2.4)],
  },
  "rear-delt-db-fly": {
    // Front view, bent over: back flat, head down between the shoulders.
    view: "front",
    still: STILL.floor(),
    a: { H: [60, 50], t: -90, tl: 2, hl: 1, w: 9, hw: 5, h1: [70, 74], b1: [71, 61], h2: [50, 74], b2: [49, 61], f1: [67, 91.5], k1: [68, 71], f2: [53, 91.5], k2: [52, 71] },
    b: { H: [60, 50], t: -90, tl: 2, hl: 1, w: 9, hw: 5, h1: [95, 50], b1: [82, 46], h2: [25, 50], b2: [38, 46], f1: [67, 91.5], k1: [68, 71], f2: [53, 91.5], k2: [52, 71] },
    gear: [GEAR.dbEnd("h1"), GEAR.dbEnd("h2")],
  },
  "dips": {
    view: "side",
    still: STILL.floor() + STILL.thick("M42 47H84") + STILL.path("M48 49V92M78 49V92"),
    a: { H: [58, 42], t: -82, h1: [63, 46], b1: 1, f1: [45, 72], k1: [57, 62] },
    b: { H: [56, 56], t: -72, h1: [63, 46], b1: 1, f1: [43, 86], k1: [55, 76] },
  },
  "overhead-db-triceps-extension": {
    view: "side",
    still: STILL.floor(),
    a: { ...standing(58), h1: [50, 29], b1: [57, 18], h2: [60, 76], b2: 1 },
    b: { ...standing(58), h1: [56, 4], b1: [57, 18], h2: [60, 76], b2: 1 },
    gear: [GEAR.dbV("h1")],
  },
  "cable-pushdown": {
    view: "side",
    still: STILL.floor() + STILL.tower(92) + STILL.pulley([88, 12]),
    a: { ...standing(56, -85), h1: [73, 38], b1: [60, 46] },
    b: { ...standing(56, -85), h1: [65, 59], b1: [60, 46] },
    gearBack: [GEAR.cable([88, 12], "h1")],
    gear: [GEAR.handle("h1")],
  },
  "single-arm-cable-pushdown": {
    view: "side",
    still: STILL.floor() + STILL.tower(92) + STILL.pulley([88, 12]),
    a: { ...standing(56, -85), h1: [73, 38], b1: [60, 46], h2: [54, 58], b2: [56, 46] },
    b: { ...standing(56, -85), h1: [65, 59], b1: [60, 46], h2: [54, 58], b2: [56, 46] },
    gearBack: [GEAR.cable([88, 12], "h1")],
    gear: [GEAR.dbEnd("h1", 2.4)],
  },
  "skull-crusher-ez-bar": {
    view: "side",
    still: STILL.floor() + STILL.bench(26, 84, 66),
    a: { H: [72, 62], t: 180, ...legsLying, h1: [43, 35], b1: [45, 48] },
    b: { H: [72, 62], t: 180, ...legsLying, h1: [34, 54], b1: [45, 48] },
    gear: [GEAR.plate("h1", 4.5)],
  },
};
