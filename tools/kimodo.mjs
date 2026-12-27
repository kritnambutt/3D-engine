// แปลงไฟล์ท่าจาก Kimodo เป็นคลิปเล็กที่ใส่ในโปรเจกต์ได้
//   ไฟล์เดียว: node tools/kimodo.mjs <motion.npz> <ออก.json> [ชื่อท่า] [ที่มา]
//   ทั้งชุด:    node tools/kimodo.mjs <kimodo-poses.zip> <โฟลเดอร์> [ชื่อไฟล์ ...]     zip จาก tools/kimodo-poses.ipynb   ไม่ระบุชื่อ = เอาทุกท่า
// สร้างท่าเองบน Colab: เปิด tools/kimodo-poses.ipynb   หรือบนเครื่องที่มีการ์ดจอ: kimodo_gen "A person waves hello" --model Kimodo-SOMA-RP-v1.2 --duration 4 --output motion
import fs from 'node:fs'; import path from 'node:path'; import { unzipSync } from 'three/examples/jsm/libs/fflate.module.js'; import { readKimodo, readPack, packClip } from '../src/characters/kimodo.js';
const [src, out, ...rest] = process.argv.slice(2); if (!out) { console.log('ใส่ไฟล์ .npz กับชื่อไฟล์ .json หรือไฟล์ .zip กับโฟลเดอร์ที่จะเขียน'); process.exit(1); }
const save = (c, f) => { fs.writeFileSync(f, JSON.stringify(packClip(c)) + '\n'); console.log(`${f} ${c.name} ${c.frames} เฟรม ${c.dur.toFixed(1)} วินาที ${(fs.statSync(f).size / 1e3).toFixed(0)} KB`); }, data = new Uint8Array(fs.readFileSync(src));
if (/\.zip$/i.test(src)) { fs.mkdirSync(out, { recursive: true }); const L = readPack(data, unzipSync), pick = L.filter(c => !rest.length || rest.includes(c.id)), miss = rest.filter(n => !L.some(c => c.id === n)); for (const c of pick) save(c, path.join(out, c.id + '.json')); if (miss.length) { console.log('ไม่มีท่า ' + miss.join(' ')); process.exit(1); } }
else { const [name = 'Kimodo', from] = rest, c = readKimodo(data, unzipSync, { name }); if (from) c.from = from; save(c, out); }
