// กล้ามและไขมัน: ปริมาณเป็นตัวเลข 0..1 ทุกมัด ไม่ใช่โหมด  body.js เอาไปนูนบนลำตัวและแขนขา เสื้อผ้าใช้สูตรเดียวกันแบบนุ่ม (soft) จึงขึ้นรูปตามหุ่น
// ใน shape: man ทรงลำตัว 0 หญิง..1 ชาย · muscle กล้ามรวม · flab ไขมัน (ลบร่องกล้าม) · ปรับทีละส่วนด้วย MUSCLES ไม่ใส่ = ตามกล้ามรวม
import { ball, cone, smin, step, clamp, mix } from './mesh.js';
import { add, qmat, qinv } from './skeleton.js';
const { min, max, abs, exp } = Math;
// ส่วนที่ปรับแยกได้: ช่องใน shape → ชื่อ
export const MUSCLES = { delts: 'หัวไหล่', arms: 'แขน', pecs: 'กล้ามอก', abs: 'กล้ามท้อง', lats: 'หลังและบ่า', legs: 'กล้ามขา' };
// ค่าที่ใช้จริงของรูปร่างหนึ่ง  cut = ความคมของร่องกล้าม (ไขมันมากร่องหาย)
export function brawn(d) { const all = d.muscle || 0, o = { man: d.man || 0, all, flab: d.flab || 0 }; for (const k in MUSCLES) o[k] = clamp(d[k] ?? all, 0, 1); o.dry = step(.42, .04, o.flab); o.cut = k => (k === 'abs' ? step(.02, 1.05, o.abs) : step(.12, .5, o[k])) * o.dry; o.on = o.man > 0 || o.flab > 0 || Object.keys(MUSCLES).some(k => o[k] > 0); return o; }
const bell = (v, s) => exp(-v * v / (s * s));
// นูนของลำตัวตรงจุดหนึ่ง (เมตร ออกจากผิว)  soft 0 = ผิวหนัง 1 = ผ้าที่คลุมอยู่: ไม่มีร่อง และไม่ต่ำกว่าผิวตรงไหนเลย
export function torsoBulk(g, { hipY, tor, u, sh, cz }) { const S = sh / 2, M = g.man, c = { pecs: g.cut('pecs'), abs: g.cut('abs'), lats: g.cut('lats') }, F = g.flab, hP = u * (M * (.004 + .012 * g.pecs + .021 * g.pecs ** 2 + .012 * F) + (1 - M) * .006 * g.pecs), edge = max(mix(.12, .04, max(c.pecs, .55 * g.pecs)), 1.3 * hP / tor), split = min(clamp(.15 + .5 * g.pecs + .35 * c.pecs - .5 * F, 0, 1), .016 * u / hP) * M;
  const hA = u * (.004 * g.abs + .005 * c.abs), gA = u * (.0042 + .0036 * g.abs) * c.abs, hL = u * (.004 * M + .03 * g.lats), hT = u * (.002 + .013 * g.lats), hD = u * (.0045 + .0055 * g.lats) * (1 - .6 * F), hC = u * .0045 * M * (1 - min(1, F * 2)), hF = u * .03 * F, rows = [.503, .418, .332], R = .056 * u;
  return (x, y, z, soft = 0) => { const t = (y - hipY) / tor; if (t < -.06 || t > .98) return 0; const X = abs(x), a = X / S, q = (z - cz(y)) / u, fr = step(-.02, .045, q), bk = step(.02, -.045, q); let D = 0;
    // อก: แผ่นแบนกว้าง ขอบล่างเกือบตรงแล้วเฉียงขึ้นไปหารักแร้ ร่องกลาง ขอบบนกลืนเข้าไหปลาร้า
    if (fr > 0 && t > .22) { const lo = .572 - .016 * step(0, .4, a) - .02 * F + .17 * max(0, a - .5) ** 1.4, low = step(lo - .012 - soft * (.08 + .22 * g.pecs), lo + edge, t), up = (1 - .92 * step(.64, .92, t)) * (1 - .3 * step(.5, 0, a) * step(.6, .8, t)) * (.86 + .14 * (1 - (a / .55 - 1) ** 2)), out = 1 - step(.82, 1.12, a), mid = 1 - (1 - soft) * split * bell(X, .013 * u); D += hP * low * up * out * mid * fr; if (hC && !soft) D += hC * bell(t - .853 - .02 * a, .016) * step(.08, .2, a) * (1 - step(.75, .95, a)) * fr; }
    // ท้อง: แผ่นกลางสองลูก สามชั้น ร่องกลาง ร่องข้าง และเส้นวีที่เอว
    if (fr > 0 && t < .74) { const r = X / R, w = 1 - step(.82, 1.3 + soft * 1.4, r), v = step(.02 - soft * .08, .14, t) * (1 - step(.53, .575 + soft * .14, t)); D += hA * w * v * fr; if (soft < 1 && gA > 0) { let k = bell(X, .0095 * u) * step(.08, .2, t) * (1 - step(.52, .56, t)); for (const y0 of rows) k = max(k, bell(t - y0 - .011 * r * r + .006 * r, .0165) * w * .8); k = max(k, .75 * bell(r - 1.22, .16) * step(.16, .3, t) * (1 - step(.5, .55, t))); D -= gA * (1 - soft) * k * fr;
        const s = (t - .03) / .2, d = X - (.04 + .078 * s) * u; if (s > 0 && s < 1.15) D += u * .0055 * (1 - soft) * c.abs * (step(0, .02 * u, d) - 1) * step(0, .2, s) * (1 - step(.8, 1.15, s)) * fr;
        const e = a - .86; if (t > .4) D += u * .0042 * c.abs * bell(e, .13) * max(0, Math.sin((t - .43 - e * .25) * 58)) * step(.41, .45, t) * (1 - step(.56, .62, t)); }
      if (!soft) D -= u * .007 * M * bell(X, .0085 * u) * bell(t - .262, .013) * fr; }
    // ปีกหลังดันลำตัวให้เป็นรูปตัววี  บ่าและร่องสันหลัง
    if (t > .05) { const v = step(.36 - .3 * soft, .68, t) * (1 - step(.78, .93, t)); D += hL * v * step(.3, .8, a + .25 * bk) * (1 - .72 * fr); if (bk > 0) D += hT * step(.5, .68, t) * (1 - step(.86, .97, t)) * (1 - step(.45, .8, a)) * bk; }
    if (bk > 0) { D += u * (.002 + .007 * g.lats) * bell(X - .032 * u, .02 * u) * step(.04, .16, t) * (1 - step(.4, .62, t)) * bk; if (!soft) D -= hD * bell(X, .014 * u) * step(.06, .2, t) * (1 - step(.8, .92, t)) * bk; }
    // ไขมันเอว
    if (hF) D += hF * bell(t - .2, .13) * (.35 + .65 * step(.03, .1, X / u)) * (1 - .4 * bk);
    return D; }; }
// กล้ามแขนขาข้างหนึ่ง: คืนก้อนที่เอาไปรวมกับท่อนเดิม  at(กระดูก, ระยะในแกนกระดูก) x ตามแขน y ขึ้น z หน้า
export function limbBulk(g, s, k, { W, P, at, u, len }) { const T = b => qmat(qinv(W[b].q)), U = len(s + 'Arm', s + 'ForeArm'), E = len(s + 'ForeArm', s + 'Hand'), A = s + 'Arm', G = s + 'ForeArm', L = s + 'Leg', N = s + 'Shin', th = len(L, N), a = g.arms, d = g.delts, l = g.legs, F = g.flab, M = g.man, qA = T(A), qF = T(G), qL = T(L), qN = T(N), e = (b, o, r, q) => ball(at(b, o), r, q);
  return {
    delt: e(A, [k * (.004 + .012 * d) * u, (.001 + .003 * d) * u, .001 * u], [(.044 + .022 * d) * u, (.032 + .003 * M + .025 * d) * u, (.034 + .003 * M + .026 * d) * u], qA),
    bi: e(A, [k * U * .6, .003 * u, (.007 + .012 * a) * u], [U * .33, (.02 + .022 * a) * u, (.02 + .029 * a) * u], qA),
    tri: e(A, [k * U * .5, -.004 * u, -(.008 + .013 * a) * u], [U * .4, (.021 + .026 * a) * u, (.02 + .029 * a) * u], qA),
    fore: e(G, [k * E * .27, .002 * u, .002 * u], [E * .42, (.023 + .021 * a) * u, (.023 + .02 * a) * u], qF),
    quad: e(L, [k * (.006 + .012 * l) * u, -th * .42, (.012 + .01 * l) * u], [(.05 + .022 * l) * u, th * .42, (.05 + .021 * l) * u], qL),
    tear: e(L, [-k * .018 * u, -th * .8, .014 * u], [(.02 + .012 * l) * u, th * .13, (.024 + .015 * l) * u], qL),
    ham: e(L, [0, -th * .5, -(.018 + .012 * l) * u], [(.04 + .014 * l) * u, th * .36, (.034 + .018 * l) * u], qL),
    calf: e(N, [k * .003 * u, -.085 * u, -(.013 + .008 * l) * u], [(.036 + .02 * l) * u, .085 * u, (.035 + .02 * l) * u], qN),
    arm: 1 - .15 * M + .5 * F + .04 * a, leg: 1 - .08 * M + .3 * F + .03 * l, k: mix(.034, .012, g.cut('arms')) * u, kd: mix(.05, .018, g.cut('delts')) * u, kl: mix(.045, .02, g.cut('legs')) * u }; }
// หุ่นสำเร็จ: ชุดค่าเริ่มบนแถบเดียวกัน เลือกแล้วยังเลื่อนต่อได้ทุกแถบ  ความสูงและโครงกระดูกไม่เปลี่ยน
export const BUILDS = { thin: { name: 'ผอม', set: { fat: .87, muscle: 0, flab: 0, belly: 0 } }, plain: { name: 'ไม่มีกล้าม', set: { fat: .98, muscle: .06, flab: .24, belly: 0 } }, lean: { name: 'ลีน', set: { fat: .94, muscle: .38, abs: .8, flab: 0, belly: 0 } }, dense: { name: 'กล้ามแน่น', set: { fat: 1.01, muscle: .68, abs: .85, flab: .06, belly: 0 } }, huge: { name: 'กล้ามโต', set: { fat: 1.05, muscle: 1, flab: .03, belly: 0 } }, paunch: { name: 'ลงพุง', set: { fat: .98, muscle: .05, flab: .25, belly: .95 } }, chubby: { name: 'อวบ', set: { fat: 1.02, muscle: .15, flab: .58, belly: 0 } }, heavy: { name: 'อ้วน', set: { fat: 1.06, muscle: .1, flab: 1, belly: .1 } } };
// ปรับรูปร่างบางค่า: ชื่อหุ่นใน BUILDS หรือ { pecs: .5, muscle: .3 }  null = เลิกตั้งเอง   เลื่อนกล้ามรวมแล้วส่วนที่ตั้งเองขยับตามเท่ากัน
export function reform(shape, o) { const s = { ...shape }, own = Object.keys(MUSCLES); if (typeof o === 'string') { if (!BUILDS[o]) throw new Error('ไม่มีหุ่น ' + o); for (const k of own) delete s[k]; return Object.assign(s, BUILDS[o].set); } if (o.muscle !== undefined) for (const k of own) if (s[k] !== undefined && !(k in o)) s[k] = clamp(s[k] + (o.muscle || 0) - (s.muscle || 0), 0, 1); for (const k in o) if (o[k] === null) delete s[k]; else s[k] = o[k]; return s; }
export const buildOf = shape => Object.keys(BUILDS).find(k => !Object.keys(MUSCLES).some(q => shape?.[q] !== undefined && !(q in BUILDS[k].set)) && Object.entries(BUILDS[k].set).every(([q, v]) => (shape?.[q] ?? (q === 'fat' ? 1 : 0)) === v));
