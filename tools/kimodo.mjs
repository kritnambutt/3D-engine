// แปลงไฟล์ท่าจาก Kimodo (.npz) เป็นคลิปเล็กที่ใส่ในโปรเจกต์ได้   node tools/kimodo.mjs <motion.npz> <ออก.json> [ชื่อท่า] [ที่มา]
// สร้างท่าเองด้วย Kimodo รุ่น SOMA:  kimodo_gen "A person waves hello" --model Kimodo-SOMA-RP-v1.2 --duration 4 --output motion
import fs from 'node:fs'; import { unzipSync } from 'three/examples/jsm/libs/fflate.module.js'; import { readKimodo, packClip } from '../src/characters/kimodo.js';
const [src, out, name = 'Kimodo', from] = process.argv.slice(2); if (!out) { console.log('ใส่ไฟล์ .npz และชื่อไฟล์ .json ที่จะเขียน'); process.exit(1); }
const c = readKimodo(new Uint8Array(fs.readFileSync(src)), unzipSync, { name }); if (from) c.from = from; fs.writeFileSync(out, JSON.stringify(packClip(c)) + '\n'); console.log(`${out} ${c.frames} เฟรม ${c.dur.toFixed(1)} วินาที ${(fs.statSync(out).size / 1e3).toFixed(0)} KB`);
