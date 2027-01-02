// เครื่องมือที่รถ GWM ใช้ร่วมกัน
import { loft, spread } from '../detail.js';
import { mix, line, unit } from './ford-pickup.js';
import { fc } from './mitsu-kit.js';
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
// ขอบบนกันชนที่ยื่นเป็นชั้น: เดินตามผิวกันชนที่ระดับ y0 ขึ้นไปถึง top แล้วพับเข้าหาตัวถัง
export const ledge = (b, path, L, top, n, d) => loft(b, 'plastic', path(L, n).map(q => { const h = unit([q.n[0], 0, q.n[2]]), t = top(q.p), y0 = q.p[1], e = (o, y) => [q.p[0] + h[0] * o, y, q.p[2] + h[2] * o]; return [e(-.004, y0), e(.0015, y0 + .002), e(.002, t - .022), e(-.005, t - .008), e(-.02, t), e(-d, t + .002)]; }), { cut: [1, 2, 4], c: [0, .5, 0] });
// แถบหนาวางบนผิว: L = [[จุดล่าง], [จุดบน], สูง]…
export const slab = (b, k, at, L, e = .15) => { const w = (a, c, t) => at(mix(a[0], c[0], t), mix(a[1], c[1], t)), R = L.map(([a, c, h]) => [up(w(a, c, 0), -.006), up(w(a, c, .02), h * .7), up(w(a, c, e), h), up(w(a, c, 1 - e), h), up(w(a, c, .98), h * .7), up(w(a, c, 1), -.006)]), m = R[R.length >> 1]; return loft(b, k, R, { cut: [1, 2, 3, 4], c: m[0].map((v, i) => (v + m[5][i]) / 2) }); };
// เบ้าโค้งหลังมือจับ: รูบนผิวจาก draw 'cup' แล้วบุด้วยชามสีรถ
export const bowl = (g, at, E, deep) => { const o = E.reduce((s, q) => [s[0] + q[0] / E.length, s[1] + q[1] / E.length], [0, 0]), c = at(...o).p, R = E.concat([E[0]]), m = 6; loft(g, 'paint', Array.from({ length: m + 1 }, (_, i) => { const t = max(.02, i / m); return R.map(([x, y]) => { const q = at(mix(o[0], x, t), mix(o[1], y, t)); return up(q, -deep * (1 - t ** 3)); }); }), { c: c.map((v, i) => v - at(...o).n[i]) }); };
// โป่งล้อ: ลาดจากผิวรถออกไปสันที่ x แล้วพับเข้าซุ้ม ขอบในเป็นคิ้ว   X = [x ปลาย, x กลาง]   seam = เส้นดำตรงสัน p
export const flare = (H, b, A, [O, T, I, cut], hi, za, { k: K = 'plastic', X: [x0, x1] = [.938, .967], seam } = {}) => { const n = hi ? 30 : 10, [o, t, i] = [O, T, I].map(L => spread(L, n)), R = t.map((m, j) => { const a = A(...o[j]).p, e = min(1, 4 * min(j, n - j) / n), X = mix(x0, x1, e), s = (f, x) => [x, mix(o[j][1], m[1], f), mix(o[j][0], m[0], f)], v = [i[j][0] - m[0], i[j][1] - m[1]], w = (f, x) => [x, m[1] + v[1] * f, m[0] + v[0] * f]; return { z: m[0], r: [[a[0] - .006, o[j][1], o[j][0]], s(.03, a[0] + .008), s(.5, mix(a[0], X, .62)), s(.93, X - .004), w(0, X), w(.12, X - .004), w(.9, X + .002), w(1, X - .004), w(1.02, X - .07)] }; });
  const k = cut ? R.findIndex(r => r.z <= cut) : 0, u = k && (R[k - 1].z - cut) / (R[k - 1].z - R[k].z), E = k && { r: R[k].r.map((p, j) => p.map((v, a) => mix(R[k - 1].r[j][a], v, u))) };
  for (const [g, L] of k ? [[H.doorR, [...R.slice(0, k), E]], [b, [E, ...R.slice(k)]]] : [[b, R]]) if (L.length > 1) { loft(g, K, L.map(r => r.r), { cut: [1, 4, 5, 6, 7], c: [.6, .4, za] }); if (seam && hi) g.ribbon('gap', L.map(r => ({ p: r.r[4], n: unit([1, .25, 0]) })), .0016, .001); }
  for (const [g, e, d] of [[b, R[0], 1], [b, R[n], -1]]) fc(cut && d > 0 ? H.doorR : g, K, e.r, [0, -1, d * .5]); };
