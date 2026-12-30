// รถชนรถ: ตัวถังเป็นกล่องสี่เหลี่ยมหมุนได้ แตะกันเมื่อไรดันออกจากกันและแลกแรงตามน้ำหนัก รถเบาจึงกระเด็นมากกว่า  คณิตศาสตร์ล้วน ไม่พึ่ง three.js
// ใช้: ขยับรถทุกคันด้วย sim.step ก่อน แล้ว collide(sims, (a, b, hit) => เสียงชน)  เรียกทุกเฟรม   hit = ความเร็วที่ปะทะ (ม./วิ)
const { min, max, abs, hypot, sin, cos, sign } = Math;
// bounce = เด้งกลับกี่ส่วน  rub = แรงครูดเทียบแรงกด  twist = แรงชนเหวี่ยงหัวรถกี่ส่วนของจริง น้อยกว่า 1 แข่งเบียดกันได้โดยไม่หมุนทุกครั้ง
export function collide(sims, onHit, { bounce = .1, rub = .22, twist = .45 } = {}) { const B = sims.map(s => shape(s.body)); let hits = 0;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (hypot(a.x - b.x, a.z - b.z) > a.far + b.far) continue; const t = touch(a, b); if (!t) continue; const [nx, nz, deep, px, pz] = t, A = a.body, C = b.body, ma = 1 / A.mass, mb = 1 / C.mass, share = ma / (ma + mb); hits++;
    // n ชี้จาก a ไป b   r = จากจุดศูนย์ถ่วงถึงจุดที่แตะ
    const ax = px - A.x, az = pz - A.z, bx = px - C.x, bz = pz - C.z, rvx = C.vx + C.yr * bz - A.vx - A.yr * az, rvz = C.vz - C.yr * bx - A.vz + A.yr * ax, vn = rvx * nx + rvz * nz, move = deep * .8, out = [-nx * move * share, -nz * move * share, nx * move * (1 - share), nz * move * (1 - share)];
    let ja = [0, 0, 0], jb = [0, 0, 0]; if (vn < 0) { const la = az * nx - ax * nz, lb = bz * nx - bx * nz, jn = -(1 + bounce) * vn / (ma + mb + la * la * twist / A.turn + lb * lb * twist / C.turn), tx = -nz, tz = nx, vt = rvx * tx + rvz * tz, jt = max(-rub * jn, min(rub * jn, -vt / (ma + mb))), X = nx * jn + tx * jt, Z = nz * jn + tz * jt; ja = [-X * ma, -Z * ma, -(az * X - ax * Z) * twist / A.turn]; jb = [X * mb, Z * mb, (bz * X - bx * Z) * twist / C.turn]; }
    sims[i].knock(out[0], out[1], ...ja, max(0, -vn)); sims[j].knock(out[2], out[3], ...jb, max(0, -vn)); B[i] = shape(sims[i].body); B[j] = shape(sims[j].body); if (vn < -.4) onHit?.(i, j, -vn, px, pz); }
  return hits; }
// กล่องของรถ: จุดกลาง ทิศ และครึ่งความยาวกว้าง   body.box = [หน้า, ท้าย, ครึ่งความกว้าง] วัดจากจุดศูนย์ถ่วง
function shape(body) { const { x, z, yaw, box: [f, r, half] } = body, s = sin(yaw), c = cos(yaw), mid = (f + r) / 2, long = (f - r) / 2; return { body, x: x + s * mid, z: z + c * mid, s, c, long, half, far: hypot(long, half) }; }
// จุดบนกล่องที่ (ซ้าย, หน้า) → โลก   และโลก → กล่อง
const spot = (b, l, f) => [b.x + l * b.c + f * b.s, b.z - l * b.s + f * b.c], within = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return abs(dx * b.s + dz * b.c) <= b.long + .02 && abs(dx * b.c - dz * b.s) <= b.half + .02; };
// แกนที่ซ้อนกันน้อยที่สุด (SAT) = ทิศที่จะดันออก   จุดแตะ = เฉลี่ยมุมของคันหนึ่งที่จมอยู่ในอีกคัน
function touch(a, b) { const dx = b.x - a.x, dz = b.z - a.z, reach = (q, nx, nz) => q.long * abs(q.s * nx + q.c * nz) + q.half * abs(q.c * nx - q.s * nz); let best = 1e9, nx = 0, nz = 0;
  for (const [x, z] of [[a.s, a.c], [a.c, -a.s], [b.s, b.c], [b.c, -b.s]]) { const d = dx * x + dz * z, deep = reach(a, x, z) + reach(b, x, z) - abs(d); if (deep <= 0) return null; if (deep < best) { best = deep; const k = sign(d) || 1; nx = x * k; nz = z * k; } }
  let px = 0, pz = 0, n = 0; for (const [p, q] of [[a, b], [b, a]]) for (const l of [1, -1]) for (const f of [1, -1]) { const [x, z] = spot(p, l * p.half, f * p.long); if (within(q, x, z)) { px += x; pz += z; n++; } } if (!n) { px = (a.x + b.x) / 2; pz = (a.z + b.z) / 2; n = 1; }
  return [nx, nz, best, px / n, pz / n]; }
