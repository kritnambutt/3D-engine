// รถคันที่แตะ: เปลี่ยนจากรูปทรงชิ้นเดียวเป็นรถที่ประกอบจากโครงข้างใน เปิดประตู ยกผิว ลองช่วงล่าง เปลี่ยนสี และเปลี่ยนผิวเป็นรุ่นอื่นบนโครงเดิมได้
import * as THREE from 'three';
import { buildRig, LAYERS } from './rig.js';
import { MODELS } from './models.js';
export const COLORS = [[0xeef0ef, .1], [0x101113, .45], [0x7e858b, .6], [0xa31418, .35], [0x1f4f96, .55], [0x2f5a40, .45], [0xe2b81c, .2], [0xd8641c, .4]];
// สีตั้งต้นในหน้าคลังและหน้าลองขับ: สีประจำรุ่น (m.paint) หรือวนตามลำดับ โดยไม่นับรุ่นที่มีสีของตัวเอง คันอื่นจึงไม่เปลี่ยนสีตาม
const unpainted = Object.values(MODELS).filter(m => !m.paint);
export const carPaint = m => { const [c, met] = m.paint || COLORS[unpainted.indexOf(m) % COLORS.length]; return { c, met }; };
const ease = (a, b, k) => Math.abs(b - a) < .0015 ? b : a + (b - a) * k;
// รุ่นที่ใส่ผิวแทนกันได้: ชนิดโครงเดียวกัน (กระบะกับกระบะ) และฐานล้อต่างกันไม่เกิน 6 ซม.
export const swaps = id => { const m = MODELS[id], lad = m.type === 'pickup'; return Object.values(MODELS).filter(x => x.id !== id && (x.type === 'pickup') === lad && x.type !== 'race' && m.type !== 'race' && Math.abs(x.WB - m.WB) <= .06 && Math.abs(x.W - m.W) < .09).sort((a, b) => Math.abs(a.WB - m.WB) - Math.abs(b.WB - m.WB)); };
// only: 'door' = ขยับเฉพาะประตู ฝากระโปรงและฝาท้ายอยู่นิ่ง (ในงานมอเตอร์โชว์)
export function createLive(fleet, c, { only = '' } = {}) { const rig = buildRig(c.m, c.q), g = new THREE.Group(), skin = () => rig.body.getObjectByName('Skin'), spin = c.q.spin, want = { doors: 0, lift: 0 }, now = { doors: 0, lift: 0 }, names = Object.keys(rig.panels).filter(n => rig.panels[n].h && n.startsWith(only)); let test = 0, text = null, alt = 0, bone = true, cage = true, skinOn = !c.q.bare; g.name = 'live'; g.add(rig.root); fleet.group.add(g); c.q.spin = 0; c.live = true; if (c.q.bare) rig.show({ skin: false });
  const label = m => { text?.geometry.dispose(); text?.removeFromParent(); text = null; const p = rig.R.plates; if (!p || !fleet.names) return; text = new THREE.Mesh(fleet.names.quads({ q: { id: m.id }, m }, p), fleet.names.mat); skin().add(text); };
  if (fleet.names && !c.q.bare) label(c.m); fleet.hide(c, true); const place = () => { g.position.copy(c.g.position); g.rotation.y = c.g.rotation.y; }; place(); g.updateMatrixWorld(true);
  const L = { car: c, rig, want, get skinId() { return alt ? list[alt - 1].id : c.q.id; }, get busy() { return test > 0; },
    toggle(k) { want[k] = want[k] ? 0 : 1; return !!want[k]; }, test() { test = 7; }, layer(l, v) { if (l === 'cage') { bone = v; return; } if (l === 'skin') skinOn = v; rig.show({ [l]: v }); }, get closed() { return !want.doors && now.doors === 0; },
    paint(k) { const [col, met] = COLORS[k]; Object.assign(c.q, { c: col, met }); fleet.paint(c, {}); rig.setSkin(alt ? list[alt - 1] : c.m, c.q); label(alt ? list[alt - 1] : c.m); L.step(0); },
    // ผิวของรุ่นถัดไปที่ใส่กับโครงนี้ได้ คืนรุ่นที่ใส่อยู่
    swap() { if (!list.length) return c.m; alt = (alt + 1) % (list.length + 1); const m = alt ? list[alt - 1] : c.m; rig.setSkin(m, c.q); label(m); L.step(0); return m; }, get swaps() { return list.length; },
    step(dt) { const k = 1 - Math.exp(-dt * 4.2); now.doors = ease(now.doors, want.doors, k); now.lift = ease(now.lift, want.lift, k); const d = {}; for (const n of names) d[n] = now.doors; const S = skin(); if (S) S.position.y = now.lift * 1.62; const open = bone && (!skinOn || now.lift > .02); if (open !== cage) rig.show({ cage: cage = open }); // ผิวอยู่ครบ = ไม่เห็นโครงเก๋งในช่องประตู
      let up = [0, 0, 0, 0], steer = 0, roll = 0, pitch = 0, heave = 0, sp = rig.state.spin; if (test > 0) { test = Math.max(0, test - dt); const t = 7 - test, e = Math.min(1, t * 1.5, test * 1.5), s = Math.sin; steer = s(t * 1.8) * .5 * e; up = [s(t * 6) * .055, s(t * 6 + 2.1) * .055, s(t * 6 + 4) * .05, s(t * 6 + 5.3) * .05].map(x => x * e); roll = (up[0] - up[1] + up[2] - up[3]) * .09; pitch = (up[2] + up[3] - up[0] - up[1]) * .07; heave = (up[0] + up[1] + up[2] + up[3]) * .1; sp = sp.map(x => x + dt * 7 * e); } rig.pose({ doors: d, up, steer, roll, pitch, heave, spin: sp }); },
    dispose() { c.q.spin = spin; c.live = false; text?.geometry.dispose(); rig.dispose(); g.removeFromParent(); fleet.hide(c, false); } }; const list = swaps(c.q.id).slice(0, 12); L.step(0); return L; }
export { LAYERS };
