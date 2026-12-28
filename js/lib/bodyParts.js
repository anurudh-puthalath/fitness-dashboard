// Which tracked muscle each part of the open anatomy model (Z-Anatomy, CC BY-SA 4.0) belongs to.
// The renders on Home are drawn from that model; tools/body-groups.mjs hands this mapping to the
// render script, which paints each part's group into a colour map the page reads back.
import { MUSCLES } from "./muscles.js";

// Slot 0 is the plain body (face, hands, feet, neck, bone); the rest follow MUSCLES.
export const GROUP_ORDER = ["other", ...MUSCLES.map(m => m.id)];

// Sheets of fascia, bursae and the like wrap the muscles and would hide them.
const DROP = [/fascia(?!e latae)/, /bursa/, /retinacul/, /sheath/, /septum/, /platysma/, /palmar aponeurosis/,
  /plantar aponeurosis/, /transversalis/, /cross section/];

// First match wins; anything unmatched is plain body.
const RULES = [
  ["chest", /pectoralis/],
  ["front-delts", /clavicular part of deltoid/],
  ["side-delts", /acromial part of deltoid/],
  ["rear-delts", /spinal part of deltoid/],
  ["biceps", /biceps brachii|^brachialis|coracobrachialis/],
  ["triceps", /triceps brachii|anconeus/],
  ["forearms", /brachioradialis|carpi|palmaris longus|pronator|supinator|flexor digitorum (superficialis|profundus)|flexor pollicis longus|extensor pollicis (longus|brevis)|abductor pollicis longus|extensor indicis|extensor digiti minimi|^extensor digitorum$/],
  ["abs", /rectus abdominis|pyramidalis|transversus abdominis|linea alba/],
  ["obliques", /abdominal oblique|serratus anterior/],
  ["quads", /rectus femoris|vastus|articularis genus|sartorius/],
  ["adductors", /adductor (longus|brevis|magnus|minimus)|gracilis|pectineus/],
  ["traps", /trapezius|levator scapulae/],
  ["upper-back", /rhomboid|infraspinatus|supraspinatus|teres (major|minor)|serratus posterior superior/],
  ["lats", /latissimus/],
  ["lower-back", /iliocostalis|longissimus thoracis|spinalis thoracis|semispinalis thoracis|multifidus|quadratus lumborum|serratus posterior inferior/],
  ["glutes", /gluteus|tensor fasciae latae|piriformis|gemellus|obturator|quadratus femoris/],
  ["hamstrings", /biceps femoris|semitendinosus|semimembranosus/],
  ["calves", /gastrocnemius|soleus|^plantaris/],
];

// A model part's name (with or without its .l/.r side) → a muscle id, "other", or null to leave it out.
export function partGroup(name) {
  const n = String(name).toLowerCase().replace(/\.[lr]$/, "").replace(/^\((.*)\)$/, "$1").replace(/ muscle$/, "").trim();
  if (DROP.some(re => re.test(n))) return null;
  const hit = RULES.find(([, re]) => re.test(n));
  return hit ? hit[0] : "other";
}
