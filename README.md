# Fitness dashboard

A personal fitness dashboard: weekly average weight, calories, protein and steps against targets, lift progress per exercise, and a dated history of workouts with animated exercise figures. It reads a private Google Sheet live after Google sign-in.

`progress/` is the one public page: weekly average weight and lift numbers from `progress/progress.json`, which is rebuilt from the Sheet with `tools/progress.mjs` and holds no food, feedback, grades, steps or daily weights.

**No fitness data lives in this repo.** The page asks Google for read-only access to Sheets and remembers four things in your browser only: the Sheet's link, your light or dark choice, Google's one-hour access token, and Google's id for your account. Signing out clears the last two.

## The Sheet ("Fitness log")

| Tab | One row per | Columns |
|---|---|---|
| Days | day | Date, Session, Weight (kg), Weigh-in, Steps, Steps partial, Food partial, Waist (cm), Diet grade, Training grade, Steps grade, Feedback, Source, Updated, kcal (est.) and Protein g (est.) as formulas |
| Meals | meal | Date, #, Meal, What, kcal (est.), Protein g (est.) |
| Lifts | exercise | Date, #, Exercise, Written as, Sets (kg x reps) like `20x10, 20x9`, Reps only like `10, 8, 8` |
| Activities | activity | Date, Activity, Minutes, MET |
| Settings | setting | Cut start, height, age, sex and the targets |

Dates are text in the form `2026-12-24` (type a leading `'` by hand). Keep the columns in this order and add any columns of your own to the right: the page finds columns by their header, but the tool that writes new days writes them in this order. A row the page can't read, or a date that appears twice on Days, is hidden and named at the top of the page with the reason.

## Files

- `js/sheet.js`: Google sign-in and reading the Sheet. `js/config.js`: the OAuth client ID (public by design).
- `js/lib/`: pure logic, no page code: dates, the exercise list, the Notes-log parser, metrics, the day schema, lifts, rotation, and `sheetRows.js` (Sheet rows ⇄ days).
- `js/ui/`: the screens and the exercise figures.
- `tools/`: `logday.mjs` (a day's source → a checked day), `sheetops.mjs` (a day → Sheets requests), `sheetjson.mjs` and `progress.mjs` (Sheet → a weekly-average summary), `preview.mjs` and `figsheet.mjs` (local look checks).

## Run it

No build step. `npm test` runs the tests (Node 22). `python3 -m http.server` serves the page; for sign-in to work locally, add that address to the OAuth client's authorised JavaScript origins.

The gold figures in `img/body/` are renders of the [Z-Anatomy](https://github.com/LluisV/Z-Anatomy) models by Lluís Vinent Juanico and the Z-Anatomy project, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The renders and their colour maps are shared under the same licence. `tools/render-body.py` makes them.
