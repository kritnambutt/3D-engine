// ตรวจคนขับ จอแข่ง และที่ปัดน้ำฝนกับรถทุกรุ่น: node tools/check-driver.mjs [รหัสรถ ...]
//   มือสองข้างอยู่บนพวงมาลัยทุกมุม แขนยาวพอ หมวกไม่ทะลุหลังคา จอไม่บังถนน ใบปัดไม่เลยขอบกระจก พวงมาลัยไม่จมแผงหน้าปัด
//   ห้องแรลลี่: คนบอกทางจับสมุดอยู่ทุกจังหวะที่พลิกหน้า สมุดไม่จมแผงหน้าปัด หมวกมีปีกไม่ชนหลังคา คันโยกไม่ชนแผงสวิตช์
import * as THREE from 'three'; import { MODELS } from '../src/vehicles/models.js'; import { chassis } from '../src/vehicles/chassis.js'; import { createDriver } from '../src/vehicles/driver.js'; import { createCockpit } from '../src/vehicles/cockpit.js'; import { bladeReach, createWipers } from '../src/vehicles/wipers.js'; import { GLOVE } from '../src/vehicles/glove-mesh.js';
const ink = new Proxy({}, { get: () => () => ({ width: 0 }), set: () => true }); globalThis.document ||= { createElement: () => ({ getContext: () => ink }) }; // สมุดของคนบอกทางวาดลง canvas ที่นี่ไม่มีเบราว์เซอร์ ใช้ของเปล่าแทน
const D = Math.PI / 180, ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MODELS), bad = [], most = {}, note = (k, id, v, ok, unit) => { if (!most[k] || v > most[k][0]) most[k] = [v, id, unit]; if (!ok) bad.push(`${id} ${k} ${v.toFixed(3)} ${unit}`); }, V = new THREE.Vector3(); let ms = 0, n = 0;
for (const id of ids) { const C = chassis(MODELS[id]), { S } = C, race = S.d.type === 'race', Q = createDriver(C), arms = Q.root.getObjectByName('DriverArms').geometry.attributes.position, hands = Q.root.getObjectByName('DriverHands'), half = arms.count / 2;
  for (let a = -130; a <= 130; a += 10) { const t = performance.now(); Q.step(a * D); ms += performance.now() - t; n++; Q.root.updateMatrixWorld(true); for (const s of [1, -1]) { const w = Q.wrist(s, a * D), o = s > 0 ? 0 : half; /* วงสุดท้ายของแขนต้องอยู่ที่ข้อมือ */ let c = [0, 0, 0]; const k = 15; for (let i = 0; i < k; i++) { const j = o + half - k + i; c = c.map((v, q) => v + arms.array[j * 3 + q] / k); } note('แขนห่างข้อมือ', id, Math.hypot(...c.map((v, q) => v - w[q])), Math.hypot(...c.map((v, q) => v - w[q])) < .012, 'ม.'); V.set(GLOVE.wrist[0] * s, GLOVE.wrist[1], GLOVE.wrist[2]).applyMatrix4(hands.matrixWorld); note('มือหลุดจากพวงมาลัย', id, V.distanceTo(new THREE.Vector3(...w)), V.distanceTo(new THREE.Vector3(...w)) < .001, 'ม.');
    const seat = Q.seat, sh = [seat.sh[0] + s * .172, seat.sh[1] - .03, seat.sh[2]], r = (Math.hypot(...sh.map((v, q) => v - w[q])) - .1) / .562; /* ไหล่ยื่นตามได้ 10 ซม. */ note('ยืดแขน', id, r, r < 1.02, 'เท่าของความยาวแขน'); } }
  const E = C.eye, h = Q.seat.head, roof = Math.min(...[-.12, 0, .1].map(z => S.roof(h[2] + z))); note('หมวกชนหลังคา', id, h[1] + .158 - roof, race || h[1] + .158 - roof < 0, 'ม.'); // ใช้ขอบของจอจริง รวมทั้งกรณีเปลี่ยนตำแหน่งหรือขนาดจอ
  for (const wheel of ['race', 'round']) {
    const K = createCockpit(chassis(MODELS[id], { race: true }), { wheel }), face = K.screen;
    face.updateMatrix();
    const top = V.set(0, face.geometry.parameters.height / 2 + .012, 0).applyMatrix4(face.matrix);
    const deg = Math.atan2(top.y - E[1] - .01, top.z - E[2]) / D;
    note('ขอบบนจอ ' + wheel, id, deg, deg < -10, 'องศาจากระดับตา');
    K.dispose();
  }
  const w = Q.seat.wheel, W = createWipers(C), G = W.glass;
  for (const b of W.blades) {
    const [x, v, r0, , a0, a1] = b;
    for (let i = 0; i <= 48; i++) {
      const a = a0 + (a1 - a0) * i / 48;
      for (const r of [r0, bladeReach(G, b, a)]) {
        const px = Math.abs(x + Math.cos(a) * r), pv = v + Math.sin(a) * r;
        if (pv < 0) continue;
        note('ใบปัดเลยข้างกระจก', id, px - G.w(Math.min(pv, G.len)), px <= G.w(Math.min(pv, G.len)) + .003, 'ม.');
        note('ใบปัดเลยขอบบน', id, pv - G.len, pv < G.len, 'ม.');
      }
    }
  }
  // ตรวจแนวที่มองถนนจากเสาข้างคนขับผ่านระดับตา ไปจนเกือบกลางรถ
  const [x, v, inner, , start, end] = W.blades[0];
  for (let j = 8; j <= 94; j += 2) {
    const y = G.len * j / 100, edge = Math.sign(E[0]) * G.w(y);
    const gap = Math.abs(edge - x - (y - v) / Math.tan(end));
    note('ระยะปลายแนวปัดถึงเสา', id, gap, gap < .05, 'ม.');
    for (const u of [.93, .75, .5, .25, .12]) {
      const dx = edge * u - x, a = Math.atan2(y - v, dx), r = Math.hypot(dx, y - v), f = (a - start) / (end - start);
      if (r < inner || r > bladeReach(G, W.blades[0], a) || f < 0 || f > 1) bad.push(id + ' แนวปัดไม่ถึงฝั่งคนขับ ' + u + ' ที่ความสูง ' + j + '%');
    }
  }
  Q.dispose(); W.dispose(); if (race) continue;
  // แผงหน้าปัดของรถแข่งต้องอยู่หน้ามือที่กำพวงมาลัย
  { const A = chassis(MODELS[id], { race: true }).cab; if (!MODELS[id].cockpit) note('พวงมาลัยจมแผงหน้าปัด', id, w[2] + .03 - A.zD, w[2] + .03 - A.zD < 0, 'ม.'); }
  const B = chassis(MODELS[id], { bare: true }), A = B.cab, zp = A.zD - .036 - .037; note('คันโยกชนแผงสวิตช์', id, w[2] + .055 + .023 - zp, w[2] + .055 + .023 - zp < .012, 'ม.'); if (Math.abs(E[0]) <= .24) continue;
  const P = createDriver(B, { job: 'notes', suit: { rally: true } }), q = P.seat, up = .106 * Math.cos(q.tilt), out = .106 * Math.sin(q.tilt) + .012; note('สมุดจมแผงหน้าปัด', id, q.wheel[2] + out - A.zD, q.wheel[2] + out - A.zD < .02 || q.wheel[1] + up < S.d.yC - .34, 'ม.'); const r2 = Math.min(...[-.12, 0, .1, .2].map(z => S.roof(q.head[2] + z))); note('หมวกคนบอกทางชนหลังคา', id, q.head[1] + .158 - r2, q.head[1] + .158 - r2 < 0, 'ม.');
  const look = Math.atan2(q.E[1] - q.wheel[1], q.wheel[2] - q.E[2]) / D; note('ก้มอ่านสมุด', id, look, look < 68, 'องศา'); const pa = P.root.getObjectByName('NotesArms').geometry.attributes.position, palm = P.root.getObjectByName('NotesPalm'), left = P.root.getObjectByName('NotesHands'), h2 = pa.count / 2; for (let f = 0; f <= 1; f += .125) { if (f) { if (f === .125) P.flip(g => g.fillRect(0, 0, 1, 1)); P.step(0, null, .62 / 8); } else P.step(0, null, 1 / 60); P.root.updateMatrixWorld(true);
    for (const [k, hand] of [[1, left], [-1, palm]]) { const b = GLOVE.book.wrist; V.set(b[0] * k, b[1], b[2]).applyMatrix4(hand.matrixWorld); const o = k > 0 ? 0 : h2; let c = [0, 0, 0]; for (let i = 0; i < 15; i++) { const j = o + h2 - 15 + i; c = c.map((v, n) => v + pa.array[j * 3 + n] / 15); } const gap = Math.hypot(c[0] - V.x, c[1] - V.y, c[2] - V.z), sh = [q.sh[0] + k * .172, q.sh[1] - .03, q.sh[2]], far = (Math.hypot(sh[0] - V.x, sh[1] - V.y, sh[2] - V.z) - .1) / .562; note('แขนคนบอกทางห่างข้อมือ', id, gap, gap < .012, 'ม.'); note('ยืดแขนคนบอกทาง', id, far, far < 1.02, 'เท่าของความยาวแขน'); } } P.dispose(); }
console.log(`${ids.length} รุ่น  คิดท่าแขน ${(ms / n).toFixed(2)} ms ต่อภาพ`); for (const [k, [v, id, u]] of Object.entries(most)) console.log(`${k}: มากสุด ${v.toFixed(3)} ${u} (${id})`); console.log(bad.length ? `ไม่ผ่าน ${bad.length}\n` + [...new Set(bad)].slice(0, 40).join('\n') : 'ผ่านทุกข้อ'); process.exit(bad.length ? 1 : 0);
