// Hash routes: "#food", "#day-2026-12-23". Unknown hashes go home.
export function parseRoute(hash, names) {
  const h = String(hash || "").replace(/^#/, "");
  const day = /^day-(\d{4}-\d{2}-\d{2})$/.exec(h);
  if (day) return { name: "day", arg: day[1] };
  return { name: names.includes(h) ? h : "home", arg: null };
}

// Whether to redraw. The paste box holds a typed log, a pending Claude read and a save in
// progress, so a database update must not redraw it while it is on screen.
export function shouldRender(route, shown, reason) {
  return !(reason === "data" && route.name === "add" && shown && shown.name === "add");
}
