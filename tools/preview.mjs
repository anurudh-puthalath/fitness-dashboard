// Local look-check copies of the site with sample days injected (never committed or pushed).
// Days come from data/days, the local mirror of the Sheet (git-ignored).
// node tools/preview.mjs <out-dir> [--mode app|phone|desk] [--hash home] [--extra days.json] [--offsets 0,760,1520,2280] [--view '{"foodWeek":"2026-12-14"}']
// app: the app itself with the backfilled days injected. phone/desk: a wrapper page that shows the app
// in several scaled frames, each scrolled to an offset, so one screenshot covers a long screen.
import { cpSync, readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync, existsSync } from "node:fs";

const args = process.argv.slice(2);
const out = args[0];
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i > 0 ? args[i + 1] : d; };
const mode = opt("mode", "app"), hash = opt("hash", "home"), extraFile = opt("extra", null), view = opt("view", "{}");
const days = readdirSync("data/days").filter(f => f.endsWith(".json")).map(f => JSON.parse(readFileSync(`data/days/${f}`, "utf8")));
const extra = extraFile ? JSON.parse(readFileSync(extraFile, "utf8")) : [];
const byDate = new Map([...days, ...extra].map(d => [d.date, d]));
const json = JSON.stringify([...byDate.values()]).replace(/</g, "\\u003c");
// Settings for previews come from the git-ignored data/settings.json (the Sheet's Settings tab as JSON).
const settingsJson = existsSync("data/settings.json") ? readFileSync("data/settings.json", "utf8").replace(/</g, "\\u003c") : "null";

rmSync(out, { recursive: true, force: true });
const appDir = mode === "app" ? out : `${out}/app`;
mkdirSync(out, { recursive: true });
for (const f of ["index.html", "css", "js", "icons", "img", "manifest.webmanifest"]) cpSync(f, `${appDir}/${f}`, { recursive: true });
const inject = `<style>*,*::before,*::after{animation-delay:-60s!important;animation-play-state:paused!important}</style><script>window.FD_PREVIEW_DAYS=${json};window.FD_PREVIEW_SETTINGS=${settingsJson};window.FD_PREVIEW_VIEW=${JSON.stringify(JSON.parse(view)).replace(/</g, "\\u003c")};
(function(){var m=/[?&]y=(\\d+)/.exec(location.search);if(!m)return;var y=+m[1];var n=0;var t=setInterval(function(){window.scrollTo(0,y);if(++n>40)clearInterval(t)},50)})();</script>`;
const html = readFileSync(`${appDir}/index.html`, "utf8").replace('<script type="module" src="js/main.js"></script>', `${inject}\n<script type="module" src="js/main.js"></script>`);
writeFileSync(`${appDir}/index.html`, html);

if (mode !== "app") {
  const phone = mode === "phone";
  const [w, h, s] = phone ? [380, 820, 0.72] : [1280, 900, 0.45];
  const offsets = opt("offsets", phone ? "0,760,1520,2280" : "0,850").split(",").map(Number);
  const hashes = hash.split(",");
  const frames = offsets.map((y, i) => `<div class="f" style="width:${w * s}px;height:${h * s}px"><iframe src="app/index.html?y=${y}#${hashes[i] || hashes[0]}" style="width:${w}px;height:${h}px;transform:scale(${s})"></iframe></div>`).join("");
  writeFileSync(`${out}/index.html`, `<!DOCTYPE html><html><head><meta charset="utf-8"><title>preview</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;padding:8px;display:flex;gap:8px;background:#888}.f{overflow:hidden;flex:none;background:#fff}iframe{border:0;transform-origin:0 0;display:block}</style></head><body>${frames}</body></html>`);
}
console.log(`preview (${mode}) at ${out} with ${byDate.size} days`);
