// Totals per day. Only known values are summed, so a missing value is never shown as zero.

import { MACROS, isNum } from './values.js';
import { entryTotals, isPlanned } from './entries.js';

// Progress towards a daily kcal target, or null when there is no target. left and over are
// worked out from the rounded total, so the numbers shown always add up to the target.
// percent (0-100) is for the progress bar.
export function targetProgress(kcal, target) {
  if (!isNum(target) || Math.round(target) < 1) return null;
  const total = Math.round(isNum(kcal) ? kcal : 0);
  const goal = Math.round(target);
  return {
    percent: Math.min(100, Math.max(0, total / goal * 100)),
    left: Math.max(0, goal - total),
    over: Math.max(0, total - goal),
  };
}

// Progress towards the target for a day with a plan: eaten food plus what is still planned.
// Rounded like targetProgress, so the shown eaten, planned and left (or over) add up to the target.
// percent is the eaten part of the bar and plannedPercent the planned part after it (0-100 in all).
// eatenOver is true when the eaten food alone is over the target.
export function planProgress(eatenKcal, plannedKcal, target) {
  if (!isNum(target) || Math.round(target) < 1) return null;
  const eaten = Math.round(isNum(eatenKcal) ? eatenKcal : 0);
  const planned = Math.round(isNum(plannedKcal) ? plannedKcal : 0);
  const goal = Math.round(target);
  const percent = Math.min(100, Math.max(0, eaten / goal * 100));
  return {
    percent: percent,
    plannedPercent: Math.min(100 - percent, Math.max(0, planned / goal * 100)),
    planned: planned,
    left: Math.max(0, goal - eaten - planned),
    over: Math.max(0, eaten + planned - goal),
    eatenOver: eaten > goal,
  };
}

// A day's entries in three groups, each in the order logged: eaten; planned (today or later);
// and notEaten, plans left unmarked on a day that is over. Only eaten counts in totals.
export function splitDay(entries, date, todayKey) {
  const day = entriesForDate(entries, date);
  const plans = day.filter(isPlanned);
  const past = date < todayKey;
  return {
    eaten: day.filter((e) => !isPlanned(e)),
    planned: past ? [] : plans,
    notEaten: past ? plans : [],
  };
}

// Average kcal per logged day from `from` to `to` (inclusive). Only days with at least one
// entry count, and only days before todayKey, because today is not finished yet.
// Returns { days, average }; average is null when no day counts.
export function averageKcal(entries, from, to, todayKey) {
  const totals = dailyKcal(entries);
  let days = 0;
  let sum = 0;
  for (const [date, kcal] of Object.entries(totals)) {
    if (date >= from && date <= to && date < todayKey) {
      days++;
      sum += kcal;
    }
  }
  return { days: days, average: days ? sum / days : null };
}

// The most recent date before key that has at least one entry, or null if there is none.
export function previousLoggedDay(entries, key) {
  let best = null;
  for (const e of entries) {
    if (e.date < key && (best === null || e.date > best)) best = e.date;
  }
  return best;
}

export function entriesForDate(entries, key) {
  return entries
    .filter((e) => e.date === key)
    .sort((a, b) => (a.created || 0) - (b.created || 0));
}

// Sums only known values. Each macro reports how many entries had a value,
// and total is null when none did, so a missing value is never shown as zero.
export function sumEntries(entries) {
  const result = { count: entries.length, kcal: 0 };
  MACROS.forEach((k) => { result[k] = { total: null, known: 0 }; });
  entries.forEach((entry) => {
    const t = entryTotals(entry);
    if (isNum(t.kcal)) result.kcal += t.kcal;
    MACROS.forEach((k) => {
      if (isNum(t[k])) {
        result[k].total = (result[k].total || 0) + t[k];
        result[k].known += 1;
      }
    });
  });
  return result;
}

// 'none' (no entry has it), 'partial' (some do) or 'complete'.
export function macroStatus(macroTotal, count) {
  if (macroTotal.known === 0) return 'none';
  return macroTotal.known < count ? 'partial' : 'complete';
}

// { 'YYYY-MM-DD': planned kcal } for every date with at least one plan, for the calendar.
export function dailyPlannedKcal(entries) {
  const totals = {};
  for (const e of entries) {
    if (!isPlanned(e)) continue;
    const kcal = entryTotals(e).kcal;
    totals[e.date] = (totals[e.date] || 0) + (isNum(kcal) ? kcal : 0);
  }
  return totals;
}

// { 'YYYY-MM-DD': total kcal } for every date that has at least one entry.
export function dailyKcal(entries) {
  const totals = {};
  for (const e of entries) {
    if (isPlanned(e)) continue; // eaten only
    const kcal = entryTotals(e).kcal;
    totals[e.date] = (totals[e.date] || 0) + (isNum(kcal) ? kcal : 0);
  }
  return totals;
}
