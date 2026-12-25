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

// A small drawn sky beside the greeting: a sun that rises, turns and sets with the day, or a moon
// and stars at night, over the same two hills. Decoration only.
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4, r1 = 13, r2 = 18;
  return `M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`;
}).join("");
const SUN_AT = { morning: [26, 40], afternoon: [56, 22], evening: [58, 46] };

function sky(tod) {
  const body = tod === "night"
    ? `<g class="moon"><circle cx="58" cy="20" r="10"/><circle class="moon-cut" cx="63" cy="16" r="9"/></g>
<circle class="star" cx="18" cy="14" r="1.6"/><circle class="star s2" cx="34" cy="26" r="1.2"/><circle class="star s3" cx="44" cy="10" r="1.4"/>`
    : `<g class="sun" transform="translate(${SUN_AT[tod][0]} ${SUN_AT[tod][1]})"><g class="rays"><path d="${RAYS}"/></g><circle r="9"/></g>
<g transform="translate(14 ${tod === "morning" ? 18 : 30})"><g class="cloud"><ellipse cx="0" cy="0" rx="10" ry="4.5"/><ellipse cx="6" cy="-3" rx="6.5" ry="5"/></g></g>`;
  return `<span class="sky sky-${tod}" aria-hidden="true"><svg viewBox="0 0 84 64" focusable="false">${body}
<path class="hill2" d="M0 52 C18 40 34 42 50 48 C62 52 74 46 84 42 L84 64 L0 64 Z"/><path class="hill1" d="M0 58 C20 50 40 52 58 56 C70 59 78 56 84 54 L84 64 L0 64 Z"/></svg></span>`;
}

export function helloHTML(now, settings) {
  const today = todayIST(now);
  const tod = timeOfDay(hourIST(now));
  const week = settings.cutStart ? cutWeek(today, settings.cutStart) : 0;
  const line = week >= 1 ? `${longDate(today)}, week ${week} of the cut` : longDate(today);
  return `<section class="hello"><div><h1>${esc(GREETING[tod])}, Anurudh</h1><p>${esc(line)}</p></div>${sky(tod)}</section>`;
}
