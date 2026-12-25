// Pull A / Pull B figures. Side views face right; floor at y 92.
import { GEAR, STILL } from "./kit.js";

const stand = (x, lean = -90) => ({ H: [x, 52], t: lean, f1: [x + 3, 91.5], k1: -1, f2: [x - 4, 91.5], k2: -1 });
const sitLegs = { f1: [74, 91.5], k1: [72, 68] };
const seat = (x1, x2) => STILL.seat(x1, x2, 68);

export const PULL = {
  "pull-up": {
    view: "side",
    still: STILL.thick("M34 10H86") + STILL.path("M38 4V10M82 4V10"),
    a: { H: [60, 61], t: -90, h1: [61, 10], b1: 1, f1: [50, 90], k1: [60, 80] },
    b: { H: [60, 42], t: -90, h1: [61, 10], b1: 1, f1: [50, 71], k1: [60, 61] },
  },
  "lat-pulldown": {
    view: "side",
    still: STILL.floor() + STILL.path("M36 92V4H62") + STILL.pulley([62, 6]) + seat(44, 68) + STILL.thick("M70 60H84"),
    a: { H: [56, 64], t: -95, ...sitLegs, h1: [61, 14], b1: 1 },
    b: { H: [56, 64], t: -100, ...sitLegs, h1: [62, 40], b1: 1 },
    gearBack: [GEAR.cable([62, 6], "h1")],
    gear: [GEAR.handle("h1")],
  },
  "lat-pulldown-machine": {
    view: "side",
    still: STILL.floor() + STILL.path("M30 92V24L36 20") + seat(44, 68) + STILL.thick("M70 60H84"),
    a: { H: [56, 64], t: -95, ...sitLegs, h1: [62, 14], b1: 1 },
    b: { H: [56, 64], t: -100, ...sitLegs, h1: [61, 42], b1: 1 },
    gearBack: [GEAR.arm([34, 22], "h1")],
    gear: [GEAR.dbEnd("h1", 2.6)],
  },
  "standing-cable-lat-pulldown": {
    view: "side",
    still: STILL.floor() + STILL.tower(94) + STILL.pulley([90, 12]),
    a: { ...stand(50, -65), h1: [80, 16], b1: -1 },
    b: { ...stand(50, -65), h1: [65, 56], b1: -1 },
    gearBack: [GEAR.cable([90, 12], "h1")],
    gear: [GEAR.handle("h1")],
  },
  "low-row": {
    view: "side",
    still: STILL.floor() + STILL.tower(102, 60) + STILL.pulley([98, 74]) + STILL.thick("M30 74H58") + STILL.path("M44 76V92M84 60V82"),
    a: { H: [48, 70], t: -84, f1: [82, 72], k1: [66, 58], h1: [76, 56], b1: 1 },
    b: { H: [48, 70], t: -96, f1: [82, 72], k1: [66, 58], h1: [60, 58], b1: 1 },
    gearBack: [GEAR.cable([98, 74], "h1")],
    gear: [GEAR.dbEnd("h1", 2.6)],
  },
  "machine-row-two-arm": {
    view: "side",
    still: STILL.floor() + seat(40, 62) + STILL.backpad(62, 34, 67, 60) + STILL.path("M64 60V92"),
    a: { H: [50, 66], t: -82, f1: [76, 91.5], k1: [68, 70], h1: [82, 46], b1: [69, 45] },
    b: { H: [50, 66], t: -88, f1: [76, 91.5], k1: [68, 70], h1: [58, 48], b1: [44, 49] },
    gearBack: [GEAR.arm([90, 86], "h1")],
    gear: [GEAR.dbEnd("h1", 2.6)],
  },
  "single-arm-machine-row": {
    view: "side",
    still: STILL.floor() + seat(40, 62) + STILL.backpad(62, 34, 67, 60) + STILL.path("M64 60V92"),
    a: { H: [50, 66], t: -82, f1: [76, 91.5], k1: [68, 70], h1: [82, 46], b1: [69, 45], h2: [62, 56], b2: 1 },
    b: { H: [50, 66], t: -88, f1: [76, 91.5], k1: [68, 70], h1: [58, 48], b1: [44, 49], h2: [62, 56], b2: 1 },
    gearBack: [GEAR.arm([90, 86], "h1")],
    gear: [GEAR.dbEnd("h1", 2.6)],
  },
  "chest-supported-db-row": {
    view: "side",
    still: STILL.floor() + STILL.thick("M34 74L70 46") + STILL.path("M40 72V92M64 52V92"),
    a: { H: [42, 64], t: -38, f1: [28, 91.5], k1: [34, 78], h1: [62, 74], b1: [62, 61] },
    b: { H: [42, 64], t: -38, f1: [28, 91.5], k1: [34, 78], h1: [53, 60], b1: [49, 48] },
    gear: [GEAR.dbEnd("h1")],
  },
  "face-pull": {
    view: "side",
    still: STILL.floor() + STILL.tower(94) + STILL.pulley([90, 26]),
    a: { ...stand(52, -95), h1: [76, 28], b1: [63, 28] },
    b: { ...stand(52, -95), h1: [55, 19], b1: [40, 24] },
    gearBack: [GEAR.cable([90, 26], "h1")],
    gear: [GEAR.dbEnd("h1", 2.6)],
  },
  "back-extension": {
    view: "side",
    still: STILL.thick("M28 90L34 86") + STILL.path("M32 92L62 64M62 64V92") + STILL.thick("M56 66L66 58"),
    a: { H: [58, 58], t: 70, f1: [34, 86], k1: [46, 72], h1: [64, 70], b1: 1 },
    b: { H: [58, 58], t: -49, f1: [34, 86], k1: [46, 72], h1: [68, 48], b1: 1 },
  },
  "preacher-curl-barbell": {
    view: "side",
    still: STILL.floor() + seat(36, 58) + STILL.thick("M58 49L69 61") + STILL.path("M68 62V92"),
    a: { H: [48, 66], t: -80, f1: [72, 91.5], k1: [66, 70], h1: [72, 64], b1: [61, 53] },
    b: { H: [48, 66], t: -80, f1: [72, 91.5], k1: [66, 70], h1: [60, 40], b1: [61, 53] },
    gear: [GEAR.plate("h1", 4.5)],
  },
  "hammer-curl-db": {
    view: "side",
    still: STILL.floor(),
    a: { ...stand(56), h1: [57, 55], b1: [56, 42], h2: [55, 54], b2: 1 },
    b: { ...stand(56), h1: [65, 31], b1: [56, 42], h2: [55, 54], b2: 1 },
    gear: [GEAR.dbV("h1")],
  },
  "face-away-cable-curl": {
    view: "side",
    still: STILL.floor() + STILL.tower(16, 40) + STILL.pulley([22, 82]),
    a: { H: [57, 52], t: -88, f1: [67, 91.5], k1: -1, f2: [47, 91.5], k2: -1, h1: [45, 52], b1: [51, 40] },
    b: { H: [57, 52], t: -88, f1: [67, 91.5], k1: -1, f2: [47, 91.5], k2: -1, h1: [61, 30], b1: [51, 40] },
    gearBack: [GEAR.cable([22, 82], "h1")],
    gear: [GEAR.dbEnd("h1", 2.6)],
  },
  "seated-db-curl": {
    view: "side",
    still: STILL.floor() + STILL.bench(30, 62, 68),
    a: { H: [50, 64], t: -90, f1: [72, 91.5], k1: [70, 66], h1: [53, 69], b1: [51, 54] },
    b: { H: [50, 64], t: -90, f1: [72, 91.5], k1: [70, 66], h1: [60, 45], b1: [51, 54] },
    gear: [GEAR.dbEnd("h1")],
  },
  "reverse-curl-ez-bar": {
    view: "side",
    still: STILL.floor(),
    a: { ...stand(56), h1: [58, 55], b1: [56, 42] },
    b: { ...stand(56), h1: [66, 33], b1: [56, 42] },
    gear: [GEAR.plate("h1", 4.5)],
  },
  "db-wrist-curl": {
    view: "side",
    still: STILL.floor() + STILL.bench(26, 58, 68),
    a: { H: [46, 64], t: -50, f1: [70, 91.5], k1: [66, 66], h1: [72, 66], b1: [59, 62] },
    b: { H: [46, 64], t: -50, f1: [70, 91.5], k1: [66, 66], h1: [71, 58], b1: [59, 62] },
    gear: [GEAR.dbEnd("h1")],
  },
};
