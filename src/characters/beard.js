// หนวดเครา: เปลือกบางพองจากผิวหน้า ตัดขอบด้วยแนวบนแก้มและช่องรอบปาก ขยับตามหัว
import { hypot, smax, smin, step, curve, cone, union } from './mesh.js';
const { min, max, abs, sin, atan2, PI } = Math;
// พิกัดหน้า (u, v) หน่วยเมตรของหัวมาตรฐาน v นับจากคาง
const uv = (H, x, y) => [x / H.k, (y - H.o[1]) / H.k];
const hairy = (H, a) => (x, y, z) => a * H.k * (.5 - abs(sin(x / H.k * 190 + 1.4 * sin(y / H.k * 60))) + .35 * sin(z / H.k * 230 + y / H.k * 90));
// เครา: ใต้เส้นจากจอนหู ผ่านแก้ม ลงมาข้างปาก  รอบปากบางลงแต่ไม่เจาะช่อง ปากวาดทับอยู่ข้างหน้า (lift) จึงห่อ อ้า หรือยิ้มแค่ไหนก็ไม่เห็นขอบแหว่ง
const beard = (H, { th, drop = 0, side = 1, mus = 1, rough = .0007 }) => { const k = H.k, m = H.mv, line = curve([[0, m + .024], [.028, m + .025], [.05, m + .017], [.072, m + .036], [.1, side ? .128 : .05]]), h = hairy(H, rough), T = curve([[-.05, th * 1.15], [m - .02, th], [m + .03, th * .55], [.13, th * .3]]); return (x, y, z) => { const [u, v] = uv(H, x, y), a = abs(u), d = H.base(x, y, z), thin = 1 - step(1.35, .75, hypot(a / .034, (v - (m - .004)) / .021)) * (1 - min(1, .0026 / T(v))), top = (v - line(hypot(a, z < 0 ? .1 : 0))) * k, ear = (-.012 * k - z), lipTop = mus ? -1 : max((v - (m - .008)) * k, 0) || (v - (m - .008)) * k; return smax(smax(smax(d - T(v) * k * thin + h(x, y, z) * thin, top, .006 * k), max(ear, a < .034 ? lipTop : -1), .003 * k), -(v + .05) * k, .004); }; };
const box = H => [-.12 * H.k, H.o[1] - .075 * H.k, -.05 * H.k, .12 * H.k, H.o[1] + .15 * H.k, .15 * H.k];
const mustache = (H, { w = .031, th = .0062, h = .0072, curl = 0, rough = .0006 }) => { const k = H.k, m = H.mv, r = hairy(H, rough), P = [0, .3, .65, 1].map(t => H.onFace(t * w, m + .0145 - t * t * .0125 + curl * t * t * .012, .0012)[0]), R = [h * .72, h, h * .8, h * .22], one = s => union(.003 * k, ...[0, 1, 2].map(i => cone([s * P[i][0], P[i][1], P[i][2]], [s * P[i + 1][0], P[i + 1][1], P[i + 1][2]], R[i] * k, R[i + 1] * k))), A = one(1), B = one(-1); return (x, y, z) => smax(min(A(x, y, z), B(x, y, z)) + r(x, y, z), H.base(x, y, z) - th * k, .003 * k); };
export const BEARDS = {
  stubble: { name: 'ตอเครา', make: H => ({ f: beard(H, { th: .0021, rough: .0005 }), box: box(H) }), jaw: .8, lift: .0044 },
  mustache: { name: 'หนวด', make: H => ({ f: mustache(H, {}), box: box(H) }) },
  handlebar: { name: 'หนวดงอน', make: H => ({ f: mustache(H, { w: .042, curl: 1.4, h: .0066 }), box: box(H) }) },
  goatee: { name: 'เคราแพะ', make: H => { const k = H.k, g = beard(H, { th: .0085, side: 0 }), m = mustache(H, { th: .0058 }); return { f: (x, y, z) => min(smax(g(x, y, z), (abs(x) / k - .034 + max(0, H.o[1] - y) * .3) * k, .008 * k), m(x, y, z)), box: box(H) }; }, jaw: .6, lift: .0066 },
  short: { name: 'เคราสั้น', make: H => { const g = beard(H, { th: .0082 }), m = mustache(H, { th: .0052 }); return { f: (x, y, z) => smin(g(x, y, z), m(x, y, z), .003), box: box(H) }; }, jaw: .6, lift: .0066 },
  full: { name: 'เคราเต็ม', make: H => { const g = beard(H, { th: .0165, rough: .0013 }), m = mustache(H, { th: .0072, h: .0086 }); return { f: (x, y, z) => smin(g(x, y, z), m(x, y, z), .003), box: box(H) }; }, jaw: .5, lift: .0076 },
};
