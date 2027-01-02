// หน้าที่ปั้นจริงแบบเก็บลงไฟล์ (GLB): ตา เปลือกตา ปาก คิ้ว และรอยชุดเดียวกับที่ live-face.js วาดในหน้าเว็บ แต่เก็บเป็นหน้าเฉยหนึ่งหน้ากับส่วนต่างของทุกสีหน้า (shape keys)
//   กะพริบตาในไฟล์จึงเป็นเปลือกตาที่ปิดลงมาจริง ปากอ้าแล้วเห็นฟันกับโพรงปาก   กล้ามเนื้อใต้ผิวปิดไว้ เพราะหัวในไฟล์อยู่นิ่ง ขอบช่องตากับช่องปากจึงติดกันสนิท
//   คณิตศาสตร์ล้วน ไม่พึ่ง three.js   หัวที่ไม่ได้เจาะช่อง (holes ใน build.js) ใช้ faceMesh ใน face.js
import { LiveFace } from './live-face.js'; import { MORPHS, askAll } from './face.js'; import { SIZE, FEEL, blendFace } from './dials.js'; import { glowHue, lidHue, irisUV } from './eyes.js'; import { lipHue } from './lips.js';
const SINK = .045, abs = Math.abs; // ชิ้นที่สีหน้านั้นไม่ใช้ถอยเข้าไปในหัวลึกเท่านี้
// คืนรายการแบบเดียวกับ faceMesh: [{ part, mat, P, N, T, C สีต่อจุด, morphs: { ชื่อ: ส่วนต่าง } }]   o = แบบตา คิ้ว ปาก เหมือน LiveFace
export function stillFace(H, grid, o = {}) {
  const f = new LiveFace(H, grid, { ...o, still: 1 }), k = H.k, v = new Float32Array(SIZE), pose = s => { f.last = null; f.draw(blendFace(v, s)); };
  // ในไฟล์เก็บทิศผิวไว้ชุดเดียว: โพรงปาก ฟัน และลิ้นเห็นเฉพาะตอนอ้าปาก จึงใช้ทิศผิวของหน้าที่กำลังร้องอา
  const INSIDE = ['mouth', 'teeth', 'tongue']; pose({ old: { aa: 1 } }); const wide = f.parts.map(p => INSIDE.includes(p.mat) ? p.N.slice() : null); pose({});
  const rest = f.parts.map((p, i) => ({ P: p.P.slice(), N: wide[i] || p.N.slice(), off: [...p.off], on: p.on })), out = f.parts.map((p, i) => ({ part: p.part, mat: p.mat, P: rest[i].P, N: rest[i].N, T: p.T, morphs: {}, ...(p.U ? { U: p.U } : p.mat === 'irisC' ? { U: irisUV() } : {}), ...(p.mat === 'skin' ? { C: p.part === 'eyes' ? lidHue(H, f.K.E) : lipHue(H, f.K.M, askAll(null).mouth) } : p.mat === 'glow' ? { C: glowHue() } : {}) }));
  // แก้มแดงของอารมณ์: แผ่นเรื่ออีกชั้นซ่อนอยู่ในหัว แล้วขึ้นมาทับชั้นเดิม
  const g = f.parts.findIndex(p => p.mat === 'glow'), rosy = g < 0 ? null : { part: 'extra', mat: 'glow', P: rest[g].P.map((x, i) => i % 3 === 2 ? x - SINK * k : x), N: rest[g].N, T: f.parts[g].T, C: glowHue(), morphs: {} };
  for (const n of MORPHS) { f.parts.forEach((p, i) => { p.P.set(rest[i].P); p.N.set(rest[i].N); p.off = [...rest[i].off]; }); pose(n in FEEL ? { feel: { [n]: 1 } } : { old: { [n]: 1 } });
    f.parts.forEach((p, i) => { const R = rest[i].P, gone = rest[i].on && !p.on, D = new Float32Array(R.length); let any = gone; if (gone) for (let j = 2; j < D.length; j += 3) D[j] = -SINK * k; else for (let j = 0; j < D.length; j++) { const d = p.P[j] - R[j]; if (abs(d) > 1e-6) { D[j] = d; any = true; } } if (any) out[i].morphs[n] = D; });
    if (rosy && f.A.blush > .05) rosy.morphs[n] = f.parts[g].P.map((x, i) => x + rosy.N[i] * .0005 * k - rosy.P[i]); }
  if (rosy) out.push(rosy); return out.filter(p => p.part !== 'extra' || Object.keys(p.morphs).length); } // รอยที่ไม่มีสีหน้าไหนใช้ไม่ต้องเก็บ
