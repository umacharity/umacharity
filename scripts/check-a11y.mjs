// npm run check:a11y
// Builds the site, serves dist/ locally and runs axe-core (WCAG 2.2 A/AA rules) on every
// page at desktop and mobile widths. Uses an installed Edge or Chrome, so there's no
// browser download. Set A11Y_BROWSER=/path/to/chrome to use a specific one.
// Flags: --no-build  skip the build step.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
import { ROOT } from './lib/scan.mjs';
import project from '../project.config.mjs';

const DIST = path.join(ROOT, 'dist');
const BASE = project.base;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 375, height: 800 },
];

if (!process.argv.includes('--no-build')) {
  const r = spawnSync('npx astro build', { cwd: ROOT, stdio: 'inherit', shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

// ---- Pages to test ----
function htmlPages(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== 'admin' && e.name !== '_astro') out.push(...htmlPages(full));
    } else if (e.name.endsWith('.html')) {
      const rel = path.relative(DIST, full).split(path.sep).join('/');
      out.push(`/${rel.replace(/index\.html$/, '')}`);
    }
  }
  return out.sort();
}
const pages = htmlPages(DIST);

// ---- Static server ----
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // On github.io the site lives under /<repo>/; dist/ itself has no such folder.
  if (BASE !== '/' && p.startsWith(BASE)) p = `/${p.slice(BASE.length)}`;
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(DIST, p);
  if (!file.startsWith(DIST) || !fs.existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/html' });
    res.end(fs.readFileSync(path.join(DIST, '404.html')));
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- Browser ----
async function launch() {
  if (process.env.A11Y_BROWSER) return chromium.launch({ executablePath: process.env.A11Y_BROWSER });
  for (const channel of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel }); } catch { /* try next */ }
  }
  throw new Error('No Edge or Chrome found. Install one, or set A11Y_BROWSER to a Chromium executable.');
}
const browser = await launch();

const report = [];
let total = 0;
for (const vp of VIEWPORTS) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  for (const p of pages) {
    const page = await context.newPage();
    await page.goto(base + BASE.replace(/\/$/, '') + p, { waitUntil: 'load' });
    const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    // Horizontal scrolling at 375px breaks WCAG 1.4.10 Reflow.
    const overflow = await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth <= W + 1) return null;
      // Name the widest offenders so they're easy to fix.
      return [...document.querySelectorAll('body *')]
        .filter((e) => e.getBoundingClientRect().right > W + 1)
        .slice(-3)
        .map((e) => {
          const chain = [];
          for (let n = e; n && n !== document.body && chain.length < 4; n = n.parentElement) {
            chain.unshift(`${n.tagName.toLowerCase()}${n.classList.length ? `.${[...n.classList].join('.')}` : ''}`);
          }
          return `${chain.join(' > ')} [right=${Math.round(e.getBoundingClientRect().right)}px, width=${W}px]`;
        });
    });
    const violations = result.violations.map((v) => ({
      id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length,
      targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
    }));
    if (overflow) violations.push({ id: 'reflow', impact: 'serious', help: 'Page scrolls horizontally', nodes: overflow.length, targets: overflow });
    total += violations.length;
    report.push({ page: p, viewport: vp.name, violations });
    const status = violations.length ? `✘ ${violations.length} issue(s)` : '✔';
    console.log(`${status.padEnd(14)} ${vp.name.padEnd(8)} ${p}`);
    for (const v of violations) console.log(`    [${v.impact}] ${v.id}: ${v.help} (${v.nodes}) ${v.targets.join(' | ')}`);
    await page.close();
  }
  await context.close();
}
await browser.close();
server.close();

fs.writeFileSync(path.join(ROOT, 'a11y-report.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`\n${pages.length} pages × ${VIEWPORTS.length} viewports checked. ${total} issue(s). Details in a11y-report.json`);
process.exit(total ? 1 : 0);
