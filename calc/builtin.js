// Built-in foods: the fixed reference list in data/builtin-foods.js. The rows are passed in, so these
// stay pure. Built-in foods are never stored in the user's data: one that is logged and saved becomes
// an ordinary food of the user's, remembering its CoFID code as builtinId.

import { matchesQuery, byName } from './search.js';

const ID_PREFIX = 'cofid:';

// A row as a food-shaped object, per 100 g. Its id cannot clash with the user's own ids, which are
// random letters and digits with no colon.
export function builtinFood(row) {
  const [code, name, kcal, protein, carbs, fat, keywords] = row;
  return { id: ID_PREFIX + code, builtinId: code, name, unit: '100g', kcal, protein, carbs, fat, keywords: keywords || '' };
}

export function isBuiltin(item) {
  return !!item && typeof item.id === 'string' && item.id.startsWith(ID_PREFIX);
}

// Built-in foods matching a search, sorted by name. Nothing for a blank query, so the list only
// appears when asked for. Foods the user has already saved from the list are left out: the saved
// copy appears among their own foods instead.
export function searchBuiltin(rows, query, savedFoods, limit) {
  const q = (query || '').trim();
  if (!q) return [];
  const saved = new Set((savedFoods || []).map((f) => f.builtinId).filter(Boolean));
  return rows
    .filter((r) => !saved.has(r[0]) && matchesQuery(r[1] + ' ' + (r[6] || ''), q))
    .map(builtinFood)
    .sort(byName)
    .slice(0, limit || 30);
}

// The user's own copy of a built-in food: an ordinary food in every way, remembering where it came from.
export function foodFromBuiltin(item, id, now) {
  return {
    id,
    name: item.name,
    unit: '100g',
    kcal: item.kcal,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    builtinId: item.builtinId,
    lastUsed: now,
  };
}
