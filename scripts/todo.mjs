// npm run todo
// Lists every {{TODO:...}} and {{IMG:...}} placeholder, writes content-status.json
// and prints a table plus a count per owner.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, scanPlaceholders, placeholderProblems } from './lib/scan.mjs';
import { OWNERS } from '../src/lib/todo.mjs';

const items = scanPlaceholders();
const byOwner = Object.fromEntries(OWNERS.map((o) => [o, items.filter((i) => i.owner === o).length]));
const byPage = {};
for (const i of items) byPage[i.page] = (byPage[i.page] ?? 0) + 1;

const status = {
  generated: new Date().toISOString(),
  total: items.length,
  images: items.filter((i) => i.type === 'image').length,
  byOwner,
  byPage,
  items: items.map(({ pageOrder, ...rest }) => rest),
};
fs.writeFileSync(path.join(ROOT, 'content-status.json'), `${JSON.stringify(status, null, 2)}\n`);

// ---- Table ----
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const cols = [
  ['id', 34], ['page', 22], ['need', 56], ['format', 24], ['owner', 12],
];
const row = (vals) => vals.map((v, i) => cut(String(v), cols[i][1]).padEnd(cols[i][1])).join('  ');
console.log(row(cols.map((c) => c[0].toUpperCase())));
console.log(cols.map((c) => '-'.repeat(c[1])).join('  '));
for (const i of items) {
  console.log(row([i.type === 'image' ? `[img] ${i.id}` : i.id, i.page, i.need, i.format, i.owner]));
}

console.log(`\n${items.length} placeholders (${status.images} images) in ${new Set(items.map((i) => i.file)).size} files.`);
console.log('\nBy owner:');
for (const [o, n] of Object.entries(byOwner)) console.log(`  ${o.padEnd(14)} ${n}`);
console.log('\nBy page:');
for (const [p, n] of Object.entries(byPage)) console.log(`  ${p.padEnd(44)} ${n}`);

const problems = placeholderProblems(items);
if (problems.length) {
  console.log('\nProblems with placeholders:');
  for (const p of problems) console.log(`  ! ${p}`);
  process.exitCode = 1;
}
console.log('\nWrote content-status.json');
