// Reads Anurudh's Notes format: a header line ("Wednesday 9 Leg B 70.50kg")
// and workout lines ("Squats - 25-10, 25-10, 25-8"). Food lines and notes are ignored.

import { canonicalName } from "./exercises.js";

const WEEKDAY = /^\s*(mon|tues|wednes|thurs|fri|satur|sun)day\b/i;

export function parseHeader(line, monthHint) {
  if (!WEEKDAY.test(line)) return null;
  const rest = line.replace(WEEKDAY, "");
  const kgMatch = rest.match(/(\d+(?:\.\d+)?)\s*kg/i);
  const kg = kgMatch ? Number(kgMatch[1]) : null;
  const sessionMatch = rest.match(/\b(push|pull|legs?)\s*([ab])\b/i);
  let session = null;
  if (sessionMatch) {
    const group = sessionMatch[1].toLowerCase().startsWith("leg") ? "Legs" : sessionMatch[1][0].toUpperCase() + sessionMatch[1].slice(1).toLowerCase();
    session = `${group} ${sessionMatch[2].toUpperCase()}`;
  }
  const withoutKg = kgMatch ? rest.replace(kgMatch[0], " ") : rest;
  const dayMatch = withoutKg.match(/\(?\b(\d{1,2})\b\)?/);
  const day = dayMatch ? Number(dayMatch[1]) : null;
  const date = day && day >= 1 && day <= 31 && monthHint ? `${monthHint}-${String(day).padStart(2, "0")}` : null;
  return { date, session, kg };
}

const SET = /^(\d+(?:\.\d+)?)\s*-\s*(\d+)(?:\s*x\s*(\d+))?$/i;   // 25-10, 10-10 x 3
const SETS_OF = /^(\d+)\s*x\s*(\d+)$/i;                          // 3 x 12 (bodyweight)
const BARE = /^(\d+(?:\.\d+)?)\s*x?$/i;                          // 10, "9 x"

function splitNameAndRest(line) {
  const sep = line.match(/^(.*?\S)\s*[-:]\s+(?=\S)(.*)$/);
  if (sep && /[a-z]/i.test(sep[1])) return [sep[1], sep[2]];
  const bare = line.match(/^(.*?[a-z].*?)\s+(?=\d+(?:\.\d+)?\s*-\s*\d)(.*)$/i);
  if (bare) return [bare[1], bare[2]];
  return null;
}

function parseLine(rawLine) {
  const line = rawLine.replace(/^\s*-\s*\[[ xX]?\]\s*/, "").trim();
  if (!line || WEEKDAY.test(line)) return null;
  const parts = splitNameAndRest(line);
  if (!parts) return null;
  const [rawName, rest] = parts;
  const sets = [];
  const reps = [];
  // Pull every "w-r" pair out of the text, including inside noise like "sb5-13".
  const tokens = rest.split(",").map(t => t.trim()).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    let m = token.match(SET);
    if (m) {
      const times = m[3] ? Number(m[3]) : 1;
      for (let k = 0; k < times; k++) sets.push({ w: Number(m[1]), r: Number(m[2]) });
      continue;
    }
    m = token.match(SETS_OF);
    if (m) {
      for (let k = 0; k < Number(m[1]); k++) sets.push({ w: 0, r: Number(m[2]) });
      continue;
    }
    m = token.match(BARE);
    if (m) {
      const value = Number(m[1]);
      const next = tokens[i + 1] && tokens[i + 1].match(BARE);
      // "15,20" after earlier sets at 15 is a typo for 15-20.
      if (sets.length && next && sets[sets.length - 1].w === value) {
        sets.push({ w: value, r: Number(next[1]) });
        i++;
      } else {
        reps.push(value);
      }
      continue;
    }
    const pairs = [...token.matchAll(/(\d+(?:\.\d+)?)\s*-\s*(\d+)/g)];
    for (const p of pairs) sets.push({ w: Number(p[1]), r: Number(p[2]) });
  }
  if (!sets.length && !reps.length) return null;
  const raw = rawName.trim();
  return { raw, name: canonicalName(raw), sets, repsOnly: sets.length ? null : reps };
}

export function parseWorkout(text) {
  return String(text).split(/\r?\n/).map(parseLine).filter(Boolean);
}
