// Reads a list of anatomy model part names (one per line) and prints {name: group or null} as JSON,
// for the render script. Usage: node tools/body-groups.mjs parts.txt > groups.json
import { readFileSync } from "node:fs";
import { partGroup, GROUP_ORDER } from "../js/lib/bodyParts.js";
const names = readFileSync(process.argv[2], "utf8").split("\n").map(s => s.trim()).filter(Boolean);
console.log(JSON.stringify({ order: GROUP_ORDER, parts: Object.fromEntries(names.map(n => [n, partGroup(n)])) }));
