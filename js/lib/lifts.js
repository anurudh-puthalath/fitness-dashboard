// Working sets, comparisons with the last same session, and per-lift history.

export function workingSets(sets) {
  if (!sets || !sets.length) return [];
  const top = Math.max(...sets.map(s => s.w));
  if (top === 0) return sets.slice();
  return sets.filter(s => s.w >= 0.9 * top);
}

// The sets of one exercise; reps written without weights ("Pull ups - 3, 4, 3") count as bodyweight sets.
export function setsOf(exercise) {
  if (!exercise) return [];
  if (exercise.sets && exercise.sets.length) return exercise.sets;
  return (exercise.repsOnly || []).filter(r => Number.isFinite(r)).map(r => ({ w: 0, r }));
}

export function topSet(exercise) {
  const sets = setsOf(exercise);
  if (!sets || !sets.length) return null;
  const w = Math.max(...sets.map(s => s.w));
  const atTop = sets.filter(s => s.w === w);
  return { w, r: Math.max(...atTop.map(s => s.r)), totalRepsAtTop: atTop.reduce((sum, s) => sum + s.r, 0) };
}

export function compareToLast(day, exercise, history) {
  const c = compareWithLast(day, exercise, history);
  return c ? c.result : null;
}

// Like compareToLast, with the date of the session it compared with: {result, date} or null.
export function compareWithLast(day, exercise, history) {
  const now = topSet(exercise);
  if (!now || !day.session) return null;
  let last = null;
  for (const other of history) {
    if (other.date >= day.date || other.session !== day.session) continue;
    const match = (other.workout || []).find(x => x.name === exercise.name && setsOf(x).length);
    if (match && (!last || other.date > last.date)) last = { date: other.date, exercise: match };
  }
  if (!last) return null;
  const before = topSet(last.exercise);
  const result = now.w !== before.w ? (now.w > before.w ? "up" : "down")
    : now.totalRepsAtTop !== before.totalRepsAtTop ? (now.totalRepsAtTop > before.totalRepsAtTop ? "up" : "down") : "same";
  return { result, date: last.date };
}

export function liftSeries(days, name) {
  const points = [];
  for (const day of days) {
    const match = (day.workout || []).find(x => x.name === name);
    const top = match && topSet(match);
    if (top) points.push({ date: day.date, w: top.w, r: top.r });
  }
  return points.sort((a, b) => (a.date < b.date ? -1 : 1));
}
