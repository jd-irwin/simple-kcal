// Copy entries from another day onto the day being viewed, for a repeated breakfast or lunch.

import Calc from '../calc/index.js';
import { app, commit, newId } from './store.js';
import { toast } from './messages.js';
import { macroLine, entryName, plural, dayName } from './text.js';
import { $, el, openDialog, checkRadio, checkedUnit } from './dom.js';
import { resetPlanning } from './nav.js';

let sourceDate = null;

// 'today', 'yesterday', 'tomorrow' or 'Thu 12/11/2026', for the day entries are copied to.
function targetName() {
  return dayName(app.selectedDate, app.todayKey);
}

// Opens on the most recent earlier day that has entries, or the day before if there is none.
export function openCopy() {
  sourceDate = Calc.previousLoggedDay(app.state.entries, app.selectedDate) || Calc.addDays(app.selectedDate, -1);
  // Copy as Log or Plan, defaulting like Add: plans when copying onto a future day.
  resetPlanning();
  checkRadio('copy-mode', app.planning ? 'plan' : 'log');
  renderCopy();
  openDialog($('copy-dialog'), $('copy-submit'));
}

function sourceEntries() {
  return Calc.entriesForDate(app.state.entries, sourceDate);
}

function renderCopy() {
  const entries = sourceEntries();
  $('copy-day').textContent = Calc.dayTitle(sourceDate, app.todayKey);
  // Eaten and planned are totalled separately, as everywhere else.
  const eaten = entries.filter((entry) => !Calc.isPlanned(entry));
  const plans = entries.filter(Calc.isPlanned);
  const parts = [];
  if (eaten.length) parts.push(Calc.fmtKcal(Calc.sumEntries(eaten).kcal) + ' kcal');
  if (plans.length) parts.push(Calc.fmtKcal(Calc.sumEntries(plans).kcal) + ' planned');
  $('copy-day-total').textContent = parts.join(' · ');

  const list = $('copy-list');
  list.replaceChildren();
  entries.forEach((entry) => {
    const totals = Calc.entryTotals(entry);
    const box = el('input');
    box.type = 'checkbox';
    box.checked = true;
    box.value = entry.id;
    const main = el('span', 'row-main');
    main.append(el('span', 'row-title', entryName(entry)),
      el('span', 'row-sub', [planLabel(entry), Calc.formatEntryAmount(entry), macroLine(totals)].filter(Boolean).join(' · ')));
    const label = el('label', 'row');
    label.append(box, main, el('span', 'row-kcal', Calc.fmtKcal(totals.kcal) + ' kcal'));
    const li = el('li');
    li.append(label);
    list.append(li);
  });

  $('copy-empty').textContent = 'Nothing logged on ' + Calc.weekdayDate(sourceDate) + '. Use the arrows to choose another day.';
  $('copy-empty').hidden = entries.length > 0;
  updateCopyButton();
}

// 'Planned' or 'Not eaten' for a plan in the source day, so it is clear what is being copied.
function planLabel(entry) {
  if (!Calc.isPlanned(entry)) return '';
  return entry.date < app.todayKey ? 'Not eaten' : 'Planned';
}

function checkedIds() {
  return [...$('copy-list').querySelectorAll('input:checked')].map((box) => box.value);
}

function updateCopyButton() {
  const n = checkedIds().length;
  const verb = app.planning ? 'Plan' : 'Copy';
  $('copy-submit').textContent = n ? verb + ' ' + n + (app.planning ? ' for ' : ' to ') + targetName() : verb;
  $('copy-submit').disabled = n === 0;
}

function moveSource(days) {
  sourceDate = Calc.addDays(sourceDate, days);
  renderCopy();
}

// The saved food or recipe an entry was logged from, if it is still in the Library.
function linkedItem(entry) {
  if (!entry.sourceId) return null;
  const items = entry.source === 'recipe' ? app.state.recipes : entry.source === 'food' ? app.state.foods : [];
  return items.find((item) => item.id === entry.sourceId) || null;
}

function submitCopy(e) {
  e.preventDefault();
  const ids = new Set(checkedIds());
  const chosen = sourceEntries().filter((entry) => ids.has(entry.id));
  if (chosen.length === 0) return;
  const now = Date.now();
  const copies = Calc.copyEntries(chosen, app.selectedDate, chosen.map(() => newId()), now, app.planning);
  app.state.entries.push(...copies);
  // Copying counts as using the food or recipe, so it moves up the recents list.
  copies.forEach((copy) => {
    const item = linkedItem(copy);
    if (item) item.lastUsed = now;
  });
  commit();
  $('copy-dialog').close();
  const copied = new Set(copies.map((copy) => copy.id));
  const what = plural(copies.length, 'entry', 'entries');
  toast((app.planning ? 'Planned ' + what + ' for ' : 'Copied ' + what + ' to ') + targetName() + '.', () => {
    app.state.entries = app.state.entries.filter((entry) => !copied.has(entry.id));
    commit();
  });
}

export function init() {
  $('copy-form').addEventListener('submit', submitCopy);
  $('copy-list').addEventListener('change', updateCopyButton);
  $('copy-mode').addEventListener('change', () => {
    app.planning = checkedUnit('copy-mode') === 'plan';
    updateCopyButton();
  });
  $('copy-prev').addEventListener('click', () => moveSource(-1));
  $('copy-next').addEventListener('click', () => moveSource(1));
}
