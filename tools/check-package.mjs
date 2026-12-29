// ตรวจแพ็กเกจก่อนขึ้น npm: แพ็กแบบเดียวกับ npm แล้วติดตั้งในโปรเจกต์เปล่า กับ three รุ่นเก่าสุดที่รองรับและรุ่นล่าสุด
// ทำตามหน้า "ฉากแรก" ของเว็บเอกสารทุกขั้น และฉากตัวอย่างใน skill ของตัวละคร แล้วเปิดในเบราว์เซอร์   node tools/check-package.mjs [เวอร์ชัน three...]   ต้องมี Playwright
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
// skill ที่ agent อ่าน: ต้องติดไปกับแพ็กเกจ และฉากตัวอย่างในนั้นต้องวาดได้จริง
const SKILL = '.agents/skills/making-3d-characters/SKILL.md', people = fs.readFileSync(SKILL, 'utf8').replaceAll('\r\n', '\n').match(/^```js\n([\s\S]*?)^```$/m)[1];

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
  // หน้าที่สว่างเสมอ วงแสงบนผม และแผ่นตา ก็แก้เชเดอร์แบบเดียวกัน: ทุกจุดที่แก้ต้องเจอข้อความที่จะแทน   วัสดุสีแบนไม่มีความหยาบ จึงข้ามจุดนั้นได้
  fs.writeFileSync(path.join(app, 'anime.mjs'), `import { ShaderLib } from 'three'; import { brightFace, HAIR_RING } from '${name}/look/bright.js'; import { SheetEyes } from '${name}/characters/eyes.js';
    const strict = (text, skip) => ({ replace(a, b) { const out = text.replace(a, b); if (out === text && a !== skip) throw Error('the shaders of this three version have no ' + a); return strict(out, skip); } });
    const run = (lib, patch, skip) => patch({ uniforms: {}, vertexShader: strict(lib.vertexShader, skip), fragmentShader: strict(lib.fragmentShader, skip) }), eyes = new SheetEyes();
    run(ShaderLib.physical, brightFace); run(ShaderLib.physical, eyes.patch); run(ShaderLib.basic, eyes.patch, '#include <roughnessmap_fragment>'); run(ShaderLib.basic, HAIR_RING.patch);`);
  sh('node anime.mjs', app);

  assert(fs.existsSync(path.join(app, 'node_modules', name, SKILL)), `the package has no ${SKILL}`);
  fs.writeFileSync(path.join(src, 'people.js'), people);
  fs.writeFileSync(path.join(app, 'people.mjs'), `import { bundle, page } from '${name}/bundle'; page(await bundle('src/people.js'), 'src/index.html', 'dist/people.html');`);
  sh('node people.mjs', app);

  let three;
  for (const [file, what] of [['index', 'the first scene'], ['people', 'the character in the skill']]) {
    const page = await browser.newPage({ viewport: { width: 900, height: 560 } }), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' || /Multiple instances/.test(m.text())) errors.push(m.text().slice(0, 400)); });
    await page.goto('file://' + path.join(app, 'dist', file + '.html'));
    await page.waitForSelector('canvas');
    await page.waitForTimeout(4000);
    const at = path.join(tmp, `${version}-${file}.png`), shot = await page.screenshot({ path: at });
    three = await page.evaluate('__THREE__');
    assert.deepEqual(errors, [], `three r${three}: ${what}`);
    assert(shot.length > 60e3, `three r${three}: the picture of ${what} is almost blank, see ${at}`);
    await page.close();
  }
  console.log(`three r${three}: installs, all ${files.length} files load, the first scene and the character in the skill draw`);
}
await browser.close();
if (process.env.KEEP) console.log('kept in', tmp); else fs.rmSync(tmp, { recursive: true });
