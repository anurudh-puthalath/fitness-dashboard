// Which session comes next: Push → Pull → Legs, alternating A and B within each group.

const GROUPS = ["Push", "Pull", "Legs"];

function parts(session) {
  const m = /^(Push|Pull|Legs)(?: ([AB]))?$/.exec(session || "");
  return m ? { group: m[1], version: m[2] || null } : null;
}

export function nextSession(days) {
  const training = days
    .map(d => ({ date: d.date, p: parts(d.session) }))
    .filter(d => d.p)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!training.length) return "Push A";
  const group = GROUPS[(GROUPS.indexOf(training[0].p.group) + 1) % GROUPS.length];
  const lastOfGroup = training.find(d => d.p.group === group && d.p.version);
  const version = lastOfGroup && lastOfGroup.p.version === "A" ? "B" : "A";
  return `${group} ${version}`;
}
