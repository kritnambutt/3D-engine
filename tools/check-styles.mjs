// ตรวจสไตล์ภาพ (src/look/styles.js): ค่าของทุกสไตล์ใช้ได้ ทุกตัวสร้างบอกชนิดของตัวเอง และการปรับแยกชนิดไม่ปนกัน
import * as THREE from 'three';
import { LOOKS, KINDS, KNOBS, createStyle } from '../src/look/styles.js'; import { INKS } from '../src/look/ink.js';
import { classic, CLASSICS } from '../src/vehicles/classics.js'; import { buildRig } from '../src/vehicles/rig.js'; import { MODELS } from '../src/vehicles/models.js'; import { createCharacter } from '../src/characters/rig.js';
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ผ่าน  ' : '  ไม่ผ่าน ') + t); };
const inside = v => Object.entries(v).every(([k, x]) => KNOBS[k] && x >= KNOBS[k][1] && x <= KNOBS[k][2]);
for (const [id, S] of Object.entries(LOOKS)) say(S.name && S.sub && (id === 'real' ? !S.ink : S.ink === INKS[id]) && Object.entries(S.kinds).every(([k, v]) => KINDS[k] && inside(v)), `สไตล์ ${id} (${S.name}) มีชื่อ คำอธิบาย และค่าอยู่ในช่วงที่ปรับได้`);
say(classic(CLASSICS[0].id).userData.kind === 'car' && buildRig(Object.values(MODELS)[0]).root.userData.kind === 'car', 'รถยุคเก่าและรถปัจจุบันเป็นชนิด car'); say(createCharacter('mint', { lod: 1 }).root.userData.kind === 'person', 'ตัวละครเป็นชนิด person');
const fake = { getSize: v => v.set(64, 64), getDrawingBufferSize: v => v.set(64, 64), getPixelRatio: () => 1 }, s = createStyle(fake, 'case'), before = JSON.stringify(s.values('person')); s.tune('car', { line: 2, tone: 0 });
say(s.values('car').line === 2 && s.values('car').tone === 0 && s.ink.options.kinds.car.line === 2, 'ปรับรถแล้วค่าของรถเปลี่ยน'); say(JSON.stringify(s.values('person')) === before, 'ปรับรถแล้วค่าของคนไม่เปลี่ยน');
s.use('manga'); say(s.values('car').line === 1 && s.ink.options.kinds === null, 'เปลี่ยนสไตล์แล้วไม่ติดค่าของสไตล์เดิม และไม่เสียแรงเครื่องเมื่อไม่ได้ปรับ'); s.use('case'); say(s.values('car').line === 2, 'กลับมาสไตล์เดิมค่าที่ปรับไว้ยังอยู่');
const t = createStyle(fake, 'case', { tunes: JSON.parse(JSON.stringify(s.tunes)) }); say(t.values('car').line === 2, 'เก็บค่าลงไฟล์แล้วเปิดกลับมาได้ค่าเดิม'); s.reset('car'); say(s.values('car').line === LOOKS.case.kinds.car.line, 'คืนค่าเดิมได้');
let threw = 0; try { s.tune('ship', {}); } catch { threw++; } try { s.use('nope'); } catch { threw++; } say(threw === 2, 'ชื่อชนิดหรือสไตล์ที่ไม่มีจะแจ้งข้อผิดพลาด');
console.log(bad ? `ไม่ผ่าน ${bad} ข้อ` : 'ผ่านทุกข้อ'); process.exit(bad ? 1 : 0);
