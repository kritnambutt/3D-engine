// เรนเดอร์ภาพประกอบเว็บเอกสารใหม่ทั้งหมด หรือเฉพาะชื่อที่ระบุ: node tools/site-shots.mjs [ชื่อ...]   ต้องมี Playwright
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { bundle } from './bundle.mjs';
const need = (n, dirs) => { for (const d of dirs) try { return createRequire(d)(n); } catch { /* ลองที่ถัดไป */ } throw Error(`ไม่พบ ${n}`); };
const { chromium } = need('playwright', [import.meta.url, '/opt/node-tools/node_modules/']), sharp = need('sharp', [path.resolve('site') + '/']);
const HOME = 'site/src/assets/home', DOCS = 'docs/images';
const tiles = ['vehicles', 'characters', 'trees', 'buildings', 'railway', 'rooms', 'props', 'nature', 'surfaces', 'styles'].map(k => [`tile-${k}`, [HOME, k === 'vehicles' || k === 'railway' ? 1700 : 820]]), sheets = ['trees', 'buildings', 'props', 'surfaces', 'cars', 'classics'].map(k => [`parts-${k}`, [DOCS, 2000]]);
const LOOK = 'site/src/assets/looks', SCENES = ['street', 'camp', 'room'], LOOKS = ['real', 'case', 'dread', 'manga', 'anime'], looks = SCENES.flatMap(s => LOOKS.map(k => [`look-${s}-${k}`, [LOOK, 1600]]));
const JOBS = { hero: [HOME, 4104], night: [HOME, 4104], layer1: [HOME, 2000], layer2: [HOME, 2000], layer3: [HOME, 2000], 'car-parts': [DOCS, 2000], 'car-stickers': [DOCS, 2000], 'characters-anime': [DOCS, 2000], 'ink-styles': [DOCS, 1920], ...Object.fromEntries([...tiles, ...looks, ...sheets]) };
const font = fs.readFileSync('site/node_modules/@fontsource/bai-jamjuree/files/bai-jamjuree-latin-600-normal.woff2').toString('base64');
const js = await bundle('tools/site/shots.js', { minify: false }), tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shots-')), 'i.html'); fs.writeFileSync(tmp, `<meta charset=utf8><style>@font-face{font-family:Label;src:url(data:font/woff2;base64,${font})}</style><body><script>${js.replace(/<\/script/g, '<\\/script')}</script>`);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.stack)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 400)));
await p.goto('file://' + tmp); await p.evaluate('go()'); const k = +process.env.SCALE || 1; for (const d of [HOME, LOOK]) fs.mkdirSync(d, { recursive: true });
for (const n of process.argv.length > 2 ? process.argv.slice(2).filter(n => JOBS[n]) : Object.keys(JOBS)) { const [dir, W] = JOBS[n], t = Date.now(), u = await p.evaluate(([n, W]) => window.shots[n](W), [n, Math.round(W * k)]); const f = `${process.env.OUT || dir}/${n}.webp`; await sharp(Buffer.from(u.split(',')[1], 'base64')).webp({ quality: 82, alphaQuality: 90 }).toFile(f); console.log(f, (fs.statSync(f).size / 1e3).toFixed(0), 'kB', Date.now() - t, 'ms'); }
// ตารางเทียบสไตล์สำหรับหน้าเอกสารบน GitHub ประกอบจากภาพ look-* ที่มีอยู่
if (process.argv.length < 3 || process.argv.some(n => n.startsWith('look-') || n === 'styles-compare')) {
  const img = (s, k) => `<img src="data:image/webp;base64,${fs.readFileSync(`${LOOK}/look-${s}-${k}.webp`).toString('base64')}">`;
  await p.setViewportSize({ width: 2000, height: 100 }); await p.setContent(`<meta charset=utf8><style>@font-face{font-family:Label;src:url(data:font/woff2;base64,${font})}body{margin:0;background:#e4edf1;color:#16303c;font:600 30px Label;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;padding:14px;align-content:start}img{width:100%;display:block}b{font-weight:600}</style>${LOOKS.map(k => `<b>${k}</b>`).join('')}${SCENES.map(s => LOOKS.map(k => img(s, k)).join('')).join('')}`);
  await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())])); await sharp(await p.screenshot({ fullPage: true })).webp({ quality: 82 }).toFile(`${DOCS}/styles-compare.webp`); console.log(`${DOCS}/styles-compare.webp`);
}
await b.close();
