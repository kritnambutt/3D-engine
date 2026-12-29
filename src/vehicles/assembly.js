// ถอดรถหนึ่งคันเป็นชิ้นที่มีชื่อ เรียงตามลำดับที่ประกอบขึ้นมาจริง: ช่วงล่าง → ต้นกำลัง → โครงเก๋ง → ห้องโดยสาร → ตัวถังกับหลังคา → กระจก ไฟ ป้าย
//   const { parts, steps } = assembly(MODELS['toyota-hilux']);   parts[i] = { id: 'discFL', kind: 'disc', step, side, bag, box, near, far, order }
// ใช้รูปทรงชุดเดียวกับรถปกติทุกจุด ไม่ได้ปั้นใหม่ ชิ้นที่ปั้นรวมกันมาแยกด้วยป้ายจาก Bag.mark() วัสดุ และตำแหน่ง   ตรวจด้วย tools/check-parts.mjs
// คณิตศาสตร์ล้วน ใช้ได้ทั้งในหน้าเว็บ worker และ node   วางเป็นฉากที่ถอดประกอบได้ด้วย explode.js   สติกเกอร์อยู่ใน livery.js
import { chassis } from './chassis.js';
import { bones } from './core.js';
import { dress, thicken, within } from './dress.js';
import { Bag, split } from './bag.js';
import { pack, paintBake, GLASS } from './pack.js';
import { livery, RACE } from './livery.js';
import { STEPS, KINDS } from './kinds.js';
export { STEPS, KINDS, nameOf, noteOf, stepOf } from './kinds.js';
const { min, max, round } = Math;

// ---------- จัดชิ้น ----------
const LIT = new Set(['lens', 'lampIn', 'drl', 'led', 'frost', 'lamp']), RED = new Set(['tail', 'tailOn', 'tailSeg', 'tailD']), PANE = new Set(['glass', 'glassF', 'glassP']);
// กระดูกแต่ละชิ้นเป็นชนิดไหน: [ลักษณะของชื่อ, ชนิด, แยกตามมุมล้อหรือข้าง]
const BONE = [[/^Frame/, 'frame'], [/^(Lower|Upper|Trailing)Arm|^ToeLink/, 'arm'], [/^Knuckle/, 'knuckle'], [/^Caliper/, 'caliper'], [/^Disc/, 'disc'], [/^Rim/, 'rim'], [/^Damper/, 'damper'], [/^Spring/, 'spring'], [/^Leaf/, 'leaf'], [/^RearAxle|^TwistBeam/, 'axle'], [/^AntiRollBar|^DropLink/, 'antiroll'], [/^SteeringRack|^TieRod/, 'rack'],
  [/^Engine/, 'engine'], [/^Gearbox/, 'gearbox'], [/^TransferCase/, 'transfer'], [/^Motor/, 'motor'], [/^Battery/, 'battery'], [/^HighVoltage/, 'hv'], [/^Diff/, 'diff'], [/^PropShaft/, 'prop'], [/^DriveShaft/, 'shaft'], [/^Radiator/, 'radiator'], [/^SteeringWheel/, 'steer'], [/^SteeringColumn/, 'column']];
const SORTED = new Set(['shell', 'grille', 'trim', 'mirror']); // ป้ายที่ยังต้องดูตำแหน่งหรือวัสดุต่อ ป้ายอื่นที่ชื่อตรงกับ KINDS เป็นชิ้นนั้นเลย
const CORNER = new Set(['arm', 'knuckle', 'caliper', 'disc', 'rim', 'tyre', 'damper', 'spring', 'shaft']); // ชิ้นที่มีประจำทุกมุมล้อ
const mid = (g, i, a) => (g.P[g.T[i] * 3 + a] + g.P[g.T[i + 1] * 3 + a] + g.P[g.T[i + 2] * 3 + a]) / 3;
const bounds = bag => { const a = [9, 9, 9], b = [-9, -9, -9]; for (const g of Object.values(bag.m)) for (let i = 0; i < g.P.length; i++) { const v = g.P[i], k = i % 3; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } return [a, b]; };
// ก้อนที่ต่อถึงกันในวัสดุเดียว: fn(i) → ก้อนของสามเหลี่ยมที่ i { a, b กรอบ, n แนวฉากรวม }
function lumps(g) { const n = g.P.length / 3, up = new Int32Array(n).map((_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), q = v => round(v * 5e3) + 32768; for (let i = 0; i < n; i++) { const k = (q(g.P[i * 3]) * 65536 + q(g.P[i * 3 + 1])) * 65536 + q(g.P[i * 3 + 2]), j = seen.get(k); if (j === undefined) seen.set(k, i); else up[top(i)] = top(j); }
  for (let i = 0; i < g.T.length; i += 3) { up[top(g.T[i + 1])] = top(g.T[i]); up[top(g.T[i + 2])] = top(g.T[i]); } const L = new Map(); for (let i = 0; i < n; i++) { const t = top(i); let l = L.get(t); if (!l) L.set(t, l = { a: [9, 9, 9], b: [-9, -9, -9], n: [0, 0, 0] }); for (let k = 0; k < 3; k++) { const v = g.P[i * 3 + k]; l.a[k] = min(l.a[k], v); l.b[k] = max(l.b[k], v); l.n[k] += g.N[i * 3 + k]; } } return i => L.get(top(g.T[i])); }
const sideOf = l => { const a = -l.a[0], b = l.b[0]; return a > -.006 && b > -.006 && (min(a, b) < .006 || min(a, b) > max(a, b) * .25) ? '' : b > a ? 'L' : 'R'; }; // แตะหรือพาดเส้นกลางรถ = ''   ปลายที่เลยเส้นกลางนิดเดียว (ใบปัด) ยังนับเป็นข้างของตัวเอง
const lumped = () => { const by = new Map(); return (g, i) => { let f = by.get(g); if (!f) by.set(g, f = lumps(g)); return f(i); }; };
const inside = (l, r, e = .012) => [0, 1, 2].every(k => l.a[k] > r[0][k] - e && l.b[k] < r[1][k] + e);

// ผิวหนึ่งบาน → { ชนิด: ถุง }
function skinParts(p, bag, R) { const { S, Z } = R, { d } = S, lump = lumped(), door = p.startsWith('door'), own = door ? 'door' : p === 'hood' ? 'hood' : p === 'gate' ? 'gate' : 'shell';
  // แผ่นหลังคา: เหนือขอบบนของประตู ระหว่างกระจกหน้ากับกระจกหลัง   ขอบหน้าหลังเหลือติดตัวถังไว้เป็นกรอบ
  const z1 = S.zH - .035, z0 = S.zQ + .045, lid = (x, y, z) => max(Z.doorTop(z) + .014 - y, z - z1, z0 - z), pane = (g, i, k) => { const l = lump(g, i), z = (l.a[2] + l.b[2]) / 2, n = l.n, s = Math.hypot(...n) || 1; if (door) return 'sideglass'; if (lid(0, (l.a[1] + l.b[1]) / 2, z) < 0 && n[1] / s > .8) return 'roof'; if (p === 'gate' || n[2] / s < -.4) return 'rearglass'; return sideOf(l) ? 'quarter' : z > (S.zH + S.zQ) / 2 ? 'windscreen' : 'rearglass'; };
  const spot = (g, i) => { const l = lump(g, i); return (l.a[2] + l.b[2]) / 2 > 0; }, ahead = (g, i) => { const l = lump(g, i); return l.b[2] > d.za + .15; };
  const first = split(bag, (tag, k, i, g) => { if (PANE.has(k) && tag !== 'card') return pane(g, i, k); if (KINDS[tag] && (door && tag === 'mirror' || !SORTED.has(tag))) return tag;
    if (!door && (LIT.has(k) || RED.has(k) || k === 'amber')) return spot(g, i) ? 'lamp' : 'tail'; if ((tag === 'grille' || k === 'grille' || k === 'intake') && own !== 'door') return ahead(g, i) ? 'grille' : own; if ((tag === 'detail' || tag === '' || tag === 'trim') && k !== 'gap' && !door) return 'loose'; return own; });
  // ชิ้นเฉพาะรุ่นที่ไม่มีป้าย: อยู่ในกรอบโคมไฟหรือกระจังทั้งชิ้นถือว่าเป็นของชิ้นนั้น   ที่เหลือบนตัวถังเป็นคิ้วและชิ้นตกแต่ง บนฝาเป็นของฝา
  if (first.loose) { const near = ['lamp', 'tail', 'grille'].filter(n => first[n]).map(n => [n, split(first[n], (_, k, i, g) => mid(g, i, 0) > 0 ? 'l' : 'r')]).flatMap(([n, q]) => Object.values(q).map(b => [n, bounds(b)])); const got = split(first.loose, (_, k, i, g) => { const l = lump(g, i); for (const [n, r] of near) if (inside(l, r, n === 'grille' ? .004 : .012)) return n; return own === 'shell' ? 'trim' : own; }); delete first.loose; for (const [n, b] of Object.entries(got)) join(first, n, b); }
  if (first.shell && p === 'body') { const lidded = new Bag(), rest = new Bag(); for (const [k, g] of Object.entries(first.shell.m)) { if (k === 'gap') { rest.put(k, g); continue; } const a = within(g, lid), b = within(g, (x, y, z) => -lid(x, y, z)); if (a.T.length) lidded.put(k, a); if (b.T.length) rest.put(k, b); } first.shell = rest; if (lidded.tris()) join(first, 'roof', lidded); }
  return first; }
function join(o, n, b) { if (!o[n]) { o[n] = b; return; } for (const [k, g] of Object.entries(b.m)) o[n].put(k, g); }

// ---------- ทั้งคัน ----------
// ใต้ผิว (เร็ว) กับผิว (ช้ากว่า) แยกกันได้ หน้าเว็บจึงโชว์ช่วงล่างก่อนแล้วค่อยเติมตัวถัง
// stickers = ชุดสติกเกอร์จาก livery.js   รถแข่งใส่ชุดตัวอย่างให้เอง รถอื่นไม่มีจนกว่าจะส่งมา
export function assembly(m, { under = true, skin = true, stickers = m.type === 'race' ? RACE : null } = {}) { const tall = tallOf(m), list = new Map(), add = (kind, bag, where = '') => { const id = kind + where; if (!bag?.tris()) return; const o = list.get(id); if (o) { for (const [k, g] of Object.entries(bag.m)) o.bag.put(k, g); } else list.set(id, { id, kind, where, bag }); }, C = chassis(m), race = m.type === 'race'; let plates = null, decals = [], lid = m.type === 'pickup' ? 'bed' : 'boot';
  // ชิ้นซ้ายขวาที่ไม่แตะกันตรงกลางรถ แยกเป็นคนละชิ้น   ชิ้นที่พาดกลางรถ เช่น เบาะยาวหรือไฟท้ายเส้นเดียว ไม่แยก
  const pair = (kind, bag, where = '') => { if (!bag?.tris()) return; const lump = lumped(); let wide = 0; for (const g of Object.values(bag.m)) for (let i = 0; i < g.T.length; i += 3) { const l = lump(g, i); if (!sideOf(l)) wide = max(wide, l.b[0] - l.a[0]); } const bar = wide > (kind === 'tail' ? .9 : .06); for (const [s, b] of Object.entries(split(bag, (_, k, i, g) => bar ? 'C' : sideOf(lump(g, i)) || 'C'))) s === 'C' && kind === 'tail' && !bar ? add('stop', b) : add(kind, b, where + (s === 'C' ? '' : s)); };
  if (under) { for (const [n, bag] of bones(m, C)) { const k = BONE.find(q => q[0].test(n))?.[1], at = k && (n.match(/(FL|FR|RL|RR)$/)?.[0] ?? ''); if (k === 'rim') { const w = split(bag, (_, q) => q === 'rubber' ? 'tyre' : 'rim'); add('tyre', w.tyre, at); add('rim', w.rim, at); } else if (k === 'knuckle') { const w = split(bag, t => t); add('knuckle', w.knuckle, at); add('caliper', w.caliper, at); } else if (k === 'leaf') add(k, bag, n[4]); else if (k === 'motor' || k === 'diff') add(k, bag, n.endsWith('Front') ? 'Front' : 'Rear'); else if (k) add(k, bag, CORNER.has(k) ? at || (n.endsWith('L') ? 'RL' : 'RR') : '');
      else if (n === 'BodyCage') { const w = split(bag, t => t); pair('pillar', w.pillars); add('bows', w.bows); add('cross', w.cross); } else if (n === 'ExhaustAndFuel') { const w = split(bag, t => t); add('exhaust', w.exhaust); add('tank', w.tank); add('hybrid', w.hybrid); } else if (n === 'Cabin') { const w = split(bag, t => t || 'floor'); for (const [t, b] of Object.entries(w)) (/^seat/.test(t) ? pair : add)(t, b); } } }
  if (skin) { const R = dress(m, 0); if (stickers) decals = livery(R, stickers); if (!race) for (const p in R.hinge) if (R.bags[p]?.tris()) thicken(R, p); plates = R.plates; const all = {}; for (const [p, bag] of Object.entries(R.bags)) for (const [k, b] of Object.entries(skinParts(p, bag, R))) { if (/^(door|card|sideglass|handle)$/.test(k)) add(k, b, p.slice(4)); else { join(all, k, b); if (p === 'gate' && k === 'rearglass') lid = 'gate'; } }
    for (const [k, b] of Object.entries(all)) if (k === 'plate') for (const [s, q] of Object.entries(split(b, (_, x, i, g) => mid(g, i, 2) > 0 ? 'Front' : 'Rear'))) add(k, q, s); else if (k === 'badge' || k === 'trim') { const lump = lumped(), { za } = R.S.d; for (const [s, q] of Object.entries(split(b, (_, x, i, g) => { const l = lump(g, i), z = (l.a[2] + l.b[2]) / 2; return z > za + .1 ? 'Front' : z < -za - .1 ? 'Rear' : sideOf(l) || (mid(g, i, 0) > 0 ? 'L' : 'R'); }))) add(k, q, s); } else pair(k, b); }
  const has = new Set([...list.values()].map(p => KINDS[p.kind].step)), parts = [...list.values()].map(p => { const box = bounds(p.bag); return { id: p.id, kind: p.kind, where: p.where, step: KINDS[p.kind].step, order: KINDS[p.kind].order, tris: p.bag.tris(), box, ...place(p.kind, p.where, box, tall), bag: p.bag }; });
  for (const { P, N, T, U, ...s } of decals) { const box = bounds({ m: { P: { P } } }), K = KINDS[s.kind], host = KINDS[s.panel === 'body' ? 'shell' : s.panel === 'windscreen' ? 'windscreen' : s.panel.startsWith('door') ? 'door' : s.panel], f = [host.far[0] * s.side, host.far[1] * (1 + tall) / 2, host.far[2]]; has.add('sticker'); parts.push({ id: s.id, kind: s.kind, where: s.side > 0 ? 'L' : s.side < 0 ? 'R' : '', step: 'sticker', order: K.order, tris: T.length / 3, box, side: s.side, near: s.dir.map(v => v * K.near[0]), far: s.dir.map((v, i) => f[i] + v * K.far[0]), panel: s.panel, art: s.art, size: s.size, layer: s.layer, decal: { P, N, T, U } }); }
  return { id: m.id, parts, steps: STEPS.map(s => s.id).filter(s => has.has(s)), plates, lid, ev: C.pf.ev, type: m.type }; }

// ---------- ตำแหน่งตอนแยก ----------
// where = มุมล้อหรือประตู FL FR RL RR   ข้าง L R   หน้าหลัง Front Rear   '' = ชิ้นเดียวกลางรถ
// tall = รถเตี้ยลอยขึ้นน้อยลงตามส่วนสูง ไม่งั้นหลังคาของรถแข่งสูง 94 ซม. จะลอยไปไกลจนเห็นเป็นเส้น
export const tallOf = m => min(1, max(.62, m.H / 1.6));
export function place(kind, where, box, tall = 1) { const K = { ...KINDS[kind] }; if (K.step !== 'under') { K.near = [K.near[0], K.near[1] * tall, K.near[2]]; K.far = [K.far[0], K.far[1] * (1 + tall) / 2, K.far[2]]; } const c = [0, 1, 2].map(k => (box[0][k] + box[1][k]) / 2), side = where.endsWith('L') ? 1 : where.endsWith('R') ? -1 : 0, rear = where === 'Rear', out = v => [v[0] * side, v[1], v[2] * (rear ? -1 : 1)], at = (near, far) => ({ side, near, far });
  switch (kind) {
    case 'engine': return c[2] > 0 ? at(K.near, K.far) : at([0, K.near[1], -K.near[2]], [0, K.far[1], -.55]); // เครื่องกลางลำและเครื่องท้ายถอยไปทางท้ายรถ ไม่ลอยเข้าไปใต้ห้องโดยสาร
    case 'gearbox': return c[2] > 0 ? at(K.near, K.far) : at(K.near, [0, K.far[1], -.95]);
    case 'exhaust': return box[1][2] - box[0][2] > 2 ? at(K.near, K.far) : at([0, .05, -.75], [0, .1, -1.3]); // ท่อสั้นของรถเครื่องกลางลำออกทางท้าย
    case 'tank': return c[2] < 0 ? at(K.near, K.far) : at([0, .5, .4], [0, .45, .9]);
    case 'steer': { const k = c[0] > 0 ? -1 : 1; return at([K.near[0] * k, ...K.near.slice(1)], [K.far[0] * k, ...K.far.slice(1)]); }
    case 'motor': case 'diff': { const z = (kind === 'motor' ? .35 : .2) * (rear ? -1 : 1); return at([0, K.near[1], z], [0, K.far[1], z]); }
    case 'trim': { const v = [.4 * side, 0, side ? 0 : rear ? -.4 : .4]; return at(v, [v[0] * 2.4, K.far[1], v[2] * 2]); }
    case 'badge': return side ? at([side * .5, .05, 0], [side * 1.4, K.far[1], 0]) : at(out(K.near), out(K.far));
    case 'door': case 'card': case 'sideglass': { const z = where[0] === 'R' ? -.13 : 0, n = out(K.near), f = out(K.far); return at([n[0], n[1], n[2] + z], [f[0], f[1], f[2] + z]); }
    default: return at(out(K.near), out(K.far));
  } }

// ---------- เส้นเวลา ----------
// T = 0 แยกทั้งคัน   T = k ชิ้นของขั้นที่ k ลอยอยู่รอบสิ่งที่ประกอบแล้ว   T = จำนวนขั้น + 1 รถเสร็จ
// คำนวณจาก T อย่างเดียว ลากไปข้างหน้าหรือถอยหลังจึงได้ภาพเดียวกันเสมอ
const ramp = (t, a, d) => { t = (t - a) / d; return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }, SKY = 9; // ชิ้นที่ยังไม่ถึงคิวรออยู่เหนือภาพ 9 เมตร
export const landing = (order, k) => k + .08 + .38 * order; // เริ่มเข้าที่   ใช้เวลา .2
// ระยะที่ชิ้น p ของขั้นที่ k (เริ่มที่ 1) ห่างจากตำแหน่งจริงในรถ คืน [x, y, z]
export function offset(p, k, T, out = [0, 0, 0]) { const { near: a, far: f, order: o } = p; if (T >= k) { const h = 1 - ramp(T, landing(o, k), .2); for (let i = 0; i < 3; i++) out[i] = a[i] * h; return out; }
  if (k === 1) { const h = ramp(T, .15, .8); for (let i = 0; i < 3; i++) out[i] = f[i] + (a[i] - f[i]) * h; return out; }
  if (T < .6) { const h = ramp(T, .02 + .1 * max(0, 1 - f[1] / 4), .5); out[0] = f[0]; out[1] = f[1] + SKY * h; out[2] = f[2]; return out; }
  const h = 1 - ramp(T, k - .5 + .16 * o, .34); out[0] = a[0]; out[1] = a[1] + SKY * h * h; out[2] = a[2]; return out; }
export const away = (p, k, T) => T < k && offset(p, k, T)[1] > p.near[1] + SKY * .97; // อยู่เหนือภาพ ไม่ต้องวาด

// พร้อมส่งข้ามเธรด: เรขาคณิตของแต่ละชิ้นเป็น typed array ทาสีแล้ว   a = ทึบ   g = กระจก
export function packed(a, q) { const L = []; for (const p of a.parts) { if (p.decal) { const { P, N, T, U } = p.decal; L.push({ ...p, decal: { P: Float32Array.from(P), N: Float32Array.from(N), U: Float32Array.from(U), T: P.length / 3 > 65535 ? Uint32Array.from(T) : Uint16Array.from(T) } }); continue; } const { bag, ...o } = p, A = pack(bag, { skip: GLASS }), G = pack(bag, { only: GLASS }); L.push({ ...o, tris: bag.tris(), a: A.T.length ? paintBake(A, q) : null, g: G.T.length ? paintBake(G, q) : null }); } return { ...a, parts: L }; }
export const buffersOf = a => a.parts.flatMap(p => [p.a, p.g, p.decal]).filter(Boolean).flatMap(k => Object.values(k).filter(ArrayBuffer.isView).map(v => v.buffer));
