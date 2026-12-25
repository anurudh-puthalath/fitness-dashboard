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

export function helloHTML(now, settings) {
  const today = todayIST(now);
  const week = settings.cutStart ? cutWeek(today, settings.cutStart) : 0;
  const line = week >= 1 ? `${longDate(today)}, week ${week} of the cut` : longDate(today);
  return `<section class="hello"><h1>${esc(GREETING[timeOfDay(hourIST(now))])}, Anurudh</h1><p>${esc(line)}</p></section>`;
}
