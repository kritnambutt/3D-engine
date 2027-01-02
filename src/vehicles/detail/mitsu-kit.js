// เครื่องมือที่รถ Mitsubishi ใช้ร่วมกัน
import { spread, poly, loft } from '../detail.js';
import { mix, line, unit } from './ford-pickup.js';
import { CC } from './isuzu-dmax.js';
const { min, max, abs, PI, cos, sin } = Math;
// จุดเป็นมิลลิเมตร [y, z, x เฉพาะจุด]   rb = ด้านท้าย ใส่ z เป็นบวก
export const rf = (x, ...q) => q.map(([y, z, X]) => [(X ?? x) / 1e3, y / 1e3, z / 1e3]), rb = (x, ...q) => rf(x, ...q.map(([y, z, X]) => [y, -z, X]));
export const seg = (L, n) => L.flatMap((a, i) => i < L.length - 1 ? line(n - 1, t => t).map(t => [mix(a[0], L[i + 1][0], t * (n - 1) / n), mix(a[1], L[i + 1][1], t * (n - 1) / n)]) : [a]);
// หน้าแบนที่เรียงจุดให้หันตาม n เอง
export const fc = (b, k, P, n) => { const o = P[0], N = P.slice(2).reduce((s, c, i) => { const u = P[i + 1].map((v, j) => v - o[j]), w = c.map((v, j) => v - o[j]); return s + (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2]; }, 0); b.face(k, N < 0 ? [...P].reverse() : P, unit(n)); };
// ค่า y ของเส้นหัก [x, y] ที่ x
export const yAt = (L, x) => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; return mix(L[i - 1][1], L[i][1], Math.min(1, max(0, (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0] || 1)))); };
// ตาข่ายหกเหลี่ยมในกรอบ L   ขีดเฉพาะขอบล่างของแต่ละช่อง   C = [x กลางคอลัมน์, y ขีดล่างสุด]   dy = ระยะแถว   w = ครึ่งขีดนอน   e = ขีดเฉียง [dx, dy]
export const combs = (b, k, at, L, C, dy, w, e, o = {}) => { const sd = poly(CC(L)); for (const [c, y0] of C) for (let y = y0; y < 1.2; y += dy) { const P = [[c - w - e[0], y + e[1]], [c - w, y], [c + w, y], [c + w + e[0], y + e[1]]]; for (let i = 0; i < 3; i++) { const S = line(4, t => [mix(P[i][0], P[i + 1][0], t), mix(P[i][1], P[i + 1][1], t)]).filter(q => q[0] >= 0 && sd(...q) < -.004 && !(o.skip && o.skip(...q))); if (S.length > 1) b.ribbon(k, [S[0], S.at(-1)].map(q => at(max(.001, q[0]), q[1])), o.r || .0022, o.h || .006, { lift: o.lift ?? -.012 }); } } };
// แถวจุดของก้านล้อกับคู่ที่กลับข้าง และก้านหกก้าน
export const mr = R => [R, R.map(r => r.map(([u, w]) => [u, -w]).reverse())], W6 = (k, dx, dp, rows, o) => ({ n: 6, at: PI / 6, k, dx, dp, rows, ...o });
// จุดบนผิวหน้าหรือท้ายที่รับ x ติดลบ
export const both = (at, s0 = 1) => (x, y) => { const q = at(max(.001, abs(x)), y), s = x < 0 ? -s0 : s0; return { p: [s * q.p[0], q.p[1], q.p[2]], n: [s * q.n[0], q.n[1], q.n[2]] }; };
export const loopAt = (path, L, n) => path([...L, L[0]], n);
// ฝาดำในซุ้มล้อ กันเห็นทะลุใต้ฝากระโปรงและเฟรม   e = 1 หน้า -1 หลัง   r = รัศมีนอก   d = รัศมีใน (ต้องพ้นยาง)
export const well = (b, S, e, lod, { x = .645, r = .5, d = .405, w = .2 } = {}) => b.lathe('gap', [[r, w], [r, w / 2], [r - .03, w / 2], [r - .03, 0], [d, 0]], lod ? 8 : 20, [x, S.d.rw, e * S.d.za], { d: [1, 0, 0] }, { arc: 3.4, from: PI / 2 - 1.7 });

// ชั้นเฉียงสีรถ: ขอบบนเสมอผิว ขอบล่างนูน h แล้วลาดกลับใน d
export const bev = (b, A, B, h, d) => loft(b, 'paint', A.map((a, i) => { const e = B[i], u = (q, k, y = 0) => q.p.map((v, j) => v + q.n[j] * k - (j === 1 ? y : 0)), t = min(1, i / 2, (A.length - 1 - i) / 2); return [u(a, .0015), u(e, h * t + .0015), u(e, h * t - .002, .006), u(e, .0015, d)]; }), { cut: [1, 2], c: [.5, .5, 0] });
// โป่งซุ้มล้อสองชั้น ขอบชั้นในรับแสง   L = [[ขอบนอก, รอยพับ, ขอบใน, z ที่ขอบประตูหลังตัด]…]
export const flares = (H, b, up, A, sets, hi, za = 1.435) => { for (const [O, T, I, cut] of sets) { const w = L => { const d = [0]; for (let i = 1; i < L.length; i++) d.push(d[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return t => { const s = t * d.at(-1); let i = 1; while (i < L.length - 1 && d[i] < s) i++; const k = (s - d[i - 1]) / (d[i] - d[i - 1] || 1); return [mix(L[i - 1][0], L[i][0], k), mix(L[i - 1][1], L[i][1], k)]; }; }, [a, c, e] = [O, T, I].map(w);
  const R = line(hi ? 28 : 8, t => { const [o, m, i] = [a(t), c(t), e(t)], k = (x, y, f) => [mix(x[0], y[0], f), mix(x[1], y[1], f)], P = (f, h) => up(A(...f), h); return { z: m[0], r: [P(o, -.002), P(k(o, m, .08), .01), P(k(o, m, .9), .012), P(m, -.002), P(k(m, i, .06), .02), P(k(m, i, .2), .026), P(i, .022), P(i, -.03)] }; });
  for (const [bag, L] of cut ? [[H.doorR, R.filter(r => r.z > cut)], [b, R.filter(r => r.z <= cut)]] : [[b, R]]) if (L.length > 1) { const c0 = [.9, .4, cut ? -za : za]; loft(bag, 'plastic', L.map(r => r.r.slice(0, 5)), { cut: [1, 2, 3], c: c0 }); loft(bag, 'piano', L.map(r => r.r.slice(4, 6)), { c: c0 }); loft(bag, 'plastic', L.map(r => r.r.slice(5)), { cut: [1], c: c0 }); } } };
// บันไดข้าง: แผ่นดำ ขอบบนเงิน หน้าเทา ปลายหลังยกขึ้น p
export const stepBar = b => { const X = z => mix(.925, .94, (z + .96) / 1.87), Y = z => z < -.8 ? mix(0, .035, (-.8 - z) / .16) : 0, zs = [.906, .6, 0, -.6, -.8, -.86, -.96], r = f => zs.map(z => f.map(([x, y]) => [x > .9 ? x - .94 + X(z) : x, y + Y(z), z])); loft(b, 'plastic', r([[.7, .41], [.87, .41], [.9, .392], [.925, .388]]), { cut: [1, 2], c: [.8, .3, 0] }); loft(b, 'rimF', r([[.925, .388], [.936, .386], [.94, .378]]), { c: [.8, .3, 0] }); loft(b, 'grey', r([[.94, .378], [.94, .338], [.93, .333]]), { cut: [1], c: [.8, .36, 0] }); loft(b, 'plastic', r([[.93, .333], [.7, .37]]), { c: [.8, .5, 0] }); for (const [z, s] of [[zs[0], 1], [zs.at(-1), -1]]) fc(b, 'grey', [[.7, .41], [.87, .41], [.925, .388], [.938, .38], [.938, .338], [.7, .37]].map(([x, y]) => [x, y + Y(z), z]), [0, 0, s]); }
// ราวหลังคาดำยาว สองปลายลาดลงหาหลังคา p
export const rails = (b, U) => { const L = [[-.06, 1.846], [-.1, 1.864], [-.16, 1.878], [-.5, 1.884], [-1.03, 1.886], [-1.56, 1.883], [-1.82, 1.877], [-1.9, 1.864], [-1.95, 1.845]]; loft(b, 'piano', L.map(([z, y]) => { const x = .55 - .02 * ((z + .1) / 1.85) ** 2, f = U.top(x, z).p[1] - .006, h = max(f + .004, y), w = .02; return [[x + w, f], [x + w, max(f, h - .012)], [x + w * .6, h], [x - w * .6, h], [x - w, max(f, h - .012)], [x - w, f]].map(([u, v]) => [u, v, z]); }), { c: [.54, 1.8, -1], cut: [1, 2, 3, 4] }); }
// เสาอากาศครีบฉลาม   z = กลางครีบ
export const fin = (o, U, z0) => { const e = U.top(0, z0).p[1]; loft(o, 'piano', [[.12, .001, .02], [.08, .02, .024], [.03, .045, .016], [-.02, .056, .009], [-.06, .056, .006], [-.065, .002, .02]].map(([d, h, w]) => line(8, t => { const a = t * PI; return [cos(a) * w, e - .006 + sin(a) * h, z0 + d]; })), { c: [0, e, z0] }); };
