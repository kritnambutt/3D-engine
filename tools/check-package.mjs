// ตรวจแพ็กเกจก่อนขึ้น npm: แพ็กแบบเดียวกับ npm แล้วติดตั้งในโปรเจกต์เปล่า กับ three รุ่นเก่าสุดที่รองรับและรุ่นล่าสุด
// ทำตามหน้า "ฉากแรก" ของเว็บเอกสารทุกขั้น แล้วเปิดในเบราว์เซอร์   node tools/check-package.mjs [เวอร์ชัน three...]   ต้องมี Playwright
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const need = dirs => { for (const d of dirs) try { return createRequire(d)('playwright'); } catch { /* ลองที่ถัดไป */ } throw Error('ไม่พบ playwright'); };
const { chromium } = need([import.meta.url, '/opt/node-tools/node_modules/']);
const { name, peerDependencies } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'package-'));
const sh = (command, cwd) => execSync(command, { cwd, encoding: 'utf8', stdio: 'pipe' });

sh(`npm pack --pack-destination "${tmp}"`);
const tarball = path.join(tmp, fs.readdirSync(tmp).find(f => f.endsWith('.tgz')));
console.log(path.basename(tarball), (fs.statSync(tarball).size / 1e6).toFixed(1), 'MB');

// คำสั่งและไฟล์ทั้งหมดมาจากหน้าเอกสาร หน้านั้นจึงใช้ได้จริงเสมอ
const doc = fs.readFileSync('site/src/content/docs/start/first-scene.md', 'utf8').replaceAll('\r\n', '\n');
const [setup, main, html, build, run] = [...doc.matchAll(/^```\w+\n([\s\S]*?)^```$/gm)].map(m => m[1]);
const install = `npm install ${name} three`;
assert(setup.includes(install), `first-scene.md must say "${install}"`);

const oldest = peerDependencies.three.match(/\d[\d.]*/)[0];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const version of process.argv.length > 2 ? process.argv.slice(2) : [oldest, 'latest']) {
  const dir = path.join(tmp, version);
  fs.mkdirSync(dir);
  sh(setup.replace(install, `npm install "${tarball}" three@${version}`), dir);
  const app = path.join(dir, 'my-scene'), src = path.join(app, 'src');
  fs.mkdirSync(src);
  fs.writeFileSync(path.join(src, 'main.js'), main);
  fs.writeFileSync(path.join(src, 'index.html'), html);
  fs.writeFileSync(path.join(app, 'build.mjs'), build);
  sh(run, app);

  // ทุกไฟล์ที่แจกต้องเรียกได้ ไม่มีไฟล์ไหนอ้างถึงของที่ไม่ได้แพ็กไปด้วย
  const files = fs.readdirSync(path.join(app, 'node_modules', name, 'src'), { recursive: true }).filter(f => f.endsWith('.js'));
  fs.writeFileSync(path.join(app, 'all.js'), files.map(f => `import '${name}/${f.replaceAll('\\', '/')}';`).join('\n'));
  fs.writeFileSync(path.join(app, 'all.mjs'), `import { bundle } from '${name}/bundle'; await bundle('all.js');`);
  sh('node all.mjs', app);

  // look/light.js แก้เชเดอร์ของ three ตอนโหลด ถ้า three รุ่นใหม่เปลี่ยนข้อความในเชเดอร์ การแก้จะหายไปเงียบๆ หมอกไกลกับเงาคมใกล้ตัวหายตาม
  fs.writeFileSync(path.join(app, 'light.mjs'), `import { ShaderChunk as C } from 'three'; import '${name}/look/light.js';
    if (C.fog_fragment || !C.lights_fragment_begin.includes('vDirectionalShadowCoord[ 1 ]')) throw Error('look/light.js did not change the shaders of this three version');`);
  sh('node light.mjs', app);

  const page = await browser.newPage({ viewport: { width: 900, height: 560 } }), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' || /Multiple instances/.test(m.text())) errors.push(m.text().slice(0, 400)); });
  await page.goto('file://' + path.join(app, 'dist/index.html'));
  await page.waitForSelector('canvas');
  await page.waitForTimeout(4000);
  const shot = await page.screenshot({ path: path.join(tmp, `${version}.png`) }), three = await page.evaluate('__THREE__');
  assert.deepEqual(errors, [], `three r${three}`);
  assert(shot.length > 60e3, `three r${three}: the picture is almost blank, see ${tmp}/${version}.png`);
  await page.close();
  console.log(`three r${three}: installs, all ${files.length} files load, the first scene draws`);
}
await browser.close();
fs.rmSync(tmp, { recursive: true });
