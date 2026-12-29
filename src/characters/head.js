// หัว: สูตรผิวหน้า และตัวช่วยวางของบนหน้า (ตา คิ้ว ปาก วาดเป็นเส้นสองมิติแล้วแปะลงผิวหน้าด้วย onFace)
import { hypot, ball, cone, smin, smax, surface, cut, grad, union } from './mesh.js'; import { flexes } from './flex.js'; import { step, clamp, mix } from './mesh.js'; import { visage } from './muscle.js';
const { min, max, abs, exp } = Math;
// brow ความกว้างหน้าผาก · low ความกว้างช่วงกราม · fat และ edge บวกบนไขมันบนหน้าและความคมกรามที่มาจากหุ่น (visage ใน muscle.js)
// ทรงหน้า  grown 0 = เด็ก 1 = ผู้ใหญ่ (กะโหลกแคบลง ตาสูงขึ้น) · wide แก้มกว้าง · chin คางยาว · jaw สันกรามเหลี่ยม · cheek โหนกแก้ม · lips ริมฝีปากนูน · ear ขนาดหู · nose ขนาดจมูก
export const FACE = { grown: 0, wide: 1, chin: 1, jaw: 0, cheek: 0, lips: 0, ear: 1, nose: 1, brow: 1, low: 1, fat: 0, edge: 0 };
export const FACES = {
  kid: { name: 'กลมแบบเด็ก', wide: 1.07, chin: .8, ear: 1.05, nose: .85 },
  young: { name: 'วัยรุ่น' },
  teen: { name: 'หนุ่มคางเรียว', wide: .97, chin: 1.35, nose: 1.15 },
  oval: { name: 'รูปไข่', grown: 1, wide: .97, chin: 1.12, cheek: .45, lips: .4 },
  square: { name: 'กรามเหลี่ยม', grown: 1, wide: 1.02, chin: 1.3, jaw: 1, cheek: .3, lips: .3, low: 1.03, edge: .1 },
  long: { name: 'ยาว', grown: 1, wide: .92, chin: 1.7, jaw: .45, cheek: .55, lips: .4 },
  full: { name: 'เต็มแก้ม', grown: 1, wide: 1.06, chin: 1, jaw: .3, lips: .6, fat: .15, edge: -.1 },
  sharp: { name: 'คมเข้ม', grown: 1, wide: .955, chin: 1.42, jaw: .85, cheek: .5, lips: .4, edge: .12 },
  round: { name: 'กลม', grown: 1, wide: 1.05, chin: .88, low: 1.03, lips: .4, fat: .3, edge: -.25 },
  triangle: { name: 'สามเหลี่ยม กรามกว้าง', grown: 1, wide: 1.0, chin: 1.12, jaw: .8, cheek: .1, lips: .4, brow: .93, low: 1.09, edge: .05 },
  diamond: { name: 'เพชร โหนกเด่น', grown: 1, wide: 1.0, chin: 1.4, jaw: .1, cheek: 1.05, lips: .4, brow: .93, low: .87, fat: -.08 },
  heart: { name: 'หัวใจ คางแหลม', grown: 1, wide: .99, chin: 1.38, cheek: .6, lips: .5, brow: 1.055, low: .86 },
  elder: { name: 'สูงวัย', grown: 1, wide: .98, chin: 1.35, jaw: .3, cheek: .8, lips: .1, ear: 1.2, fat: -.08, edge: -.1 },
};
// แบบจมูก  bridge ความนูนของสัน · tip รัศมีปลาย · wing รัศมีปีก · gap ปีกห่างจากกลาง · out ยื่น · drop ปลายงุ้ม
export const NOSES = {
  button: { name: 'เม็ดเล็ก' },
  soft: { name: 'สันนุ่ม', bridge: .0035, tip: .0118, wing: .0082, gap: .0118, out: .012 },
  straight: { name: 'สันตรง', bridge: .0085, tip: .0108, wing: .0072, gap: .0105, out: .016 },
  broad: { name: 'ปีกกว้าง', bridge: .0045, tip: .0142, wing: .0105, gap: .0168, out: .0135 },
  hook: { name: 'โด่งงุ้ม', bridge: .0115, tip: .0112, wing: .0078, gap: .0115, out: .02, drop: .005 },
  bulb: { name: 'ปลายกลม', bridge: .005, tip: .0158, wing: .0088, gap: .0145, out: .0145 },
};
// แถบเลื่อนทรงหน้าและจมูก (tune, −1..1, 0 = ตามแบบ): บวกลงบนแบบที่เลือก
export const HEAD_TUNE = { faceAge: 'วัยของใบหน้า', faceWide: 'ความกว้างหน้า', chinLong: 'ความยาวคาง', jawBone: 'กราม', cheekBone: 'โหนกแก้ม', lipFull: 'ริมฝีปากนูน', earSize: 'ขนาดหู', noseSize: 'ขนาดจมูก', noseBridge: 'สันจมูก', noseTip: 'ปลายจมูก', noseWing: 'ปีกจมูก', noseOut: 'ความโด่ง', noseDrop: 'ปลายงุ้ม' };
const lim = (v, a, b) => max(a, min(b, v)), shaped = (q, T) => { const t = k => lim(T?.[k] || 0, -1, 1); return { ...q, grown: q.grown + t('faceAge') * (t('faceAge') > 0 ? 1.3 - q.grown : q.grown + .3), wide: q.wide * (1 + .13 * t('faceWide')), chin: max(.55, q.chin + .7 * t('chinLong')), jaw: lim(q.jaw + t('jawBone'), -.6, 1.3), cheek: lim(q.cheek + t('cheekBone'), 0, 1.3), lips: lim(q.lips + .7 * t('lipFull'), 0, 1), ear: q.ear * (1 + .35 * t('earSize')), nose: q.nose * (1 + .24 * t('noseSize')) }; };
const nosed = (N, T) => { const t = k => lim(T?.[k] || 0, -1, 1), n = N.tip ? N : { ...N }; return n.tip ? { ...n, bridge: n.bridge + .0062 * t('noseBridge'), tip: n.tip * (1 + .28 * t('noseTip')), wing: n.wing * (1 + .2 * t('noseWing')), gap: n.gap * (1 + .16 * t('noseWing')), soft: 1 + max(0, t('noseWing')) + max(0, t('noseSize')) * .6, out: n.out + (t('noseOut') > 0 ? .0048 : .004) * t('noseOut'), drop: (n.drop || 0) + .0055 * t('noseDrop') } : { ...n, bx: 1 + .4 * t('noseWing') + .2 * t('noseTip'), by: 1 + .35 * t('noseTip'), bz: 1 + .5 * t('noseOut') + .2 * t('noseBridge'), drop: .005 * t('noseDrop') }; };
export const faceOf = f => typeof f === 'string' ? FACES[f] || (() => { throw new Error('ไม่มีทรงหน้า ' + f); })() : f || {};
export function head(b, face, noseId = 'button', tune) { const q = shaped({ ...FACE, ...faceOf(face) }, tune), g = q.grown, k = b.shape.head / .275, o = [0, b.neck, 0], w = q.wide, sw = w ** .5 * (1 - .1 * g), at = (x, y, z) => [x * k, o[1] + y * k, z * k]; // ศูนย์กลางหน้าอยู่ที่คาง  หน่วยของหัวมาตรฐานสูง .275
  const vis = visage(b.shape), A0 = clamp(vis.fat + q.fat, 0, 1), A = A0 + (1 - A0) * .3 * clamp(1 - g, 0, 1), E = clamp(vis.edge + q.edge, 0, 1) * mix(.75, 1, clamp(g, 0, 1)), thin = clamp(1 - A / .3, 0, 1) * clamp(g, 0, 1), full = clamp((A - .3) / .7, 0, 1);
  // กะโหลกยาวไปข้างหลังกว่าวงกลม หน้าผากและกรามกว้างไม่เท่ากันได้  warp พาจุดกลับไปหาทรงกลางๆ ผมและหมวกใช้ตัวเดียวกันจึงพอดีหัวเสมอ
  const lz = 1 + .11 * clamp(g, 0, 1), low = q.low * (1 + .06 * full - .05 * thin), side = (E - .5) * clamp(g, 0, 1), hump = (v, a, r) => exp(-(((v - a) / r) ** 2)), widen = v => (1 + .145 * max(0, side) * min(1, A / .35) * hump(v, .056, .026) - (side > 0 ? .2 * side : -.72 * side * side) * hump(v, .012, .034)) * mix(low, 1, step(.0, .105, v)) * mix(1, q.brow, step(.12, .2, v)), warp = (x, y, z) => { const v = (y - o[1]) / k, l = mix(1, lz, step(-.03, .07, v)), z0 = -.02 * k; return [x / widen(v), y, z < z0 ? z0 + (z - z0) / l : z]; }, hug = f => (x, y, z) => { const p = warp(x, y, z); return f(p[0], p[1], p[2]); };
  // ของที่ปั้นรอบกะโหลกตั้งต้น (หมวก) สวมบนหัวจริง
  const room = B => [B[0] * max(1, low, q.brow), B[1], B[2] * lz, B[3] * max(1, low, q.brow), B[4], B[5]], dress = w => ({ ...w, parts: w.parts.map(p => p.f ? { ...p, f: hug(p.f), ends: p.ends?.map(hug), box: room(p.box) } : p) });
  const ev = .013 * g, mv = .0475 + .0025 * g, skull = ball(at(0, .154, -.006), [.121 * k * sw, .121 * k, .126 * k]), jaw = ball(at(0, .083 - .004 * g, .022 - .004 * g), [.099 * k * w * (1 - .1 * g), (.08 + .024 * max(0, q.chin - 1.1)) * k, .092 * k]), chin = ball(at(0, .026 - .008 * (q.chin - 1), .062 + .011 * g), [(.034 + .012 * max(0, q.chin - 1.1)) * k * w, .03 * k * q.chin, .036 * k]);
  if (!NOSES[noseId]) throw new Error('ไม่มีจมูกแบบ ' + noseId); const N0 = NOSES[noseId], NS = nosed(N0, tune), z0 = faceOf(face).nose ?? FACE.nose; if (N0.tip) for (const [f, a, b] of [['wing', .0092, .0016], ['gap', .0142, .0022], ['tip', .0142, .0024], ['out', .0165, .0035]]) { const lo = max(a, N0[f] * z0), v = NS[f] * q.nose; if (v > lo) NS[f] = (lo + b * (1 - exp((lo - v) / b))) / q.nose; } // แบบที่กว้างอยู่แล้วบวกหลายแถบเต็มทางก็ไม่ใหญ่เกินหน้า
  const bone = [1, -1].flatMap(s => [q.jaw && ball(at(s * .058 * w, .052, .012), [.026 * k, .024 * k, .034 * k]), q.cheek && ball(at(s * .064 * w, .092 + ev * .6, .056), [.024 * k, .0135 * k, .024 * k])]), J = [bone[0], bone[2]].filter(Boolean), K = [bone[1], bone[3]].filter(Boolean);
  const yC = .029 - .008 * (q.chin - 1) - .03 * q.chin, yG = max(yC + .022, mix(.032, .037, E) - .004 * full), rC = (mix(.055, .009, E) + .025 * full * (1 - .8 * E)) * k, dent = (x, y, z, a, b, c, r) => exp(-((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / (r * r));
  // ใต้คาง: เส้นกรามวิ่งจากคางขึ้นไปมุมกรามใต้หู แล้วหักขึ้นหาหู หลังจากนั้นเป็นท้ายทอย ส่วนที่เหลือคือคอ
  const jawY = (x, z) => { const t = (.068 - z) / .07, s = clamp(t, 0, 1), a = yC + .004 - (.009 + .017 * (1 - g)) * step(-.005, .072, z) + (yG - yC) * s + (.008 * E - .006 * full) * step(.05, .02, abs(x)) * step(0, .5, s); return z > -.002 ? a : a + (.074 - yG) * step(-.002, -.036, z); };
  const base0 = (x0, y, z0) => { const p = warp(x0, y, z0), x = p[0], z = p[2]; let d = smin(smin(skull(x, y, z), jaw(x, y, z), .075 * k), chin(x, y, z), (.07 - .02 * g) * k); for (const f of J) d = smin(d, f(x, y, z) + (1 - q.jaw) * .012 * k, .05 * k); for (const f of K) d = smin(d, f(x, y, z) + (1 - q.cheek) * .006 * k, .035 * k);
    const u = abs(x) / k, v = (y - o[1]) / k, w = z / k; if (v < .2) { d = smax(d, (jawY(u, w) - v) * .86 * k, rC * mix(1, .3, step(.045, .085, w))); if (thin) d += k * thin * .0085 * dent(u, v, w, .083, .062, .048, .03); if (full) d -= k * full * (.0175 * dent(u, v, w, .08, .067, .05, .04) + .013 * dent(u * .7, v * 1.3, w, 0, -.004, .044, .036)); } return d; };
  const front = v => { let z = .16 * k; const y = o[1] + v * k; for (let i = 0; i < 40; i++) { const d = base0(0, y, z); if (d < 1e-5) break; z -= d * .9; } return z / k; };
  const lip = q.lips ? ball([0, o[1] + (mv - .0015) * k, (front(mv) - .0045) * k], [.023 * k, .0125 * k, (.0058 + .0042 * q.lips) * k]) : null, base = lip ? (x, y, z) => smin(base0(x, y, z), lip(x, y, z), .008 * k) : base0;
  const n0 = q.nose, nv = .086 + .002 * g - (NS.drop || 0), parts = []; if (noseId === 'button') parts.push([ball(at(0, .086 - NS.drop, .114 - .004 * g), [.0115 * k * n0 * NS.bx, .0085 * k * n0 * NS.by, .014 * k * n0 * NS.bz]), .016]); else { const zt = front(nv) - .004 + NS.out * n0, yb = .118 + ev, P = [at(0, yb, front(yb) - .009 + NS.bridge * .55), at(0, (yb + nv) / 2 + .004, front((yb + nv) / 2) - .0065 + NS.bridge * 1.05), at(0, nv + .004, zt - .003)]; parts.push([cone(P[0], P[1], .0068 * k, .0074 * k), .01], [cone(P[1], P[2], .0074 * k, .0088 * k), .01], [ball(at(0, nv, zt), [NS.tip * k * n0, NS.tip * .84 * k * n0, NS.tip * .92 * k * n0]), .009]); for (const s of [1, -1]) parts.push([ball(at(s * NS.gap * n0, nv - .0015, zt - .0085), [NS.wing * k * n0, NS.wing * .82 * k * n0, NS.wing * 1.15 * k * n0]), .006 * (NS.soft || 1)]); }
  const nose = (x, y, z, d) => { for (const [f, r] of parts) d = smin(d, f(x, y, z), r * k); return d; };
  const ear = (x, y, z) => { x = abs(x); z += .014 * k * g; const e = q.ear, a = ball(at(.121 * sw, .118 + ev * .5, -.012), [.013 * k * e, .034 * k * e, .023 * k * e])(x, y, z), i = ball(at(.121 * sw + .0125, .12 + ev * .5, -.006), [.008 * k * e, .021 * k * e, .012 * k * e])(x, y, z); return smax(a, -i, .008 * k); };
  const f = (x, y, z) => smin(nose(x, y, z, base(x, y, z)), ear(x, y, z), .01 * k), jr = (mix(.05, .014, E) + .04 * full * (1 - .8 * E)) * b.u, join = (s, x, y, z) => smin(s, f(x, y, z), mix(jr, .03 * b.u, step(.01, -.05, z / k))), all = (x, y, z) => join(b.skin(x, y, z), x, y, z);
  // จุดบนผิวหน้าจากพิกัดหน้า (u ซ้าย, v ขึ้น จากคาง หน่วยเมตรของหัวมาตรฐาน)  h = ลอยจากผิว
  function onFace(u, v, h = 0) { const x = u * k, y = o[1] + v * k; let z = .16 * k; for (let i = 0; i < 40; i++) { const d = base(x, y, z); if (d < 1e-5) break; z -= d * .9; if (z < 0) break; } const g = grad(base, x, y, z); return [[x + g[0] * h, y + g[1] * h, z + g[2] * h], g.slice(0, 3)]; }
  return { q, k, sw, jawY, fat: A, edge: E, hug, room, dress, join, bare: (x, y, z) => { const v = (y - o[1]) / k, l = mix(1, lz, step(-.03, .07, v)), z0 = -.02 * k, Z = z < z0 ? z0 + (z - z0) * l : z, X = x * widen(v); return min(base(X, y, Z), b.neckF(X, y, Z)); }, lz, ev, mv, o, at, base, f, all, onFace, ear, skull, flex: flexes({ mv, ev }, front), top: o[1] + .275 * k, box: [-.17 * k, o[1] - .06 * k, -.18 * k, .17 * k, o[1] + .3 * k, .17 * k] }; }
// ส่วนไหนของตาข่ายเป็นหน้า 0..1 (255 = หน้าเต็ม) ใช้กับหน้าที่สว่างเสมอ (look/bright.js)   ขอบคมตามแนวกราม ใต้คางและคอไม่นับ จึงยังมีเงาคาง   ด้านหลังจบหลังใบหู
export function faceMask(H, { P, N }) { const n = P.length / 3, F = new Uint8Array(n), { k, o } = H; for (let i = 0; i < n; i++) { const x = abs(P[i * 3]) / k, z = P[i * 3 + 2] / k, e = (P[i * 3 + 1] - o[1]) / k - H.jawY(x, z); F[i] = 255 * step(-.004, .006, e) * (1 - step(-.5, -.85, N[i * 3 + 1]) * step(.032, .014, e)) * step(-.085, -.05, z) + .5; } return F; }
export function headMesh(b, H, s = .0075) { if (H.q.grown) s *= .74; return b.bind(cut(surface(H.all, H.box, s), (x, y, z) => -b.collar(x, y, z) - .004 * b.u), 'head'); }
