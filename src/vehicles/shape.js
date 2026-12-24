// ผิวตัวถังรถเป็นสูตร: f(x, y, z) < 0 คือข้างในตัวรถ  ใช้คณิตศาสตร์ล้วน ไม่พึ่ง three.js
// แกนรถตามเว็บ Vehicle Fundamentals: z ไปข้างหน้า, y ขึ้น, x ไปด้านข้าง จุดเริ่มอยู่บนพื้นกึ่งกลางระหว่างล้อหน้ากับล้อหลัง หน่วยเมตร
const { min, max, abs, hypot, sqrt, exp, tan, PI } = Math;
export const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// มุมมนต่อเนื่องถึงความโค้ง (แสงสะท้อนไม่หักที่รอยต่อ) k ราว 1.75 เท่าของรัศมี
export const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * h * k / 6; }, smin = (a, b, k) => -smax(-a, -b, k);
// เส้นโค้งผ่านจุดแบบ natural cubic ปลายสองข้างลากตรงต่อ
export function curve(pts) { const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length, X = p.map(q => q[0]), Y = p.map(q => q[1]), m = new Array(n).fill(0); if (n > 2) { const a = [], c = [], d = []; for (let i = 1; i < n - 1; i++) { const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i]; a[i] = h0; c[i] = h1; let b = 2 * (h0 + h1), r = 6 * ((Y[i + 1] - Y[i]) / h1 - (Y[i] - Y[i - 1]) / h0); if (i > 1) { const w = a[i] / d[i - 1]; b -= w * c[i - 1]; r -= w * m[i - 1]; } d[i] = b; m[i] = r; } for (let i = n - 2; i > 0; i--) m[i] = (m[i] - c[i] * m[i + 1]) / d[i]; m[0] = m[n - 1] = 0; }
  const s0 = (Y[1] - Y[0]) / (X[1] - X[0]) - (X[1] - X[0]) * m[1] / 6, e = n - 1, s1 = (Y[e] - Y[e - 1]) / (X[e] - X[e - 1]) + (X[e] - X[e - 1]) * m[e - 1] / 6;
  return v => { if (v <= X[0]) return Y[0] + (v - X[0]) * s0; if (v >= X[e]) return Y[e] + (v - X[e]) * s1; let i = 1; while (X[i] < v) i++; const h = X[i] - X[i - 1], A = (X[i] - v) / h, B = 1 - A; return A * Y[i - 1] + B * Y[i] + ((A * A * A - A) * m[i - 1] + (B * B * B - B) * m[i]) * h * h / 6; }; }
// เส้นหักผ่านจุด (u → v) ใช้กับรอยตัดที่วัดมาเป็นจุดๆ
export const line = pts => { const p = [...pts].sort((a, b) => a[0] - b[0]); return v => { if (v <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (v <= p[i][0]) return mix(p[i - 1][1], p[i][1], (v - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; }; };
// รูปที่วาดเอง: ระยะจากขอบรูปหลายเหลี่ยม (ลบ = ข้างใน) r = มุมมน   ใช้วาดกระจก ไฟ กระจัง ตามเส้นที่ลอกจากภาพจริง
export const poly = (P, r = 0) => { const n = P.length; return (u, v) => { let d = 1e9, q = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay, wx = u - ax, wy = v - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), dx = wx - ex * t, dy = wy - ey * t; d = min(d, dx * dx + dy * dy); const c1 = v >= ay, c2 = v < by, c3 = ex * wy > ey * wx; if (c1 && c2 && c3 || !c1 && !c2 && !c3) q = -q; } return q * sqrt(d) - r; }; };
// จุดที่ชิดกันเกินไปทำให้เส้นโค้งสะบัด ตัดออกก่อน (เก็บปลายสองข้างไว้)
const sparse = (pts, gap) => { const p = [...pts].sort((a, b) => a[0] - b[0]), e = p.at(-1), o = [p[0], p[1]]; for (const q of p.slice(2, -1)) if (q[0] - o.at(-1)[0] > gap && e[0] - q[0] > .06) o.push(q); return [...o, e]; };
// ---------- ทรงตั้งต้นของรถแต่ละชนิด (สัดส่วนประมาณจากภาพด้านข้างของรถชนิดนั้น) ----------
// fo ระยะยื่นหน้า · yN ขอบหน้าฝากระโปรง · yC ฐานกระจกหน้า · cb ฐานกระจกอยู่หลังเพลาหน้ากี่เมตร · wl กระจกหน้ายาวตามแนวนอน · rq/ry ปลายหลังคา (ระยะจากท้าย, ต่ำกว่า H) · tb/ty กระจกหลังลงมาถึงไหน
// bf/br แนวขอบล่างกระจกข้าง หน้า/หลัง · tum กระจกข้างเอน · led บ่าข้าง · fl โป่งล้อ · rw รัศมีล้อ · gc ใต้ท้อง · bow หน้ารถโค้ง · rn/rs ความมนของมุมหน้าและไหล่
const T = {
  sedan: { fo: .84, yN: .69, yC: .93, cb: .62, wl: .98, hh: .05, pk: 0.42, rq: 1.36, ry: .1, tb: .46, ty: 1.0, tail: 1.0, bf: .93, br: .99, tum: .34, led: .075, fl: .022, rw: .335, gc: .17, bow: .26, rn: .3, rs: .1, kick: .06 },
  fast: { fo: .85, yN: .66, yC: .92, cb: .6, wl: 1.06, hh: .045, pk: 0.36, rq: 1.5, ry: .115, tb: .2, ty: 1.0, tail: .98, bf: .92, br: .99, tum: .36, led: .085, fl: .03, rw: .35, gc: .15, bow: .27, rn: .32, rs: .11, kick: .07 },
  hatch: { fo: .82, yN: .76, yC: .98, cb: .42, wl: .86, hh: .05, pk: 0.35, rq: .5, ry: .07, tb: .14, ty: 1.0, tail: 1.0, bf: .97, br: 1.05, tum: .24, led: .06, fl: .025, rw: .32, gc: .17, bow: .24, rn: .28, rs: .1, kick: .09 },
  suv: { fo: .85, yN: 1.04, yC: 1.14, cb: .5, wl: .8, hh: .05, pk: 0.4, rq: .4, ry: .06, tb: .13, ty: 1.1, tail: 1.1, bf: 1.09, br: 1.16, tum: .22, led: .06, fl: .035, rw: .37, gc: .2, bow: .16, rn: .18, rs: .1, kick: .05 },
  coupe: { fo: .86, yN: .97, yC: 1.1, cb: .45, wl: .95, hh: .045, pk: 0.32, rq: 1.05, ry: .11, tb: .17, ty: 1.12, tail: 1.1, bf: 1.07, br: 1.16, tum: .28, led: .08, fl: .035, rw: .37, gc: .19, bow: .19, rn: .21, rs: .11, kick: .08 },
  mpv: { fo: .9, yN: .92, yC: 1.1, cb: -.02, wl: .98, hh: .1, pk: 0.45, rq: .34, ry: .05, tb: .1, ty: 1.12, tail: 1.1, bf: 1.06, br: 1.1, tum: .16, led: .045, fl: .015, rw: .35, gc: .17, bow: .22, rn: .26, rs: .1, kick: .02 },
  van: { sky: 0, fo: .86, yN: .98, yC: 1.16, cb: -.12, wl: .72, hh: .1, pk: 0.5, rq: .16, ry: .03, tb: .06, ty: 1.12, tail: 1.1, bf: 1.12, br: 1.14, tum: .08, led: .03, fl: .012, rw: .34, gc: .18, bow: .16, rn: .22, rs: .07, kick: 0 },
  kei: { sky: 0, fo: .5, yN: .82, yC: .97, cb: -.02, wl: .52, hh: .06, pk: 0.4, rq: .22, ry: .04, tb: .08, ty: .96, tail: .95, bf: .95, br: .97, tum: .15, led: .04, fl: .012, rw: .27, gc: .16, bow: .18, rn: .26, rs: .1, kick: 0 },
  box: { sky: 0, fo: .82, yN: 1.1, yC: 1.19, cb: .56, wl: .42, hh: .05, pk: 0.45, rq: .2, ry: .02, tb: .1, ty: 1.14, tail: 1.12, bf: 1.15, br: 1.16, tum: .09, led: .045, fl: .045, rw: .39, gc: .24, bow: .07, rn: .1, rs: .055, kick: 0 },
  pickup: { sky: 0, fo: .94, yN: 1.13, yC: 1.25, cb: .58, wl: .68, hh: .05, pk: 0.45, cabEnd: -1.14, ry: .05, tb: 1.5, ty: 1.2, tail: 1.16, bf: 1.2, br: 1.23, tum: .17, led: .06, fl: .04, rw: .395, gc: .27, bow: .12, rn: .14, rs: .07, kick: .02 },
  race: { sky: 0, fo: .92, yN: .5, yC: .64, cb: .25, wl: .7, hh: .02, pk: 0.4, rq: 1.75, ry: .09, tb: .9, ty: .78, tail: .74, bf: .66, br: .72, tum: .55, led: .22, fl: .08, rw: .32, gc: .08, bow: .34, rn: .34, rs: .14, kick: 0, hump: [.24, .13] },
};
export const TYPES = Object.keys(T);
export function design(m) { const t = { ...T[m.type], ...m.o }, { L, W, H, WB } = m, rw0 = m.o && 'rw' in m.o ? t.rw : t.rw * clamp(sqrt(L / 4.72), .95, 1.05), fo = max(t.fo * (m.type === 'kei' ? 1 : clamp(L / 4.7, .86, 1.06)), min(rw0 + .235, (L - WB) * .52)), zF = WB / 2 + fo, zR = zF - L, za = WB / 2, S = H / { sedan: 1.45, fast: 1.44, hatch: 1.55, suv: 1.68, coupe: 1.62, mpv: 1.82, van: 1.95, kei: 1.56, box: 1.88, pickup: 1.82, race: .94 }[m.type]; // ส่วนสูงทั้งหมดย่อขยายตามความสูงจริง
  for (const k of ['yN', 'yC', 'ty', 'tail', 'bf', 'br']) if (!(m.o && k in m.o)) t[k] *= S; t.rw = rw0; return { ...t, L, W, H, WB, zF, zR, za, hw: W / 2, m, type: m.type }; }

export function shape(m) { const d = design(m), { H, zF, zR, za, hw, rw, gc } = d, pick = d.type === 'pickup';
  const Q = d.prof || {}; // เส้นข้างที่วัดจากภาพจริง (measured.js) แทนเส้นตั้งต้นของชนิดรถ
  const zC = za - d.cb, zH = zC - d.wl, yH = H - d.hh, yE = H - d.ry, zQ = pick ? d.cabEnd : zR + d.rq, zB = pick ? zQ - .06 : zR + d.tb;
  // เส้นข้างของฝากระโปรง ไหล่ และท้าย
  const lead = zF - .1 - d.bow * .25, top = Q.top ? curve(Q.top) : curve(sparse([[zF - .02, d.yN - .055], [lead - .12, d.yN], [(lead + zC) / 2, mix(d.yN, d.yC, .62) + (d.hb ?? .012)], [zC - .05, d.yC], [zC - .75, d.bf + (d.yC - d.bf) * .25 - .012], [0 - .2, mix(d.bf, d.br, .45) - .02], [zB + (zQ - zB) * .5, d.br - .015], [zR + .16, d.tail], [zR + .03, d.tail - .035]], .22));
  const noseY = d.noseY ?? mix(gc, d.yN, .5), nose = curve(Q.nose || [[gc - .02, zF - .16 - (d.chin ?? 0)], [gc + .1, zF - .05 - (d.chin ?? 0) * .5], [noseY, zF], [mix(noseY, d.yN, .7), zF - .018 - (d.lean ?? 0) * .4], [d.yN, zF - .075 - (d.lean ?? 0)]]);
  const tY = max(d.tail, .8), rear = curve(Q.rear || [[gc, zR + .2], [gc + .16, zR + .07], [mix(gc, tY, .48), zR], [mix(gc, tY, .72), zR + .012], [tY, zR + (d.tlean ?? .045)]]);
  // ห้องโดยสาร: กระจกหน้า หลังคา กระจกหลัง
  const pk = mix(zH, zQ, d.pk), yB = d.type === 'sedan' || d.type === 'fast' || d.type === 'race' ? d.ty : min(d.br, d.ty), fall = min(d.ry * 1.6 + (d.type === 'fast' || d.type === 'coupe' ? .1 : .02), .4 * (yE - yB) / (zQ - zB)); const roof = curve(Q.roof || [[zH, yH], [pk, H], [mix(pk, zQ, .55), H - d.ry * .3], [zQ, yE], [zQ - .5, yE - fall]]);
  const wm = (d.yC + yH) / 2, ws0 = curve(Q.ws || [[d.yC, zC], [wm, (zC + zH) / 2 + .016], [yH, zH]]), ws = y => y < d.yC ? zC + (d.yC - y) * .15 : ws0(y), wT = abs((zC - zH) / (yH - d.yC)), wn = 1 / hypot(1, wT);
  const bs0 = curve(Q.bs || [[yB, zB], [(yB + yE) / 2, (zB + zQ) / 2 - (d.bb ?? .02)], [yE, zQ]]), bk = (bs0(yB + .002) - zB) / .002, bs = y => { if (y >= yB) return bs0(y); const t = yB - y, e = .04 * (1 - exp(-t / .04)); return zB - bk * e + .12 * (t - e); }, // ใต้ฐานกระจกหลังหักโค้งต่อเนื่อง ไม่มีสัน
    bT = abs((zQ - zB) / (yE - yB)), bn = 1 / hypot(1, bT);
  const belt = curve(Q.belt || [[zC, d.bf], [0, mix(d.bf, d.br, .4)], [zQ, d.br]]);
  const bowF = x => d.bow * (abs(x) / hw) ** 2.3, bowR = x => (d.bowR ?? d.bow * .55) * (abs(x) / hw) ** 2.4, wb = d.wbow ?? .16;
  const base = hw - d.fl, ycr = d.crease ?? .72, taper = z => { const f = max(0, z - za * .55) / (zF - za * .55), r = max(0, -z + zR * .42) / (-zR * .58 + 1e-6); return (d.tf ?? .05) * f * f + (d.tr ?? .045) * r * r; };
  // แนวตัดข้างตัวถัง: ชายล่างหุบ กลางเว้าเล็กน้อย เส้นไหล่คม แล้วเอนเข้าหากระจก
  const yS = z => mix(d.bf, d.br, step(zC, zQ, z) > 0 ? clamp((zC - z) / (zC - zQ), 0, 1) : 0), sharp = max(.05, d.sharp ?? .1), tilt = d.tilt ?? .2, hollow = d.hollow ?? .016;
  const side = (z, y) => { const cy = ycr * yS(z), q = y - cy, s = (sqrt(q * q + sharp * sharp) + q) / 2, lo = max(0, cy - y); let w = base - taper(z) - s * tilt - hollow * exp(-(((y - (gc + cy) * .52) / .13) ** 2)) - .1 * max(0, gc + .1 - y) ** 1.2 * 4 - lo * (d.under ?? .025);
    for (const a of [za, -za]) { const e = hypot(z - a, (y - rw) * .92), g = (e - rw * 1.12) / (d.fw ?? .17); if (g < 2.6) w += (d.fl * 1.02 + (y - cy > 0 ? 0 : 0)) * exp(-g * g * (g < 0 ? .4 : 1)) * step(-.05, .2, y); }
    if (d.sculpt) for (const [cz, cy, rz, ry, t, amp] of d.sculpt) { const c = Math.cos(t), q = Math.sin(t), u = ((z - cz) * c + (y - cy) * q) / rz, v = ((y - cy) * c - (z - cz) * q) / ry; w += amp * exp(-u * u - v * v); } // ลอนบนแผ่นข้าง: [z, y, รัศมียาว, รัศมีสูง, เอียง, นูน(+)เว้า(−)]
    return w; };
  const glassW = (z, y) => { const t = z > 0 ? z / zC : z / zQ; return base - d.led - (y - belt(z)) * d.tum - (d.barrel ?? .1) * max(0, y - belt(z)) ** 2 - (d.gt ?? .05) * t * t - taper(z) * .6; };
  const crown = d.crown ?? .045, rg = d.rg ?? (d.type === 'box' || d.type === 'van' ? .15 : .24), rnk = d.rn * 1.75, rsk = d.rs * 1.75, tl = d.tl ?? .12;
  const hp = d.hump, hump = hp ? (x, z) => hp[z > 0 ? 0 : 1] * exp(-(((abs(z) - za) / (rw * 1.35)) ** 2)) * exp(-(((abs(x) - hw * .8) / .2) ** 2)) : () => 0;
  const low = (x, y, z) => { const e = .004, s = (top(z + e) - top(z - e)) / (2 * e), fT = (y - top(z) - hump(x, z) + (d.hc ?? .035) * (x / hw) ** 2) / sqrt(1 + s * s), fS = abs(x) - side(z, y), fF = z - nose(y) + bowF(x), fR = -z + rear(y) + bowR(x), fB = gc - y;
    const zone = step(zC - .3, zC + .35, z), k = mix(rsk * .55, rsk, zone); let f = smax(fT, fS, k); f = smax(f, fF, rnk * mix(d.lip ?? .3, 1, step(.25, .8, abs(x) / hw))); f = smax(f, fR, (d.rr ?? .16) * 1.75); return smax(f, fB, .06); };
  const cab = (x, y, z) => { const e = .004, s = (roof(z + e) - roof(z - e)) / (2 * e), fT = (y - roof(z) + crown * (x / .6) ** 2) / sqrt(1 + s * s), bz = belt(z), fS = (abs(x) - (y < bz ? glassW(z, bz) - (bz - y) * .35 : glassW(z, y))) * .97, fW = (z - ws(y) + wb * x * x) * wn, fB = (-z + bs(y) + (d.bbow ?? .1) * x * x) * bn; let f = smax(fT, fS, rg); f = smax(f, fW, d.type === 'box' ? .07 : .12); f = smax(f, fB, tl); return smax(f, d.yC * .7 - y, .02); };
  const ku = d.ku ?? .06, kz = pick ? -99 : zB + .4, // ใต้กระจกหลังเกลี่ยกว้างกว่าด้านอื่น ฝาท้ายจริงเป็นแผ่นเดียวต่อเนื่อง
    f = d.type === 'race' ? (x, y, z) => smin(low(x, y, z), cab(x, y, z), .16) : (x, y, z) => smin(low(x, y, z), cab(x, y, z), z < kz ? ku + .12 * step(kz, zB - .02, z) : ku);
  const seam = d.type === 'race' ? null : (x, y, z) => low(x, y, z) - cab(x, y, z); // 0 = ร่องที่ห้องโดยสารต่อกับตัวถัง
  return { d, f, seam, top, nose, rear, roof, ws, bs, belt, side, glassW, bowF, bowR, zC, zH, zQ, zB, yH, yE, yB, wb, yS, ycr };
}
export function grad(f, x, y, z, o) { const e = .0035, a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; o[0] = a / l; o[1] = b / l; o[2] = c / l; return o; }
