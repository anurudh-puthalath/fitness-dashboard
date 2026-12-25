// Requests for the Google Sheets connector's update_spreadsheet that write one day into the
// Fitness log: its old rows deleted (when replacing), then a row on Days and rows on Meals,
// Lifts and Activities appended. Dates go in as text, so Sheets never turns them into dates.
//
// node tools/sheetops.mjs <day.json> [colA.json] > requests.json
// colA.json = {Days: [[...]], Meals: …, Lifts: …, Activities: …}: column A of each tab (header
// first), only when the day may already be in the Sheet. Deletes are by row position, so read
// column A fresh for every day you write, and read the rows back afterwards to check.
// Build the day with tools/logday.mjs first. Write output under out/ (git-ignored).
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { daysToTabs } from "../js/lib/sheetRows.js";

export const SHEET_IDS = { Days: 937497551, Meals: 1196206461, Lifts: 809108912, Activities: 1772342996 };

// Every value is written as what it is; text that starts with "=" stays text. Only the two
// kcal/protein cells on Days are formulas, marked with {formula}.
const cell = v => (v && typeof v === "object" && "formula" in v ? { userEnteredValue: { formulaValue: v.formula } }
  : v === "" || v === null || v === undefined ? {}
  : typeof v === "number" ? { userEnteredValue: { numberValue: v } }
  : typeof v === "boolean" ? { userEnteredValue: { boolValue: v } }
  : { userEnteredValue: { stringValue: String(v) } });

const KCAL = col => ({ formula: `=IF(COUNTIF(Meals!A:A,INDEX(A:A,ROW()))=0,"",SUMIFS(Meals!${col}:${col},Meals!A:A,INDEX(A:A,ROW())))` });

export function dayRequests(day, colA = null) {
  const tabs = daysToTabs([day]);
  const reqs = [];
  if (colA) {
    for (const name of ["Days", "Meals", "Lifts", "Activities"]) {
      const head = String(((colA[name] || [])[0] || [])[0] ?? "").trim();
      if (head !== "Date") throw new Error(`Column A of ${name} was read without its header row ("Date"): read "${name}!A:A" again, fresh, for this day.`);
      const rows = (colA[name] || []).map((r, i) => [String((r || [])[0] ?? "").trim(), i]).filter(([v, i]) => i > 0 && v === day.date).map(([, i]) => i);
      for (const i of rows.reverse()) reqs.push({ deleteDimension: { range: { sheetId: SHEET_IDS[name], dimension: "ROWS", startIndex: i, endIndex: i + 1 } } });
    }
  }
  for (const name of ["Days", "Meals", "Lifts", "Activities"]) {
    const body = tabs[name].slice(1);
    if (!body.length) continue;
    const rows = body.map(r => ({ values: (name === "Days" ? [...r, KCAL("E"), KCAL("F")] : r).map(cell) }));
    reqs.push({ appendCells: { sheetId: SHEET_IDS[name], rows, fields: "userEnteredValue" } });
  }
  return reqs;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const day = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const colA = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], "utf8")) : null;
  process.stdout.write(JSON.stringify(dayRequests(day, colA)));
}
