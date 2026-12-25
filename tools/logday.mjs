// node tools/logday.mjs data/source/<date>.json [out-dir] — prints the day document to store at
// days/<date> and writes it to <out-dir>/<date>.json (default data/days) for the progress page.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { buildDay, nowIST } from "./buildDay.mjs";

const source = JSON.parse(readFileSync(process.argv[2], "utf8"));
const day = buildDay({ updatedAt: nowIST(), ...source });
const out = process.argv[3] || "data/days";
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/${day.date}.json`, JSON.stringify(day, null, 2) + "\n");
process.stdout.write(JSON.stringify(day, null, 2) + "\n");
