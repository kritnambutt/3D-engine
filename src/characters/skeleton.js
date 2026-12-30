// โครงกระดูกของตัวละครทุกตัว: ชื่อและลำดับพ่อลูกตรงกับโครง SOMA ที่ Kimodo ใช้ จึงรับท่าจาก Kimodo ได้โดยไม่ต้องแปลงชื่อ
// ท่าศูนย์ = ยืนกางแขน (T-pose) กระดูกทุกชิ้นมีแกนตรงกับโลก: x ซ้ายมือของตัวละคร, y ขึ้น, z ข้างหน้า หน่วยเมตร
// ท่าทางเก็บเป็นมุมหมุนของข้อต่อเท่านั้น ความยาวกระดูกอยู่ที่ตัวละคร ท่าเดียวจึงใช้ได้กับทุกตัว
const { hypot, sin, cos, acos, min, max, PI, abs } = Math; export const D2R = PI / 180;
// ---------- ควอเทอร์เนียน [x, y, z, w] และเวกเตอร์ ----------
export const Q1 = [0, 0, 0, 1], qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], qinv = a => [-a[0], -a[1], -a[2], a[3]];
export const qnorm = a => { const l = hypot(...a) || 1; return a.map(v => v / l); }, axis = (v, a) => { const l = hypot(...v) || 1, s = sin(a / 2) / l; return [v[0] * s, v[1] * s, v[2] * s, cos(a / 2)]; };
export const rot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map(v => -v); d = -d; } if (d > .9995) return qnorm(a.map((v, i) => v + (b[i] - v) * t)); const h = acos(d), s = sin(h), p = sin((1 - t) * h) / s, q = sin(t * h) / s; return a.map((v, i) => v * p + b[i] * q); };
// องศา [x, y, z] หมุนรอบ x ก่อน แล้ว y แล้ว z (แกนโลกของท่ากางแขน)
export const deg = ([x = 0, y = 0, z = 0]) => qmul(axis([0, 0, 1], z * D2R), qmul(axis([0, 1, 0], y * D2R), axis([1, 0, 0], x * D2R)));
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
// หมุนจากทิศ a ไปทิศ b ทางสั้นที่สุด
export const arc = (a, b) => { a = unit(a); b = unit(b); const d = dot(a, b); if (d < -.9999) return axis(abs(a[0]) < .9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]), PI); return qnorm([...cross(a, b), 1 + d]); };
export const qmat = q => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => rot(q, v)).reduce((m, c, i) => { m[i] = c[0]; m[i + 3] = c[1]; m[i + 6] = c[2]; return m; }, []);
export function matq(m) { const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i; let q; if (t > 0) { const s = 2 * Math.sqrt(t + 1); q = [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; } else if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); q = [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; } else if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); q = [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; } else { const s = 2 * Math.sqrt(1 + i - a - e); q = [(c + g) / s, (f + h) / s, s / 4, (d - b) / s]; } return qnorm(q); }
// ---------- กระดูก ----------
const FINGER = ['Index', 'Middle', 'Ring', 'Pinky'], side = s => [[s + 'Shoulder', 'Chest'], [s + 'Arm', s + 'Shoulder'], [s + 'ForeArm', s + 'Arm'], [s + 'Hand', s + 'ForeArm'], ...[1, 2, 3].map(i => [s + 'HandThumb' + i, i > 1 ? s + 'HandThumb' + (i - 1) : s + 'Hand']), ...FINGER.flatMap(f => [2, 3, 4].map(i => [s + 'Hand' + f + i, i > 2 ? s + 'Hand' + f + (i - 1) : s + 'Hand']))];
const leg = s => [[s + 'Leg', 'Hips'], [s + 'Shin', s + 'Leg'], [s + 'Foot', s + 'Shin'], [s + 'ToeBase', s + 'Foot']];
export const TREE = [['Hips', null], ['Spine1', 'Hips'], ['Spine2', 'Spine1'], ['Chest', 'Spine2'], ['Neck1', 'Chest'], ['Neck2', 'Neck1'], ['Head', 'Neck2'], ...side('Left'), ...side('Right'), ...leg('Left'), ...leg('Right')];
// กระดูกตัวช่วย: หมุนครึ่งหนึ่งของข้อต่อ ทำให้ศอก เข่า ไหล่ และสะโพกงอแล้วไม่แฟบ  ท่าไม่ต้องสั่ง ระบบหมุนตามเอง
export const HALF = Object.fromEntries(['Left', 'Right'].flatMap(s => ['Arm', 'ForeArm', 'Hand', 'Leg', 'Shin'].map(b => [s + b + 'Half', s + b])));
export const PARENT = Object.fromEntries(TREE), NAMES = TREE.map(t => t[0]);
// กระดูกกระโปรง: แผ่นหน้าและหลังของแต่ละข้าง ขาก้าวไปทางไหนแผ่นนั้นถูกดันตาม นั่งแล้วแผ่นหน้าพาดบนตักและชาย (Hem) ห้อยลงหน้าเข่า  ระบบหมุนให้เองเช่นกัน
export const SKIRT = ['Left', 'Right'].flatMap(s => ['Front', 'Back', 'Hem'].map(f => 'Skirt' + f + s));
const swing = q => { const d = rot(q, [0, -1, 0]); return [Math.atan2(d[2], max(.02, -d[1])), Math.atan2(d[0], hypot(d[1], d[2]))]; }, ramp = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function skirtTurn(n, R) { const s = n.endsWith('Left') ? 'Left' : 'Right', [a, side] = swing(R[s + 'Leg'] || Q1), [o] = swing(R[flip(s) + 'Leg'] || Q1), fr = max(a, o * .6, 0); if (n.includes('Hem')) return axis([1, 0, 0], fr * ramp(.7, 1.4, fr)); const f = n.includes('Front') ? fr - .14 * ramp(.75, 1.4, fr) : a < 0 || o < 0 ? min(a, o * .6, 0) : a * ramp(.75, 1.35, a); return qmul(axis([0, 0, 1], side * .7), axis([1, 0, 0], -f)); }
// กระดูกผม: โซ่ 5 เส้นรอบหัว เส้นละ 3 ท่อน ตำแหน่งขึ้นกับทรงผม (sway.js) ทรงที่ไม่มีผมห้อยอยู่กับหัวเฉยๆ
export const HAIR = ['HairLeft', 'HairBackLeft', 'HairBack', 'HairBackRight', 'HairRight'].flatMap(c => [1, 2, 3].map(i => c + i));
export const BONES = [...TREE, ...Object.entries(HALF).map(([h, b]) => [h, PARENT[b]]), ...SKIRT.map(n => [n, n.includes('Hem') ? n.replace('Hem', 'Front') : 'Hips']), ...HAIR.map((n, i) => [n, i % 3 ? HAIR[i - 1] : 'Head'])], INDEX = Object.fromEntries(BONES.map(([n], i) => [n, i]));
function flip(n) { return  n.startsWith('Left') ? 'Right' + n.slice(4) : n.startsWith('Right') ? 'Left' + n.slice(5) : n; } export const mirrorName = flip;
// ---------- สัดส่วนตัวละคร ----------
// belly พุงยื่น · neck ความหนาคอ · neckLen ความยาวคอ (ไหล่ลดลงตาม ความสูงรวมเท่าเดิม)
// anime 1 = ร่างที่ปั้นทีละส่วนแบบอนิเมะ (figure.js)
// h ความสูงถึงกลางกระหม่อม · head ความสูงหัว · leg สัดส่วนช่วงขา · sh ไหล่ถึงไหล่ · hip สะโพกถึงสะโพก · arm ความยาวแขนเทียบตัว · fat ความหนาตัว · hand ขนาดมือ · foot ขนาดเท้า
export const SHAPE = { h: 1.5, head: .275, leg: .475, sh: .255, hip: .15, arm: 1, fat: 1, hand: 1, foot: 1, waist: 1, chest: 1, hips: 1, belly: 0, neck: 1, neckLen: 1, man: 0, muscle: 0, flab: 0, anime: 0 };
// ตำแหน่งข้อต่อทุกชิ้นตอนกางแขน
export function joints(shape = {}) { const d = { ...SHAPE, ...shape }, { h } = d, J = {}, hipY = h * d.leg, ank = .062 * d.foot, thigh = (hipY - ank) * .507, neck = h - d.head, nape = .036 * d.neckLen * (1 - .3 * min(1, d.flab) - .28 * min(1, max(0, d.flab - .1) * 1.5)) * h / 1.5, tor = neck - nape - hipY, y = t => hipY + tor * t;
  J.Hips = [0, y(.09), 0]; J.Spine1 = [0, y(.2), -.004]; J.Spine2 = [0, y(.36), -.007]; J.Chest = [0, y(.53), -.01]; J.Neck1 = [0, y(.95), -.016 * h / 1.5]; J.Head = [0, neck + .034 * d.head / .25, -.012 * h / 1.5]; J.Neck2 = J.Neck1.map((v, i) => v * .52 + J.Head[i] * .48);
  for (const [s, k] of [['Left', 1], ['Right', -1]]) { const sy = y(.8), aw = d.sh / 2, U = h * .148 * d.arm, F = h * .133 * d.arm, m = d.hand; J[s + 'Shoulder'] = [k * .016, sy + .004, .012]; J[s + 'Arm'] = [k * aw, sy, -.008]; J[s + 'ForeArm'] = [k * (aw + U), sy, -.008]; const w = aw + U + F, H = J[s + 'Hand'] = [k * w, sy, -.008];
    const at = (x, yy, z) => [H[0] + k * x * m, H[1] + yy * m, H[2] + z * m]; J[s + 'HandThumb1'] = at(.018, -.008, .02); J[s + 'HandThumb2'] = at(.044, -.016, .036); J[s + 'HandThumb3'] = at(.063, -.018, .043);
    [['Index', .066, .0235, .024, .019], ['Middle', .069, .0075, .026, .021], ['Ring', .066, -.0085, .024, .019], ['Pinky', .06, -.0235, .019, .015]].forEach(([f, x, z, a, b]) => { J[s + 'Hand' + f + 2] = at(x, 0, z); J[s + 'Hand' + f + 3] = at(x + a, 0, z); J[s + 'Hand' + f + 4] = at(x + a + b, 0, z); });
    const hx = k * d.hip / 2; J[s + 'Leg'] = [hx, hipY, 0]; J[s + 'Shin'] = [hx, hipY - thigh, .002]; J[s + 'Foot'] = [hx, ank, -.012]; J[s + 'ToeBase'] = [hx, .02 * d.foot, .078 * d.foot]; }
  for (const [n, b] of Object.entries(HALF)) J[n] = J[b]; for (const n of SKIRT) { const u = h / 1.5, k = n.endsWith('Left') ? 1 : -1; J[n] = n.includes('Front') ? [k * d.hip / 2, hipY + .058 * u * d.fat, .062 * u] : n.includes('Hem') ? [k * d.hip / 2, hipY - thigh * .98, .075 * u] : [k * d.hip / 2, hipY - .035 * u, -.085 * u * d.fat]; } for (const n of HAIR) J[n] = J.Head; Object.defineProperty(J, 'headSize', { value: d.head }); Object.defineProperty(J, 'headAt', { value: sub([0, neck + .02, .004], J.Head) }); return { J, d, hipY, neck, nape }; }
export const offsets = J => Object.fromEntries(BONES.map(([n, p]) => [n, p ? sub(J[n], J[p]) : J[n]]));
// มุมข้อต่อ → ตำแหน่งและทิศของกระดูกทุกชิ้น   R = {ชื่อ: ควอเทอร์เนียน}  hips = ตำแหน่งสะโพก
export const local = (n, R) => HALF[n] ? slerp(Q1, R[HALF[n]] || Q1, .5) : n.startsWith('Skirt') ? skirtTurn(n, R) : R[n] || Q1;
export function fk(J, R, hips = J.Hips) { const O = offsets(J), W = {}; for (const [n, p] of BONES) { const q = local(n, R); if (!p) { W[n] = { p: hips, q }; continue; } const w = W[p]; W[n] = { p: add(w.p, rot(w.q, O[n])), q: qmul(w.q, q) }; } return W; }
// ท่าที่ใช้ตอนปั้นและผูกผิว: แขนลง 48° ขากางเล็กน้อย นิ้วงอนิดเดียว ผิวจึงยับน้อยกว่าผูกตอนกางแขน เพราะท่าส่วนใหญ่แขนอยู่ข้างตัว
export const BIND = (() => { const R = {}; for (const [s, k] of [['Left', 1], ['Right', -1]]) { R[s + 'Shoulder'] = deg([0, 0, -4 * k]); R[s + 'Arm'] = deg([0, 0, -44 * k]); R[s + 'Leg'] = deg([0, 0, 5 * k]); R[s + 'Foot'] = deg([0, 0, -5 * k]); for (const f of FINGER) for (const i of [2, 3, 4]) R[s + 'Hand' + f + i] = deg([0, 0, -9 * k]); R[s + 'HandThumb1'] = deg([0, 0, 0]); } return R; })();
// จุดในท่าผูกผิว → จุดในท่าใหม่ สำหรับกระดูกชิ้นหนึ่ง
export const carry = (A, B) => { const q = qmul(B.q, qinv(A.q)), t = sub(B.p, rot(q, A.p)), m = qmat(q); return [...m, ...t]; };
