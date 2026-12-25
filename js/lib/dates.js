// Calendar dates in IST as "YYYY-MM-DD" keys. Pure integer arithmetic:
// date-only strings are never parsed with new Date(), which reads them as UTC.

const IST_OFFSET_MIN = 330;
const DAY_MS = 86400000;

export function parseDate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d };
}

export function toKey({ y, m, d }) {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function dayNumber(key) {
  const { y, m, d } = parseDate(key);
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

function fromDayNumber(n) {
  const t = new Date(n * DAY_MS);
  return toKey({ y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() });
}

export function addDays(key, n) {
  return fromDayNumber(dayNumber(key) + n);
}

// 0 = Monday … 6 = Sunday
export function weekday(key) {
  const js = new Date(dayNumber(key) * DAY_MS).getUTCDay(); // 0 = Sunday
  return (js + 6) % 7;
}

export function weekStart(key) {
  return addDays(key, -weekday(key));
}

export function daysBetween(a, b) {
  return dayNumber(b) - dayNumber(a);
}

export function cutWeek(key, cutStart) {
  return Math.floor(daysBetween(cutStart, key) / 7) + 1;
}

function istParts(now) {
  const t = new Date(now.getTime() + IST_OFFSET_MIN * 60000);
  return { key: toKey({ y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }), hour: t.getUTCHours() };
}

export function todayIST(now) {
  return istParts(now).key;
}

export function hourIST(now) {
  return istParts(now).hour;
}

export function timeOfDay(hour) {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 20) return "evening";
  return "night";
}

// "2026-12-24T00:35:30+05:30" for an instant.
export function isoIST(now) {
  return new Date(now.getTime() + 330 * 60000).toISOString().slice(0, 19) + "+05:30";
}
