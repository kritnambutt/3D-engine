// เครื่องมือที่รถ GWM ใช้ร่วมกัน
import { loft } from '../detail.js';
import { mix, line } from './ford-pickup.js';
const { PI, cos, sin, max, min } = Math;
// จุดบนเส้นหัก [x, y] ที่ความสูง y (เรียงจากบนลงล่าง)
export const xAt = (L, y) => { let i = 1; while (i < L.length - 1 && L[i][1] > y) i++; const [a, b] = [L[i - 1], L[i]]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1] || 1)); };
// จุดเหนือผิว h เมตร
export const up = (q, h) => q.p.map((v, i) => v + q.n[i] * h);
// ราวหลังคา: L = [[z, y ยอดราว]…] หน้าไปหลัง   x(z) = แนวราว   w = ครึ่งกว้าง   t = หนา (ไม่ใส่ = ทึบถึงหลังคา)
export const rail = (b, U, L, x, { w = .018, t, k = 'piano' } = {}) => loft(b, k, L.map(([z, y]) => { const X = x(z), f = U.top(X, z).p[1] - .006, h = max(f + .004, y), l = t ? max(f, h - t) : f; return [[X + w, l], [X + w, max(l, h - .012)], [X + w * .55, h], [X - w * .55, h], [X - w, max(l, h - .012)], [X - w, l], ...(t ? [[X + w, l]] : [])].map(([u, v]) => [u, v, z]); }), { c: [.54, L[0][1] - .03, mix(L[0][0], L.at(-1)[0], .5)], cut: t ? [1, 2, 3, 4, 5] : [1, 2, 3, 4] });
// ครีบฉลาม   z = กลางครีบ   s = ขนาด
export const fin = (o, U, z0, k = 'paint', s = 1) => { const e = U.top(0, z0).p[1]; loft(o, k, [[.12, .001, .02], [.08, .02, .024], [.03, .045, .016], [-.02, .056, .009], [-.06, .056, .006], [-.065, .002, .02]].map(([d, h, w]) => line(8, a => [cos(a * PI) * w * s, e - .006 + sin(a * PI) * h * s, z0 + d * s])), { c: [0, e, z0] }); };
// จุดของก้านล้อจากมุมนาฬิกา (0 = บน ตามเข็ม) และรัศมี → [u, v] เทียบแกนที่มุม a0
export const clock = (a0, ...R) => R.map(r => r.map(([a, q]) => { const d = (a - a0) * PI / 180; return [+(cos(d) * q).toFixed(3), +(sin(d) * q).toFixed(3)]; }));
export const clampT = (t, a, b) => min(1, max(0, (t - a) / (b - a)));
// ลบมุมรูปปิดสองรอบ (ฝาเติมน้ำมันที่วัดมาเป็นจุดห่าง ๆ)
export const soft = (L, n = 2) => n ? soft(L.flatMap((a, i) => { const b = L[(i + 1) % L.length]; return [.25, .75].map(t => [mix(a[0], b[0], t), mix(a[1], b[1], t)]); }), n - 1) : L;
