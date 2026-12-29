// รถจอดโชว์ทั้งฮอลล์: คันใกล้ละเอียด คันไกลเบา ปั้นใน worker ทีละคันจากใกล้ไปไกล
// cars = [{ id รุ่น, u, v, z, a ทิศหน้ารถ (0 = ตะวันออก ทวนเข็ม), c, met, c2, spin รอบต่อนาที }] ในแกนของอาคาร
import * as THREE from 'three';
import { carMesh, bareMesh, MODELS } from './core.js';
import { paintBake } from './pack.js';
import { geometry, carMaterial, glassMaterial } from './look.js';
import { nameTex } from './names.js';
let code = null; export const useWorker = c => { code = c; };
// ---------- คิวปั้น ----------
class Shop { constructor() { this.q = []; this.w = []; this.wait = new Map(); this.n = 0; this.slow = false; const N = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 2)); if (code && typeof Worker !== 'undefined') try { const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); for (let i = 0; i < N; i++) { const w = new Worker(url); w.busy = false; w.onmessage = e => { w.busy = false; w.ok = true; const f = this.wait.get(e.data.key); this.wait.delete(e.data.key); f?.(e.data.r); this.pump(); }; w.onerror = e => { e.preventDefault?.(); const k = w.job; this.w = this.w.filter(x => x !== w); w.terminate(); if (k) { this.q.unshift(k); } this.pump(); }; this.w.push(w); } this.url = url; } catch { this.w = []; } }
  // จองงาน: เรียงตามความสำคัญทุกครั้งที่มีคนว่าง
  ask(id, lod, bare, pri, done) { const key = ++this.n, j = { key, id, lod, bare, pri, done }; this.q.push(j); return j; }
  pump() { if (!this.w.length) return; for (const w of this.w) { if (w.busy || !this.q.length) continue; const j = this.next(); if (!j) return; w.busy = true; w.job = j; this.wait.set(j.key, j.done); w.postMessage({ id: j.id, lod: j.lod, bare: j.bare, key: j.key }); } }
  next() { let b = -1, p = Infinity; this.q.forEach((j, i) => { const k = j.pri(); if (k < p) { p = k; b = i; } }); return b < 0 ? null : this.q.splice(b, 1)[0]; }
  // เครื่องที่เปิด worker ไม่ได้: ปั้นในเธรดหลักทีละคันไม่เกิน 12 มิลลิวินาทีต่อเฟรม
  idle(ms = 12) { if (this.w.length || !this.q.length) return; const t = performance.now(); while (this.q.length && performance.now() - t < ms) { const j = this.next(); j.done((j.bare ? bareMesh : carMesh)(j.id, j.lod)); } }
  get left() { return this.q.length + this.wait.size; }
  dispose() { this.w.forEach(w => w.terminate()); this.w = []; this.q = []; this.wait.clear(); if (this.url) URL.revokeObjectURL(this.url); } }

export class Fleet { constructor(cars, { near = 3, mid = 22, names = true, stands = [] } = {}) { this.cap = [near, mid]; this.group = new THREE.Group(); this.group.name = 'fleet'; this.group.userData.kind = 'car'; this.shop = new Shop(); this.eye = new THREE.Vector3(); this.t = 0; this.ready = []; this.names = names ? nameTex(cars) : null;
    this.cars = cars.filter(q => MODELS[q.id]).map((q, i) => { const m = MODELS[q.id], g = new THREE.Group(); g.position.set(q.u, q.z, -q.v); g.rotation.y = q.a + Math.PI / 2; g.name = q.id; this.group.add(g); return { i, q, m, g, lod: -1, want: 2, geo: [null, null, null], ask: [0, 0, 0], d: 1e3, used: 0, off: false }; }); if (this.names && stands.length) { const o = new THREE.Mesh(this.names.boards(stands), this.names.mat); o.name = 'stands'; o.frustumCulled = false; this.group.add(o); this.stands = o; } this.shop.pump(); }
  // รุ่นเดียวกันจอดหลายคัน: ปั้นครั้งเดียวแล้วแจกทุกคัน ต่างกันแค่สี (รุ่นละเอียดสุดไม่เก็บ เพราะใหญ่)
  request(c, lod) { if (c.ask[lod]) return; c.ask[lod] = 1; const key = c.q.id + (c.q.bare ? '+' : '') + lod, M = this.memo ||= new Map(), e = M.get(key); if (e?.r) { this.ready.push([c, lod, e.r]); return; } if (e) { e.wait.push(c); return; } const n = { r: null, wait: [c] }; M.set(key, n); const base = lod === 2 ? 60 : lod === 1 ? 20 : 0;
    this.shop.ask(c.q.id, lod, !!c.q.bare, () => Math.min(...n.wait.map(x => x.d + (x.want === lod ? 500 : 0))) + base, r => { if (this.dead) return; if (lod && r) n.r = r; else M.delete(key); for (const x of n.wait) if (r) this.ready.push([x, lod, r]); else x.ask[lod] = 0; n.wait = []; }); }
  // รับรถที่ปั้นเสร็จเข้าฉากไม่เกิน ms ต่อเฟรม
  receive(ms = 5) { const t = performance.now(); while (this.ready.length && performance.now() - t < ms) { const [c, l, r] = this.ready.shift(); c.ask[l] = 0; this.take(c, l, r); } }
  take(c, lod, r) { if (this.dead) return; const old = c.geo[lod], k = paintBake(r.solid, c.q), s = geometry(k); s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, c.m.H / 2, 0), c.m.L * .56); const o = { s, glass: null, text: null, box: r.box, plates: r.plates || old?.plates }; if (r.glass?.T.length) { o.glass = geometry(paintBake(r.glass, c.q)); o.glass.boundingSphere = s.boundingSphere; } if (r.plates && this.names) o.text = this.names.quads(c, r.plates); c.geo[lod] = o; if (c.lod === lod) c.lod = -1; if (old) this.free(old); this.swap(c); }
  free(o) { o.s.dispose(); o.glass?.dispose(); o.text?.dispose(); }
  swap(c) { let l = c.want; while (l < 2 && !c.geo[l]) l++; if (!c.geo[l]) { l = c.want; while (l > 0 && !c.geo[l]) l--; if (!c.geo[l]) return; } if (l === c.lod) return; c.lod = l; const o = c.geo[l]; if (!c.mesh) { c.mesh = new THREE.Mesh(o.s, carMaterial()); c.mesh.name = 'car'; c.mesh.receiveShadow = false; c.g.add(c.mesh); } c.mesh.geometry = o.s; if (o.glass) { if (!c.glass) { c.glass = new THREE.Mesh(o.glass, glassMaterial()); c.glass.renderOrder = 3; c.g.add(c.glass); } c.glass.geometry = o.glass; } if (c.glass) c.glass.visible = !!o.glass; if (o.text) { if (!c.text) { c.text = new THREE.Mesh(o.text, this.names.mat); c.text.renderOrder = 1; c.g.add(c.text); } c.text.geometry = o.text; } if (c.text) c.text.visible = !!o.text; }
  paint(c, p) { Object.assign(c.q, p); for (const l of [0, 1, 2]) if (c.geo[l]) { c.ask[l] = 0; this.request(c, l); } this.shop.pump(); }
  // eye = ตำแหน่งผู้ชมในแกนของกลุ่ม  เรียกทุกเฟรม แต่จัดลำดับใหม่ทุก 0.25 วินาที
  update(eye, dt) { this.eye.copy(eye); for (const c of this.cars) if (c.q.spin) c.g.rotation.y += c.q.spin * dt * .10472; this.t -= dt; this.receive(); if (this.t > 0) { this.shop.idle(); return; } this.t = .25; this.tick = (this.tick || 0) + 1;
    for (const c of this.cars) c.d = Math.hypot(c.g.position.x - eye.x, c.g.position.z - eye.z, (c.g.position.y - eye.y) * .7) - c.m.L * .3; const S = [...this.cars].sort((a, b) => a.d - b.d); let n0 = 0, n1 = 0;
    for (const c of S) { const k0 = c.want === 0 ? 1.25 : 1, k1 = c.want <= 1 ? 1.15 : 1; if (n0 < this.cap[0] && c.d < 9 * k0) { c.want = 0; n0++; } else if (n1 < this.cap[1] && c.d < 42 * k1) { c.want = 1; n1++; } else c.want = 2; if (c.want < 2) c.used = this.tick; if (!c.geo[c.want] && !(c.want < 2 && !c.geo[2] && c.d > 25)) this.request(c, c.want); if (!c.geo[2]) this.request(c, 2); this.swap(c); }
    // คืนหน่วยความจำของรุ่นละเอียดที่ไม่ได้ใช้นานแล้ว
    for (const l of [0, 1]) { const L = this.cars.filter(c => c.geo[l] && c.want > l && c.geo[2]).sort((a, b) => a.used - b.used), keep = l ? this.cap[1] : 3; while (L.length > keep) { const c = L.shift(); this.free(c.geo[l]); c.geo[l] = null; if (c.lod === l) { c.lod = -1; this.swap(c); } } } this.shop.pump(); this.shop.idle(); }
  get left() { return this.cars.filter(c => !c.geo[2]).length; }
  // แตะรถ: รังสีในแกนของกลุ่ม คืนคันที่ใกล้ที่สุด
  pick(ray, max = 40) { const I = new THREE.Matrix4(), r = new THREE.Ray(), b = new THREE.Box3(), h = new THREE.Vector3(); let best = null, D = max; for (const c of this.cars) { if (c.off && !c.live) continue; c.g.updateMatrix(); I.copy(c.g.matrix).invert(); r.copy(ray).applyMatrix4(I); b.min.set(-c.m.W / 2, 0, -c.m.L / 2 - .1); b.max.set(c.m.W / 2, c.m.H, c.m.L / 2 + .1); if (r.intersectBox(b, h)) { const d = h.distanceTo(r.origin); if (d < D) { D = d; best = c; } } } return best; }
  hide(c, v) { c.off = v; for (const m of [c.mesh, c.glass, c.text]) if (m) m.userData.off = v; c.g.visible = !v; }
  dispose() { this.dead = true; this.shop.dispose(); for (const c of this.cars) for (const o of c.geo) if (o) this.free(o); this.stands?.geometry.dispose(); this.names?.dispose(); this.group.removeFromParent(); } }
