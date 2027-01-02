// ห้องโดยสารของ GWM ทั้งห้ารุ่น: โครงเดียวกับ mitsu-cabin.js ต่างที่หน้าแผง จอ พวงมาลัย คอนโซล และสีหนัง
// รูปทรงดูจากภาพห้องโดยสารจริงรอบตัว p   ตำแหน่งเทียบจากฐานกระจกหน้า (yC) กับขอบแผงหน้าปัด (zD) ของแต่ละรุ่น e   ไม่ใส่ตรา
//   cockpit({ kind: 'h6' | 'cat' | 'ora5' | 't300' | 't500', yC, zD, up = ยกเบาะหลัง }) ใส่ lay ให้ตรงกันในไฟล์ของรุ่น
import { loft } from '../detail.js';
import { ring } from './honda-cabin.js';
import { cabinOf, vent, screen, knob, ease } from './mitsu-cabin.js';
const { abs, sin, cos, exp, sign, tan, PI } = Math, mix = (a, b, t) => a + (b - a) * t, S2 = [-1, 1], line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), DX = -.37, TAU = PI * 2, UP = { d: [0, 1, 0] }, BACK = { d: [0, 0, -1] };
const sup = (a, n) => [sign(cos(a)) * abs(cos(a)) ** (2 / n), sign(sin(a)) * abs(sin(a)) ** (2 / n)];

// ---------- พวงมาลัย: hub รัศมีดุม หรือ [กว้าง, สูง]  rim top วัสดุขอบ  flat ก้นตัด  spoke pad = แถว [x, บน, ล่าง] ของก้านกับแผงปุ่ม  low [x บน, y บน, x ล่าง, y ล่าง, ครึ่งกว้าง] ก้านล่างสองซีก  ring วงเงินบนดุม ----------
const plate = (b, k, s, L, z0, z1) => loft(b, k, L.map(([x, t, l]) => [[t, z0], [t, z1 - .002], [t - .002, z1], [l + .002, z1], [l, z1 - .002], [l, z0]].map(([y, z]) => [s * x, y, z])), { c: [s * L[1][0], 0, z0 - .02], cut: [2, 3] });
const turn = ({ hub, hm = 'leather', rim = 'leather', top, flat = 0, ring: rg = 0, spoke, sk = 'silver', pad, pk = 'gloss', low, lk = 'silver', lip = 0 }) => b => { b.at([0, 0, 0], b => { const O = [0, 0, 0], R = .178, Z = { d: [0, 0, 1] }, grip = a => exp(-(((a - .5) / .22) ** 2)) + exp(-(((a - PI + .5) / .22) ** 2)), F = y => flat && y < -.132 ? -.132 + (y + .132) * .35 : y;
  const arc = (k, a0, a1, n) => loft(b, k, line(n, t => { const a = mix(a0, a1, t), e = .0158 + .003 * grip(a); return line(10, v => { const u = v * TAU, q = R + cos(u) * e; return [cos(a) * q, F(sin(a) * R) + sin(a) * cos(u) * e, sin(u) * e]; }); }), { c: O });
  if (top) { arc(top, PI * .3, PI * .7, 20); arc(rim, PI * .7, PI * 2.3, 44); } else arc(rim, -PI / 2, PI * 1.5, 60);
  if (hub.length) { const E = (k, z, n = 3.4) => line(36, t => { const [x, y] = sup(t * TAU, n); return [x * hub[0] * k * (1 - .16 * (y < 0 ? -y : 0)), y * hub[1] * k, z]; }); loft(b, hm, [E(.98, -.04), E(1, 0), E(.97, .012), E(.86, .019), E(.01, .0215)], { c: [0, 0, -.1] }); }
  else b.lathe(hm, [[hub * .97, -.04], [hub, -.004], [hub * .955, .012], [hub * .85, .0175], [hub * .46, .021], [0, .022]], 36, O, Z);
  b.lathe('plastic', [[.046, -.075], [.056, -.05], [.06, -.03]], 30, O, Z); b.lathe('gloss', [[.017, .0205], [.016, .0225], [0, .023]], 20, O, Z); if (rg) ring(b, 'silver', [0, 0, .0192], rg, .0016, 36);
  for (const s of S2) { plate(b, sk, s, spoke, -.012, .004); plate(b, pk, s, pad, 0, .0072); const x0 = pad[0][0], x1 = pad.at(-1)[0], m = (x0 + x1) / 2; b.box('silver', [s * m, -.001, .0085], [.024, .006, .005], .002); for (const [x, y] of [[x0 + .014, .013], [x1 - .014, .012], [x0 + .012, -.014], [m, -.02], [m, .017]]) b.box('icon', [s * x, y, .0075], [.006, .004, .0006], 0);
    const [xa, ya, xb, yb, h] = low; loft(b, lk, line(5, t => { const x = mix(xa, xb, t), y = mix(ya, yb, t); return [[-h, -.01], [-h, .003], [-h + .003, .006], [h - .003, .007], [h, .004], [h, -.01]].map(([e, q]) => [s * (x + e), y, q]); }), { c: [s * xa, (ya + yb) / 2, -.04], cut: [1, 2, 3, 4] });
    b.pipe('plastic', [[s * .05, .012, -.052], [s * .14, .02, -.06], [s * .175, .024, -.058]], .008, 7); } // ก้านไฟเลี้ยวกับก้านปัดน้ำฝน
  { const [xa, ya, xb, yb, h] = low; b.box('plastic', [0, (ya + yb) / 2, -.006], [xa + xb, abs(yb - ya), .006], .002); loft(b, lk, S2.map(s => [[yb + .016 + lip, -.006], [yb + .014 + lip, .005], [yb - .002, .006], [yb - .006, -.004]].map(([y, z]) => [s * (xb + h), y, z])), { c: [0, yb, -.02], cut: [1, 2] }); }
}, [-1, 0, 0], [0, 1, 0], [0, 0, -1]); return b; };

// ---------- ชิ้นที่ใช้ร่วมกัน ----------
// จอแผ่นลอย: แผ่นดำมุมมนหลังภาพมาตรวัด   x0 x1 y0 y1 จากกลางมาตรวัด  n = ความเหลี่ยมของมุม  rest = วัสดุขอบรอบจอ
const slab = ([x0, x1, y0, y1], { n = 9, d = .014, k = 'gloss', rest } = {}) => (b, { gp: [gx, gy, gz], gt }) => { const X = (x0 + x1) / 2, Y = (y0 + y1) / 2, W = (x1 - x0) / 2, H = (y1 - y0) / 2, E = (r, o) => line(36, t => { const [c, s] = sup(t * TAU, n); const v = Y + s * (H + r); return [gx + X + c * (W + r), gy + v, gz + v * tan(gt) + o]; }); b.face('gloss', E(-.002, .0012).slice(0, -1).reverse(), [0, sin(gt), -cos(gt)]); loft(b, k, [E(-.002, .0012), E(0, .004), E(0, d), E(-.02, d + .012)], { c: [gx + X, gy + Y, gz + .006] });
  if (rest) loft(b, rest, [E(.0, .002), E(.006, -.008), E(.014, -.006), E(.02, .012), E(.012, .05)], { c: [gx + X, gy + Y, gz + .03] }); else b.box('plastic', [gx, gy + y0 - .01, gz + .03], [.14, .05, .05], .012); };
// แถบตามหน้าแผง x จาก a ถึง e   sec = [[หน้า, สูง]...]  sh(x) = เลื่อนตาม x
const run = (b, c, k, a, e, sec, { n = 30, sh = () => [0, 0], cut } = {}) => loft(b, k, line(n, t => { const x = mix(a, e, t), [dz, dh] = sh(x); return sec.map(([z, h]) => c.at(x, [c.zD + z + c.rec(x) + dz, h + dh])); }), { c: [(a + e) / 2, c.yC - .15, c.zD + .5], cut });
const wire = (b, c, k, a, e, [z, h], r, n = 30) => b.pipe(k, line(n, t => { const x = mix(a, e, t); return c.at(x, [c.zD + z + c.rec(x), h]); }), r, 5);
// ปลายแถบโค้งรับกับประตู
const cap = (b, c, k, s, [z, h0, h1], r, bow = .03) => b.pipe(k, line(12, t => { const a = PI * (t - .5); return c.at(s * (c.w - .05 + bow * cos(a)), [c.zD + z, mix(h0, h1, (1 + sin(a)) / 2)]); }), r, 6);
// ช่องลมกลมครีบแฉกแบบใบพัด
const jet = (q, [x, y, z = 0], r) => { q.lathe('gap', [[r * .9, .006], [0, .006]], 28, [x, y, z], BACK); q.lathe('silver', [[r, -.01], [r, .006], [r * .96, .0095], [r * .88, .0085], [r * .86, .002]], 32, [x, y, z], BACK); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, [u, v] = [cos(a), sin(a)], f = (k, e, d) => [x + u * r * k - v * e, y + v * r * k + u * e, z - d]; q.face('silver', [f(.24, -.002, .009), f(.86, -.0035, .0065), f(.86, .0035, .0065), f(.24, .002, .009)].reverse(), [0, 0, -1]); } q.lathe('silver', [[r * .27, .004], [r * .26, .011], [r * .18, .0125]], 20, [x, y, z], BACK); q.lathe('gloss', [[r * .2, .012], [0, .0125]], 16, [x, y, z], BACK); };
// แถวสวิตช์โยก: แผ่นดำกรอบเงิน คันโยก n อัน
const toggles = (q, y, w, h, z = 0, k = 'silver') => { const E = d => line(28, t => { const [c, s] = sup(t * TAU, 6); return [c * (w / 2 - d), y + s * (h / 2 - d), 0]; }); loft(q, k, [[0, .01], [0, -.004], [.0025, -.006], [.005, -.004]].map(([d, o]) => E(d).map(([a, b]) => [a, b, z + o])), { c: [0, y, z + .05] }); q.face('gloss', E(.004).slice(0, -1).map(([a, b]) => [a, b, z - .003]).reverse(), [0, 0, -1]); for (const [x, m] of [[-.4, .4], [-.24, .4], [0, 1], [.24, .4], [.4, .4]]) { q.box(m > .5 ? 'silver' : 'rimM', [x * w, y + .002, z - .009], [w * (m > .5 ? .13 : .075), h * .44, .012], .003); q.box('icon', [x * w, y - h * .33, z - .0038], [.01, .003, .0006], 0); } };
const cupR = k => (q, x, z, r = .037) => { const o = [x, 0, z]; q.lathe('gap', [[r, .0016], [0, .0016]], 24, o, UP); q.lathe(k, [[r + .006, 0], [r + .005, .005], [r + .001, .005], [r, .001]], 26, o, UP); };
// กรอบรูปตัวยูหรือวงรอบบนสันคอนโซล   พิกัด [x, ถอยจากขอบแผง]
const rimOn = (b, c, k, L, r = .003, closed = true) => b.pipe(k, L.map(([x, d]) => [x, c.top(c.zD - d) + .002, c.zD - d]), r, 6, closed);
const pad4 = (b, c, k, [x0, x1, d0, d1], h = .0015) => loft(b, k, line(4, t => { const z = c.zD - mix(d0, d1, t); return [[x0, h - .003], [x0 + .002, h], [x1 - .002, h], [x1, h - .003]].map(([x, v]) => [x, c.top(z) + v, z]); }), { c: [(x0 + x1) / 2, 0, c.zD - (d0 + d1) / 2], cut: [1, 2] });
const round = (x0, x1, d0, d1, r, n = 4) => [[x1 - r, d0 + r, -PI / 2], [x1 - r, d1 - r, 0], [x0 + r, d1 - r, PI / 2], [x0 + r, d0 + r, PI]].flatMap(([x, d, a]) => line(n, t => [x + cos(a + t * PI / 2) * r, d + sin(a + t * PI / 2) * r]));

const KIND = {
  // H6: จอกลางเกือบจัตุรัสตั้งลอย แถบช่องลมยาวคั่นเส้นเงิน คานเงินกว้างใต้จอมาตรวัด คอนโซลสะพานลาดขึ้นหาแผง p
  h6: { trim: 'silver', skin: 'leather', stitch: 'grey', hump: [.2, .014], gauge: [.268, .0893], eye: [-.032, .066], rec: .036, suv: 1, yS: -.345, door: {},
    turn: turn({ hub: .066, spoke: [[.052, .038, -.034], [.085, .037, -.041], [.116, .034, -.044], [.138, .032, -.024], [.163, .028, -.002]], pad: [[.066, .03, -.024], [.09, .03, -.029], [.114, .027, -.03], [.134, .025, -.016], [.152, .022, .002]], low: [.04, -.05, .032, -.158, .0095] }),
    L: [['leather', [[.076, -.022], [.062, -.032], [.056, -.047]]], ['gap', [[.056, -.047], [.092, -.052], [.092, -.097], [.054, -.101]]], ['rimM', [[.054, -.101], [.046, -.104], [.044, -.112], [.052, -.118]]], ['leather', [[.052, -.118], [.03, -.128], [.018, -.152], [.018, -.176], [.034, -.196]]], ['plastic', [[.034, -.196], [.066, -.21], [.07, -.27], [.096, -.37], [9, -.45]]]],
    hood: slab([-.152, .152, -.045, .08]),
    more(b, c) { const { w } = c; for (const h of [-.064, -.082]) run(b, c, 'trim', -w + .03, w - .03, [[.07, h + .0035], [.055, h], [.07, h - .0035]], { n: 24 }); wire(b, c, 'silver', -w + .05, w - .05, [.0545, -.066], .0016); for (const s of S2) cap(b, c, 'rimM', s, [.05, -.05, -.108], .0045);
      run(b, c, 'rimM', DX - .27, DX + .27, [[.05, -.1], [.03, -.103], [.024, -.118], [.034, -.13], [.05, -.13]], { sh: x => { const e = 1 - ease((abs(x - DX) - .17) / .1); return [.02 * (1 - e), -.022 * e]; }, cut: [1] }); wire(b, c, 'grey', -w + .1, w - .1, [.0165, -.166], .0011); },
    mid(b, q) { q.box('plastic', [0, .1, .002], [.25, .2, .05], .012); screen(b, q, [0, .112, -.03], .285, .236, [.262, .2], [0, .004]); for (let i = 0; i < 6; i++) q.box('icon', [.132, .19 - i * .028, -.0386], [.006, .006, .0006], 0);
      q.box('gap', [0, -.022, -.014], [.28, .03, .03], .003); for (const v of [-.016, -.028]) q.box('trim', [0, v, -.03], [.27, .003, .012], .001); q.box('silver', [0, -.022, -.036], [.04, .005, .006], .0015); q.box('gloss', [.112, -.022, -.032], [.028, .026, .008], .002); q.box('caliper', [.112, -.022, -.0364], [.01, .009, .0006], 0);
      loft(q, 'leather', line(16, t => { const x = mix(-.165, .165, t), e = ease((abs(x) - .12) / .045); return [[-.036, .03], [-.038, -.03], [-.048, -.046], [-.062, -.04], [-.07, .02]].map(([y, z]) => [x, y, z + .03 * e]); }), { c: [0, -.05, .1] });
      loft(q, 'plastic', [[-.155, .06], [-.15, .002], [-.135, -.008], [.135, -.008], [.15, .002], [.155, .06]].map(([x, z]) => [[x, -.064, z], [x * .94, -.16, z - .006], [x * .86, -.27, z - .03]]), { c: [0, -.17, .2] }); },
    con: { yB: .36, zR: .44, w: [.118, .112], rail: 'plastic', items: [['tray', 0, .1]] },
    parts: (b, c) => ({ tray() { rimOn(b, c, 'silver', [[.088, .0], ...round(-.088, .088, .02, .4, .03).slice(5, 15), [-.088, .0]], .0036, false); pad4(b, c, 'trim', [-.082, .082, .02, .17]); pad4(b, c, 'gloss', [-.082, .082, .175, .27], .003); pad4(b, c, 'trim', [-.082, .082, .275, .385]); } }),
    seat: { mat: 'leather', stitch: 'grey', long: 0, grooves: [3.3, 7.2, 11.55] } },
};
export const cockpit = ({ kind, ...o }) => cabinOf(KIND[kind], o);
