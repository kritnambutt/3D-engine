// ตัวช่วยและชิ้นที่ Porsche หลายรุ่นใช้ร่วมกัน
import { Bag } from '../bag.js';
import { spread, onto, loft } from '../detail.js';
const { PI, abs, sin, cos, min, max, hypot } = Math;
// จุดบนผิวด้านเดียว: P(จุด) at(x, y) และ path(เส้น, จำนวนจุด)
export const tools = (on, { U, Z }) => { const P = q => U.N(Z.pt(on, q)); return { P, at: (x, y) => P([x, y]), path: (L, n) => spread(L.map(q => P(q).p), n).map(p => onto(U, p)) }; };
export const once = (H, k) => (H.once ||= {})[k] ||= new Bag(), loop = (L, n) => spread([...L, L[0]], n).slice(0, -1);
// ร่องรอบฝาปิดห่วงลาก (ข้างเดียวของรถ x ติดลบ = ฝั่งขวา) และร่องฝาเติมหรือช่องชาร์จสองข้าง
export const tow = (H, at, L) => once(H, 'body').pipe('gap', loop(L, 40).map(([x, y]) => { const q = at(abs(x), y).p; return [x < 0 ? -q[0] : q[0], q[1], q[2]]; }), .0012, 5, true);
export const flap = (H, A, L, sides = [1, -1]) => { for (const s of sides) once(H, 'body').pipe('gap', loop(L, 60).map(q => { const p = A(...q).p; return [s * p[0], p[1], p[2]]; }), .0014, 5, true); };
export const P0 = (on, ...L) => L.map(([k, pts, lod, as]) => ({ on, k, pts, ...(lod >= 0 && { lod }), ...(as && { as }) }));
// ผนังในซุ้มล้อ บังหัวโช้ก   r = [นอก, ใน]  x = [หน้า, หลัง]
export const wells = (b, S, x, lod, r = .4, d = [.3, .33]) => { for (const z of [S.d.za, -S.d.za]) b.lathe('gap', [[r, .2], [r, .1], [r - .042, .1], [r - .042, 0], [d[z > 0 ? 0 : 1], 0]], lod ? 8 : 20, [x[z > 0 ? 0 : 1], S.d.rw, z], { d: [1, 0, 0] }, { arc: 3.4, from: PI / 2 - 1.7 }); };
// แถบก้านล้อคู่ซ้ายขวา n ก้าน แถวเป็น [[u, v], [u, v]] ของรัศมีขอบแม็ก
export const arms = (k, dx, dp, R, lod, n = 5, at = PI / 2 + PI / 5) => [R, R.map(r => r.map(([u, v]) => [u, -v]))].map(rows => ({ n, at, k, dx, dp, rows, ...(lod && { lod }) }));
// ล้อ 20 นิ้วห้าช่องคู่ (Taycan และ Macan): เส้นเงินขนานสองข้างร่องดำ แล้วแตกเป็นตัว Y แผ่นดำอุดระหว่างเส้น
export const WHEEL5 = { hub: 'small', hubR: .036, nuts: 5, nutAt: -.28, pocket: [.062, .012], cap: 'rimF', dish: [.5, 1.7], plates: [{ n: 5, half: .64, r: [.962, 1.02], k: 'rimF', dx: .002 }], strips: [
  ...arms('rimF', .002, .03, [[[.13, .06], [.14, .102]], [[.17, .085], [.18, .131]], [[.21, .09], [.225, .163]], [[.25, .092], [.262, .142]], [[.33, .092], [.328, .123]], [[.43, .09], [.431, .129]], [[.5, .09], [.49, .138]]], 1),
  ...arms('rimF', .002, .025, [[[.49, .09], [.49, .113]], [[.75, .09], [.75, .112]], [[.975, .09], [.975, .111]]], 1), ...arms('rimF', .002, .025, [[[.478, .134], [.5, .114]], [[.66, .296], [.676, .278]], [[.85, .466], [.866, .446]]], 1),
  ...arms('gloss', -.007, .02, [[[.5, .1], [.5, .13]], [[.7, .1], [.69, .31]], [[.88, .1], [.855, .45]], [[.975, .1], [.9, .385]]], 1), { n: 5, at: PI / 2 + PI / 5, k: 'gloss', dx: -.013, dp: .03, lod: 1, rows: [[[.19, -.095], [.19, .095]], [[.6, -.095], [.6, .095]], [[.975, -.095], [.975, .095]]] }] };
// ห้องเก็บของใต้ฝากระโปรงหน้า: แผ่นปิดดำลาดตามฝาไปชนขอบช่อง แล้วเป็นถาดพรมก้นโค้งตรงกลาง บังช่วงล่างกับมอเตอร์เหมือนคันจริง
//   at = กลางถาดตามแนวยาว  w l = ครึ่งกว้างกับครึ่งยาว  y = [ปากถาด, ก้นถาด]  cap = จุดฝาเติมน้ำฉีดกระจก [x, z]   ใช้ที่ระดับใกล้เท่านั้น
export const frunk = (H, { U, Z }, { at, w, l, y: [y1, y0], cap, n = 72, k = 4, drop = .05 }) => { const b = once(H, 'body').mark('floor'), sup = (a, s = 1) => { const c = cos(a), q = (abs(c) ** k + abs(sin(a)) ** k) ** (-1 / k) * s; return [c * q * w, at + sin(a) * q * l]; };
  const top = (x, z) => U.top(abs(x), z).p[1], open = (x, z) => Z.hood(abs(x), top(x, z), z) < 0, rows = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * PI, [x0, z0] = sup(a), d = hypot(x0, z0 - at), u = [x0 / d, (z0 - at) / d], P = t => [u[0] * t, at + u[1] * t]; let e = d; while (e < 1.4 && open(...P(e))) e += .01;
    const h = t => { const q = P(t); return [q[0], min(top(...q) - drop, t <= d + .03 ? y1 + .004 : 9), q[1]]; }, far = max(e, d + .05); return [[...sup(a, .86)].toSpliced(1, 0, y0), [...sup(a, .94)].toSpliced(1, 0, y0 + .03), [...sup(a, .985)].toSpliced(1, 0, y1 - .03), [x0, y1, z0], h(d + .012), ...[.3, .65, 1].map(t => h(d + .03 + (far - d - .03) * t)), (q => [q[0], top(...q) - drop - .04, q[1]])(P(far + .03))]; });
  loft(b, 'carpet', rows.map(r => r.slice(0, 4)), { c: [0, y1 + .3, at], flip: true }); loft(b, 'plastic', rows.map(r => r.slice(3)), { c: [0, 0, at] }); b.face('carpet', rows.slice(0, -1).map(r => r[0]).reverse(), [0, 1, 0]); b.pipe('rubber', rows.slice(0, -1).map(r => [r[3][0], r[3][1] + .004, r[3][2]]), .006, 6, true);
  if (cap) b.lathe('damperB', [[.03, 0], [.03, drop * .4], [.024, drop * .6], [0, drop * .6]], 20, [cap[0], top(...cap) - drop, cap[1]], { d: [0, 1, 0] }); };
