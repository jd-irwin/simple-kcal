// The built-in food list (data/builtin-foods.js, from CoFID) and the functions that search and save it.

import assert from 'node:assert/strict';
import Calc from '../calc/index.js';
import { test } from './harness.js';
import { BUILTIN_FOODS, BUILTIN_SOURCE } from '../data/builtin-foods.js';

// Foods whose energy legitimately comes from something other than protein, carbohydrate and fat,
// with the reason. Anything else outside the cross-check below is treated as a copying mistake.
const ENERGY_EXCEPTIONS = {
  '17-339': 'vinegar: its energy is from acetic acid',
};

test('every built-in food is a valid, unique row', () => {
  assert.ok(BUILTIN_FOODS.length >= 200, 'about 250 basics: ' + BUILTIN_FOODS.length);
  const codes = new Set();
  const names = new Set();
  for (const row of BUILTIN_FOODS) {
    const [code, name, kcal, protein, carbs, fat, keywords] = row;
    assert.equal(row.length, 7, code);
    assert.match(code, /^\d{2}-\d{3,4}$/, 'CoFID code: ' + code);
    assert.ok(!codes.has(code), 'code listed twice: ' + code);
    codes.add(code);
    assert.ok(typeof name === 'string' && name.trim() === name && name.length > 2, 'name: ' + code);
    assert.ok(!names.has(name), 'name listed twice: ' + name);
    names.add(name);
    assert.ok(Number.isFinite(kcal) && kcal >= 0 && kcal <= 900, 'kcal per 100 g: ' + name);
    // Up to 110: CoFID counts carbohydrate as the simple sugars it breaks down into, which adds water
    // weight, so pure sugar is listed at 105 g per 100 g.
    for (const v of [protein, carbs, fat]) {
      assert.ok(v === null || (Number.isFinite(v) && v >= 0 && v <= 110), 'grams per 100 g: ' + name);
    }
    assert.equal(typeof keywords, 'string', 'keywords: ' + name);
  }
  assert.ok(BUILTIN_SOURCE.includes('Open Government Licence v3.0'), 'credits the source and licence');
});

test('built-in calories agree with protein, carbohydrate and fat (catches copying mistakes)', () => {
  // UK factors as used by CoFID: protein 4, carbohydrate (monosaccharide equivalent) 3.75, fat 9.
  const off = [];
  for (const [code, name, kcal, p, c, f] of BUILTIN_FOODS) {
    if (p === null || c === null || f === null || ENERGY_EXCEPTIONS[code]) continue;
    const estimate = 4 * p + 3.75 * c + 9 * f;
    if (Math.abs(kcal - estimate) > Math.max(10, 0.15 * kcal)) off.push(name + ': ' + kcal + ' kcal, macros give ' + Math.round(estimate));
  }
  assert.deepEqual(off, []);
  for (const code of Object.keys(ENERGY_EXCEPTIONS)) {
    assert.ok(BUILTIN_FOODS.some((r) => r[0] === code), 'exception still in the list: ' + code);
  }
});

const rows = [
  ['14-318', 'Bananas, flesh only', 81, 1.2, 20.3, 0.1, ''],
  ['14-347', 'Bananas, raw, flesh only, weighed with skin', 51, 0.8, 12.9, 0.1, ''],
  ['18-290', 'Chicken, light meat, raw', 106, 24, 0, 1.1, 'breast'],
  ['14-326', 'Citrus fruit, soft/easy peelers, flesh only', 41, 0.9, 9.1, 0.1, 'satsuma clementine'],
];

test('builtinFood turns a row into a per-100 g food with a cofid: id', () => {
  const f = Calc.builtinFood(rows[0]);
  assert.deepEqual(f, { id: 'cofid:14-318', builtinId: '14-318', name: 'Bananas, flesh only', unit: '100g', kcal: 81, protein: 1.2, carbs: 20.3, fat: 0.1, keywords: '' });
  assert.equal(Calc.isBuiltin(f), true);
  assert.equal(Calc.isBuiltin({ id: 'k3j9x0aa', name: 'Oats' }), false);
  assert.equal(Calc.isBuiltin(null), false);
  // Logs like any food: per 100 g, scaled by grams.
  assert.equal(Calc.entryTotals(Calc.entryFromFood(f, 120, null)).kcal, 97.2);
  assert.equal(Calc.defaultQty(f, []), 100);
});

test('searchBuiltin: only when asked, by name or extra words, sorted, saved ones left out', () => {
  assert.deepEqual(Calc.searchBuiltin(rows, '', []), [], 'nothing for a blank search');
  assert.deepEqual(Calc.searchBuiltin(rows, '   ', []), []);
  assert.deepEqual(Calc.searchBuiltin(rows, 'banana', []).map((f) => f.name),
    ['Bananas, flesh only', 'Bananas, raw, flesh only, weighed with skin']);
  assert.deepEqual(Calc.searchBuiltin(rows, 'chicken breast', []).map((f) => f.builtinId), ['18-290'], 'extra words help');
  assert.deepEqual(Calc.searchBuiltin(rows, 'satsuma', []).map((f) => f.builtinId), ['14-326']);
  const saved = [{ id: 'k3j9x0aa', name: 'Bananas, flesh only', builtinId: '14-318' }];
  assert.deepEqual(Calc.searchBuiltin(rows, 'banana', saved).map((f) => f.builtinId), ['14-347'], 'saved copy replaces it');
  assert.equal(Calc.searchBuiltin(rows, 'a', [], 2).length, 2, 'limit');
});

test('foodFromBuiltin makes an ordinary food of the user\'s that remembers its CoFID code', () => {
  const food = Calc.foodFromBuiltin(Calc.builtinFood(rows[2]), 'k3j9x0aa', 5000);
  assert.deepEqual(food, { id: 'k3j9x0aa', name: 'Chicken, light meat, raw', unit: '100g', kcal: 106, protein: 24, carbs: 0, fat: 1.1, builtinId: '18-290', lastUsed: 5000 });
  assert.equal(Calc.isBuiltin(food), false);
  // It survives loading and backups like any food.
  const data = Object.assign(Calc.emptyData(), { foods: [food] });
  assert.deepEqual(Calc.parseImport(JSON.stringify(Calc.buildExport(data, 'x'))).data.foods, [food]);
});

test('the built-in list is vegan (the owner\'s choice): no animal products by name', () => {
  // Words that mean an animal product, and plant foods whose names happen to contain one.
  const animal = /\b(beef|pork|lamb|mutton|veal|chicken|turkey|duck|goose|bacon|gammon|ham|sausage|fish|cod|haddock|salmon|tuna|sardines?|mackerel|trout|prawns?|shrimps?|mussels|crab|egg|eggs|milk|cheese|butter|cream|creme|crème|yogh?urt|honey|lard|ghee|gelatine|chocolate|mayonnaise|anchov(y|ies)|pollock|coley|hake|plaice|kippers?|squid|lobster|scallops?|clams?|liver|venison|rabbit|pheasant|whey|casein|suet|dripping)\b/i;
  const plant = /peanut butter|beans, butter|milk, soya|non-dairy|coconut milk|cocoa butter|cream crackers/i;
  const flagged = BUILTIN_FOODS.map((r) => r[1]).filter((name) => animal.test(name) && !plant.test(name));
  assert.deepEqual(flagged, []);
});
