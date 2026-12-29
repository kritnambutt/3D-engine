// ผมแกว่ง: ผมที่ห้อยพ้นหัวแขวนอยู่กับโซ่กระดูกสั้นๆ 5 เส้นรอบหัว (HAIR ใน skeleton.js เส้นละ 3 ท่อน) เดิน วิ่ง หัน หรือหยุดกะทันหันแล้วผมตามมาทีหลัง
//   ยืนนิ่งแล้วกลับมาทรงเดิมเสมอ เพราะแต่ละข้อมีสปริงดึงกลับหาทรงที่ปั้น แรงโน้มถ่วงคิดเฉพาะส่วนที่ต่างจากตอนหัวตั้งตรง ก้มหัวแล้วผมจึงทิ้งตัวลงพื้น
//   hangOn() = ผูกผมที่ปั้นแล้วเข้ากับโซ่ (build.js) · Sway = จำลอง ใช้ทั้งในหน้าเว็บ (rig.js) และตอนเขียนไฟล์ GLB (glb.js)
//   คณิตศาสตร์ล้วน ไม่สุ่ม ผลเท่าเดิมทุกครั้ง และใกล้เคียงกันทุกเฟรมเรต
import { HAIR, INDEX, BIND, Q1, fk, local, qmul, qinv, qnorm, rot, arc, sub, add, unit } from './skeleton.js'; import { hypot, clamp, mix, step } from './mesh.js';
const { min, max, abs, sin, atan2, sqrt, exp, PI, ceil, acos } = Math, N = HAIR.length / 3;
// มุมของโซ่แต่ละเส้นรอบหัว (องศา 0 = หน้า + = ซ้ายของตัวละคร)
export const AROUND = [75, 135, 180, 225, 285];
const push = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], len = a => hypot(a[0], a[1], a[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// ---------- ผูกผมเข้ากับโซ่ ----------
// how = { y } ผมห้อยจากความสูงนี้ของหัว (หน่วยหัวมาตรฐาน) และ/หรือ { tails: [[ลำดับโซ่, [จุด 4 จุด]]] } หางผมที่มัดไว้   tips = จุดของหางหลังเลื่อนแถบทรงผมแล้ว เรียงต่อกัน
//   แก้น้ำหนักกระดูกของ m แล้วคืน { P: จุดของโซ่แต่ละเส้น, tails, skull }   ผมไม่ยาวพอจะแกว่ง = null
export function hangOn(b, H, m, how, skull, tips = []) { const { k, o } = H, { P, B, W } = m, n = P.length / 3, z0 = -.02 * k, chains = Array(N).fill(null), tails = (how.tails || []).map(([c], i) => { chains[c] = tips.slice(i * 4, i * 4 + 4); return c; });
  const free = new Float32Array(n), ang = new Float32Array(n), off = new Float32Array(n); for (let i = 0; i < n; i++) off[i] = H.base(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  if (how.y !== undefined) { const top = o[1] + how.y * k; for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = ang[i] = (atan2(x, z - z0) * 180 / PI + 360) % 360; free[i] = y < top + .03 * k ? step(.004 * k, .022 * k, off[i]) * step(8, 26, min(a, 360 - a)) : 0; }
    // ปลายโซ่ = จุดต่ำสุดของผมแถวนั้น ข้อต่ออยู่กลางมวลผมที่ความสูงนั้น
    AROUND.forEach((A, c) => { if (chains[c]) return; let low = 1e9; const L = []; for (let i = 0; i < n; i++) if (free[i] > .5 && (abs(ang[i] - A) < 33 || c === 0 && ang[i] < A || c === N - 1 && ang[i] > A)) { L.push(i); low = min(low, P[i * 3 + 1]); } if (top - low < .05 * k) return; const w = max(.012 * k, (top - low) * .09);
      const J = [0, .34, .67, 1].map(t => { const y = mix(top, low, t); let x = 0, z = 0, s = 0; for (const i of L) if (abs(P[i * 3 + 1] - y) < w) { x += P[i * 3]; z += P[i * 3 + 2]; s++; } return s ? [x / s, y, z / s] : [NaN, y, NaN]; }), good = J.find(p => p[0] === p[0]); J.forEach((p, i) => { if (p[0] !== p[0]) [p[0], , p[2]] = J[i - 1] || good; }); chains[c] = J; }); }
  if (!chains.some(Boolean)) return null; const bone = HAIR.map(q => INDEX[q]);
  // t = 0..3 ตามโซ่ → น้ำหนักของสามท่อน ช่วงโคนแบ่งกับหัว รอยต่อระหว่างท่อนไล่นุ่ม
  //   ผมสั้นไล่ยาวกว่า ไม่อย่างนั้นก้มหัวแล้วผมที่กว้างกว่ายาว (บ๊อบ) หักเป็นรอยตรงโคน
  const ease = chains.map((C, c) => C && !tails.includes(c) ? max(.34, .05 * k / len(sub(C[1], C[0])) - .12) : .34), share = (q, c, t, w) => { const r = step(-.12, ease[c], t) * w, a = step(.66, 1.34, t), d = step(1.66, 2.34, t); [1 - a, a * (1 - d), a * d].forEach((v, i) => { if (v * r > 0) q.set(bone[c * 3 + i], (q.get(bone[c * 3 + i]) || 0) + r * v); }); return r; };
  const along = (C, y) => { const j = y > C[1][1] ? 0 : y > C[2][1] ? 1 : 2; return j + (C[j][1] - y) / (C[j][1] - C[j + 1][1]); };
  for (let i = 0; i < n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = new Map(); let used = 0;
    for (const c of tails) { const C = chains[c]; let best = 1e9, t = 0; for (let j = 0; j < 3; j++) { const e = sub(C[j + 1], C[j]), s = clamp(dot(sub(p, C[j]), e) / dot(e, e), j ? 0 : -1, j < 2 ? 1 : 4), d = len(sub(p, push(C[j], e, s))); if (d < best) { best = d; t = j + s; } } if (t > -.12 && best < .1 * k) { used = share(q, c, t, step(.006 * k, .022 * k, off[i]) * step(.1 * k, .075 * k, best)); break; } }
    if (used < .001 && free[i] > .01) { const a = ang[i]; let j = 0; while (j < N - 2 && a > AROUND[j + 1]) j++; const f = step(AROUND[j], AROUND[j + 1], a); for (const [c, w] of [[j, 1 - f], [j + 1, f]]) if (w > .01 && chains[c] && !tails.includes(c)) used += share(q, c, along(chains[c], p[1]), w * free[i]); }
    if (used < .004) continue; for (let j = 0; j < 4; j++) if (W[i * 4 + j] > 0) q.set(B[i * 4 + j], (q.get(B[i * 4 + j]) || 0) + W[i * 4 + j] * (1 - used)); const e = [...q].filter(v => v[1] > .004).sort((x, y) => y[1] - x[1]).slice(0, 4), s = e.reduce((v, x) => v + x[1], 0); for (let j = 0; j < 4; j++) { B[i * 4 + j] = e[j]?.[0] || 0; W[i * 4 + j] = e[j] ? e[j][1] / s : 0; } }
  return { P: chains.map(C => C && C.map(p => p.map(v => +v.toFixed(5)))), tails, skull: !!skull }; }
// ตำแหน่งข้อต่อของโครงที่ใส่ผมทรงนี้ ใช้กับ fk และ offsets
export function hairJoints(J, D) { const o = Object.create(Object.getPrototypeOf(J), Object.getOwnPropertyDescriptors(J)); D?.P.forEach((C, c) => { if (C) for (let i = 0; i < 3; i++) o[HAIR[c * 3 + i]] = C[i]; }); return o; }
// ---------- จำลอง ----------
const LINE = ['Hips', 'Spine1', 'Spine2', 'Chest', 'Neck1', 'Neck2', 'Head'], DOWN = [0, -1, 0], G = 9.8, ZERO = [0, 0, 0];
// ท่าของสะโพกถึงหัวอย่างเดียว เบากว่า fk ทั้งตัว
export function trunk(J, R, hips) { const W = {}; let p = hips, q = local('Hips', R); W.Hips = { p, q }; for (let i = 1; i < LINE.length; i++) { const n = LINE[i]; p = add(p, rot(q, sub(J[n], J[LINE[i - 1]]))); q = qmul(q, R[n] || Q1); W[n] = { p, q }; } return W; }
// ทิศ d ห่างจาก g ได้ไม่เกิน lim เรเดียน
const within = (d, g, lim) => { const a = acos(clamp(dot(d, g), -1, 1)); if (a <= lim) return d; const s = sin(a) || 1e-6; return unit(push([0, 0, 0], g, sin(a - lim) / s).map((v, i) => v + d[i] * sin(lim) / s)); };
export class Sway {
  constructor(b, H, D) { this.b = b; this.D = D; this.R = {}; this.A = b.W; this.reset(); const k = H.k, e = H.at(0, .154, -.006); this.margin = .05 * b.u; this.floor = .02 * b.u;
    this.skull = p => (hypot((p[0] - e[0]) / (.121 * k), (p[1] - e[1]) / (.121 * k), (p[2] - e[2]) / (.126 * k)) - 1) * .121 * k; this.trunk = p => min(b.torso(p[0], p[1], p[2]), b.neckF(p[0], p[1], p[2]));
    // hz = ความเร็วแกว่งของแต่ละข้อ ผมยาวแกว่งช้ากว่าผมสั้น โคนแข็งกว่าปลาย · lim = เบนจากทรงได้มากสุด (เรเดียน) · w = ตามหัว คอ หรืออก เท่าไร เหมือนตอนผูกผิว
    this.C = D.P.map((P, c) => { if (!P) return null; const L = [1, 2, 3].map(i => len(sub(P[i], P[i - 1]))), slow = clamp(.62 / sqrt(L[0] + L[1] + L[2]), 1.15, 2.6), tail = D.tails.includes(c), w = P.map((p, i) => { if (D.skull || tail || !i) return [['Head', 1]]; const o = b.weights(p, 'hair'), t = LINE.reduce((s, n) => s + (o[n] || 0), 0) || 1; return LINE.filter(n => o[n] > .004).map(n => [n, o[n] / t]); });
      return { P, L, w, hz: [1.6, 1.25, 1].map(q => q * slow * 2 * PI), lim: tail ? [.6, .75, .9] : [.55, .75, .9], body: P.map(this.trunk), head: P.map(this.skull), x: null, u: null, g: null }; }); }
  // ทรงที่อยากกลับไป: จุดของโซ่ในท่านี้ หมุนตามโลกด้วย Q
  goals(W, Q) { return this.C.map(C => C && C.P.map((p, i) => { let s = ZERO; for (const [n, w] of C.w[i]) s = push(s, add(W[n].p, rot(W[n].q, sub(p, this.A[n].p))), w); return rot(Q, s); })); }
  turn(C, i, W) { const q = [0, 0, 0, 0]; let r = null; for (const j of [i, i + 1]) for (const [n, w] of C.w[j]) { const e = W[n].q; r ||= e; const s = e[0] * r[0] + e[1] * r[1] + e[2] * r[2] + e[3] * r[3] < 0 ? -w : w; for (let z = 0; z < 4; z++) q[z] += e[z] * s; } return qnorm(q); }
  // dt วินาที · W จาก trunk() · p, q = ตำแหน่งและทิศของตัวละครในโลก (หน่วยเมตรของตัวละคร) · move ความเร็วเดิน (ม./วิ) · wind ลมในโลก [x, y, z] ม./วิ · k แรงแค่ไหน (LINKS.hair)
  //   คืนมุมของกระดูกผมทุกท่อน (เหมือน R ของท่า)
  step(dt, W, { p = ZERO, q = Q1, move = 0, wind, k = 1 } = {}) { const T = this.goals(W, q), moving = dt > 1e-5, ahead = rot(q, [0, 0, 1]); let fresh = !this.p || dt > .25;
    // แรงเฉื่อยจากการออกตัว เลี้ยว และหยุดของทั้งตัว   กระโดดข้ามฉากไม่นับเป็นการเคลื่อนที่
    if (this.p && moving) { const real = sub(p, this.p).map(v => v / dt), v = abs(move) > .05 && len(real) < abs(move) * .5 ? [ahead[0] * move, 0, ahead[2] * move] : real, e = sub(v, this.v), l = len(e) / dt; this.a = l * dt * dt > .35 ? ZERO : lerp(this.a, push(ZERO, [e[0], e[1] * .5, e[2]], -min(1, 28 / (l || 1)) / dt), 1 - exp(-dt * 22)); this.v = v; }
    if (this.q && !fresh && 2 * acos(min(1, abs(this.q[0] * q[0] + this.q[1] * q[1] + this.q[2] * q[2] + this.q[3] * q[3]))) > 1.3) fresh = true; this.p = p; this.q = q; this.t += dt;
    const n = max(1, ceil(dt * 120 - 1e-6)), h = dt / n, iq = qinv(q), gust = 1 + .35 * sin(this.t * 2.1) + .2 * sin(this.t * 5.3 + 1), air = [ahead[0] * -move, 0, ahead[2] * -move].map((v, i) => v + (wind ? wind[i] * gust : 0)), floor = rot(q, [0, this.floor, 0])[1];
    this.C.forEach((C, c) => { if (!C) return; const g = T[c], was = C.g; C.g = g; if (fresh || !C.x || k <= 0) { C.x = g.slice(); C.u = g.map(() => ZERO); if (k > 0) this.clear(C, W, q, iq, floor); } // เฟรมแรกอาจเริ่มกลางท่าวิ่ง ผมต้องไม่จมหลังตั้งแต่ต้น
      else if (!moving) C.x = C.x.map((x, i) => add(x, sub(g[i], was[i])));
      else { const vg = g.map((a, i) => sub(a, was[i]).map(v => v / dt)), hang = [0, 1, 2].map(i => push([0, -G, 0], rot(qmul(q, this.turn(C, i, W)), DOWN), -G));
        // หัวเด้งขึ้นลงตอนวิ่ง ผมเด้งตามไปด้วยเกือบทั้งหมด ไม่งั้นหางม้าสะบัดแรงเกินจริง   แนวราบตามช้ากว่าจริงนิดหน่อย จึงเห็นผมแกว่งตอนเดิน
        const lag = sub(g[0], was[0]).map((v, j) => v / n * (j === 1 ? .65 : -.4)); for (let s = 1; s <= n; s++) { let up = C.x[0] = lerp(was[0], g[0], s / n), from = up; for (let i = 1; i < 4; i++) { const to = lerp(was[i], g[i], s / n), w = C.hz[i - 1], z = .8 * w, x = add(C.x[i], lag), u = C.u[i], y = [0, 0, 0]; for (let j = 0; j < 3; j++) y[j] = x[j] + h * (u[j] + h * (w * w * (to[j] - x[j]) + z * .6 * vg[i][j] + (this.a[j] + hang[i - 1][j] + (air[j] - u[j]) * .9) * k)) / (1 + h * z);
            // ยาวเท่าเดิม และไม่พับเกินขีดจำกัด
            const e = push(up, within(unit(sub(y, up)), unit(sub(to, from)), C.lim[i - 1]), C.L[i - 1]); C.u[i] = sub(e, x).map(v => v / h); C.x[i] = up = e; from = to; } }
        this.clear(C, W, q, iq, floor); }
      // ข้อที่ขยับแล้ว → มุมหมุนของแต่ละท่อนเทียบกับท่อนก่อนหน้า
      const f = clamp(k, 0, 1), at = C.x.map((x, i) => f < 1 ? lerp(g[i], x, f) : x); let above = W.Head.q; for (let i = 0; i < 3; i++) { const base = this.turn(C, i, W), now = qmul(arc(rot(base, sub(C.P[i + 1], C.P[i])), rot(iq, sub(at[i + 1], at[i]))), base); this.R[HAIR[c * 3 + i]] = qmul(qinv(above), now); above = now; } }); return this.R; }
  // ไม่ให้ผมจมเข้าลำตัว คอ กะโหลก หรือพื้น ลึกกว่าตอนยืนนิ่ง
  clear(C, W, q, iq, floor) { const shove = (i, x) => { const t = sub(x, C.x[i]), l = len(t); if (l < 1e-6) return; const m = push(ZERO, t, 1 / l), s = dot(C.u[i], m); if (s < 0) C.u[i] = push(C.u[i], m, -s); C.x[i] = push(C.x[i - 1], unit(sub(x, C.x[i - 1])), C.L[i - 1]); };
    for (let i = 1; i < 4; i++) { if (i > 1) C.x[i] = push(C.x[i - 1], unit(sub(C.x[i], C.x[i - 1])), C.L[i - 1]); for (const [n, f, rest] of [['Chest', this.trunk, C.body[i]], ['Head', this.skull, C.head[i]]]) { const w = W[n], o = this.A[n].p, need = min(rest, this.margin); let p = add(rot(qinv(w.q), sub(rot(iq, C.x[i]), w.p)), o), d = f(p); if (d >= need) continue; for (let r = 0; r < 2 && d < need; r++) { const e = .004, g = unit([f([p[0] + e, p[1], p[2]]) - d, f([p[0], p[1] + e, p[2]]) - d, f([p[0], p[1], p[2] + e]) - d]); p = push(p, g, min(.06, need - d)); d = f(p); } shove(i, rot(q, add(w.p, rot(w.q, sub(p, o))))); } if (C.x[i][1] < floor) shove(i, [C.x[i][0], floor, C.x[i][2]]); } }
  // เริ่มใหม่จากทรงเดิม (เปลี่ยนฉาก)
  reset() { this.p = this.q = null; this.v = this.a = ZERO; this.t = 0; for (const C of this.C || []) if (C) C.x = null; return this; }
  // ท่านิ่ง: จำลองจนผมหยุดแกว่ง
  settle(W, o) { this.reset().step(0, W, o); for (let i = 0; i < 75; i++) this.step(1 / 30, W, o); return { ...this.R }; } }
// ท่านิ่งหนึ่งท่ารวมผม สำหรับงานที่ไม่ผ่าน rig.js (ภาพย่อ แผ่นตัวละคร การตรวจ)   s = ผลของ solve() · parts จาก build()   คืน { A: ท่าผูกผิว, W: ท่าจริง } ใช้กับ carry
export function hairPose(b, H, parts, s) { const D = parts.find(p => p.sway)?.sway, J = hairJoints(b.J, D); return { A: fk(J, BIND), W: fk(J, D ? { ...s.R, ...new Sway(b, H, D).settle(trunk(b.J, s.R, s.hips)) } : s.R, s.hips) }; }
