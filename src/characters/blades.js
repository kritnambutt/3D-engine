// ผมแบบอนิเมะ: ปอยผมทีละปอยเป็นแผ่นหนาปลายแหลม เรียงซ้อนกันจากกระหม่อม แทนการปั้นผมทั้งก้อน ขอบปอยจึงคม โค้งเรียบ และใช้สามเหลี่ยมน้อย
//   ปอยหนึ่ง = เส้นนำ (จุดในหน่วยหัวมาตรฐาน แบบเดียวกับ locks ใน hair.js) + ความกว้าง + ความหนา   ใต้ปอยมีผมติดหัวบางๆ (capF) กันเห็นหนังศีรษะ
//   คณิตศาสตร์ล้วน ใช้ใน node และ worker ได้
import { hypot, clamp, mix } from './mesh.js';
const { min, max, abs, sin, cos, PI, sqrt } = Math;
const C = [0, .154, -.006], R = [.121, .121, .126];
export const rnd = i => abs(sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// เส้นโค้งเรียบผ่านทุกจุด
const spline = P => { const n = P.length - 1, L = [0]; for (let i = 0; i < n; i++) L.push(L[i] + sqrt(hypot(...sub(P[i + 1], P[i])))); const T = L.map(v => v / L[n]), q = i => P[clamp(i, 0, n)]; return t => { let i = 0; while (i < n - 1 && t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, m = (j, s) => { const a = q(j - 1), b = q(j + 1), da = T[clamp(j - 1, 0, n)], db = T[clamp(j + 1, 0, n)]; return (b[s] - a[s]) / ((db - da) || 1) * h; }; const u2 = u * u, u3 = u2 * u; return [0, 1, 2].map(s => (2 * u3 - 3 * u2 + 1) * P[i][s] + (u3 - 2 * u2 + u) * m(i, s) + (3 * u2 - 2 * u3) * P[i + 1][s] + (u3 - u2) * m(i + 1, s)); }; };
// ทิศออกจากหัว ณ จุดหนึ่ง: บนกะโหลกออกจากใจกลาง ใต้กะโหลกออกในแนวราบ
const outward = p => { const v = [p[0] / R[0], (p[1] - C[1]) / R[1], (p[2] - C[2]) / R[2]]; if (v[1] < 0) v[1] *= max(0, 1 + v[1] * 1.2); return unit(v); };
// ปอยหนึ่ง   pts เส้นนำ · w กว้างสุด · t หนา (ส่วนของ w) · root กว้างที่โคนเทียบ w · full กว้างสุดตรงไหนของเส้น · tip ความแหลม (มาก = แหลมช้า ปลายป้าน) · roll เอียงแผ่น (เรเดียน) · bow งอขอบเข้าหาหัว
export function blade({ pts, w, t = .34, root = .5, full = .38, tip = 1.25, roll = 0, bow = .35, face }, place, n = 16, m = 10) { const at = spline(pts), P = [], T = [], I = m; let prev = null;
  for (let i = 0; i <= n; i++) { const s = i / n, p = at(s), q0 = at(max(0, s - .015)), q1 = at(min(1, s + .015)), d = unit(sub(q1, q0)); let o = face || outward(p), k = dot(o, d); o = unit([o[0] - d[0] * k, o[1] - d[1] * k, o[2] - d[2] * k]); if (prev && dot(o, prev) < .2) o = prev; prev = o; let x = unit(cross(o, d)); if (roll) { const c = cos(roll * (.3 + .7 * s)), e = sin(roll * (.3 + .7 * s)); const x2 = x.map((v, j) => v * c + o[j] * e), o2 = o.map((v, j) => v * c - x[j] * e); x = x2; o = o2; }
    const wide = w * .5 * (s < full ? mix(root, 1, sin(s / full * PI / 2)) : max(0, 1 - ((s - full) / (1 - full)) ** tip) ** .92), th = wide * 2 * t * (s < .12 ? mix(.55, 1, s / .12) : 1);
    if (i === n) { P.push(...place(...p)); break; } // ปลายเป็นจุดเดียว
    for (let j = 0; j < m; j++) { const a = j / m * PI * 2, c = cos(a), e = sin(a), y = e > 0 ? e * th * .62 : e * th * .38, X = c * wide, dip = -bow * wide * c * c * .55; P.push(...place(p[0] + x[0] * X + o[0] * (y + dip), p[1] + x[1] * X + o[1] * (y + dip), p[2] + x[2] * X + o[2] * (y + dip))); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * I + j, b = i * I + (j + 1) % m; T.push(a, b + I, b, a, a + I, b + I); }
  const end = n * I, last = (n - 1) * I; for (let j = 0; j < m; j++) T.push(last + j, end, last + (j + 1) % m); for (let j = 1; j < m - 1; j++) T.push(0, j, j + 1);
  return { P, T }; }
// แนวฉากจากสามเหลี่ยม ถ่วงด้วยพื้นที่
export function normals(P, T) { const N = new Float32Array(P.length); for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, c = T[i + 1] * 3, d = T[i + 2] * 3, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [a, c, d]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } } for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
// หลายปอยรวมเป็นตาข่ายเดียว   lod 1 = หยาบลงสำหรับตัวที่อยู่ไกล
export function blades(H, L, lod = 0) { const P = [], T = []; for (const b of L) { const long = b.pts.reduce((a, p, i) => i ? a + hypot(...sub(p, b.pts[i - 1])) : 0, 0), n = max(6, Math.round(long / (lod ? .032 : .0155))), m = blade(b, H.place, min(n, lod ? 12 : 26), lod ? 6 : 10), o = P.length / 3; for (const v of m.P) P.push(v); for (const t of m.T) T.push(t + o); } return { P, N: Array.from(normals(P, T)), T }; }
// หมวกกดผม   crush = สูตรของที่ว่างในหมวก (gear.js, hats.js)   ย่อจุดเข้าหากลางกะโหลกจนอยู่ในหมวก และใต้ขอบหมวกให้กางออกได้ทีละน้อย (FLARE) ปอยจึงโผล่จากใต้ขอบ ไม่แทงทะลุตัวหมวก
const FLARE = [0, .007, .014, .022, .03, .04];
export function press(m, crush, H) { if (!crush) return m; crush = H.hug(crush); const { P } = m, c = H.place(...C), over = (x, y, z) => { const l = hypot(x - c[0], z - c[2]) || 1, low = clamp((.235 - (y - H.o[1]) / H.k) / .04, 0, 1); for (const e of FLARE) { const s = max(0, 1 - e * low * .55 / l); if (crush(c[0] + (x - c[0]) * s, y + e * low, c[2] + (z - c[2]) * s) > -.0015) return true; if (!low) break; } return false; };
  for (let i = 0; i < P.length; i += 3) { const v = [P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]], at = s => over(c[0] + v[0] * s, c[1] + v[1] * s, c[2] + v[2] * s); if (!at(1)) continue; let a = .55, b = 1; if (at(a)) continue; for (let k = 0; k < 8; k++) { const s = (a + b) / 2; if (at(s)) b = s; else a = s; } for (let j = 0; j < 3; j++) P[i + j] = c[j] + v[j] * a; } m.N = Array.from(normals(P, m.T)); return m; }
// แนวฉากตอนลงสีเซล: ผสมกับแนวฉากของทรงกลมรอบหัว เงาจึงเป็นแผ่นใหญ่ ไม่แตกเป็นริ้วทีละปอย   k 0..1 = เรียบแค่ไหน
export function soften(H, { P, N }, k) { const L = new Float32Array(P.length), c = H.place(...C); for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] - c[1], o = unit([P[i], y < 0 ? y * .22 : y, P[i + 2] - c[2]]), n = unit([0, 1, 2].map(j => mix(N[i + j], o[j], k))); L.set(n, i); } return L; }
