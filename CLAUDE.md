# simple-kcal: project spec

A personal calorie and macro tracker that runs as a home-screen web app on one phone. Hosted as static files on GitHub Pages. All data stays on the device.

The owner is the only user. They open it several times a day, often in a kitchen, so it must be fast, offline-capable and usable one-handed.

## Working rules for Claude Code

- Start every task in plan mode: read this file, propose the approach, wait for approval.
- Build one stage at a time (see Build order). Commit after each stage with a short message. Do not start the next stage without being asked.
- No frameworks, no build step, no npm dependencies, no external network requests of any kind (no CDNs, fonts, analytics, APIs). Plain HTML, CSS and JavaScript.
- Keep calculation logic in pure functions in `calc/`, tested by a small dependency-free test script runnable with `node`. UI code calls these functions and does no arithmetic of its own.
- Use UK English in all UI text. Energy in kcal, weight in grams, dates displayed DD/MM/YYYY.
- Keep it simple. If a feature is not listed here, ask before adding it.
- A prototype `index.html` (single-file batch calculator) may exist in the repo. It is a reference only and will be replaced.

## Requirements

Primary: calorie and macro tracking.

1. See total calories for a given day, with a breakdown of protein, carbs and fat.
2. Add a food item with a name, calories, and optional macros.
3. Reuse previously added foods so adding them again takes a few taps.
4. Create a recipe or batch (many ingredients combined), divide it into portions, and add a portion to the tracker.
5. Reuse recipes.
6. Edit and delete foods and recipes, and edit and delete log entries.
7. Data stays on the phone.
8. No online food database or API. Search covers the user's own foods and recipes, plus the small built-in list of basics (17), which only appears once something is typed and always below the user's own. Recent and the Library show the user's own foods only, so the list never fills with clutter.
9. Saving a food is optional, and defaults to on. When adding a food, a "Save to my foods" checkbox is shown, checked by default. Unchecking it means the entry goes to today's log only. There is no later prompt to save an unsaved food.
10. Quick add: log calories and optional macros with no food or recipe behind them. Calories required, name optional (shown as "Quick add" if blank), macros optional.
11. Copy entries from another day onto the day being viewed. The sheet opens on the most recent earlier day with entries, all ticked; arrows choose another day. Copies are snapshots like any entry: same quantity, unit, per-unit values and `sourceId`, with a new id, date and `created`. Copying updates the linked food's or recipe's `lastUsed`. Undo is offered. Copies are eaten entries or plans according to the sheet's "Copy as" switch (see 16).
12. Optional daily calorie target, set in Settings (blank means none, and the app looks as it did without one). Today shows a progress bar under the total: "Target 2000 kcal · 550 left", or full and amber with "150 over". Left and over are worked out from the rounded total, so the shown numbers add up.
13. History shows daily averages for the month on screen and for the last 7 days (the 7 days before today): average kcal per logged day and the number of logged days. Only days with at least one entry count (a day logged at 0 kcal counts), and today never counts because it is not finished. With a target set, each shows "N under target" or "N over target" (amber), from the rounded average.
14. Saved pans (name and empty weight), managed in Settings. In the recipe builder, "Weighed in" offers None plus each pan (shown only when pans exist). With a pan chosen, the weight field takes the scale reading and the app shows "Cooked weight N g after the P g pan"; a reading not more than the pan is an error. The recipe stores the weight without the pan, and remembers the pan as `panId` for next time.
15. Cook again: from a saved recipe's edit sheet, start a new batch with the same name, ingredients (copies) and portions, the weight blank and the remembered pan chosen. Saving the batch (Log with "Save to my recipes" ticked, or Save only) replaces the old recipe in the Library with a new recipe and a new id, so the Library holds one of each. Entries from earlier batches keep their values and stay linked to the old id, so they are never offered updates from the new batch. Undo after Save only restores the old recipe; undo after Log removes the entry only. Unticking "Save to my recipes" logs without replacing anything.
16. Planning. Food can be added to a day as a plan instead of as eaten. The Add screen has a Log / Plan switch, reset each time Add opens: Plan when viewing a future day, Log otherwise. Every way of adding (saved food or recipe, new food, new recipe, Cook again, quick add) follows it, with the buttons saying Plan. Today shows plans in a "Planned" section (muted, dashed) under the eaten entries; the total and macros stay eaten-only. With a target, the bar shows eaten then planned: "Target 2000 kcal · 800 planned · 300 left", or "plan is 150 over" in amber. Tapping a plan opens its sheet with "Mark as eaten" (amount can be changed first; undo offered), allowed on the plan's day or later, never before. Plans left unmarked on a past day show as "Not eaten", counted nowhere, and can still be marked eaten or deleted. History numbers and averages are eaten-only; a future day with only plans can still be opened from the calendar. Copy from another day has its own "Copy as" Log / Plan switch with the same default; the switch decides what the copies are, whatever the originals were, and plans in the source day are labelled "Planned" or "Not eaten". Future days on the calendar with plans and nothing eaten show the planned kcal muted, as "~1950"; today and past days show eaten kcal only.
17. Built-in foods: about 200 vegan everyday basics (fruit, vegetables, pulses, soya and tofu, grains, oils, sugar and baking, nuts and seeds, herbs) whose values are hard to get from packaging, per 100 g, from McCance and Widdowson's CoFID 2021. Shipped with the app as a read-only file (`data/builtin-foods.js`), never copied into the user's data or backups. On Add, a "Built-in foods" section lists matches below the user's own once something is typed. Choosing one opens the amount sheet with "Save to my foods" ticked: saved, it becomes an ordinary food of the user's (with `builtinId`), in Recent and the Library, and is no longer listed as built-in, so it never appears twice; unticked, the entry is logged with no link. The recipe ingredient picker offers built-in foods too, labelled "Built-in". Settings credits the source.

Secondary: easy recipe creation (see Recipes).

Nice to have, built last: a calendar view showing calories per day, tap a day to see its log.

Not wanted: barcode scanning, accounts, sync across devices, social features, an online food database lookup.

## Data model

Three collections, pans, a daily target, plus settings. All ids are short random strings. Current `schemaVersion` is 5.

**Pan** (schema 4)
- `id`, `name`, `weight` (grams, empty; more than 0). Part of backups. Deleting a pan changes nothing else: a recipe whose `panId` no longer matches just has no pan pre-selected.

**Target**
- `targetKcal`: top-level number (at least 1), or `null` for no target. Added in schema 3. Unlike `settings` (which stay on the device), it is part of backups.

**Food**
- `id`, `name`
- `unit`: `"100g"` or `"item"` (what the numbers are per)
- `kcal` (required), `protein`, `carbs`, `fat` (each optional, `null` if unknown)
- `lastUsed` (timestamp, drives the recents list)
- `builtinId` (optional): the CoFID food code of the built-in food it was saved from. Used only to stop that built-in food being listed again; values are never looked up from it.

**Recipe**
- `id`, `name`
- `ingredients`: list of `{ name, unit, amount, kcal, protein, carbs, fat }`, where `unit` is `"100g"` or `"item"` as for a food and `amount` is grams or number of items. Per-item ingredients need no weight. Ingredients are copies, not links, so editing a saved food does not silently change recipes. An ingredient can be picked from saved foods (which copies its values) or typed in ad hoc.
- `cookedWeight` (grams, the weight of the finished batch, without the pan)
- `panId` (optional): the pan the batch was last weighed in. Editing a recipe without choosing a pan keeps it.
- `portions` (number of portions the batch is divided into)
- `lastUsed`
- Derived, never stored: per-gram values (total / cookedWeight) and per-portion values (total / portions).

**Log entry**
- `id`, `date` (local calendar date, `YYYY-MM-DD`), `created` (timestamp)
- `name` (copied from the food or recipe; optional for quick add)
- `source`: `"food"`, `"recipe"` or `"quick"`, with optional `sourceId` (the link to the saved food or recipe; absent for unsaved foods and quick add)
- `quantity` (number) and `unit`: `"g"`, `"item"`, `"portion"` or `"quick"`
- `perAmount`: how many units the nutrition values below refer to (100 for `"g"`, 1 for everything else)
- `kcal` (required), `protein`, `carbs`, `fat` (optional): the nutrition for `perAmount` units, copied from the source at the time of logging
- An entry's totals are always calculated as `value x quantity / perAmount`. Totals are never stored.
- Quick add uses `unit: "quick"`, `quantity: 1`, `perAmount: 1`, so its nutrition values are the totals. This keeps the calculation identical for every entry type.
- `planned` (optional, schema 5): `true` for food planned but not yet eaten; absent otherwise (any other value is removed on load). A plan is an ordinary entry in every other way. It counts in no totals, averages or calendar numbers. Marking it eaten removes the flag and sets `created` to that moment, leaving date, amount and nutrition alone. Plans are counted, like any entry, when a Library edit offers to update linked entries.
- Entries are snapshots. Each carries its own per-unit nutrition, so history stays fixed and deleting a food or recipe never breaks an entry. Saved foods, unsaved foods and recipes all behave the same way in the log; only quick add differs, because there is nothing to scale.

**Rules**
- Dates are local calendar dates, never UTC. A meal logged at 23:30 BST belongs to that day.
- Macros are optional. Daily totals sum only what is known, and the UI shows when macros are partial (for example "protein from 4 of 6 entries"). A missing value must never be shown as zero.
- A recipe can be added to the log by portions (fractions allowed, e.g. 1.5) or by grams of the cooked batch.
- Saving a recipe is optional, the same as foods: building a batch and adding a portion to the log without saving must work.
- Round for display only. Store full precision.

**Editing behaviour**
- Editing an entry's amount changes `quantity` and recalculates from the entry's own per-unit values. It never looks anything up, so it works the same whether or not the food is saved. The unit is fixed when the entry is logged; to change it, delete and re-add.
- The entry edit screen shows "Amount" for food and recipe entries, and the kcal and macro numbers directly for quick add entries.
- The entry edit screen has an "Edit nutrition" option that changes the entry's per-unit values, for when the wrong calories were entered at logging. It is collapsed by default.
- Editing a saved food or recipe in the Library asks, per edit: "Apply to today's entries / all N logged entries / none?". The choice is made each time, with "none" as the default. N counts entries whose `sourceId` matches. Applying copies the new per-unit values onto those entries and leaves their quantities alone. Unsaved foods and quick add have no link, so they are never affected.
- Deleting a saved food or recipe never changes any entry. The entry keeps its values and loses nothing but the link.
- There is no "update to current library values" button on entries. Do not add one.

## Licence

- GPL-3.0-or-later, copyright jd-irwin. The full text is in `LICENSE`; keep it unmodified. The copyright and licence notice sits at the top of `app.js`, and `package.json` carries the SPDX id.
- The built-in food values come from McCance and Widdowson's The Composition of Foods Integrated Dataset 2021 (CoFID), Public Health England, under the Open Government Licence v3.0. Keep the credit in `data/builtin-foods.js` (`BUILTIN_SOURCE`), which Settings shows.

## Storage and backup

- Local only: `localStorage` under one versioned key, or IndexedDB if there is a clear reason. Include a `schemaVersion` and a migration function from the start.
- Call `navigator.storage.persist()` on first run.
- Settings screen has Export (downloads a JSON file) and Import (replaces all data after a confirmation that shows counts of foods, recipes and entries). Show a "last backed up" date and a gentle banner if it has been more than 7 days.
- No server, no accounts, no keys, no telemetry. Exported data must never be committed to the repo (add `*.json` backups to `.gitignore`).
- Note for testing: on iOS the installed home-screen app can have separate storage from the same URL in Safari. Do all real data entry in the installed app only.

## App structure and UX

Files: `index.html`, `style.css`, `app.js`, `version.js`, `calc/`, `ui/`, `data/`, `manifest.json`, `sw.js`, `icons/`. Development only (not served or precached): `tests/`, `tools/`. Use relative paths throughout, because GitHub Pages serves from `/<repo-name>/`.

The JavaScript is ES modules (`<script type="module">`), so the app must be served over HTTP, not opened as a file. `package.json` exists only to tell Node the files are modules; it has no dependencies and must not gain any.

- `app.js`: entry point. Loads data, calls each module's `init()`, draws the app, registers the service worker.
- `version.js`: `APP_VERSION`, shown in Settings.
- `calc/`: pure calculation, no DOM or storage. `calc/index.js` gathers everything into one `Calc` object, which the UI and tests import. `values.js` (shared helpers), `dates.js`, `entries.js`, `recipes.js`, `totals.js`, `format.js`, `search.js`, `builtin.js` (searching and saving built-in foods), `data.js` (schema, migration, backup).
- `data/builtin-foods.js`: the built-in food list. Generated by `tools/build-builtin-foods.js` from the official CoFID spreadsheet (instructions at the top of that file); never edit it by hand. To add foods, add CoFID codes to the tool's list and run it again.
- `ui/`: one module per screen (`today`, `add`, `library`, `history`, `settings`) and per dialog (`amount`, `food`, `apply`, `recipe`, `ingredient`, `entry` with quick add), plus shared modules:
  - `store.js` holds the data and session state in the `app` object. After changing `app.state`, call `commit()`: it saves and redraws. Do not call save and render separately.
  - `nav.js` handles tabs, the selected day and `render()`. Screens register their render function with `registerScreen`, so no module needs to import every screen.
  - `dom.js`, `text.js`, `messages.js`, `log.js` hold shared helpers, display text, toasts and the logging flow.
- Avoid import cycles between UI modules. When a dialog needs to update its caller, pass a callback (as `ingredient.js` does) instead of importing the caller.

Releasing: bump `APP_VERSION` in `version.js` and `VERSION` in `sw.js` together. Every app file must be listed in `FILES` in `sw.js`. `node test.js` checks both.

Screens, bottom tab bar:
1. **Today (home).** Date selector (previous/next day; tapping the Today tab always returns to today, while opening a day from History or logging to a past day stays on that day), total kcal, macro breakdown, progress bar when a target is set (eaten, then planned), list of eaten entries with edit and delete, then a "Planned" section (or "Not eaten" on past days). "Copy from another day" button. Prominent Add button.
2. **Add.** One screen with: a Log / Plan switch; search box over saved foods and recipes only; recents at the top; "New food" form (Save to my foods checkbox, checked by default); "Quick add" form; "New recipe" entry point. Choosing a food asks for an amount, then logs it.
3. **Library.** Foods and recipes, searchable, with edit and delete (confirm or offer undo). A recipe's edit sheet also offers "Cook again (new batch)". Saving an edit to a food or recipe shows the "apply to entries" prompt described under Editing behaviour.
4. **History.** Calendar of kcal eaten per day, with planned kcal ("~") on future days (tap a day to open it on Today), and daily averages below.
5. **Settings.** Daily target, pans, export, import, last backup, app version.

Design principles:
- Adding a repeat food should take no more than three taps.
- Large tap targets. Inputs at 16px or larger so iOS does not zoom. Numeric keyboard for number fields (`inputmode="decimal"`).
- Light and dark mode via `prefers-color-scheme`. Respect safe-area insets. Works at 360px wide and up.
- Error and empty states say what to do next.
- Show the app version number in Settings so it is clear which cached build is running.

## Offline and install

- `manifest.json` with name, short name, `display: standalone`, theme colour, 192px and 512px icons, and an Apple touch icon (180px PNG).
- `sw.js` precaches all app files and serves them cache-first, using a versioned cache name. Bumping the version must replace the old cache and let the new build load on the next open.
- The app must be fully usable with no connection after the first load.

## Build order

1. Data layer: storage, schema version, export and import, calculation functions with tests.
2. Foods and daily log together: add food (with the save checkbox), quick add, log screen with totals and partial-macro handling, edit and delete entries, recents, search of saved foods.
3. Stop here and test on the real phone via GitHub Pages for a day before continuing.
4. Recipes: build (saved foods or ad hoc ingredients), cooked weight, portions, add by portion or grams, save and reuse, edit and delete.
5. Offline: service worker, manifest, icons, versioned caching.
6. Calendar history.

## Testing

- `node test.js` runs the calculation tests in `tests/*.test.js` (one file per `calc/` area): recipe per-portion and per-gram maths, partial-macro totals, local-date handling around midnight and the BST change, fractional portions, entry totals from quantity and per-unit values (including `perAmount` 100 for grams), changing an entry's quantity, quick add entries, and applying an edited food's values to linked entries only. It also checks the repository: the version numbers match, `sw.js` precaches exactly the app files, and every `ui/` module loads with its imports resolved.
- `node tests/smoke.js` runs the manual checklist below automatically, in headless Chrome against the real app (`tests/smoke.html`). It needs Chrome or Chromium installed (set `CHROME_PATH` if it is not found). It only clicks, types and reads the page, never calls app internals, so it stays valid through refactors. Run it and `node test.js` before every commit.
- Manual checklist after each stage: add a food saved and unsaved, quick add with no name, edit and delete an entry, check totals, export then import on a cleared browser, reload offline.
- Check numbers against a calculator for the first few real entries.

## Decisions already made

- Save to my foods defaults to on.
- Log entries and recipe ingredients store copies of values (snapshots), so history stays fixed. Entries keep an optional `sourceId` link, used only to find entries when a saved food or recipe is edited. Values are never looked up live.
- Entries are quantity, unit and per-unit values; totals are calculated, never stored.
- Editing a saved food or recipe prompts per edit: apply to today's entries, all linked entries, or none (default).
- No "save the day" journal and no live-lookup mode.
- Daily calorie target: optional, added after the original build (it was first ruled out). Shown on Today and in History averages only, never as a per-day colour on the calendar, because changing the target would re-judge past days.
- Calendar history is built last.
- No food API, no external dependencies.
- Built-in foods are a small, curated, read-only list shipped with the app (about 200 basics), not a database: kept out of the user's data, backups, Recent and Library. Values are copied from CoFID by the generator, never typed by hand, and `node test.js` checks every row, including that calories agree with protein, carbohydrate and fat (with listed exceptions such as vinegar).
- The built-in list is vegan, because the owner is vegan: no meat, fish, eggs, dairy, honey or other animal products, and nothing (like generic chocolate) whose recipe may include them. `node test.js` checks the names. Vegan products CoFID lacks (oat or almond milk, plain soya yoghurt, seitan, nutritional yeast) come with labels, so they are saved as the owner's own foods.
