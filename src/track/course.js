// แนวถนนของสนามลองขับ: คณิตศาสตร์ล้วน ไม่พึ่ง three.js ใช้ได้ทั้งหน้าเว็บ เกม และตัวตรวจที่ไม่มีเบราว์เซอร์
// แกนเดียวกับฟิสิกส์รถ: y ขึ้น  หัวรถ yaw 0 ชี้ไปทาง +z เลี้ยวขวาแล้ว yaw ลด  side + = ซ้ายของถนน  หน่วยเมตร
const { min, max, abs, hypot, sin, cos, floor, round, ceil, PI } = Math, RAD = PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
// แผนสนาม ขับตามเข็มนาฬิกา หนึ่งแถวต่อหนึ่งช่วง: [องศาที่เลี้ยว (ขวา + ซ้าย − ตรง 0), รัศมีหรือความยาว, ความสูงปลายช่วง, ครึ่งความกว้างถนน, ไหล่ทางซ้าย, ไหล่ทางขวา, ย่าน, ชื่อช่วงที่จับความเร็ว]
// ความยาวที่เป็น 0 สองช่วงคำนวณเองให้ปลายสนามกลับมาต่อกับเส้นเริ่มพอดี
export const COURSE = [
  [0, 270, 0, 6.5, 2.5, 2.5, 'start'], [95, 32, 1.5, 6, 6, 3, 'forest'], [0, 40, 4.5, 5, 1.6, 1.6, 'forest'], [-80, 45, 9, 5, 1.6, 2.2, 'forest'], [0, 15, 10, 5, 1.6, 1.6, 'forest'], [70, 38, 13.5, 5, 2.4, 1.6, 'forest'], [0, 10, 14.2, 5, 1.6, 1.6, 'forest'], [-75, 34, 17.5, 5, 1.6, 2.4, 'forest'], [0, 40, 20, 5, 1.6, 1.6, 'forest'], [-25, 70, 22, 5, 1.6, 2, 'forest'], [25, 60, 23.5, 5, 2, 1.6, 'forest'], [0, 35, 25.5, 5, 1.6, 1.6, 'forest'],
  [175, 14, 27.5, 6.5, 2.6, 1.2, 'forest', 'hairpin'], [0, 45, 28, 5, 1.6, 1.6, 'view'], [-60, 60, 26, 5, 1.6, 2.6, 'view'], [0, 30, 24.5, 5, 1.6, 1.6, 'view'], [-35, 110, 21, 5.5, 2, 3, 'view'], [0, 60, 20, 5.5, 2.5, 2.5, 'view'], [100, 90, 8.5, 6, 7, 3, 'coast', 'fast'], [0, 0, 5, 6, 4, 4, 'coast'], [22, 110, 2.8, 6, 4, 4, 'coast'], [-22, 110, 1, 6, 4, 4, 'coast'],
  [85, 18, .8, 8, 3, 1.5, 'port'], [0, 45, .8, 11, 1.5, 1.5, 'port'], [-85, 18, .8, 8, 1.5, 3, 'port'], [0, 30, .8, 5.5, 4, 4, 'farm'],
  [100, 30, .8, 5.5, 4, 2.5, 'farm'], [0, 25, .8, 5.5, 3, 3, 'farm'], [-40, 28, .8, 5.5, 2.5, 4, 'farm'], [80, 28, .8, 5.5, 4, 2.5, 'farm'], [-40, 28, .8, 5.5, 2.5, 4, 'farm'], [0, 25, .8, 5.5, 3, 3, 'farm'],
  [-170, 20, .8, 6, 2, 4, 'farm'], [0, 20, .8, 5.5, 3, 3, 'farm'], [30, 70, .8, 5.5, 3, 3, 'farm'], [-60, 70, .8, 5.5, 3, 3, 'farm'], [0, 20, .6, 5.5, 3, 3, 'farm'], [60, 50, .4, 5.5, 5, 2.5, 'farm'], [45, 26, .2, 5.5, 5, 2.5, 'town'],
  [0, 20, .2, 5, 2, 2, 'town'], [90, 15, .2, 5.5, 2, 2, 'town'], [0, 70, .2, 5, 2, 2, 'town'], [-90, 15, .2, 5.5, 2, 2, 'town'], [0, 35, .2, 5, 2, 2, 'town'], [90, 15, .2, 5.5, 2, 2, 'town'], [0, 20, .2, 5.5, 3, 3, 'garden'], [-35, 50, .8, 5.5, 3, 3, 'garden'], [70, 50, 1.6, 5.5, 3, 3, 'garden'], [-35, 50, .8, 5.5, 3, 3, 'garden'], [0, 0, 0, 5.5, 3, 3, 'garden'], [75, 60, 0, 6, 6, 4, 'start'],
];
// ค่าเฉลี่ยเคลื่อนที่แบบวนรอบ กว้าง n จุด ใช้ลบมุมหักของความสูงและความกว้าง
const blur = (A, n) => { const N = A.length, B = new Float64Array(N), h = n >> 1; let t = 0; for (let i = -h; i <= h; i++) t += A[(i + N) % N]; for (let i = 0; i < N; i++) { B[i] = t / (2 * h + 1); t += A[(i + h + 1) % N] - A[(i - h + N) % N]; } return B; };
export function createCourse(plan = COURSE, { ease = 12, start = 14 } = {}) {
  const S = plan.map(([deg, m, y, w, l, r, zone, name]) => ({ turn: -deg * RAD, r: deg ? m : 0, len: deg ? abs(deg) * RAD * m : m, y, w, l, right: r, zone, name })), free = S.filter(q => !q.len); let N, ds, total;
  // เดินตามแผนทีละราว 1 เมตร ความโค้งค่อยๆ เข้าและออกในระยะ ease คนขับจึงหมุนพวงมาลัยทัน
  function walk() { total = 0; for (const q of S) { q.s0 = total; total += q.len; q.s1 = total; } N = round(total); ds = total / N; const turned = S.reduce((a, q) => a + q.turn, 0), raw = s => { const lap = floor(s / total); s -= lap * total; let a = lap * turned; for (const q of S) { if (s >= q.s1) a += q.turn; else { if (q.r) a += q.turn * (s - q.s0) / q.len; break; } } return a; };
    const x = new Float64Array(N + 1), z = new Float64Array(N + 1), h = new Float64Array(N + 1), k = new Float64Array(N); for (let i = 0; i < N; i++) { const s = (i + .5) * ds; k[i] = (raw(s + ease / 2) - raw(s - ease / 2)) / ease; h[i + 1] = h[i] + k[i] * ds; } const off = (turned - h[N]) / N, tilt = h[round(S[0].len / 2 / ds)]; for (let i = 0; i <= N; i++) h[i] += off * i - tilt; for (let i = 0; i < N; i++) { const a = (h[i] + h[i + 1]) / 2; x[i + 1] = x[i] + sin(a) * ds; z[i + 1] = z[i] + cos(a) * ds; } return { x, z, h, k }; }
  let P = walk(); if (free.length === 2) for (let n = 0; n < 8; n++) { const [a, b] = free.map(q => P.h[clamp(round((q.s0 + q.s1) / 2 / ds), 0, N)]), ex = P.x[N], ez = P.z[N], det = sin(a) * cos(b) - sin(b) * cos(a); free[0].len -= (ex * cos(b) - ez * sin(b)) / det; free[1].len -= (sin(a) * ez - cos(a) * ex) / det; P = walk(); }
  const X = P.x.subarray(0, N), Z = P.z.subarray(0, N), H = P.h.subarray(0, N), K = Float64Array.from({ length: N }, (_, i) => (P.k[i] + P.k[(i + N - 1) % N]) / 2), seg = new Uint8Array(N); for (let i = 0, j = 0; i < N; i++) { while (i * ds >= S[j].s1 && j < S.length - 1) j++; seg[i] = j; }
  const fill = f => Float64Array.from({ length: N }, (_, i) => f(S[seg[i]], i * ds)), last = S.at(-1).y, Y = blur(blur(fill((q, s) => mix(seg.length && q !== S[0] ? S[S.indexOf(q) - 1].y : last, q.y, (s - q.s0) / q.len)), 24), 24), Wd = blur(fill(q => q.w), 24), L = blur(fill(q => q.w + q.l), 20), R = blur(fill(q => q.w + q.right), 20);
  // ขอบนูนแดงขาวด้านในโค้งที่แคบกว่า 70 เมตร: ค่า + = อยู่ซ้าย − = อยู่ขวา
  const C = blur(fill(q => q.r && q.r < 70 && q.zone !== 'town' ? Math.sign(q.turn) : 0), 8);
  // ช่องตาราง 4 เมตรจำจุดบนถนนที่ใกล้ที่สุดไว้ หาตำแหน่งบนถนนจึงเร็วพอสำหรับทุกล้อทุกก้าว
  const CELL = 4, REACH = 28, x0 = min(...X) - REACH, z0 = min(...Z) - REACH, nx = ceil((max(...X) + REACH - x0) / CELL), nz = ceil((max(...Z) + REACH - z0) / CELL), grid = new Int32Array(nx * nz).fill(-1), dist = new Float32Array(nx * nz).fill(1e9);
  for (let i = 0; i < N; i++) { const a = floor((X[i] - x0) / CELL), b = floor((Z[i] - z0) / CELL), n = ceil(REACH / CELL); for (let u = max(0, a - n); u <= min(nx - 1, a + n); u++) for (let v = max(0, b - n); v <= min(nz - 1, b + n); v++) { const d = hypot(x0 + (u + .5) * CELL - X[i], z0 + (v + .5) * CELL - Z[i]), c = u * nz + v; if (d < dist[c]) { dist[c] = d; grid[c] = i; } } }
  // near: i = จุดก่อนหน้า, f = เศษระหว่างจุด, side = ระยะจากกลางถนน (ใช้ซ้ำทุกครั้ง ไม่สร้างใหม่)
  const q = { i: 0, f: 0, side: 0, a: 0 }, d2 = (i, x, z) => (X[i] - x) ** 2 + (Z[i] - z) ** 2;
  function near(x, z) { const u = floor((x - x0) / CELL), v = floor((z - z0) / CELL); let i = u >= 0 && v >= 0 && u < nx && v < nz ? grid[u * nz + v] : -1; if (i < 0) { let b = 1e18; for (let j = 0; j < N; j += 8) { const d = d2(j, x, z); if (d < b) { b = d; i = j; } } }
    for (let b = d2(i, x, z); ;) { const n = i + 1 < N ? i + 1 : 0, p = i ? i - 1 : N - 1, dn = d2(n, x, z), dp = d2(p, x, z); if (dn < b) { i = n; b = dn; } else if (dp < b) { i = p; b = dp; } else break; }
    const sn = sin(H[i]), cs = cos(H[i]), dx = x - X[i], dz = z - Z[i], along = dx * sn + dz * cs; let side = dx * cs - dz * sn, f = clamp(along / (ds * max(.2, 1 - K[i] * side)), -1, 1); side -= K[i] * along * along / 2; q.a = H[i] + K[i] * along; if (f < 0) { f += 1; i = i ? i - 1 : N - 1; } q.i = i; q.f = f; q.side = side; return q; }
  const at = (A, { i, f }) => A[i] + (A[i + 1 < N ? i + 1 : 0] - A[i]) * f;
  // หน้าตัดถนน: ราบถึงขอบ ขอบนูนสูง 5 ซม. พ้นไปเป็นไหล่ทางต่ำกว่าถนนเล็กน้อย
  const curb = p => { const c = at(C, p) * p.side; return c > 0 ? min(1, c / abs(p.side) * 1.5) : 0; }, cross = p => { const e = abs(p.side) - at(Wd, p); return e <= -.1 ? 0 : curb(p) * .05 * ramp(-.1, .35, e) * ramp(1.35, .95, e) - .05 * ramp(0, 1.2, e); };
  const ground = (x, z) => { const p = near(x, z); return at(Y, p) + cross(p); }, PAVED = { town: 1, port: 1 };
  ground.grip = (x, z) => { const p = near(x, z), e = abs(p.side) - at(Wd, p); return e < .15 || PAVED[S[seg[p.i]].zone] ? 1 : e < 1.1 && curb(p) > .3 ? .95 : .55; };
  ground.wall = (x, z, margin = 0) => { const p = near(x, z), left = p.side > 0, deep = abs(p.side) + margin - at(left ? L : R, p); if (deep <= 0) return null; const s = left ? -1 : 1; return [cos(p.a) * s, -sin(p.a) * s, deep]; };
  // จุดบนถนนที่ระยะ s (วนรอบได้) เยื้องจากกลางถนน side
  const point = (s, side = 0) => { s = (s % total + total) % total / ds; const i = min(N - 1, floor(s)), f = s - i, j = i + 1 < N ? i + 1 : 0, h = H[i] + (j ? H[j] - H[i] : P.h[N] - H[i]) * f, p = { i, f }; return { x: mix(X[i], j ? X[j] : P.x[N], f) + cos(h) * side, z: mix(Z[i], j ? Z[j] : P.z[N], f) - sin(h) * side, y: at(Y, p), h, k: at(K, p), w: at(Wd, p), l: at(L, p), r: at(R, p), curb: at(C, p), zone: S[seg[i]].zone }; };
  // โค้งต่อเนื่องทิศเดียวกันนับเป็นโค้งเดียว รัศมีเอาค่าแคบสุด
  const corners = []; for (const s of S) if (s.r) { const c = corners.at(-1), dir = Math.sign(s.turn); if (c && c.s1 === s.s0 && c.dir === dir) { c.s1 = s.s1; c.r = min(c.r, s.r); c.deg += abs(s.turn) / RAD; } else corners.push({ s0: s.s0, s1: s.s1, dir, r: s.r, deg: abs(s.turn) / RAD }); }
  const spans = Object.fromEntries(S.filter(s => s.name).map(s => [s.name, [s.s0, s.s1]])), o = point(start - 6);
  return { length: total, step: ds, count: N, X, Z, H, K, Y, W: Wd, L, R, plan: S, corners, spans, near, point, ground, line: start, start: { x: o.x, z: o.z, yaw: o.h }, along: p => (p.i + p.f) * ds, end: [P.x[N], P.z[N]] };
}
