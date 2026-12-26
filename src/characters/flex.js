// กล้ามเนื้อใต้ผิวหน้า: กรามอ้า แก้มยก แก้มป่อง ปากจู๋ จมูกย่น สันคิ้ว   ผิวหน้า หนวดเครา และทุกอย่างที่วาดบนหน้าขยับด้วยสูตรเดียวกัน จึงไม่หลุดจากกัน
// แต่ละมัดคือสนามการเลื่อน (หน่วยเมตรของหัวมาตรฐาน วัดจากคาง) คูณด้วยแรงแล้วบวกกันได้ตรงๆ จึงผสมกี่มัดพร้อมกันก็ได้
const { exp, min, max, hypot } = Math, step = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lump = (cx, cy, cz, r, dx, dy, dz) => (x, y, z) => { const g = exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (2 * r * r)); return g < 1e-3 ? null : [dx * g, dy * g, dz * g]; };
// คางลงได้กี่เมตรเมื่ออ้าเต็มแรง และริมฝีปากล่างตามลงเท่าไร (face.js ใช้หักออกจากความสูงของช่องปาก)
export const DROP = .0135; export const lipDrop = (mv, v) => 1 - step(mv - .026, mv + .004, v);
export const FLEX = ['jaw', 'cheekL', 'cheekR', 'puffL', 'puffR', 'browL', 'browR', 'sneer', 'pucker'];
// สนามทั้งหมดของหัวหนึ่งแบบ   mv กลางปาก · ev ตาเลื่อนขึ้นตามวัย · front(v) ผิวหน้าตรงกลางอยู่ลึกแค่ไหน
export function flexes({ mv, ev }, front) { const zm = front(mv), ze = front(.12 + ev), two = f => [f(1), f(-1)];
  const jaw = (x, y, z) => { const k = lipDrop(mv, y) * step(-.03, .045, z) * step(-.075, -.03, y); if (k < 1e-3) return null; const a = DROP / .09; return [-.06 * x * k, -a * max(0, z + .005) * k, a * .55 * (y - .085) * k]; };
  const [cL, cR] = two(s => lump(s * .058, .079 + ev * .5, zm - .022, .0175, s * .0035, .0042, .0052)), [pL, pR] = two(s => lump(s * .062, .054, zm - .035, .021, s * .015, 0, .0095)), [bL, bR] = two(s => lump(s * .03, .139 + ev, ze - .008, .0145, -s * .0012, -.0022, .0034));
  const nL = lump(.017, .083, zm + .004, .0105, .0012, .0036, .0006), nR = lump(-.017, .083, zm + .004, .0105, -.0012, .0036, .0006);
  return { jaw, cheekL: cL, cheekR: cR, puffL: pL, puffR: pR, browL: bL, browR: bR, sneer: (x, y, z) => { const a = nL(x, y, z), b = nR(x, y, z); return a && b ? a.map((v, i) => v + b[i]) : a || b; }, pucker: lump(0, mv - .002, zm, .019, 0, 0, .0085) }; }
// ส่วนต่างของตำแหน่งและแนวฉากของทุกจุดในตาข่าย ต่อมัด   ใช้เป็น morph target ของผิวหัวและหนวดเครา
export function flexMorphs(H, m) { const fs = H.flex, k = H.k, oy = H.o[1], n = m.P.length / 3, out = {}; for (const id of FLEX) { const f = fs[id], P = new Float32Array(n * 3), N = new Float32Array(n * 3), e = .0015; let any = 0; for (let i = 0; i < n; i++) { const x = m.P[i * 3] / k, y = (m.P[i * 3 + 1] - oy) / k, z = m.P[i * 3 + 2] / k, d = f(x, y, z); if (!d) continue; any = 1; for (let q = 0; q < 3; q++) P[i * 3 + q] = d[q] * k;
      // แนวฉากใหม่ = n − (∇d)ᵀ n   คิดจากการเลื่อนของจุดข้างๆ
      const nn = [m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2]], a = [[e, 0, 0], [0, e, 0], [0, 0, e]].map(([a, b, c]) => { const h = f(x + a, y + b, z + c) || [0, 0, 0]; return ((h[0] - d[0]) * nn[0] + (h[1] - d[1]) * nn[1] + (h[2] - d[2]) * nn[2]) / e; }), r = nn.map((v, q) => v - a[q]), l = hypot(...r) || 1; for (let q = 0; q < 3; q++) N[i * 3 + q] = r[q] / l - nn[q]; } if (any) out[id] = { P, N }; } return out; }
