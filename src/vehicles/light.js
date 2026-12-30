// รถรุ่นเบาสำหรับฉากที่มีรถวิ่งหลายคัน: ตัวถังชิ้นเดียว กระจก และล้อสี่ล้อที่หมุนและเลี้ยวได้ วาดสามครั้งต่อคัน (buildRig วาดราว 60 ครั้ง)
// มีสองความละเอียดในตัว ใกล้กล้องใช้รูปทรงเต็ม ไกลออกไปใช้รูปทรงย่อ  ไม่มีโครงข้างในให้ถอดดู และเปิดประตูไม่ได้
// const car = buildLight(m, q); scene.add(car.root); car.pose({ steer, up, spin, heave, roll, pitch }); car.look(ระยะถึงกล้อง); car.brake(0..1); car.soil(มอมแมม 0..1, ระดับพื้น)   ค่าที่รับเหมือน buildRig
import * as THREE from 'three';
import { carMesh, wheelMesh } from './core.js';
import { chassis } from './chassis.js';
import { ackermann } from './physics.js';
import { solid, kitMesh, kitPaint } from './rig.js';
import { geometry, carMaterial, glassMaterial, paintAttr, putPaint, brakeLight } from './look.js';
// near = ใกล้กว่ากี่เมตรจึงใช้รูปทรงเต็ม (0 = ใช้รูปทรงย่อเสมอ)   meshes = [รูปทรงเต็ม, รูปทรงย่อ] ที่ปั้นไว้แล้วจาก createWorks ไม่ใส่ = ปั้นเดี๋ยวนี้ หน้าจอจะค้างคันละ 0.2 ถึง 2 วินาที   aero = ชุดแต่งสนามทางเรียบ หรือ 'rally' = ชุดแรลลี่กับยางดอกใหญ่   studs = ยางฝังหมุด   wipers: false = ไม่ปั้นที่ปัดน้ำฝนติดตัวถัง ใช้คู่กับ createWipers
export function buildLight(m, q = {}, { near = 22, meshes = [], aero = false, wipers = true, studs = false } = {}) { const C = chassis(m), root = new THREE.Group(), body = new THREE.Group(), lit = brakeLight(), lods = [], { d } = C.S, base = d.za * 2; root.name = m.id; body.name = 'Body'; root.add(body);
  for (const lod of near ? [0, 1] : [1]) { const r = meshes[lod] || carMesh(m.id, lod, { split: true, wipers }), g = new THREE.Group(); const s = solid(r.solid, q, carMaterial(), lit); s.name = 'Shell'; g.add(s); if (r.glass?.T.length) { const x = solid(r.glass, q, glassMaterial(), lit); x.name = 'Glass'; x.castShadow = false; x.renderOrder = 3; g.add(x); }
    const k = geometry(aero === 'rally' && !m.at || studs && !lod ? wheelMesh(m, C.S, lod, true, studs) : r.wheel), a = paintAttr([q, q, q, q]); k.setAttribute('iA', a.A); k.setAttribute('iB', a.B); k.setAttribute('iLit', lit.attr); const w = new THREE.InstancedMesh(k, carMaterial(), 4); w.castShadow = w.receiveShadow = true; w.instanceMatrix.setUsage(THREE.DynamicDrawUsage); w.frustumCulled = false; g.add(w); body.add(g); lods.push({ g, w, at: r.at }); }
  const kit = aero ? kitMesh(C, q, aero, lit) : { drop: 0 }, low = kit.drop; if (kit.mesh) body.add(kit.mesh); // ชุดแต่งสนามทางเรียบ ตัวถังลงเท่านี้ ล้ออยู่ที่เดิม
  const st = { steer: 0, up: [0, 0, 0, 0], spin: [0, 0, 0, 0], heave: 0, roll: 0, pitch: 0 }, M = new THREE.Matrix4(), T = new THREE.Matrix4(); let now = lods.at(-1);
  const wheels = () => { for (let i = 0; i < 4; i++) { const [x, y, z] = now.at[i], s = i % 2 ? -1 : 1; M.makeTranslation(x, y + st.up[i] + low, z); if (i < 2) M.multiply(T.makeRotationY(-ackermann(st.steer, s, base, Math.abs(x)))); M.multiply(T.makeRotationX(st.spin[i])); if (s < 0) M.multiply(T.makeRotationY(Math.PI)); now.w.setMatrixAt(i, M); } now.w.instanceMatrix.needsUpdate = true; };
  const pick = l => { now = l; for (const x of lods) x.g.visible = x === l; wheels(); }; pick(now); body.position.y = -low;
  return { model: m, root, body, settings: C.pf, state: st, brake: lit.set, head: lit.head, soil: lit.soil, C, pose(s) { Object.assign(st, s); body.position.y = st.heave - low; body.rotation.set(st.pitch, 0, st.roll); wheels(); },
    // เปลี่ยนสีทันทีโดยไม่ปั้นใหม่
    paint(p) { q = p; root.traverse(o => { const g = o.geometry; if (!g) return; const A = g.attributes.iA, B = g.attributes.iB; for (let i = 0; i < A.count; i++) putPaint(A.array, B.array, i, o.name === 'Aero' ? kitPaint(p) : p); A.needsUpdate = B.needsUpdate = true; }); },
    // ลวดลายจาก createLivery  null = ถอดลาย
    wear(l) { root.traverse(o => { if (o.name === 'Shell') o.material = l?.body || carMaterial(); else if (o.name === 'Glass') o.material = l?.glass || glassMaterial(); }); },
    look(far) { const l = lods[lods.length > 1 && far > near * (now === lods[0] ? 1.15 : 1) ? 1 : 0]; if (l !== now) pick(l); }, // เผื่อระยะไว้ รถที่อยู่ตรงขอบจึงไม่สลับไปมา
    dispose() { root.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.dispose(); } }); } }; }
// ปั้นรูปทรงรถใน worker หลายคันพร้อมกัน หน้าจอไม่ค้าง: const works = createWorks(code); const [full, low] = await works.both('toyota-gr')   code = import จาก 'worker:@kritnambutt/3d-engine-kit/vehicles/worker.js'
// เครื่องที่เปิด worker ไม่ได้จะปั้นในเธรดหลักแทน   รุ่นที่เคยขอแล้วได้ของเดิมทันที (เก็บไว้ keep รุ่นล่าสุด)
export function createWorks(code, { count = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 2)), keep = 16, wipers = true } = {}) { const jobs = [], hands = [], memo = new Map(); let n = 0;
  if (code && typeof Worker !== 'undefined') try { const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); for (let i = 0; i < count; i++) { const w = new Worker(url); w.onmessage = e => { const j = w.job; w.job = null; e.data.r ? j.done(e.data.r) : here(j); pump(); }; w.onerror = e => { e.preventDefault?.(); const j = w.job; hands.splice(hands.indexOf(w), 1); w.terminate(); if (j) hands.length ? jobs.unshift(j) : here(j); pump(); }; hands.push(w); } } catch { hands.length = 0; }
  const here = j => setTimeout(() => { try { j.done(carMesh(j.id, j.lod, { split: true, wipers })); } catch (e) { j.fail(e); } }), pump = () => { if (!hands.length) while (jobs.length) here(jobs.shift()); for (const w of hands) if (!w.job && jobs.length) { const j = w.job = jobs.shift(); w.postMessage({ id: j.id, lod: j.lod, split: true, wipers, key: j.key }); } };
  const mesh = (id, lod = 0) => { const k = id + lod, old = memo.get(k); if (old) { memo.delete(k); memo.set(k, old); return old; } const p = new Promise((done, fail) => jobs.push({ id, lod, key: ++n, done, fail })); memo.set(k, p); p.catch(() => memo.delete(k)); if (memo.size > keep * 2) memo.delete(memo.keys().next().value); pump(); return p; };
  return { mesh, both: id => Promise.all([mesh(id, 0), mesh(id, 1)]), dispose() { for (const w of hands) w.terminate(); hands.length = jobs.length = 0; memo.clear(); } }; }
