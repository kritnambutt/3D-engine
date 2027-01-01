// Runs before every site build:
//   1. builds the 3D library, test drive and car parts pages and puts them in /viewer/, with the fonts they share with the site
//   2. turns docs/*.md (Thai, the only source) into the Thai pages of the site
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engine = path.resolve(site, '..');

execFileSync(process.execPath, ['tools/build.mjs'], { cwd: engine, stdio: 'inherit' });
fs.mkdirSync(path.join(site, 'public/viewer/fonts'), { recursive: true });
for (const page of ['index.html', 'test-drive.html', 'car-parts.html']) fs.copyFileSync(path.join(engine, 'dist', page), path.join(site, 'public/viewer', page));
for (const font of ['fontsource/bai-jamjuree/files/bai-jamjuree-latin-600-normal', 'fontsource/bai-jamjuree/files/bai-jamjuree-thai-600-normal', 'fontsource-variable/anuphan/files/anuphan-latin-wght-normal', 'fontsource-variable/anuphan/files/anuphan-thai-wght-normal']) fs.copyFileSync(path.join(site, `node_modules/@${font}.woff2`), path.join(site, 'public/viewer/fonts', `${path.basename(font)}.woff2`));

const REPO = 'https://github.com/kritnambutt/3D-engine';
const out = path.join(site, 'src/content/docs/th');
const SOURCES = ['assets', 'vehicles', 'scenes', 'car-parts', 'car-detail', 'characters', 'sculpting'];
// Pictures in docs/ use full addresses so they also work elsewhere. The site uses the files themselves.
const local = body => body
  .replaceAll('https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/', '../../../../../docs/images/')
  .replace(/`docs\/(assets|vehicles|scenes|car-parts|car-detail|characters|sculpting)\.md`/g, (m, page) => `[${m}](/th/${page}/)`);
const write = (slug, source, title, body, description) => {
  const head = {
    title: title.replace(/ \(?`.*$/, ''), // without the file name
    ...(description && { description }),
    editUrl: `${REPO}/edit/main/docs/${source}.md`,
    ...(/<!-- component: (CarParts|Apart) /.test(body) && { tableOfContents: false }), // the car and the layers need the width
  };
  const front = Object.entries(head).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
  // <!-- component: Name prop="value" --> ... <!-- /component --> shows src/components/Name.astro in place of the picture GitHub shows.
  const used = new Set();
  const text = local(body).replace(/<!-- component: (\w+)((?: [\w-]+="[^"]*")*) -->[\s\S]*?<!-- \/component -->/g, (_, name, props) => (used.add(name), `<${name}${props} />`));
  const imports = [...used].map(name => `import ${name} from '../../../components/${name}.astro';\n`).join('');
  const [ext, other] = used.size ? ['mdx', 'md'] : ['md', 'mdx'];
  fs.rmSync(path.join(out, `${slug}.${other}`), { force: true });
  fs.writeFileSync(path.join(out, `${slug}.${ext}`), `---\n${front}\n---\n${imports}${imports && '\n'}${text}`);
};

for (const name of SOURCES) {
  const text = fs.readFileSync(path.join(engine, 'docs', `${name}.md`), 'utf8').replaceAll('\r\n', '\n');
  const [, title, body] = text.match(/^# (.+)\n([\s\S]*)$/) ?? [];
  if (!title) throw new Error(`docs/${name}.md must start with a "# title" line`);
  // <!-- page: slug | description | part --> starts a page of its own at the "## title" below it.
  // The part is the one the page links to in the 3D library. It can be left out.
  // <!-- page: assets --> goes back to the main page.
  const [first, ...rest] = body.split(/^<!-- page: (.+) -->\n/m);
  let main = first;
  for (let i = 0; i < rest.length; i += 2) {
    const [slug, description, part] = rest[i].split(' | ');
    if (slug === name) { main += rest[i + 1]; continue; }
    const [, heading, section] = rest[i + 1].match(/^## (.+)\n([\s\S]*)$/) ?? [];
    if (!heading) throw new Error(`docs/${name}.md: "page: ${slug}" must be followed by a "## title" line`);
    write(slug, name, heading, (part ? `[หมุนดูในคลัง 3D](/th/library/?part=${part})\n\n` : '') + section.replace(/^###/gm, '##'), description);
  }
  write(name, name, title, main);
}
