// Minimal reader for an unpacked .xlsx workbook (the folder you get by unzipping it). No dependencies.
// readWorkbook(dir) -> [{ name, rows: [[cell, ...], ...] }], every cell a string ('' when empty).
// Development tool only: not part of the app.

import fs from 'node:fs';
import path from 'node:path';

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

function columnIndex(ref) {
  let n = 0;
  for (const ch of /^[A-Z]+/.exec(ref)[0]) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export function readWorkbook(dir) {
  const read = (p) => fs.readFileSync(path.join(dir, p), 'utf8');
  const shared = [...read('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map((si) => decode([...si[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  const targets = {};
  for (const r of read('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const id = /Id="([^"]+)"/.exec(r[1]);
    const target = /Target="([^"]+)"/.exec(r[1]);
    if (id && target) targets[id[1]] = target[1].replace(/^\/?xl\//, '');
  }
  return [...read('xl/workbook.xml').matchAll(/<sheet\b([^>]*)\/?>/g)].map((s) => {
    const name = decode(/name="([^"]+)"/.exec(s[1])[1]);
    const xml = read('xl/' + targets[/r:id="([^"]+)"/.exec(s[1])[1]]);
    const rows = [...xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map((row) => {
      const cells = [];
      for (const c of row[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const type = (/t="([^"]+)"/.exec(c[1]) || [])[1];
        const body = c[2] || '';
        let v = (/<v>([\s\S]*?)<\/v>/.exec(body) || [])[1];
        if (type === 's' && v !== undefined) v = shared[Number(v)];
        else if (type === 'inlineStr') v = [...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('');
        cells[columnIndex(/r="([A-Z]+\d+)"/.exec(c[1])[1])] = v === undefined ? '' : decode(String(v));
      }
      return Array.from(cells, (v) => (v === undefined ? '' : v));
    });
    return { name, rows };
  });
}
