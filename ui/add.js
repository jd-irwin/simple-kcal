// Add screen: search and recents over saved foods and recipes, matching built-in foods, and the ways to add.

import Calc from '../calc/index.js';
import { app } from './store.js';
import { registerScreen, resetPlanning } from './nav.js';
import { RECENTS_LIMIT, dayName } from './text.js';
import { $, el, foodRow, recipeRow, checkedUnit, checkRadio } from './dom.js';
import { openAmount } from './amount.js';
import { openQuick } from './entry.js';
import { openNewFood } from './food.js';
import { openNewRecipe } from './recipe.js';
import { BUILTIN_FOODS } from '../data/builtin-foods.js';

function renderAdd() {
  checkRadio('add-mode', app.planning ? 'plan' : 'log');
  $('add-date-note').textContent = (app.planning ? 'Planning for ' : 'Adding to ') + dayName(app.selectedDate, app.todayKey) + '.';
  const query = $('food-search').value.trim();
  let items = Calc.searchRecent(app.state.foods.concat(app.state.recipes), query);
  if (!query) items = items.slice(0, RECENTS_LIMIT);
  $('food-list-heading').textContent = query ? 'Matches' : 'Recent';
  $('food-list-heading').hidden = items.length === 0;

  const list = $('food-results');
  list.replaceChildren();
  items.forEach((item) => {
    if (Calc.isRecipe(item)) {
      const d = Calc.defaultRecipeAmount(item, app.state.entries);
      list.append(recipeRow(item, () => openAmount(item), Calc.formatAmount(d.quantity, d.unit), 'Recipe'));
    } else {
      const extra = Calc.formatAmount(Calc.defaultQty(item, app.state.entries), Calc.foodEntryUnit(item));
      list.append(foodRow(item, () => openAmount(item), extra));
    }
  });

  // Built-in foods only appear once something is typed, below the user's own, so Recent stays theirs.
  const builtins = Calc.searchBuiltin(BUILTIN_FOODS, query, app.state.foods);
  const builtinList = $('builtin-results');
  builtinList.replaceChildren();
  builtins.forEach((item) => {
    builtinList.append(foodRow(item, () => openAmount(item), Calc.formatAmount(Calc.defaultQty(item, app.state.entries), 'g')));
  });
  $('builtin-section').hidden = builtins.length === 0;

  const empty = $('food-empty');
  empty.replaceChildren();
  if (items.length === 0) {
    if (query) {
      empty.append(el('p', null, builtins.length
        ? 'Not what you need? Add “' + query + '” as your own.'
        : 'No saved foods or recipes match “' + query + '”.'));
      const food = el('button', 'btn btn-primary', 'Add “' + query + '” as a new food');
      food.type = 'button';
      food.addEventListener('click', () => openNewFood(query));
      const recipe = el('button', 'btn', 'Make “' + query + '” as a new recipe');
      recipe.type = 'button';
      recipe.addEventListener('click', () => openNewRecipe(query));
      empty.append(food, recipe);
    } else {
      empty.append(el('p', null, 'Nothing saved yet. Tap New food or New recipe to add one; it will appear here next time.'));
    }
  }
  empty.hidden = items.length > 0;
}

export function init() {
  registerScreen('add', renderAdd, resetPlanning);
  $('add-mode').addEventListener('change', () => {
    app.planning = checkedUnit('add-mode') === 'plan';
    renderAdd();
  });
  $('food-search').addEventListener('input', renderAdd);
  $('new-food-btn').addEventListener('click', () => openNewFood($('food-search').value.trim()));
  $('quick-add-btn').addEventListener('click', openQuick);
  $('new-recipe-btn').addEventListener('click', () => openNewRecipe($('food-search').value.trim()));
}
