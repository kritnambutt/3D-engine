// ปั้นรถทั้งคันเป็นรูปทรงเดียวสำหรับจอดโชว์: ผิว ล้อ และภายในที่มองเห็นผ่านกระจก (คณิตศาสตร์ล้วน รันใน worker ได้)
import { MODELS } from './models.js';
import { dress } from './dress.js';
import { chassis } from './chassis.js';
import { cabinLow } from './cabin.js';
import { wheel, studs, brake, caliper, link } from './parts.js';
import { Bag } from './bag.js';
import { pack, GLASS } from './pack.js';
export { MODELS };
const FLIP = [[-1, 0, 0], [0, 1, 0], [0, 0, -1]];
// ล้อเดียวของรุ่นนี้ แกนหมุนอยู่ที่ 0,0,0   lug = ยางดอกใหญ่สำหรับทางดิน   pins = ฝังหมุด   studMesh = หมุดอย่างเดียว ไว้ซ่อนหรือแสดงแยกจากล้อ
const wide = (m, d) => d.tw || (m.type === 'kei' ? .165 : d.W > 1.9 ? .255 : m.type === 'pickup' || m.type === 'box' ? .265 : .225);
export const wheelMesh = (m, { d }, lod = 0, lug = false, pins = false) => { const b = new Bag(); wheel(b, { rw: d.rw, rr: d.rw - (d.wall ?? .108), tw: wide(m, d), style: m.wheel || 'split', dark: m.dark, at: lug, studs: pins }, lod); return pack(b); };
export const studMesh = (m, { d }) => pack(studs(new Bag(), { rw: d.rw, tw: wide(m, d) }));
// split = แยกล้อออกมาให้หมุนได้: ได้ wheel (ล้อเดียว แกนหมุนอยู่ที่ 0,0,0) กับ at (จุดกลางล้อ หน้าซ้าย หน้าขวา หลังซ้าย หลังขวา) ดู light.js
export function carMesh(id, lod = 0, { split = false, wipers = true } = {}) { const m = MODELS[id], R = dress(m, lod, { wipers }), { d } = R.S, tw = wide(m, d), hx = (d.track ?? d.W - tw - .045) / 2, W = new Bag(), rr = d.rw - (d.wall ?? .108);
  const rim = q => wheel(q, { rw: d.rw, rr: d.rw - (d.wall ?? .108), tw, style: m.wheel || 'split', dark: m.dark }, lod), at = [], one = (q, k, bare) => { if (!bare) rim(q); if (!lod) { brake(q, rr, m.disc); caliper(q, rr, m.caliper, k, !!k); } };
  for (const z of [d.za, -d.za]) for (const s of [1, -1]) { const p = [s * (z < 0 && d.trackR ? d.trackR / 2 : hx), d.rw, z]; at.push(p); W.at(p, q => one(q, m.caliperOut ? Math.sign(z) * s * m.caliperOut : undefined, split), ...(s < 0 ? FLIP : [])); } if (R.spare && lod < 2) W.at(R.spare.p, q => one(q), [0, 0, -1], [0, 1, 0], [1, 0, 0]);
  const L = [...Object.values(R.bags), W]; if (!lod) { const N = chassis(m).nodes, S = N.SteeringWheel, w = new Bag(), t = S.tilt || 0; for (const [k, g] of Object.entries(S.bag.m)) w.put(k, g, (p, n) => { const r = v => [v[0], v[1] * Math.cos(t) - v[2] * Math.sin(t), v[1] * Math.sin(t) + v[2] * Math.cos(t)], a = r(p); return [[a[0] + S.p[0], a[1] + S.p[1], a[2] + S.p[2]], r(n)]; }); L.push(N.Cabin.bag, w); }
  if (lod === 1 && m.type !== 'race') L.push(cabinLow(R.S, R.Z, m)); const clear = lod < 2 && m.type !== 'race' || !lod;
  const solid = pack(L, clear ? { skip: GLASS } : {}), glass = clear ? pack(L, { only: GLASS }) : null; let turn = null; if (split) { const b = new Bag(); rim(b); turn = pack(b); } return { solid, glass, plates: R.plates, box: [d.hw, d.H, d.zF, d.zR], ...(split && { wheel: turn, at }) }; }
// โครงข้างในทีละชิ้นที่ท่าจอดปกติ ในพิกัดของรถ → [[ชื่อ, ถุง], ...]  C = chassis(m)  lod 0 = ครบทุกชิ้น, 1 = ไม่มีก้านต่อเล็กและห้องโดยสาร, 2 = เฟรม แบต ล้อ
export function bones(m, C, lod = 0) { const { d } = C.S, at = {}, out = [], low = /Cage|Frame|Battery|Subframe|Floor|Axle/, pos = n => { if (!n) return [0, 0, 0]; if (at[n]) return at[n]; const v = C.nodes[n], q = pos(v.parent); return at[n] = v.p.map((x, i) => x + q[i]); };
  const mix = (name, bag, f) => { const W = new Bag(); for (const [k, g] of Object.entries(bag.m)) W.put(k, g, f); out.push([name, W]); };
  for (const [n, v] of Object.entries(C.nodes)) { if (!v.bag.tris() || lod && /Cabin|Steering/.test(n) || lod > 1 && !low.test(n)) continue; const o = pos(n), t = v.tilt || 0, c = Math.cos(t), s = Math.sin(t), r = a => t ? [a[0], a[1] * c - a[2] * s, a[1] * s + a[2] * c] : a; mix(n, v.bag, (p, q) => { const a = r(p); return [[a[0] + o[0], a[1] + o[1], a[2] + o[2]], r(q)]; }); }
  for (const c of C.corners) out.push(['Rim' + c.id, new Bag().at(pos('Wheel' + c.id), q => wheel(q, { rw: d.rw, rr: d.rw - (d.wall ?? .108), tw: C.pf.tw, style: m.wheel || 'split', dark: m.dark }, lod), ...(c.s < 0 ? FLIP : []))]);
  if (lod < 2) for (const k of C.links) { const a = pos(k.a[0]).map((x, i) => x + k.a[1][i]), b = pos(k.b[0]).map((x, i) => x + k.b[1][i]), W = new Bag(); if (k.kind === 'leaf') { const P = []; for (let i = 0; i <= 14; i++) { const t = i / 7 - 1; P.push([a[0], a[1] + .13 * t * t * (k.len / .62) ** 2, a[2] + t * k.len]); } W.pipe('frame', P, .0045, 6, false, .034); out.push([k.name, W]); continue; }
    let D = b.map((x, i) => x - a[i]), L = Math.hypot(...D); if (L < .01) continue; D = D.map(x => x / L); if (k.kind === 'damper') { W.tube('damperB', a, a.map((x, i) => x + D[i] * .27), .027, .027, 14); W.tube('damper', a, b, .0105, .0105, 8); out.push([k.name, W]); continue; }
    if (k.from) { for (let i = 0; i < 3; i++) a[i] += D[i] * k.from * L; L *= 1 - k.from; } if (k.kind === 'spring') W.spring('spring', [0, 0, 0], [0, 1, 0], k.r, .0072, 6.2, 10); else if (lod) W.tube('frame', [0, 0, 0], [0, 1, 0], .016, .016, 8); else link[k.kind](W); let Z = [-D[2] * D[0], -D[2] * D[1], 1 - D[2] * D[2]], l = Math.hypot(...Z); if (l < .01) { Z = [-D[1] * D[0], 1 - D[1] * D[1], -D[1] * D[2]]; l = Math.hypot(...Z); } Z = Z.map(x => x / l); const X = [D[1] * Z[2] - D[2] * Z[1], D[2] * Z[0] - D[0] * Z[2], D[0] * Z[1] - D[1] * Z[0]], f = (v, h) => [0, 1, 2].map(i => X[i] * v[0] + D[i] * v[1] * h + Z[i] * v[2]); mix(k.name, W, (p, n) => { const q = f(p, L); return [[q[0] + a[0], q[1] + a[1], q[2] + a[2]], f(n, 1)]; }); }
  return out; }
// โครงรถเปล่าไม่มีผิว (โชว์ในบูธ) รวมเป็นรูปทรงเดียว
export function bareMesh(id, lod = 0) { const m = MODELS[id], C = chassis(m), { d } = C.S, W = new Bag(); for (const [, b] of bones(m, C, lod)) for (const [k, g] of Object.entries(b.m)) W.put(k, g); return { solid: pack(W), glass: null, plates: null, box: [d.hw, d.H, d.zF, d.zR] }; }
export const buffers = r => [r.solid, r.glass, r.wheel].filter(Boolean).flatMap(k => [k.P.buffer, k.N.buffer, k.C.buffer, k.M.buffer, k.T.buffer]);
