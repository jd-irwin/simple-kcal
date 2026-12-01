// Today screen: the selected day's totals and entries.

import Calc from '../calc/index.js';
import { app } from './store.js';
import { showScreen, setDate, registerScreen } from './nav.js';
import { MACROS, MACRO_NAMES, macroLine, entryName } from './text.js';
import { $, makeRow } from './dom.js';
import { openEntry } from './entry.js';
import { openCopy } from './copy.js';

// The progress bar under the total: what has been eaten, then (lighter) what is still planned.
// Hidden when no target is set.
function renderTarget(eatenKcal, plannedKcal) {
  const target = app.state.targetKcal;
  const p = Calc.planProgress(eatenKcal, plannedKcal, target);
  $('target').hidden = !p;
  if (!p) return;
  const over = p.over > 0;
  $('target').classList.toggle('is-over', p.eatenOver);
  $('target').classList.toggle('plan-over', over && !p.eatenOver);
  $('target-fill').style.width = p.percent + '%';
  $('target-plan').style.width = p.plannedPercent + '%';
  $('target-bar').setAttribute('aria-valuenow', String(p.percent));
  const parts = ['Target ' + Calc.fmtKcal(target) + ' kcal'];
  if (p.planned > 0) parts.push(p.planned + ' planned', over ? 'plan is ' + p.over + ' over' : p.left + ' left');
  else parts.push(over ? p.over + ' over' : p.left + ' left');
  // Each part keeps its words together, so a long line wraps only between parts.
  $('target-text').textContent = parts.map((part) => part.replace(/ /g, '\u00a0')).join(' · ');
}

function entryRow(entry) {
  const totals = Calc.entryTotals(entry);
  const sub = [Calc.formatEntryAmount(entry), macroLine(totals)].filter(Boolean).join(' · ');
  return makeRow(entryName(entry), sub, Calc.fmtKcal(totals.kcal) + ' kcal', () => openEntry(entry));
}

// Plans for today or later ("Planned"), or plans left unmarked on a past day ("Not eaten").
// Neither counts in the day's totals.
function renderPlanned(day) {
  const past = day.notEaten.length > 0;
  const plans = past ? day.notEaten : day.planned;
  $('planned-section').hidden = plans.length === 0;
  $('planned-title').textContent = past ? 'Not eaten' : 'Planned';
  $('planned-kcal').textContent = '· ' + Calc.fmtKcal(Calc.sumEntries(plans).kcal) + ' kcal';
  $('planned-note').hidden = !past;
  const list = $('planned-list');
  list.replaceChildren();
  plans.forEach((entry) => list.append(entryRow(entry)));
}

function renderToday() {
  $('day-title').textContent = Calc.dayTitle(app.selectedDate, app.todayKey);
  // A named day (Today, Yesterday, Tomorrow) also shows its date underneath.
  $('day-subtitle').textContent = Calc.isNamedDay(app.selectedDate, app.todayKey) ? Calc.weekdayDate(app.selectedDate) : '';

  // Totals count eaten food only; plans are shown separately.
  const day = Calc.splitDay(app.state.entries, app.selectedDate, app.todayKey);
  const totals = Calc.sumEntries(day.eaten);
  $('total-kcal').textContent = Calc.fmtKcal(totals.kcal);
  renderTarget(totals.kcal, Calc.sumEntries(day.planned).kcal);

  const notes = [];
  MACROS.forEach((k) => {
    const t = totals[k];
    $('total-' + k).textContent = t.total === null ? '–' : Calc.fmtMacro(t.total) + ' g';
    if (Calc.macroStatus(t, totals.count) === 'partial') {
      notes.push(MACRO_NAMES[k] + ' from ' + t.known + ' of ' + totals.count + ' entries');
    }
  });
  $('macro-note').textContent = notes.join('. ') + (notes.length ? '.' : '');
  $('macro-note').hidden = notes.length === 0;

  const list = $('entry-list');
  list.replaceChildren();
  day.eaten.forEach((entry) => list.append(entryRow(entry)));
  renderPlanned(day);
  $('entry-empty').hidden = day.eaten.length > 0 || day.planned.length > 0 || day.notEaten.length > 0;
}

export function init() {
  registerScreen('today', renderToday);
  $('prev-day').addEventListener('click', () => setDate(Calc.addDays(app.selectedDate, -1)));
  $('next-day').addEventListener('click', () => setDate(Calc.addDays(app.selectedDate, 1)));
  $('day-title-btn').addEventListener('click', () => setDate(app.todayKey));
  $('today-add').addEventListener('click', () => showScreen('add'));
  $('copy-btn').addEventListener('click', openCopy);
}
