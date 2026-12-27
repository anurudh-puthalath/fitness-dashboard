// Greeting for the time of day (IST), the date and the week of the cut.
import { todayIST, hourIST, timeOfDay, cutWeek, parseDate, weekday } from "../lib/dates.js";
import { esc } from "./format.js";

const GREETING = { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Good evening" };
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function longDate(key) {
  const { d, m } = parseDate(key);
  return `${DAYS[weekday(key)]} ${d} ${MONTHS[m - 1]}`;
}

// The full-bleed sky behind Home: the sun rises, turns and sets with the day, or a moon and
// stars at night, over three layers of hills. Decoration only. Drawn on a 1440 × 420 canvas that
// covers the hero from its right edge, so the sun stays in view on a phone.
const SUN_AT = { morning: [1190, 250], afternoon: [1180, 110], evening: [1210, 300] };
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6, r1 = 52, r2 = 72;
  return `M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`;
}).join("");
// Fixed star positions, so the sky doesn't reshuffle on every visit.
const STARS = [[1010, 60, 1.6], [1080, 140, 1.2], [1260, 70, 1.8], [1330, 160, 1.3], [1400, 40, 1.5], [940, 180, 1.1], [1150, 30, 1.4],
  [860, 90, 1.2], [780, 40, 1.5], [700, 150, 1.1], [620, 70, 1.4], [520, 120, 1.2], [430, 50, 1.6], [330, 140, 1.1], [240, 80, 1.4], [120, 50, 1.2]];
const CLOUD = `<ellipse cx="0" cy="0" rx="62" ry="20"/><ellipse cx="34" cy="-14" rx="40" ry="24"/><ellipse cx="-30" cy="-6" rx="30" ry="16"/>`;

function scene(tod) {
  const sky = tod === "night"
    ? `<g class="stars">${STARS.map(([x, y, r], i) => `<circle class="star s${i % 3}" cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>
<g class="moon" transform="translate(1180 120)"><circle class="moon-glow" r="90"/><circle r="38"/><circle class="moon-cut" cx="16" cy="-12" r="34"/></g>`
    : `<g class="sun" transform="translate(${SUN_AT[tod][0]} ${SUN_AT[tod][1]})"><circle class="sun-glow" r="150"/><g class="rays"><path d="${RAYS}"/></g><circle class="sun-disc" r="40"/></g>
<g class="clouds"><g class="cloud c1" transform="translate(860 ${tod === "morning" ? 120 : 150})">${CLOUD}</g><g class="cloud c2" transform="translate(1320 ${tod === "evening" ? 200 : 230})">${CLOUD}</g><g class="cloud c3" transform="translate(420 100)">${CLOUD}</g></g>`;
  return `<div class="hero-scene" aria-hidden="true"><svg viewBox="0 0 1440 420" preserveAspectRatio="xMaxYMax slice" focusable="false">${sky}
<path class="hill3" d="M0 300 C180 250 340 262 520 284 C700 306 860 250 1040 262 C1200 272 1320 240 1440 250 L1440 420 L0 420 Z"/>
<path class="hill2" d="M0 340 C200 300 380 318 560 334 C760 352 920 306 1100 318 C1260 328 1360 306 1440 312 L1440 420 L0 420 Z"/>
<path class="hill1" d="M0 380 C240 352 460 366 700 378 C920 388 1120 360 1300 368 C1370 371 1410 366 1440 364 L1440 420 L0 420 Z"/></svg></div>`;
}

// The hero's class and markup: {cls, html}. weekHTML is the week strip, set on glass.
export function heroHTML(now, settings, weekHTML) {
  const today = todayIST(now);
  const tod = timeOfDay(hourIST(now));
  const week = settings.cutStart ? cutWeek(today, settings.cutStart) : 0;
  const line = week >= 1 ? `${longDate(today)}, week ${week} of the cut` : longDate(today);
  return { cls: `hero tod-${tod}`, html: `${scene(tod)}<div class="hero-inner"><div class="hero-text"><h1>${esc(GREETING[tod])}, Anurudh</h1><p>${esc(line)}</p></div><div class="hero-glass">${weekHTML}</div></div>` };
}
