// มือจับพวงมาลัย: วางฝ่ามือบนขอบ แล้วงอนิ้วทีละข้อจนแตะผิวขอบพอดี จึงใช้ได้กับขอบหนาบางและมือทุกขนาด
// พิกัดในมือซ้าย: +x ปลายนิ้ว  −y ฝ่ามือ  +z ฝั่งนิ้วโป้ง   มือขวากลับด้าน x
import { deg, qmul, qinv, rot, sub, add, unit, arc, fk, BIND, BONES } from '../characters/skeleton.js';
const { cos, sin, PI, hypot, max, min } = Math, F = ['Index', 'Middle', 'Ring', 'Pinky'], D = PI / 180, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (a, k) => a.map(v => v * k);
const HAND = { palm: .0155, finger: .0128, thumb: .0145, at: .068 }; // ครึ่งความหนาฝ่ามือ นิ้ว นิ้วโป้ง และจุดที่ขอบพาดผ่านฝ่ามือ วัดจากมือขนาดปกติ (เมตร)
const near = (p, q, c) => { const d = sub(q, p), t = max(0, min(1, dot(sub(c, p), d) / dot(d, d))); return hypot(...sub(add(p, mul(d, t)), c)); };
// J ข้อต่อของตัวละคร  rim = { c ศูนย์กลาง, r รัศมี, tube รัศมีขอบ, n ทิศหาคนขับ, up ทิศ 12 นาฬิกา } ในพิกัดเดียวกับตัวละคร   a มุมบนพวงมาลัย (0 = 12 นาฬิกา + = ตามเข็มเมื่อมองจากคนขับ)   roll มือพลิกออกกี่องศา
export function gripWheel(J, k, rim, a, { roll = 24, tilt = 12, open = 0 } = {}) {
  const s = k > 0 ? 'Left' : 'Right', M = hypot(...sub(J[s + 'HandMiddle2'], J[s + 'Hand'])) / .0833, H = { palm: HAND.palm * M, finger: HAND.finger * M, thumb: HAND.thumb * M, at: HAND.at * M };
  const right = cross(rim.up, rim.n), out = add(mul(rim.up, cos(a)), mul(right, sin(a))), P0 = add(rim.c, mul(out, rim.r)); // right = ขวาของคนขับ
  let T = cross(rim.n, out); if (dot(T, rim.up) < 0 && Math.abs(dot(T, rim.up)) > .02 || (Math.abs(dot(T, rim.up)) <= .02 && dot(T, right) * k > 0)) T = mul(T, -1); const Z = k > 0 ? T : T; // นิ้วโป้งชี้ขึ้นตามขอบ
  const away = mul(rim.n, -1), inn = mul(out, -1), q = roll * D; let X = add(mul(away, cos(q)), mul(inn, -sin(q))), face = add(mul(inn, cos(q)), mul(away, sin(q)));
  { const t = tilt * D; X = unit(add(mul(X, cos(t)), mul(Z, sin(t)))); } const Y = mul(face, -1), Zh = unit(cross(k > 0 ? X : mul(X, -1), Y)); // เอียงนิ้วขึ้นนิดหนึ่งให้ข้อมือรับกับแขน
  const cx = H.at, cy = -(H.palm + rim.tube + open * .02), wrist = sub(P0, add(mul(X, cx), mul(Y, cy)));
  // ศูนย์กลางขอบในพิกัดของมือ ที่ระดับ z ของแต่ละนิ้ว
  const tubeAt = z => { let best = null; for (let i = -60; i <= 60; i++) { const b = a + i / 60 * .6, p = sub(add(rim.c, mul(add(mul(rim.up, cos(b)), mul(right, sin(b))), rim.r)), wrist), l = [dot(p, X), dot(p, Y), dot(p, Zh) ]; const e = Math.abs(l[2] - z); if (!best || e < best.e) best = { e, l }; } return best.l; };
  const O = n => { const [x, y, z] = J[n]; return [x * k, y, z]; }, W = O(s + 'Hand'), R = {}, rho = rim.tube + H.finger;
  F.forEach((f, i) => { const n = [2, 3, 4].map(j => s + 'Hand' + f + j), K = n.map(m => sub(O(m), W)), len = [hypot(...sub(K[1], K[0])), hypot(...sub(K[2], K[1])), [.021, .0235, .0215, .0165][i] * M], c = tubeAt(K[0][2]); let p = [K[0][0], K[0][1], 0], C = [c[0], c[1], 0], ph = 0;
    n.forEach((m, j) => { let b = 0; for (let g = [92, 100, 72][j]; g >= -6; g--) { const h = ph + g * D, e = add(p, [cos(h) * len[j], -sin(h) * len[j], 0]); if (near(p, e, C) >= rho * (j ? 1 : .985)) { b = g; break; } } b *= 1 - open; ph += b * D; p = add(p, [cos(ph) * len[j], -sin(ph) * len[j], 0]); R[m] = deg([0, j ? 0 : [-3, -1, 1, 3][i] * k, -b * k]); }); });
  // นิ้วโป้ง: อยู่ฝั่งคนขับ ทาบไปตามขอบแล้วโอบเข้าด้านใน
  const c = tubeAt(.05 * M), n = [1, 2, 3].map(j => s + 'HandThumb' + j), K = n.map(m => sub(O(m), W)), d = rim.tube + H.thumb, L1 = hypot(...sub(K[1], K[0])), aim = [c[0] - d * .97, c[1] - d * .1, 0], v = sub(aim, K[0]), zz = Math.sqrt(max(.0001, L1 * L1 - v[0] ** 2 - v[1] ** 2)), d1 = unit([v[0], v[1], max(zz, .012 * M)]), d2 = unit([.12, -.62, .78]), d3 = unit([.62, -.66, .42]), rest1 = unit(sub(K[1], K[0])), rest2 = unit(sub(K[2], K[1]));
  const q1 = arc(rest1, d1), q2 = qmul(qinv(q1), arc(rot(q1, rest2), d2)), w2 = qmul(q1, qmul([0, 0, 0, 1], q2)), q3 = arc(rest2, unit(rot(qinv(w2), d3))); [q1, q2, q3].forEach((Q, j) => { const Q2 = open ? Q : Q; R[n[j]] = k > 0 ? Q2 : [Q2[0], -Q2[1], -Q2[2], Q2[3]]; });
  return { wrist, face, up: X, fingers: R, pole: add(mul(out, .55), [0, -1, 0]) }; }
// มือถือสมุดหรือแผ่นบางที่ขอบ: ฝ่ามือกับนิ้วรองอยู่ด้านหลังแผ่น นิ้วโป้งพาดทับด้านหน้า
// edge = กลางขอบแผ่น  inn = ทิศจากขอบเข้ากลางแผ่น  up = ทิศหัวกระดาษ  n = ทิศหาคนอ่าน   lean = ปลายนิ้วชี้ขึ้นหัวกระดาษกี่องศา  thick = แผ่นหนาเท่าไร  deep = ขอบแผ่นอยู่ห่างข้อมือกี่เมตร
export function holdEdge(J, k, { edge, inn, up, n }, { lean = 30, thick = .012, deep = .072, curl = [-5, 7, 8], thumb = [[.55, -.72, .42], [.86, -.38, .30], [.95, -.02, .22]] } = {}) {
  const s = k > 0 ? 'Left' : 'Right', M = hypot(...sub(J[s + 'HandMiddle2'], J[s + 'Hand'])) / .0833, t = lean * D, X = unit(add(mul(inn, cos(t)), mul(up, sin(t)))), face = n, Y = mul(n, -1), cy = -(HAND.palm * M + thick / 2), wrist = sub(edge, add(mul(X, deep * M), mul(Y, cy))), O = m => { const [x, y, z] = J[m]; return [x * k, y, z]; }, R = {};
  F.forEach((f, i) => [2, 3, 4].forEach((j, q) => { R[s + 'Hand' + f + j] = deg([0, q ? 0 : [-5, -1, 3, 7][i] * k, -curl[q] * k]); }));
  const N = [1, 2, 3].map(j => s + 'HandThumb' + j), K = N.map(O), [d1, d2, d3] = thumb.map(unit), r1 = unit(sub(K[1], K[0])), r2 = unit(sub(K[2], K[1])), q1 = arc(r1, d1), q2 = qmul(qinv(q1), arc(rot(q1, r2), d2)), w2 = qmul(q1, q2), q3 = arc(r2, unit(rot(qinv(w2), d3))); [q1, q2, q3].forEach((Q, j) => { R[N[j]] = k > 0 ? Q : [Q[0], -Q[1], -Q[2], Q[3]]; });
  return { wrist, face, up: X, fingers: R }; }
