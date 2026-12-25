// This week as seven tiles for Home: what was done, today's session, the plan after it.
import { weekStart, addDays, weekday } from "./dates.js";
import { nextSession } from "./rotation.js";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const trained = d => !!d && /^(Push|Pull|Legs)/.test(d.session || "") && (d.workout || []).length > 0;

// Each tile: {date, dow, session, state: done | today | planned | rest | off, isToday}.
export function weekStrip(days, today) {
  const byDate = new Map(days.map(d => [d.date, d]));
  const start = weekStart(today);
  const known = days.filter(d => d.date < start || d.date <= today);
  const plan = [...known];
  const out = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i), d = byDate.get(date), isToday = date === today;
    const sunday = weekday(date) === 6;
    let state, session;
    if (trained(d)) { state = "done"; session = d.session; }
    else if (date < today) { state = d && d.session === "Rest" ? "rest" : sunday ? "rest" : "off"; session = state === "rest" ? "Rest" : ""; }
    else if (sunday || (d && d.session === "Rest")) { state = isToday ? "today" : "rest"; session = "Rest"; }
    else { session = nextSession(plan); state = isToday ? "today" : "planned"; plan.push({ date, session, workout: [{}] }); }
    out.push({ date, dow: DOW[i], session, state, isToday });
  }
  return out;
}
