// ตัวช่วยรวมไฟล์ที่ทุกโปรเจกต์ใช้ร่วมกัน (เกม แผนที่ และหน้าคลังนี้)
//   import { bundle, page } from '@kritnambutt/3d-engine-kit/bundle';
//   const js = await bundle('src/main.js');  page(js, 'src/index.html', 'dist/index.html');
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { deflateSync } from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { b85 } from '../src/look/b85.js';
const B85 = fileURLToPath(new URL('../src/look/b85.js', import.meta.url));
export const base = { bundle: true, minify: !process.env.DEV, format: 'iife', write: false, target: 'es2022', charset: 'utf8' };
export const loader = { '.json': 'json', '.webp': 'dataurl', '.wav': 'dataurl' };
// ใช้ three ของโปรเจกต์ที่กำลังสร้างชุดเดียว ไม่ปนกับชุดที่ติดมากับ 3d-engine
export const oneThree = { name: 'one-three', setup(b) { b.onResolve({ filter: /^three($|\/)/ }, a => a.pluginData === 'own' ? null : b.resolve(a.path, { resolveDir: process.cwd(), kind: a.kind, pluginData: 'own' })); } };
export const pack = { name: 'pack', setup(b) {
  // Compress the catalogue as data only. Each record is still editable in its own module.
  const jsonModule = (bytes, name = 'default') => {
    const data = b85(deflateSync(bytes, {level:9}));
    return { loader: 'js', contents: `import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
      import { un85 } from ${JSON.stringify(B85)};
      export ${name} JSON.parse(new TextDecoder().decode(unzlibSync(un85(${JSON.stringify(data)}))))` };
  };
  b.onLoad({ filter: /\.(osm|bike)\.json$/ }, a => jsonModule(fs.readFileSync(a.path)));
  b.onLoad({ filter: /vehicles[\\/]motorcycles[\\/]index\.js$/ }, async a => {
    const url = new URL('../src/vehicles/motorcycles/index.js', import.meta.url);
    if (a.path !== fileURLToPath(url)) return;
    const { BIKES } = await import(url.href);
    return jsonModule(JSON.stringify(BIKES), 'const BIKES =');
  });
  // ไฟล์แสงบีบอัดมาแล้ว เก็บเป็นตัวอักษรฐาน 85 (พอง 25% แทน 33% ของ base64)
  b.onLoad({ filter: /\.bin$/ }, a => ({ contents: 'export default ' + JSON.stringify(b85(fs.readFileSync(a.path))), loader: 'js' }));
  // ภาพพื้นผิวก็เหมือนกัน ประกอบกลับเป็น data URL เดิมทุกตัวอักษรตอนเปิดหน้า
  b.onLoad({ filter: /\.webp$/ }, a => ({ contents: `import { un85 } from ${JSON.stringify(B85)}; const b = un85(${JSON.stringify(b85(fs.readFileSync(a.path)))}); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); export default 'data:image/webp;base64,' + btoa(s)`, loader: 'js' }));
  // import code from 'worker:./x.js' หรือ 'worker:@kritnambutt/3d-engine-kit/vehicles/worker.js' = โค้ดของ worker ทั้งก้อนเป็นข้อความ บีบไว้ในไฟล์แล้วคลายตอนเปิดหน้า เพราะข้อมูลรถทุกรุ่นอยู่ในนั้นซ้ำกับตัวหลัก
  b.onResolve({ filter: /^worker:/ }, async a => { const r = await b.resolve(a.path.slice(7), { resolveDir: a.resolveDir, kind: 'import-statement' }); return r.errors.length ? { errors: r.errors } : { path: r.path, namespace: 'worker' }; }); b.onLoad({ filter: /.*/, namespace: 'worker' }, async a => ({ contents: `import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js'; import { un85 } from ${JSON.stringify(B85)}; export default new TextDecoder().decode(unzlibSync(un85(${JSON.stringify(b85(deflateSync((await build({ ...base, entryPoints: [a.path], plugins: [oneThree] })).outputFiles[0].contents, { level: 9 })))})))`, loader: 'js', resolveDir: process.cwd() })); } };
export const bundle = async (entry, o = {}) => (await build({ ...base, entryPoints: [entry], plugins: [oneThree, pack], loader, ...o })).outputFiles[0].text;
// วางโค้ดลงใน html ตรงที่เขียน /*APP*/ ได้ไฟล์เดียว เปิดด้วยดับเบิลคลิกได้   คืนขนาดเป็นไบต์
export function page(js, html, out) { fs.mkdirSync(path.dirname(out), { recursive: true }); const t = js.replace(/<\/script/gi, '<\\/script'); fs.writeFileSync(out, fs.readFileSync(html, 'utf8').replace('/*APP*/', () => t)); return fs.statSync(out).size; }
