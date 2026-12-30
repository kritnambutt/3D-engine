// เส้นที่เร็วที่สุดของสนาม: เข้าโค้งจากขอบนอก แตะด้านใน แล้วปล่อยออกขอบนอก  คณิตศาสตร์ล้วน ไม่พึ่ง three.js
// วิธีของ Rémi Coulom (K1999): เลื่อนแต่ละจุดไปข้างๆ จนความโค้งไล่ต่อเนื่องจากจุดก่อนหน้าไปจุดถัดไป เริ่มจากจุดห่างๆ แล้วละเอียดขึ้นทีละเท่าตัว
// const line = createLine(course)   n = เยื้องจากกลางถนนกี่เมตร (+ = ซ้าย)   K = ความโค้งของเส้น   A = ทิศของเส้นเทียบกับถนน (เรเดียน)
const { min, max, abs, hypot, sqrt, sin, cos, atan2, floor, round } = Math;
// edge = กลางรถห่างขอบถนนอย่างน้อยกี่เมตร
export function createLine(course, { edge = 1.35 } = {}) {
  const { count: N, step: ds, X, Z, H, W, open = false } = course, /* สนามเปิด: ปลายสองข้างอยู่กลางถนน ไม่เกี่ยวกัน */ ends = open ? 2 : 0, n = new Float64Array(N), px = Float64Array.from(X), pz = Float64Array.from(Z), sn = H.map(sin), cs = H.map(cos), put = (i, v) => { const lim = max(0, W[i] - edge); n[i] = max(-lim, min(lim, v)); px[i] = X[i] + cs[i] * n[i]; pz[i] = Z[i] - sn[i] * n[i]; };
  // ความโค้งของวงกลมที่ผ่านสามจุด + = ซ้าย
  const bend = (ax, az, bx, bz, cx, cz) => { const ux = bx - ax, uz = bz - az, vx = cx - bx, vz = cz - bz; return 2 * (vx * uz - vz * ux) / max(1e-9, hypot(ux, uz) * hypot(vx, vz) * hypot(cx - ax, cz - az)); }, at = (a, b, c) => bend(px[a], pz[a], px[b], pz[b], px[c], pz[c]);
  function settle(a, i, c, want) { const was = n[i], dx = px[c] - px[a], dz = pz[c] - pz[a], den = dx * -sn[i] - dz * cs[i]; if (abs(den) < 1e-9) return; put(i, ((X[i] - px[a]) * dz - (Z[i] - pz[a]) * dx) / den); /* จุดที่ทำให้สามจุดเป็นเส้นตรง */
    const e = 1e-3, slope = bend(px[a], pz[a], px[i] + cs[i] * e, pz[i] - sn[i] * e, px[c], pz[c]) - at(a, i, c); if (abs(slope) > 1e-12) put(i, n[i] + want * e / slope); if (!Number.isFinite(n[i])) put(i, was); }
  for (let gap = 64; gap >= 1; gap >>= 1) { const M = floor(N / gap), I = Int32Array.from({ length: M }, (_, k) => k * gap), p = k => I[(k + 2 * M) % M];
    for (let r = round(60 * sqrt(gap)); r > 0; r--) for (let k = ends; k < M - ends; k++) { const [a, b, i, c, d] = [p(k - 2), p(k - 1), I[k], p(k + 1), p(k + 2)], back = hypot(px[i] - px[b], pz[i] - pz[b]), on = hypot(px[c] - px[i], pz[c] - pz[i]); settle(b, i, c, (on * at(a, b, i) + back * at(i, c, d)) / (on + back)); }
    if (gap > 1) for (let k = 0; k < M; k++) { const a = I[k], b = open && k === M - 1 ? a : p(k + 1), len = open && k === M - 1 ? N - a : (b - a + N) % N; for (let j = 1; j < len; j++) put((a + j) % N, n[a] + (n[b] - n[a]) * j / len); } }
  const at4 = i => (i + 4 * N) % N, edge3 = i => open && (i < 3 || i >= N - 3), K = Float64Array.from({ length: N }, (_, i) => edge3(i) ? course.K[i] : at(at4(i - 3), i, at4(i + 3))), A = Float64Array.from({ length: N }, (_, i) => edge3(i) ? 0 : atan2((n[at4(i + 2)] - n[at4(i - 2)]) / 4 / ds, max(.3, 1 - course.K[i] * n[i]))); let length = 0; for (let i = 0; i < N - (open ? 1 : 0); i++) length += hypot(px[at4(i + 1)] - px[i], pz[at4(i + 1)] - pz[i]);
  return { n, K, A, X: px, Z: pz, length };
}
// เข้าโค้งที่จุด i ได้เร็วสุดเท่าไร ยกกำลังสอง   k = ความโค้ง  hold = แรงเข้าโค้งที่ยอมใช้ ม./วิ² (คูณ bite แล้ว)  air = press(V)
// bite หักแรงเกาะบนยอดเนินไว้เท่ากับตอนวิ่ง 84 กม./ชม. (550) เร็วกว่านั้นรถยิ่งเบา จึงคิดใหม่ตามความเร็วจริงด้วย course.lift (dirt.js)   เหลืออย่างน้อย .4 เท่า
export function fastest(course, i, k, hold, air) { const need = abs(k) - hold * air, v2 = hold / max(1e-4, need), lift = course.lift ? course.lift[i] : 0; return v2 > 550 && lift > 0 ? min(v2, max(.4 * v2, hold * (1 + 550 * lift) / max(1e-4, need + hold * lift))) : v2; }
// ความเร็วที่ทำได้ทุกจุด (ม./วิ): โค้งรับได้เท่าไร แล้วไล่ย้อนหลังว่าต้องเริ่มเบรกตรงไหน   K = ความโค้งของทางที่จะวิ่ง  side slow = แรงเข้าโค้งกับแรงเบรกที่ยอมใช้ (ม./วิ²)  top = ม./วิ   air = press(V) ของรถที่มีแรงกด ยิ่งเร็วยิ่งเกาะ
export function paces(course, K, { side, slow, top = 120, air = 0, studs = false }) { const N = course.count, ds = course.step, B = studs && course.studded || course.bite /* ทางดิน: แรงเกาะไม่เท่ากันทุกจุด (dirt.js) */, V = course.calm /* ทางวิบาก: เร็วกว่านี้รถกระดอน */, b = i => B ? B[i] : 1, P = new Float64Array(N); for (let i = 0; i < N; i++) P[i] = min(top, V ? V[i] : top, sqrt(fastest(course, i, K[i], side * b(i), air)));
  /* สนามเปิด: ต้องหยุดได้ก่อนสุดทาง   joins = ปลายทางบรรจบถนนอีกเส้น วิ่งต่อได้เลย */ if (course.open && !course.joins) for (let i = N - 16; i < N; i++) P[i] = 0;
  for (let r = 0; r < 2; r++) for (let i = N - (course.open ? 2 : 1); i >= 0; i--) { const j = (i + 1) % N, hill = 9.81 * (course.Y[j] - course.Y[i]) / ds, firm = 1 + air * P[j] ** 2, turn = P[j] ** 2 * abs(K[j]) / side / b(j) / firm; /* กำลังเลี้ยวอยู่เบรกได้น้อยลง */ P[i] = min(P[i], sqrt(P[j] ** 2 + 2 * ds * max(1, slow * b(i) * firm * sqrt(max(.1, 1 - turn * turn)) + hill))); } return P; }
