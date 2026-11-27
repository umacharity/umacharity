// npm run check:launch
// Pre-launch gate. Fails if any placeholder remains, any image lacks alt text,
// any resource lacks a file size or file URL, or deployment settings are unset.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { ROOT, listFiles, scanPlaceholders, placeholderProblems } from './lib/scan.mjs';
import { hasPlaceholder } from '../src/lib/todo.mjs';
import project from '../project.config.mjs';

const failures = {};
const fail = (group, msg) => (failures[group] ??= []).push(msg);

// 1. Placeholders
const items = scanPlaceholders();
for (const i of items) fail('Placeholders remaining', `${i.id} (${i.owner}) at ${i.file}:${i.line}`);
for (const p of placeholderProblems(items)) fail('Placeholder problems', p);

// 2. Content files: images and resources
const contentFiles = listFiles().filter((f) => f.startsWith('src/content/'));

function readData(file) {
  const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (file.endsWith('.md') || file.endsWith('.mdx')) {
    const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
    return { data: m ? parse(m[1]) ?? {} : {}, body: m ? m[2] : text };
  }
  if (file.endsWith('.yaml') || file.endsWith('.yml')) return { data: parse(text) ?? {}, body: '' };
  return { data: {}, body: '' };
}

/** Walk data and call fn on every object that looks like an image ({ src, alt? }). */
function walkImages(node, where, fn) {
  if (Array.isArray(node)) node.forEach((n, i) => walkImages(n, `${where}[${i}]`, fn));
  else if (node && typeof node === 'object') {
    if ('src' in node) fn(node, where);
    for (const [k, v] of Object.entries(node)) if (k !== 'src') walkImages(v, where ? `${where}.${k}` : k, fn);
  }
}

for (const file of contentFiles) {
  let parsed;
  try {
    parsed = readData(file);
  } catch (e) {
    fail('Unreadable content files', `${file}: ${e.message}`);
    continue;
  }
  const { data, body } = parsed;

  walkImages(data, '', (img, where) => {
    const alt = typeof img.alt === 'string' ? img.alt.trim() : '';
    if (!img.src || String(img.src).trim() === '') return; // optional image left empty
    if (!alt) fail('Images missing alt text', `${file} → ${where || 'image'}`);
    else if (hasPlaceholder(alt)) fail('Images missing alt text', `${file} → ${where || 'image'} (alt is still a placeholder)`);
  });

  for (const m of body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)) {
    if (!m[1].trim()) fail('Images missing alt text', `${file} → Markdown image ${m[2]}`);
  }
  for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=\s*"[^"]+"/i.test(m[0])) fail('Images missing alt text', `${file} → HTML image ${m[0].slice(0, 60)}`);
  }

  if (file.startsWith('src/content/resources/')) {
    const size = typeof data.fileSize === 'string' ? data.fileSize.trim() : '';
    const url = typeof data.fileUrl === 'string' ? data.fileUrl.trim() : '';
    if (!size || hasPlaceholder(size)) fail('Resources missing file size or URL', `${file}: file size missing`);
    if (!url || hasPlaceholder(url)) fail('Resources missing file size or URL', `${file}: file URL missing`);
    else if (!/^https:\/\//.test(url)) fail('Resources missing file size or URL', `${file}: file URL must start with https://`);
  }
}

// 3. Templates: no <img> without alt
for (const file of listFiles().filter((f) => f.endsWith('.astro'))) {
  const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
  // Lower-case <img> only: the <Img> component requires alt text through the content schema.
  for (const m of text.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt\s*=/.test(m[0])) fail('Images missing alt text', `${file}: <img> without alt attribute`);
  }
}

// 4. Deployment settings
if (!/^[\w.-]+\/[\w.-]+$/.test(project.repo) || project.repo === 'CHARITY-ORG/REPO-NAME') fail('Deployment settings', 'project.config.mjs: repo is not set to the charity repository (owner/name)');
if (!project.customDomain) fail('Deployment settings', 'project.config.mjs: customDomain is empty, so the site would launch on the github.io address');
if (project.preview) fail('Deployment settings', 'PREVIEW is on. Set PREVIEW to false in .github/workflows/deploy.yml for the live site');
const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf8');
if (/^\s*PREVIEW:\s*['"]?true/m.test(workflow)) fail('Deployment settings', '.github/workflows/deploy.yml still builds with PREVIEW: true (banner and noindex on the live site)');

// ---- Report ----
const groups = Object.entries(failures);
if (!groups.length) {
  console.log('✔ Launch check passed: no placeholders, all images have alt text, all resources have a size and URL.');
  process.exit(0);
}
console.log('✘ Launch check failed.\n');
for (const [group, list] of groups) {
  console.log(`${group} (${list.length})`);
  const show = group === 'Placeholders remaining' ? list.slice(0, 15) : list;
  for (const msg of show) console.log(`  - ${msg}`);
  if (show.length < list.length) console.log(`  … and ${list.length - show.length} more. Run "npm run todo" for the full list.`);
  console.log('');
}
process.exit(1);
