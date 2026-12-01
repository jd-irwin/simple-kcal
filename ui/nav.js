// Navigation: switching tabs, choosing the day, and redrawing screens.
// Screens register their render function here, so nothing else needs to import every screen.

import Calc from '../calc/index.js';
import { app, onChange } from './store.js';
import { $ } from './dom.js';

const BANNER_SCREENS = ['today', 'settings'];

let currentScreen = 'today';
// Screen name -> { render, onShow }, in registration order. render redraws the screen from
// app.state; onShow, if given, runs each time the screen is opened.
const renderers = new Map();

export function registerScreen(name, renderFn, onShow) {
  renderers.set(name, { render: renderFn, onShow: onShow || null });
}

function hasData() {
  const c = Calc.countData(app.state);
  return c.foods + c.recipes + c.entries > 0;
}

function renderBanner() {
  const stale = hasData() && Calc.isBackupStale(app.state.settings.lastBackup, Date.now());
  $('backup-banner').hidden = !(stale && BANNER_SCREENS.includes(currentScreen));
}

// Redraws every screen. Cheap at this size, and it keeps every screen in step with the data.
export function render() {
  renderers.forEach((screen) => screen.render());
  renderBanner();
}

export function showScreen(name) {
  currentScreen = name;
  document.querySelectorAll('.screen').forEach((node) => {
    node.hidden = node.dataset.screen !== name;
  });
  document.querySelectorAll('.tabbar [data-tab]').forEach((btn) => {
    if (btn.dataset.tab === name) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
  const screen = renderers.get(name);
  if (screen) {
    if (screen.onShow) screen.onShow();
    screen.render();
  }
  renderBanner();
  window.scrollTo(0, 0);
}

// Food added to a future day is planned and anything else is logged, until the Log/Plan switch
// on Add says otherwise. Called whenever Add (or Cook again) is opened.
export function resetPlanning() {
  app.planning = app.selectedDate > app.todayKey;
}

export function setDate(key) {
  app.selectedDate = key;
  render();
}

// If the app was left open past midnight and was showing "today", move it to the new today.
function checkDayChange() {
  const now = Calc.dateKey(new Date());
  if (now === app.todayKey) return;
  if (app.selectedDate === app.todayKey) app.selectedDate = now;
  app.todayKey = now;
  render();
}

export function init() {
  onChange(render);
  document.querySelector('.tabbar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]');
    if (!btn) return;
    // The Today tab always opens today, whichever day was being looked at. (Opening a day from
    // History, or logging to a past day, goes to the Today screen without resetting the date.)
    if (btn.dataset.tab === 'today') {
      checkDayChange();
      setDate(app.todayKey);
    }
    showScreen(btn.dataset.tab);
  });
  $('backup-banner').addEventListener('click', () => showScreen('settings'));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkDayChange();
  });
}
