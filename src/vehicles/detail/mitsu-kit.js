// เครื่องมือที่รถ Mitsubishi ใช้ร่วมกัน
import { spread, poly } from '../detail.js';
import { mix, line, unit } from './ford-pickup.js';
import { CC } from './isuzu-dmax.js';
const { max, abs, PI } = Math;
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
