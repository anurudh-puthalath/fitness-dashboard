// Boot: theme, router, data loading. Views receive one state object and draw into #view.
import { ICONS } from "./ui/icons.js";
import { initChartTips } from "./ui/charts.js";
import { esc } from "./ui/format.js";
import { readableDays } from "./lib/schema.js";
import { parseRoute as routeOf, shouldRender } from "./lib/route.js";
import { tabsToEntries, settingsFromRows, sheetProblems } from "./lib/sheetRows.js";
import { signedIn, loadGoogle, signIn, signOut, read, sheetId, setSheetId, sheetIdFrom } from "./sheet.js";

// Height, age, cut start and targets come from the Sheet's Settings tab.
const DEFAULT_SETTINGS = {
  cutStart: null, heightCm: null, age: null, sex: null,
  targets: { proteinMin: 130, proteinMax: 140, steps: 9000, deficitMin: 400, deficitMax: 500, sessionsPerWeek: 6 },
};

const state = {
  days: [], byDate: new Map(), settings: DEFAULT_SETTINGS, now: new Date(),
  status: "loading", error: "", loadedAt: null, skipped: [], reasons: {}, warnings: [], expired: false, view: { ...(window.FD_PREVIEW_VIEW || {}) },
};

// Views are loaded on first use, so a view that fails to load never blanks the others.
const ROUTES = {
  home: ["./ui/home.js", "renderHome"],
  food: ["./ui/food.js", "renderFood"],
  training: ["./ui/training.js", "renderTraining"],
  history: ["./ui/history.js", "renderHistory"],
  day: ["./ui/day.js", "renderDay"],
  figures: ["./ui/figures/index.js", "renderGallery"],
};

const viewEl = document.getElementById("view");

const parseRoute = () => routeOf(location.hash, Object.keys(ROUTES));
let shown = null;

let renderToken = 0;
async function render(reason = "nav") {
  const route = parseRoute();
  if (!shouldRender(route, shown, reason)) return;
  const token = ++renderToken;
  shown = null;
  const tab = route.name === "day" ? "history" : route.name;
  for (const a of document.querySelectorAll(".tab")) {
    if (a.dataset.tab === tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  const needsDays = route.name !== "figures";
  if (needsDays && state.status !== "ready") { gate(); return; }
  if (needsDays && !state.days.length) {
    viewEl.innerHTML = `<div class="empty"><p><strong>No days logged yet.</strong></p><p>Send a day in the Health chat and it lands in your Fitness log.</p></div>`;
    return;
  }
  const [path, fn] = ROUTES[route.name];
  try {
    const mod = await import(path);
    if (token !== renderToken) return;
    // Previews can pin "now" so a past week shows; the live site always uses the real time.
    state.now = window.FD_PREVIEW_NOW ? new Date(window.FD_PREVIEW_NOW) : new Date();
    if (route.name !== "home") hideHero();
    viewEl.innerHTML = "";
    viewEl.classList.toggle("enter", reason !== "data");
    await mod[fn](viewEl, state, route.arg);
    shown = route;
    footer();
    notices();
  } catch (e) {
    if (token !== renderToken) return;
    viewEl.innerHTML = `<p class="empty">This screen isn't ready yet.</p>`;
    console.error(e);
  }
}

// Problems with the Sheet, shown above every screen: days hidden (and why), layout warnings,
// and a sign-in that ran out while a screen was open.
function notices() {
  viewEl.querySelector(".notices")?.remove();
  const items = [];
  if (state.expired) items.push(`<p class="card warn notice"><span>Signed out after an hour, so this is what was loaded at ${esc(loadedTime())}.</span> <button class="btn" type="button" data-act="resignin">Sign in again</button></p>`);
  if (state.skipped.length) {
    const shownDays = state.skipped.slice(0, 5).map(d => `${d} (${state.reasons[d] || "couldn't be read"})`);
    const more = state.skipped.length > 5 ? `, and ${state.skipped.length - 5} more` : "";
    items.push(`<p class="card warn">${esc(`Hidden: ${shownDays.join("; ")}${more}. Fix ${state.skipped.length === 1 ? "that row" : "those rows"} in the Sheet, or ask in the Health chat.`)}</p>`);
  }
  for (const w of state.warnings) items.push(`<p class="card warn">${esc(w)}</p>`);
  if (!items.length) return;
  viewEl.insertAdjacentHTML("afterbegin", `<div class="notices">${items.join("")}</div>`);
  viewEl.querySelector('[data-act="resignin"]')?.addEventListener("click", e => startSignIn(e.currentTarget, { quiet: true }));
}

// Every saved day is validated before any screen sees it; broken ones are listed, never drawn.
function setDays(entries) {
  const { days, skipped, reasons } = readableDays(entries);
  state.days = days;
  state.skipped = skipped;
  state.reasons = reasons;
  state.byDate = new Map(days.map(d => [d.date, d]));
}

// Theme: follow the viewer's setting, or a choice remembered on this device.
const root = document.documentElement;
const viewerTheme = root.getAttribute("data-theme");
const THEMES = ["system", "light", "dark"];
function readTheme() { try { return localStorage.getItem("fd-theme") || "system"; } catch { return "system"; } }
function applyTheme(choice) {
  if (choice === "system") {
    if (viewerTheme) root.setAttribute("data-theme", viewerTheme); else root.removeAttribute("data-theme");
  } else root.setAttribute("data-theme", choice);
  const btn = document.getElementById("theme");
  btn.innerHTML = ICONS[choice === "system" ? "auto" : choice === "light" ? "sun" : "moon"];
  btn.setAttribute("aria-label", `Theme: ${choice === "system" ? "follow system" : choice}`);
}
document.getElementById("theme").addEventListener("click", () => {
  const next = THEMES[(THEMES.indexOf(readTheme()) + 1) % THEMES.length];
  try { localStorage.setItem("fd-theme", next); } catch {}
  applyTheme(next);
});
applyTheme(readTheme());
initChartTips();

for (const el of document.querySelectorAll("[data-icon]")) el.innerHTML = ICONS[el.dataset.icon];
document.getElementById("refresh").innerHTML = ICONS.refresh;

// Each screen comes back where it was left (History → a day → back lands on the same week).
const scrollAt = new Map();
let scrollKey = location.hash;
addEventListener("scroll", () => { scrollAt.set(scrollKey, window.scrollY); }, { passive: true });
addEventListener("hashchange", async () => {
  scrollKey = location.hash;
  await render();
  window.scrollTo(0, location.hash.startsWith("#day-") ? 0 : scrollAt.get(location.hash) || 0);
});

// Sign-in, Sheet link and loading. Every screen but #figures waits for the Sheet.
const loadedTime = () => (state.loadedAt ? state.loadedAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "");

// Google's window opens only straight from a tap, so its script is fetched before the tap.
function preloadGoogle() { loadGoogle().catch(() => {}); }

async function startSignIn(btn, { quiet = false, selectAccount = false } = {}) {
  if (btn) btn.disabled = true;
  try {
    if (!window.google?.accounts?.oauth2) await loadGoogle();
    await signIn({ selectAccount });
    state.error = ""; state.expired = false;
    load({ quiet });
  } catch (err) {
    if (btn) btn.disabled = false;
    state.error = err.message;
    if (quiet) { const p = viewEl.querySelector(".notice span"); if (p) p.textContent = err.message; }
    else { state.status = "signin"; gate(); }
  }
}

// Only Home has the full-bleed hero; every other screen starts under the top bar.
function hideHero() {
  const hero = document.getElementById("hero");
  if (hero) { hero.hidden = true; hero.innerHTML = ""; }
  document.body.classList.remove("has-hero");
}

function gate() {
  hideHero();
  if (state.status === "setup" || state.status === "signin") preloadGoogle();
  const msg = {
    loading: `<div class="skel" role="status" aria-label="Loading your days"><div class="sk sk-h"></div><div class="sk sk-strip"></div><div class="sk sk-big"></div><div class="sk sk-row"></div></div>`,
    setup: `<section class="card gate"><h2>Link your Fitness log</h2><p class="sub">Paste the link of the Google Sheet. It is kept on this device only.</p>
<label class="visually-hidden" for="sheetlink">Sheet link</label><input id="sheetlink" type="url" inputmode="url" placeholder="https://docs.google.com/spreadsheets/d/…" autocomplete="off">
<div class="actions"><button class="btn" id="savesheet" type="button">Save</button></div><p class="sub" id="gatemsg" role="alert"></p></section>`,
    signin: `<section class="card gate"><h2>Sign in with Google</h2><p class="sub">The page reads your Fitness log with your Google account. It can't change the Sheet.</p>
<div class="actions"><button class="btn" id="signin" type="button">Sign in with Google</button><button class="btn ghost" id="changesheet" type="button">Change Sheet</button></div><p class="sub" id="gatemsg" role="alert">${esc(state.error)}</p></section>`,
    error: `<section class="card gate"><h2>Couldn't load your log</h2><p>${esc(state.error)}</p>
<div class="actions"><button class="btn" id="retry" type="button">Try again</button><button class="btn ghost" id="otheraccount" type="button">Use another Google account</button><button class="btn ghost" id="changesheet" type="button">Change Sheet</button></div></section>`,
  }[state.status] || "";
  viewEl.innerHTML = msg;
  footer();
  const on = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener("click", fn); };
  on("savesheet", () => {
    const id = sheetIdFrom(document.getElementById("sheetlink").value);
    if (!id) { document.getElementById("gatemsg").textContent = "That isn't a Google Sheets link."; return; }
    setSheetId(id); load();
  });
  on("signin", e => startSignIn(e.currentTarget));
  on("otheraccount", e => { signOut(); startSignIn(e.currentTarget, { selectAccount: true }); });
  on("retry", () => load());
  on("changesheet", () => { setSheetId(""); state.error = ""; load(); });
}

function footer() {
  const f = document.getElementById("foot");
  if (!f) return;
  const t = loadedTime();
  f.innerHTML = state.status === "ready"
    ? `<span>From your Fitness log${t ? `, loaded at ${esc(t)}` : ""}${state.refreshError ? `. <strong>${esc(state.refreshError)}</strong>` : ""}</span><button type="button" id="signout">Sign out</button><button type="button" id="unlink">Change Sheet</button>`
    : "";
  document.getElementById("signout")?.addEventListener("click", () => { signOut(); loadSeq++; state.expired = false; state.status = "signin"; render(); });
  document.getElementById("unlink")?.addEventListener("click", () => { setSheetId(""); loadSeq++; state.status = "setup"; render(); });
}

let loadSeq = 0;
async function load({ quiet = false } = {}) {
  // Sample days and settings injected only into local preview copies (tools/preview.mjs), never published.
  if (Array.isArray(window.FD_PREVIEW_DAYS)) {
    setDays(window.FD_PREVIEW_DAYS.map(d => ({ id: d.date, data: d })));
    state.settings = window.FD_PREVIEW_SETTINGS || DEFAULT_SETTINGS;
    state.status = "ready"; state.loadedAt = new Date(); render(); return;
  }
  const wasReady = state.status === "ready";
  if (!sheetId()) { state.status = "setup"; render(); return; }
  if (!signedIn()) {
    if (quiet && wasReady) { state.expired = true; notices(); return; }   // keep the screen; offer sign-in on top
    state.error = ""; state.status = "signin"; render(); return;
  }
  const seq = ++loadSeq, id = sheetId();
  if (!quiet || !wasReady) { state.status = "loading"; render(); }
  try {
    const tabs = await read(id);
    if (seq !== loadSeq || id !== sheetId()) return;     // signed out, Sheet changed or a newer load started
    const problems = sheetProblems(tabs);
    if (problems.errors.length) throw Object.assign(new Error(problems.errors.join(" ")), { kind: "sheet" });
    const settings = settingsFromRows(tabs.Settings);
    if (!settings) throw Object.assign(new Error("The Settings tab is missing or incomplete, so burn and targets can't be worked out."), { kind: "sheet" });
    if (settings.error) throw Object.assign(new Error(settings.error), { kind: "sheet" });
    setDays(tabsToEntries(tabs));
    state.settings = settings;
    state.warnings = problems.warnings;
    state.status = "ready";
    state.loadedAt = new Date();
    state.refreshError = ""; state.expired = false;
    render(quiet ? "data" : "nav");
  } catch (e) {
    if (seq !== loadSeq) return;
    state.error = e.message;
    if (e.kind === "expired") {
      if (quiet && wasReady) { state.expired = true; notices(); }
      else { state.status = "signin"; render(); }
    } else if (quiet && wasReady) { state.refreshError = e.message; footer(); }   // keep showing what was loaded
    else { state.status = "error"; render(); }
  }
}

document.getElementById("refresh").addEventListener("click", () => load({ quiet: true }));
// Coming back to the page picks up days logged since.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.status === "ready" && !state.expired && Date.now() - (state.loadedAt?.getTime() || 0) > 60000) load({ quiet: true });
});

load();
window.FD = { state, render };
