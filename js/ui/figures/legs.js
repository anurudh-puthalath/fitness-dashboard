// Legs A / Legs B figures (legs and abs). Side views face right; floor at y 92.
import { GEAR, STILL, asBody } from "./kit.js";

export const LEGS = {
  "back-squat": {
    view: "side",
    still: STILL.floor(),
    a: { H: [56, 52], t: -85, f1: [60, 91.5], k1: -1, f2: [55, 91.5], k2: -1, h1: [54, 27], b1: [47, 36] },
    b: { H: [44, 70], t: -52, f1: [60, 91.5], k1: -1, f2: [55, 91.5], k2: -1, h1: [55, 50], b1: [48, 59] },
    gear: [GEAR.plate("N", 7, -6, 3)],
  },
  "db-romanian-deadlift": {
    view: "side",
    still: STILL.floor(),
    a: { H: [54, 52], t: -90, f1: [57, 91.5], k1: -1, f2: [52, 91.5], k2: -1, h1: [57, 55], b1: -1 },
    b: { H: [46, 51], t: -18, f1: [57, 91.5], k1: -1, f2: [52, 91.5], k2: -1, h1: [70, 70], b1: -1 },
    gear: [GEAR.dbEnd("h1")],
  },
  "bulgarian-split-squat-db": {
    view: "side",
    still: STILL.floor() + STILL.bench(14, 40, 66),
    a: { H: [52, 50], t: -86, f1: [70, 91.5], k1: -1, f2: [34, 63], k2: -1, h1: [54, 52], b1: 1 },
    b: { H: [50, 66], t: -80, f1: [70, 91.5], k1: -1, f2: [34, 63], k2: -1, h1: [55, 68], b1: 1 },
    gear: [GEAR.dbEnd("h1")],
  },
  "single-leg-curl-machine": {
    // Standing single-leg curl machine: pad behind the ankle on a lever that pivots at the knee.
    view: "side",
    still: STILL.floor() + STILL.path("M86 92V30M74 92H96M86 44H80M86 68H63") + STILL.thick("M61 61V74"),
    a: { H: [54, 52], t: -78, h1: [80, 44], b1: 1, f1: [57, 90], k1: [56, 71], f2: [50, 91.5], k2: -1 },
    b: { H: [54, 52], t: -78, h1: [80, 44], b1: 1, f1: [38, 62], k1: [55, 72], f2: [50, 91.5], k2: -1 },
    gearBack: [GEAR.arm([62, 72], "f1")],
    gear: [GEAR.dbEnd("f1", 3)],
  },
  "leg-extension": {
    view: "side",
    still: STILL.floor() + STILL.thick("M36 68H70M36 68L31 38") + STILL.path("M54 70V92M46 92H62"),
    a: { H: [46, 64], t: -98, f1: [70, 87], k1: [68, 66], h1: [52, 69], b1: 1 },
    b: { H: [46, 64], t: -98, f1: [89, 62], k1: [68, 66], h1: [52, 69], b1: 1 },
    gear: [GEAR.dbEnd("f1", 3.2)],
  },
  "standing-calf-raise": {
    view: "side",
    still: STILL.floor(),
    a: { H: [56, 50], t: -88, f1: [58, 89], k1: -1, h1: [55, 25], b1: [48, 34] },
    b: { H: [56, 45], t: -88, f1: [58, 84], k1: -1, h1: [55, 20], b1: [48, 29] },
    gear: [asBody(GEAR.cable([67, 91.5], "f1")), GEAR.plate("N", 7, -6, 3)],
  },
  "cable-crunch": {
    view: "side",
    still: STILL.floor() + STILL.tower(102) + STILL.pulley([96, 10]),
    a: { H: [58, 70], t: -78, f1: [38, 91], k1: [60, 90], h1: [66, 40], b1: -1 },
    b: { H: [54, 70], t: 8, f1: [38, 91], k1: [60, 90], h1: [84, 70], b1: -1 },
    gearBack: [GEAR.cable([96, 10], "h1")],
    gear: [GEAR.dbEnd("h1", 2.4)],
  },
  "vertical-knee-raise": {
    view: "side",
    still: STILL.floor() + STILL.path("M38 92V12M38 60H44M38 92H60") + STILL.thick("M40 32H64") + STILL.backpad(39, 14, 43, 58),
    a: { H: [48, 42], t: -90, h1: [62, 30], b1: [49, 31], f1: [50, 82], k1: [49, 62] },
    b: { H: [48, 42], t: -92, h1: [62, 30], b1: [49, 31], f1: [68, 62], k1: [67, 44] },
  },
  "incline-leg-raise": {
    view: "side",
    still: STILL.thick("M22 44L98 80") + STILL.path("M30 48V92M90 76V92M22 92H98"),
    a: { H: [62, 58], t: -155, h1: [24, 38], b1: -1, f1: [100, 74], k1: [81, 66] },
    b: { H: [62, 58], t: -155, h1: [24, 38], b1: -1, f1: [70, 20], k1: [68, 39] },
  },
};
