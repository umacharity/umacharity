// Shared repo scanner for `npm run todo` and `npm run check:launch`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { placeholderRegex, OWNERS } from '../../src/lib/todo.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.astro', 'scripts', '.wrangler', '.vscode']);
// Documentation that explains the placeholder format, and generated output.
const SKIP_FILES = new Set([
  'BRIEF.md', 'README.md', 'DEPLOY.md', 'CONTENT-REQUEST.md', 'FOLLOW-UP.md', 'CLAUDE.md',
  'content-status.json', 'package-lock.json', 'a11y-report.json',
]);
const EXTENSIONS = new Set(['.md', '.mdx', '.yaml', '.yml', '.json', '.astro', '.ts', '.mjs', '.js', '.css', '.html']);

/** Every file in the repo worth scanning, as paths relative to the root. */
export function listFiles(dir = ROOT) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) out.push(...listFiles(full));
    } else if (EXTENSIONS.has(path.extname(entry.name)) && !(dir === ROOT && SKIP_FILES.has(entry.name))) {
      out.push(path.relative(ROOT, full).split(path.sep).join('/'));
    }
  }
  return out;
}

// Pages in site order, matched on the id's first part(s). Used for grouping in reports.
const PAGES = [
  ['decisions', 'Decisions'],
  ['language', 'Decisions'],
  ['site', 'Site-wide (header, footer, contact details)'],
  ['home', 'Home'],
  ['about', 'About us'],
  ['team', 'About us: team and trustees'],
  ['projects', 'Projects and programmes'],
  ['resources', 'Resource library'],
  ['youth', 'Youth Skills Programme'],
  ['portfolio', 'Portfolio access'],
  ['news', 'News'],
  ['contact', 'Contact'],
  ['legal.privacy', 'Privacy notice'],
  ['legal.cookies', 'Cookie notice'],
  ['legal.accessibility', 'Accessibility statement'],
  ['legal.safeguarding', 'Safeguarding'],
];

export function pageFor(id) {
  const i = PAGES.findIndex(([prefix]) => id === prefix || id.startsWith(`${prefix}.`));
  return i === -1 ? { page: 'Other', order: 99 } : { page: PAGES[i][1], order: i };
}

/** Find every placeholder in the repo. */
export function scanPlaceholders() {
  const items = [];
  for (const file of listFiles()) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const lines = text.split(/\r?\n/);
    lines.forEach((line, n) => {
      for (const m of line.matchAll(placeholderRegex())) {
        const id = m[2].trim();
        if (id.startsWith('<')) continue; // format examples in comments, e.g. <id>
        const { page, order } = pageFor(id);
        items.push({
          id,
          type: m[1] === 'IMG' ? 'image' : 'text',
          page,
          pageOrder: order,
          need: m[3].trim(),
          format: m[4].trim(),
          owner: m[5].trim(),
          file,
          line: n + 1,
        });
      }
    });
  }
  items.sort((a, b) => a.pageOrder - b.pageOrder || a.file.localeCompare(b.file) || a.line - b.line);
  return items;
}

/** Problems with the placeholders themselves: duplicate ids, unknown owners. */
export function placeholderProblems(items) {
  const problems = [];
  const seen = new Map();
  for (const it of items) {
    if (!OWNERS.includes(it.owner)) problems.push(`${it.file}:${it.line} unknown owner "${it.owner}" for ${it.id}`);
    if (seen.has(it.id)) problems.push(`${it.file}:${it.line} duplicate id ${it.id} (also at ${seen.get(it.id)})`);
    else seen.set(it.id, `${it.file}:${it.line}`);
  }
  return problems;
}
