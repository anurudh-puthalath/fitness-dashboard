import test from "node:test";
import assert from "node:assert/strict";
import { partGroup, GROUP_ORDER } from "../js/lib/bodyParts.js";
import { MUSCLES } from "../js/lib/muscles.js";

test("every muscle id has a slot in the render's colour order, after the plain body", () => {
  assert.equal(GROUP_ORDER[0], "other");
  assert.deepEqual(GROUP_ORDER.slice(1).sort(), MUSCLES.map(m => m.id).sort());
});

test("anatomy model parts land on the muscle the dashboard tracks", () => {
  const cases = {
    "Clavicular part of deltoid muscle.l": "front-delts", "Acromial part of deltoid muscle.r": "side-delts",
    "Scapular spinal part of deltoid muscle.l": "rear-delts", "Sternocostal head of pectoralis major muscle.r": "chest",
    "(Abdominal part of pectoralis major muscle).l": "chest", "Long head of biceps brachii.l": "biceps",
    "Brachialis muscle.r": "biceps", "Lateral head of triceps brachii.l": "triceps", "Brachioradialis muscle.l": "forearms",
    "Extensor digitorum.r": "forearms", "Extensor carpi radialis longus.l": "forearms",
    "Rectus abdominis muscle.l": "abs", "External abdominal oblique muscle.r": "obliques", "Serratus anterior muscle.l": "obliques",
    "Vastus lateralis muscle.l": "quads", "Rectus femoris muscle.r": "quads", "Sartorius muscle.l": "quads",
    "Adductor longus.r": "adductors", "Gracilis muscle.l": "adductors", "Descending part of trapezius muscle.l": "traps",
    "Rhomboid major muscle.r": "upper-back", "Infraspinatus muscle.l": "upper-back", "Teres major muscle.l": "upper-back",
    "Latissimus dorsi muscle.r": "lats", "Iliocostalis lumborum muscle.l": "lower-back", "Longissimus thoracis muscle.r": "lower-back",
    "Gluteus maximus muscle.l": "glutes", "Tensor fasciae latae.r": "glutes", "Long head of biceps femoris.l": "hamstrings",
    "Semitendinosus muscle.r": "hamstrings", "Linea alba": "abs", "Medial head of gastrocnemius.l": "calves", "Soleus muscle.r": "calves",
  };
  for (const [name, id] of Object.entries(cases)) assert.equal(partGroup(name), id, name);
});

test("look-alike names in the feet and hands stay plain body", () => {
  for (const name of ["Extensor digitorum longus.l", "Extensor digitorum brevis.r", "Flexor digitorum brevis.l",
    "Abductor pollicis brevis.r", "Tibialis anterior muscle.l", "Sternocleidomastoid muscle.r", "Plantar interossei.l", "Epicranial aponeurosis"])
    assert.equal(partGroup(name), "other", name);
});

test("coverings that would hide the muscles are left out of the render", () => {
  for (const name of ["Fascia lata.l", "Investing abdominal fascia.r", "Posterior layer of thoracolumbar fascia.l", "Deltoid fascia.r",
    "Subdeltoid bursa.l", "Superior extensor retinaculum of ankle.r", "Tendon sheath of tibialis anterior.l",
    "Lateral intermuscular septum of arm.r", "Platysma.l", "Cross Section X.001", "Palmar aponeurosis.l", "Transversalis fascia"])
    assert.equal(partGroup(name), null, name);
});
