// Runs before every site build:
//   1. builds the 3D library and test drive pages and puts them in /viewer/
//   2. turns docs/*.md (Thai, the only source) into the Thai pages of the site
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engine = path.resolve(site, '..');

execFileSync(process.execPath, ['tools/build.mjs'], { cwd: engine, stdio: 'inherit' });
fs.mkdirSync(path.join(site, 'public/viewer'), { recursive: true });
for (const page of ['index.html', 'test-drive.html']) fs.copyFileSync(path.join(engine, 'dist', page), path.join(site, 'public/viewer', page));

for (const name of ['assets', 'vehicles', 'scenes', 'car-detail', 'characters']) {
  const text = fs.readFileSync(path.join(engine, 'docs', `${name}.md`), 'utf8');
  const [, title, body] = text.match(/^# (.+)\r?\n([\s\S]*)$/) ?? [];
  if (!title) throw new Error(`docs/${name}.md must start with a "# title" line`);
  const head = {
    title: title.replaceAll('`', ''),
    sidebar: { label: title.replace(/ \(?`.*$/, '') }, // without the file name
    editUrl: `https://github.com/kritnambutt/3D-engine/edit/main/docs/${name}.md`,
  };
  const front = Object.entries(head).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
  const linked = body.replace(/`docs\/(assets|vehicles|scenes|car-detail|characters)\.md`/g, (m, page) => `[${m}](/th/${page}/)`);
  fs.writeFileSync(path.join(site, 'src/content/docs/th', `${name}.md`), `---\n${front}\n---\n${linked}`);
}
