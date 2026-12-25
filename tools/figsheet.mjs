// node tools/figsheet.mjs <out-dir> [group] [from,to] — a local sheet of every figure's start and end pose, for checking the drawings.
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { build } from "../js/ui/figures/kit.js";
const group = process.argv[3] || "push";
const mod = await import(`../js/ui/figures/${group}.js`);
const specs = Object.values(mod)[0];
const css = readFileSync("css/views.css", "utf8").split("/* ---------- figures ---------- */")[1].split(".figgrid")[0];
const svg = inner => `<svg class="figure" viewBox="0 0 120 100">${inner}</svg>`;
const [from, to] = (process.argv[4] || "0,99").split(",").map(Number);
const cells = Object.entries(specs).slice(from, to).map(([id, s]) => `<div class="c"><b>${id}</b><div class="p">${svg(build(s, { still: true }))}${svg(build({ ...s, a: s.b }, { still: true }))}</div></div>`).join("");
mkdirSync(process.argv[2], { recursive: true });
writeFileSync(`${process.argv[2]}/index.html`, `<!DOCTYPE html><html><head><meta charset="utf-8"><title>figures</title><style>
:root{--violet:#534AB7;--violet-bg:#EEEDFE;--sub:#5B6663;--line:#D5DCDA;--card:#fff;--amber:#854F0B}
body{margin:0;padding:6px;font:11px system-ui;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#eee}
.c{background:#fff;padding:4px;border-radius:6px}.p{display:grid;grid-template-columns:1fr 1fr}${css}</style></head><body>${cells}</body></html>`);
