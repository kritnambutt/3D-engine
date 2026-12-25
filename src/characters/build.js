// ประกอบตัวละครหนึ่งตัวเป็นรายการตาข่ายที่ผูกกระดูกแล้ว (คณิตศาสตร์ล้วน) rig.js เอาไปทำเป็นของใน three.js
import { body, bodyMesh, handMesh } from './body.js';
import { head, headMesh } from './head.js';
import { faceMesh } from './face.js';
import { surface, cloth, drop, smax } from './mesh.js';
import { HAIR, TOPS, BOTTOMS, SHOES, HATS, GLASSES } from './wear.js';
import { INDEX } from './skeleton.js';
export const SLOTS = { top: TOPS, bottom: BOTTOMS, shoes: SHOES, hat: HATS, glasses: GLASSES };
// วัสดุ: [สีตั้งต้น, ความด้าน, ทึบ 1 หรือค่าความใส]
export const MATS = { skin: [0xf3c49f, .62], hair: [0x5b3522, .5], tie: [0xe4572e, .6], cloth: [0xffffff, .86], cloth2: [0xffffff, .82], knit: [0xffffff, .95], knit2: [0xffffff, .95], straw: [0xe3c07a, .85], leather: [0x7a4a2b, .42], leather2: [0x3a241a, .5], rubber: [0xf2efe8, .7], liner: [0x2b3040, .9], sock: [0xffffff, .9], frame: [0x2a2320, .35], lens: [0xdfeef5, .05, .16], lensD: [0x15181c, .08, .82], white: [0xffffff, .3], iris: [0x5f3a1e, .3], pupil: [0x17100e, .25], shine: [0xffffff, .2], lash: [0x2a1a14, .7], brow: [0x3a251a, .8], mouth: [0x7a1f24, .6], tongue: [0xe57f7f, .55], teeth: [0xffffff, .3], line: [0x7a3b2c, .7], lip: [0xc8555a, .4], blush: [0xf08a78, .8], tear: [0x8fd3f7, .1, .85] };
const dark = (c, k) => [16, 8, 0].reduce((a, s) => a | Math.round((c >> s & 255) * k) << s, 0);
const blendC = (a, b, t) => [16, 8, 0].reduce((c, s) => c | Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s, 0);
const rigid = (m, bone) => { const n = m.P.length / 3; m.B = new Uint16Array(n * 4); m.W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { m.B[i * 4] = INDEX[bone]; m.W[i * 4] = 1; } return m; };
// frame = สูตรร่างกายและหัว ใช้ซ้ำได้เมื่อเปลี่ยนแค่ของสวมใส่  เก็บตาข่ายที่เคยปั้นไว้ในตัว เปลี่ยนชุดครั้งต่อไปจึงเร็ว
export const frame = spec => { const b = body(spec.shape), H = head(b, spec.face); return { b, H, memo: new Map() }; };
// เปลี่ยนช่องไหนแล้วต้องปั้นอะไรใหม่บ้าง (เสื้อคลุมกางเกงและผิว หมวกกดผม)
export const TOUCH = { top: ['top', 'bottom', 'body'], bottom: ['bottom', 'body'], shoes: ['shoes', 'body'], hat: ['hat', 'hair'], glasses: ['glasses'], hair: ['hair'], eyes: ['eyes', 'brows', 'mouth', 'extra'], brows: ['eyes', 'brows', 'mouth', 'extra'], mouth: ['eyes', 'brows', 'mouth', 'extra'] };
// lod 0 = ละเอียด, 1 = ภาพย่อและตัวที่อยู่ไกล   only = ปั้นเฉพาะช่องเหล่านี้ (จาก TOUCH)
// คืน [{name, layer, slot, mat, color, m, morphs}]  layer ตามคู่มือแอสเซต: skin ร่างกายและหน้า, dressing ผมและของสวมใส่
export function build(spec, { lod = 0, F = frame(spec), only } = {}) { const { b, H } = F, q = lod ? 1.9 : 1, out = [], col = spec.colors || {}, worn = {}, want = s => !only || only.includes(s), once = (k, fn) => { k += '|' + lod; if (!F.memo.has(k)) F.memo.set(k, fn()); return F.memo.get(k); }; for (const k in SLOTS) if (spec[k]) { const d = SLOTS[k][spec[k]]; if (!d) throw new Error(`ไม่มี ${k} แบบ ${spec[k]}`); worn[k] = { d, ...once(`make ${k} ${spec[k]}`, () => d.make(k === 'hat' || k === 'glasses' ? H : b)), c: col[k] ?? d.c, c2: col[k + '2'] ?? d.c2 ?? d.c }; } if (worn.top?.d.full) delete worn.bottom;
  const put = (name, layer, slot, mat, color, m, extra) => { if (m.T.length) out.push({ name, layer, slot, mat, color, m, ...extra }); };
  // ผิวใต้เสื้อผ้าถูกตัดออก เหลือซ้อนกันที่ชายผ้าเล็กน้อย
  const under = (...L) => { L = L.filter(Boolean).map(w => w.solid); return (x, y, z) => { for (const f of L) if (f(x, y, z) < -.0045) return true; return false; }; };
  if (want('body')) { put('Body', 'skin', 'body', 'skin', spec.skin, b.bind(drop(once('body', () => bodyMesh(b, H, .0095 * q)), under(worn.top, worn.bottom, worn.shoes)), 'body')); for (const s of ['Left', 'Right']) put(s + 'Hand_Skin', 'skin', 'body', 'skin', spec.skin, once('hand' + s, () => handMesh(b, s, .0038 * (lod ? 1.5 : 1)))); put('Head_Skin', 'skin', 'body', 'skin', spec.skin, once('head', () => headMesh(b, H, .0078 * q))); }
  if (want('eyes')) for (const f of once(`face ${spec.eyes} ${spec.brows} ${spec.mouth}`, () => faceMesh(H, { eyes: spec.eyes, brows: spec.brows, mouth: spec.mouth }))) put(`Face_${f.part}_${f.mat}`, 'skin', f.part, f.mat, tone(spec, f.mat), rigid({ P: f.P, N: f.N, T: f.T }, 'Head'), { morphs: f.morphs });
  if (spec.hair && want('hair')) { const h = HAIR[spec.hair].make(H, b), crush = worn.hat?.crush, sq = f => crush ? (x, y, z) => smax(f(x, y, z), crush(x, y, z), .005) : f, part = h.part || 'skull', key = `${spec.hair} ${crush ? spec.hat : ''}`; put('Hair', 'dressing', 'hair', 'hair', spec.hairC, once('hair ' + key, () => b.bind(surface(sq(h.f), h.box, .0066 * q), part))); if (h.extra) put('HairTie', 'dressing', 'hair', 'tie', col.tie ?? MATS.tie[0], once('tie ' + key, () => b.bind(surface(sq(h.extra.f), h.extra.box, h.extra.s * q), part))); }
  for (const [k, w] of Object.entries(worn)) { if (!want(k)) continue; const skull = k === 'hat' || k === 'glasses', hide = k === 'bottom' && worn.top ? under(worn.top) : null, by = new Map(), L0 = once(`wear ${k} ${spec[k]}`, () => w.parts.map(p => { let m = p.mesh || surface(p.f, p.box, (p.s || .0095) * q); if (p.ends) m = cloth(m, p.ends, p); return [p, m]; })); for (const [p, m0] of L0) { let m = hide ? drop(m0, hide) : m0; if (!m.T.length) continue; m = b.bind({ ...m }, skull ? 'skull' : p.part || 'body'); const L = by.get(p.mat) || by.set(p.mat, []).get(p.mat); L.push(m); }
    for (const [mat, L] of by) { const m = { P: [], N: [], T: [], B: [], W: [] }; for (const x of L) { const o = m.P.length / 3; for (const key of ['P', 'N', 'B', 'W']) for (const v of x[key]) m[key].push(v); for (const t of x.T) m.T.push(t + o); } put(`${k[0].toUpperCase() + k.slice(1)}_${mat}`, 'dressing', k, mat, /2$/.test(mat) ? w.c2 : mat === 'liner' ? dark(w.c, .72) : PLAIN.has(mat) ? col[mat] ?? MATS[mat][0] : w.c, m); } }
  return { parts: out, b, H, worn }; }
const PLAIN = new Set(['rubber', 'sock', 'lens', 'lensD']);
// สีของชิ้นบนหน้า ตามสีผมและสีตาของตัวละคร
export const tone = (spec, mat) => ({ iris: spec.eyeC, brow: spec.browC ?? dark(spec.hairC, .8), lash: dark(spec.hairC, .45), blush: blendC(spec.skin, 0xe8604f, .38), ...spec.faceC })[mat] ?? MATS[mat][0];
export const tris = L => L.reduce((a, p) => a + p.m.T.length / 3, 0);
