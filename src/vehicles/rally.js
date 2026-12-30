// ชุดแต่งแรลลี่: ยกสูง ช่วงยุบยาว โช้กหนืดขึ้น แผ่นกันกระแทกใต้ท้อง บังโคลนหลังล้อทั้งสี่ โคมไฟเสริมหน้ารถ ช่องลมบนหลังคา และห่วงลาก   คณิตศาสตร์ล้วน ไม่พึ่ง three.js
// วัดจากผิวรถแต่ละรุ่น จึงใส่ได้ทุกรุ่นโดยไม่ต้องปั้นเพิ่ม   ใช้ผ่าน buildRig(m, q, { aero: 'rally' }) หรือ buildLight(m, q, { aero: 'rally' }) แล้วขับด้วย createSim(fitRally(pf))
// q.kit = สีของแผ่นบังโคลนและครอบโคมไฟ ไม่ใส่ = สีรอง c2   ชุดสนามทางเรียบอยู่ใน aero.js
import { Bag } from './bag.js';
import { hit } from './skin.js';
const { min, max, abs } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => min(b, max(a, v));
// ยกตัวถังกี่เมตร: รถเตี้ยยกมากกว่า รถสูงอยู่แล้วยกนิดเดียว
export const raising = ({ d }) => d.type === 'race' ? 0 : clamp(.235 - d.gc, .025, .06);
// ค่าฟิสิกส์ของรถที่ใส่ชุดแรลลี่   ช่วงยุบยาวขึ้นและโช้กหนืดขึ้นรับการลงจากเนิน สปริงนิ่มลงนิดหน่อยให้ล้อตามพื้นขรุขระ เหล็กกันโคลงอ่อนลงให้ล้อซ้ายขวาขยับแยกกัน   รับและคืนค่าแบบ platform(m)
export function fitRally(pf) { const { S, vehicle: V } = pf, up = raising(S), [x, y, z] = V.centerOfMass; return { ...pf, vehicle: { ...V, centerOfMass: [x, y + up * .8, z], dragArea: V.dragArea + .05, axles: V.axles.map(a => ({ ...a, suspensionTravel: max(.21, a.suspensionTravel * 1.15), springRate: a.springRate * 1.12, damperRate: a.damperRate * 1.45, antiRollRate: a.antiRollRate * 1.1 })) } }; }
// คืน { bag, drop } พิกัดเดียวกับตัวถัง (ก่อนยก)   drop ติดลบ = ยกขึ้น   S = shape(m)  Z = zones(S) มีอยู่แล้วใน chassis(m)
export function rallyKit(m, S, Z) { const { d, f } = S, bag = new Bag(), L = raising(S); if (d.type === 'race') return { bag, drop: 0 };
  const inside = (x, y, z) => f(x, y, z) < 0, cast = (o, v, r0 = .8) => { const r = hit(f, ...o, ...v, r0); return [o[0] + v[0] * r, o[1] + v[1] * r, o[2] + v[2] * r]; }, Ra = Z.Ra, sideX = (y, z) => inside(0, y, z) ? cast([0, y, z], [1, 0, 0])[0] : d.hw - .06;
  // 1 บังโคลน: แผ่นยางแขวนหลังล้อ ปลายล่างห่างพื้นราว 8 ซม. เอนไปข้างหลังนิดหน่อย
  for (const zc of [d.za, -d.za]) { const z = zc - Ra - .028, y1 = d.gc + (zc > 0 ? .1 : .14), y0 = .085 - L, w = min(.27, (d.tw || .225) + .045), x = d.hw - w / 2 - .012; bag.box('paint2', [x, (y0 + y1) / 2, z], [w, y1 - y0, .009], .003, ([a, b, c]) => { const t = (y1 - b) / (y1 - y0); return [a, b, c - .05 * t * t]; }); bag.box('plastic', [x, y1 - .012, z + .004], [w + .01, .04, .022], .004); }
  // 2 แผ่นกันกระแทกใต้เครื่อง เชิดขึ้นที่ปลายหน้า
  const under = () => { const w = min(.92, d.W * .5), z1 = d.zF - .1, z0 = d.za - .28, y = d.gc - .012; let up = d.gc; while (up < d.gc + .3 && !inside(0, up, z1 - .06)) up += .01; bag.box('silver', [0, y, (z0 + z1) / 2], [w, .012, z1 - z0], .004, ([a, b, c]) => { const t = clamp((c - z1 + .34) / .34, 0, 1); return [a * (1 - .16 * t), b + (up - y + .02) * t * t, c]; }); for (const k of [-.3, 0, .3]) bag.box('iron', [k * w, y - .012, (z0 + z1) / 2 - .16], [.03, .014, z1 - z0 - .36], .003); };
  // 3 โคมไฟเสริมสี่ดวงบนขอบฝากระโปรงหน้า
  { const y0 = d.yN - .05, r = d.type === 'pickup' || d.type === 'box' || d.H > 1.65 ? .098 : .088, gap = r * 2.18, face = x => cast([x, y0, d.za + .05], [0, 0, 1], .5)[2], top = (x, z) => cast([x, y0 - .1, z], [0, 1, 0], .3)[1], zf = face(0) - .015, at = i => (i - 1.5) * gap * 1.02;
    for (let i = 2; i < 4; i++) { const x = at(i), z = min(zf + .035, face(x) + .03), y = max(top(x, face(x) - .12), d.yN - .03) + r * .82; bag.lathe('gloss', [[0, -.1], [r * .5, -.095], [r * .86, -.05], [r, .0], [r, .028], [r * .93, .034]], 26, [x, y, z], { d: [0, 0, 1] }, { crease: .5 }); bag.lathe('lampIn', [[r * .93, .03], [r * .55, .004], [0, -.004]].reverse(), 24, [x, y, z], { d: [0, 0, 1] }); bag.lathe('led', [[0, .019], [r * .56, .016], [r * .6, .01]].reverse(), 20, [x, y, z], { d: [0, 0, 1] }); bag.pipe('gloss', [[x, y - r * .9, z - .02], [x, y - r - .05, z - .05]], .011, 8); }
    const xb = at(3), yb = max(top(xb, face(xb) - .12), d.yN - .03); bag.pipe('gloss', [[0, yb + .006, zf - .03], [xb * .6, yb + .004, zf - .035], [xb + r * .4, yb, min(zf - .04, face(xb) - .03)]], .013, 8); }
  // 4 ช่องลมบนหลังคา และเสาอากาศ
  { const z = S.zH - .2, y = S.roof(z) - .006, w = .17; if (S.zH - S.zQ > .5) { bag.box('gloss', [w / 2, y + .03, z - .13], [w, .072, .3], .012, ([a, b, c]) => { const t = clamp((z + .02 - c) / .3, 0, 1); return [a * (1 - .22 * t), y - .01 + (b - y + .01) * (1 - .8 * t * t) + (S.roof(c) - S.roof(z)), c]; }); bag.box('intake', [w * .46, y + .034, z + .0215], [w * .84, .042, .004], .002); } }
  // 5 ห่วงลากสีแดงหน้าหลัง
  for (const s of [1, -1]) { const y = d.gc + .17, z = s > 0 ? cast([.34, y, d.za], [0, 0, 1], .8)[2] : cast([.34, y, -d.za], [0, 0, -1], .8)[2]; bag.pipe('caliper', Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI; return [.34, y + .024 * Math.cos(t), z + s * (.012 + .046 * Math.sin(t))]; }), .0085, 8); }
  bag.mirror(); under(); { const z = max(S.zQ + .12, S.zH - 1.5), y = S.roof(z); bag.pipe('gloss', [[.16, y - .01, z], [.16, y + .2, z - .05], [.16, y + .42, z - .14]], .004, 6, false, .0022); }
  return { bag, drop: -L }; }
