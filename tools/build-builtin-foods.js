// Builds data/builtin-foods.js from the official CoFID spreadsheet. Development tool only.
//
// 1. Download "McCance and Widdowson's The Composition of Foods Integrated Dataset 2021" (.xlsx) from
//    https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid
// 2. Unzip the .xlsx into a folder (it is a zip file).
// 3. node tools/build-builtin-foods.js <unzipped folder>
//
// To add foods, add their CoFID food codes to FOODS below and run it again. Values are copied from the
// "1.3 Proximates" sheet exactly; nothing is typed by hand. "Tr" (trace) becomes 0 and "N" (present but
// not known) becomes null. Foods whose energy is not known are refused, because kcal is required.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readWorkbook } from './xlsx.js';

// [CoFID food code, extra search words]. The extra words only help search find a food under a common
// name CoFID does not use (e.g. "breast" for light meat); they never change its values.
const FOODS = [
  // Fruit
  ['14-319', ''], ['14-346', ''], ['14-031', ''], ['14-025', ''], ['14-386', ''],
  ['14-318', ''], ['14-347', ''], ['14-388', ''], ['14-325', ''], ['14-382', ''],
  ['14-326', 'satsuma clementine mandarin tangerine'], ['14-348', 'satsuma clementine mandarin tangerine'],
  ['14-394', ''], ['14-384', ''], ['14-350', ''], ['14-371', 'kiwifruit'],
  ['14-378', 'mango'], ['14-354', ''], ['14-296', ''],
  ['14-327', ''], ['14-360', ''], ['14-299', ''], ['14-321', ''],
  ['14-376', ''], ['14-372', ''], ['14-391', ''], ['14-393', ''], ['14-375', ''],
  ['14-324', ''], ['14-263', ''],
  // Vegetables
  ['13-157', ''], ['13-161', 'eggplant'], ['13-514', 'french fine'], ['13-515', 'french fine'], ['13-426', 'bean sprouts'],
  ['13-164', ''], ['13-502', ''], ['13-503', ''], ['13-177', 'sprouts'],
  ['13-510', ''], ['13-581', ''], ['13-496', ''], ['13-497', ''], ['13-512', ''], ['13-513', ''],
  ['13-636', ''], ['13-627', 'zucchini'], ['13-523', ''], ['13-234', 'kale'], ['13-244', ''], ['13-624', ''],
  ['13-520', ''], ['13-505', 'button'], ['13-499', ''], ['13-591', ''], ['13-312', ''],
  ['13-438', ''], ['13-536', ''], ['13-143', 'sugarsnap'], ['13-524', 'bell red'],
  ['13-318', 'bell green'], ['13-317', 'chili'], ['13-618', ''], ['13-495', ''], ['13-489', ''], ['13-490', ''],
  ['13-491', 'jacket'], ['13-553', 'mash'], ['13-534', 'roast'], ['13-522', 'arugula'], ['13-521', ''], ['13-573', ''],
  ['13-348', ''], ['13-352', 'scallions'], ['13-355', ''], ['13-359', ''], ['13-463', ''], ['13-672', ''],
  ['13-529', 'tinned'], ['13-519', ''], ['13-517', ''], ['13-530', 'tinned chopped plum'], ['13-531', 'paste'],
  // Pulses and tofu
  ['13-670', 'chickpeas tinned'], ['13-074', 'chickpeas'], ['13-660', 'tinned'],
  ['13-559', 'tinned'], ['13-665', 'tinned'], ['13-657', ''], ['13-658', ''], ['13-089', ''], ['13-661', ''],
  ['13-570', ''],
  // Grains, flour, pasta and rice
  ['11-901', ''], ['11-902', ''], ['11-886', ''], ['11-888', ''], ['11-887', ''],
  ['11-889', ''], ['11-1045', 'cornflour cornstarch'], ['11-719', ''], ['11-724', ''], ['11-725', ''],
  ['11-716', ''], ['11-1129', ''], ['11-722', ''], ['11-718', ''], ['11-723', ''],
  ['11-788', 'oats'], ['11-857', ''], ['11-858', ''], ['11-861', ''], ['11-862', ''], ['11-866', ''], ['11-867', ''],
  ['11-878', ''], ['11-874', 'jasmine'], ['11-875', 'jasmine'], ['14-843', ''],
  // Eggs
  ['12-937', 'egg'], ['12-940', 'egg'], ['12-943', 'egg'], ['12-944', 'egg'], ['12-938', 'egg'],
  // Milk, cheese, cream and yoghurt
  ['12-596', ''], ['12-313', ''], ['12-307', ''], ['12-512', ''], ['17-685', ''], ['17-661', ''], ['17-655', ''],
  ['12-346', ''], ['12-348', ''], ['12-539', ''], ['12-355', ''], ['12-525', ''], ['12-496', ''], ['12-490', ''],
  ['12-360', ''], ['12-526', ''], ['12-176', ''], ['12-344', ''],
  ['12-332', ''], ['12-334', ''], ['12-333', ''], ['12-335', 'crème'],
  ['12-555', 'yoghurt'], ['12-184', 'yoghurt natural'], ['12-379', 'yoghurt natural'],
  // Meat
  ['18-468', ''], ['18-469', 'minced'], ['18-508', 'minced'], ['18-470', 'minced'], ['18-507', 'minced'],
  ['18-064', 'steak'], ['18-070', 'steak'], ['18-043', 'steak'], ['18-474', 'steak'], ['18-076', 'steak'],
  ['18-290', 'breast'], ['18-289', 'thigh leg'], ['18-488', ''], ['18-323', ''], ['18-330', 'breast'],
  ['18-329', 'thigh leg'], ['18-350', ''], ['18-349', 'breast'],
  ['18-481', 'minced'], ['18-476', ''], ['18-141', ''], ['18-479', ''],
  ['18-608', ''], ['18-606', 'minced'], ['18-536', ''], ['18-534', ''], ['18-521', ''], ['18-510', 'tenderloin'],
  ['18-557', ''], ['19-646', ''], ['19-497', ''], ['19-016', ''],
  // Fish and seafood
  ['16-372', ''], ['16-373', ''], ['16-375', ''], ['16-376', ''], ['16-393', ''],
  ['16-394', ''], ['16-378', ''], ['16-387', 'shrimp'], ['16-389', 'shrimp'],
  ['16-356', ''], ['16-359', ''], ['16-420', 'tinned'], ['16-401', ''], ['16-424', 'tinned'],
  ['16-395', ''], ['16-399', ''], ['16-416', 'tinned'], ['16-417', 'tinned'],
  // Fats and oils
  ['17-038', ''], ['17-041', ''], ['17-045', ''], ['17-686', ''], ['17-031', ''], ['17-043', ''], ['17-010', ''],
  // Sugar, baking and chocolate
  ['17-063', 'caster granulated'], ['17-060', ''], ['17-062', ''], ['17-050', ''], ['17-065', ''],
  ['12-545', ''], ['17-491', 'dark'], ['17-648', ''], ['17-355', ''], ['17-379', ''],
  // Nuts and seeds
  ['14-896', ''], ['14-870', ''], ['14-871', ''], ['14-811', 'cashews'], ['14-874', ''], ['14-877', ''],
  ['14-834', ''], ['14-892', ''], ['14-837', 'pecans'], ['14-839', ''], ['14-840', 'pistachios'], ['14-879', ''],
  ['14-842', ''], ['14-844', ''], ['14-845', ''], ['14-873', ''], ['14-889', ''],
  // Herbs and condiments
  ['13-804', ''], ['13-888', 'cilantro'], ['13-844', ''], ['17-654', 'mayo'], ['17-364', ''], ['17-365', ''],
  ['17-339', ''], ['17-517', 'marmite'], ['13-876', ''],
];

const SHEET = '1.3 Proximates';
const COLUMNS = { code: 'Food Code', name: 'Food Name', protein: 'Protein (g)', fat: 'Fat (g)', carbs: 'Carbohydrate (g)', kcal: 'Energy (kcal) (kcal)' };

// 'Tr' (trace) -> 0, 'N' or blank -> null, numbers tidied of spreadsheet float noise (34.076999... -> 34.077).
function value(cell) {
  const s = String(cell).trim();
  if (s === 'Tr') return 0;
  if (s === '' || s === 'N') return null;
  const n = Number(s);
  if (!Number.isFinite(n)) throw new Error('Unreadable value: ' + s);
  return Number(n.toPrecision(6));
}

const dir = process.argv[2];
if (!dir) {
  console.error('Usage: node tools/build-builtin-foods.js <unzipped CoFID .xlsx folder>');
  process.exit(2);
}
const sheet = readWorkbook(dir).find((s) => s.name === SHEET);
if (!sheet) throw new Error('No sheet named ' + SHEET);
const header = sheet.rows[0];
const col = Object.fromEntries(Object.entries(COLUMNS).map(([k, title]) => {
  const i = header.indexOf(title);
  if (i < 0) throw new Error('No column ' + title);
  return [k, i];
}));
const byCode = new Map(sheet.rows.slice(3).filter((r) => r[col.code]).map((r) => [r[col.code], r]));

const seen = new Set();
const rows = FOODS.map(([code, keywords]) => {
  if (seen.has(code)) throw new Error('Listed twice: ' + code);
  seen.add(code);
  const r = byCode.get(code);
  if (!r) throw new Error('Not in CoFID: ' + code);
  const kcal = value(r[col.kcal]);
  if (kcal === null) throw new Error('Energy not known for ' + code + ' ' + r[col.name]);
  return [code, r[col.name].trim(), kcal, value(r[col.protein]), value(r[col.carbs]), value(r[col.fat]), keywords];
});

const out = `// Built-in foods: a fixed reference list shipped with the app. It is never copied into your data or
// backups; a food you log from it is saved as an ordinary food of your own.
//
// Generated by tools/build-builtin-foods.js from McCance and Widdowson's The Composition of Foods
// Integrated Dataset 2021 (CoFID), Public Health England. Do not edit by hand: change the list in the
// tool and run it again.
// Contains public sector information licensed under the Open Government Licence v3.0.
//
// Each row: [CoFID food code, name, kcal, protein g, carbohydrate g, fat g, extra search words], all per
// 100 g. null means the value is not known (N in CoFID); a trace (Tr) is 0. CoFID carbohydrate is
// "available carbohydrate as monosaccharide equivalent", so it can read a little higher than a label.

export const BUILTIN_SOURCE = 'McCance and Widdowson\\'s The Composition of Foods Integrated Dataset 2021 (CoFID), Public Health England. Contains public sector information licensed under the Open Government Licence v3.0.';

export const BUILTIN_FOODS = [
${rows.map((r) => '  ' + JSON.stringify(r) + ',').join('\n')}
];
`;
const target = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'builtin-foods.js');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, out);
console.log('Wrote ' + rows.length + ' foods to ' + path.relative(process.cwd(), target));
