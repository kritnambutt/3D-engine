// Every link, image and #anchor inside the built site must exist. Exits with 1 if one does not.
//   node scripts/check-links.mjs [folder]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'dist');
const origin = 'https://site.test';
const pages = fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith('.html') && !f.startsWith('viewer'));
if (!pages.length) throw new Error(`no pages in ${root}`);
const ids = new Map();
const idsOf = file => {
  if (!ids.has(file)) ids.set(file, new Set([...fs.readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map(m => m[1])));
  return ids.get(file);
};
const bad = [];
let count = 0;

for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  const base = new URL(page.replace(/index\.html$/, ''), `${origin}/`);
  for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const url = new URL(raw.replaceAll('&amp;', '&'), base);
    if (url.origin !== origin) continue;
    count++;
    let file = path.join(root, decodeURIComponent(url.pathname));
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const anchor = decodeURIComponent(url.hash.slice(1));
    if (!fs.existsSync(file)) bad.push(`${page}: ${raw}`);
    else if (anchor && file.endsWith('.html') && !idsOf(file).has(anchor)) bad.push(`${page}: ${raw} (no such heading)`);
  }
}
if (bad.length) {
  console.error(`Broken links:\n  ${[...new Set(bad)].join('\n  ')}`);
  process.exit(1);
}
console.log(`links ok: ${count} links on ${pages.length} pages`);
