// รถที่ถอดประกอบได้ในฉาก Three.js: เลื่อนค่าเดียวแล้วทุกชิ้นลอยออกหรือเข้าที่
//   import code from 'worker:@kritnambutt/3d-engine-kit/vehicles/assembly-worker.js';
//   const x = createExplode('porsche-917', { q: { c: 0xeef0ef, met: .1 }, code }); scene.add(x.group); await x.ready; x.set(2.5); x.focus('engine');
import * as THREE from 'three';
import { MODELS } from './models.js';
import { STEPS, assembly, packed, place, tallOf, offset, away } from './assembly.js';
import { KINDS } from './kinds.js';
import { geometry, carMaterial, glassMaterial, underMaterial } from './look.js';
import { nameTex } from './names.js';
import { RACE, LAYER, sheet, stickerGeometry } from './stickers.js';
// วัสดุเดิมที่เรืองสีขึ้น ใช้ชี้ชิ้นที่เลือก
const twin = (m, o) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return Object.assign(c, o); };
// onpart(ครึ่งที่มาแล้ว) เรียกสองครั้ง 'under' แล้ว 'skin'   code = โค้ดของ worker ไม่ใส่ = ปั้นบนเธรดหลัก
export function createExplode(id, { q = {}, code = null, onpart, glow = 0xffd25e } = {}) {
  const m = MODELS[id], group = new THREE.Group(), items = [], car = { id, type: m.type, ev: false, lid: '', steps: STEPS.map(s => s.id).filter(s => s !== 'sticker' || m.type === 'race') }, color = new THREE.Color(glow), hot = twin(carMaterial(), { emissive: color, emissiveIntensity: .42 }), hotGlass = twin(glassMaterial(), { emissive: color, emissiveIntensity: .5 }), names = nameTex([{ id }]); let T = 0, picked = null, worker = null, dead = false, ink = null, hotInk = null;
  group.name = `Explode_${id}`; group.userData.kind = 'car';
  const under = new Set(['under', 'power']), dress = it => { const on = picked && it.kind === picked, dark = under.has(it.step) && T > car.steps.indexOf('shell') + 1.45; for (const o of it.node.children) if (o.userData.own) o.material = it.decal ? on ? hotInk : ink.mat : o.userData.glass ? on ? hotGlass : glassMaterial() : on ? hot : dark ? underMaterial() : carMaterial(); it.dark = dark; it.on = on; };
  // ช่วงล่างกับเครื่องทอดเงาตลอด ชิ้นอื่นเริ่มทอดเงาเมื่อลอยมาใกล้ที่ของตัวเอง ไม่อย่างนั้นเงาของชิ้นที่ยังอยู่สูงจะซ้อนกันรกพื้น
  const pose = it => { const p = offset(it, it.k, T, it.at), cast = under.has(it.step) || T > it.k - .2; it.node.position.set(...p); it.node.visible = !away(it, it.k, T); if (it.cast !== cast) { it.cast = cast; for (const o of it.node.children) if (o.userData.own && !o.userData.glass && !it.decal) o.castShadow = cast; } };
  // จุดบนผิวจริงของชิ้นที่ใกล้ตำแหน่งในกรอบ [ข้าง, สูง, หน้า] ที่สุด ใช้ปักเส้นชี้
  const pin = (it, [u, v, w] = [.5, .5, .5]) => { const c = [u, v, w].map((k, i) => it.box[0][i] + (it.box[1][i] - it.box[0][i]) * k), out = [...c]; let best = 1e9; for (const o of it.node.children) { const P = o.geometry.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const d = (P[i] - c[0]) ** 2 + (P[i + 1] - c[1]) ** 2 + (P[i + 2] - c[2]) ** 2; if (d < best) { best = d; out[0] = P[i]; out[1] = P[i + 1]; out[2] = P[i + 2]; } } } return out; };
  let lean = [0, 1, 0]; const tilt = it => { const y = it.stay[1]; it.far = [it.stay[0] + y * lean[0], y * lean[1], it.stay[2] + y * lean[2]]; };
  const add = p => { const node = new THREE.Group(), it = { ...p, stay: p.far, k: car.steps.indexOf(p.step) + 1, node, at: [0, 0, 0] }; tilt(it); node.name = p.id; node.userData.item = it; for (const [k, glass] of [[p.a, false], [p.g, true]]) if (k) { const o = new THREE.Mesh(geometry(k), glass ? glassMaterial() : carMaterial()); o.userData = { own: true, glass }; o.castShadow = !glass; o.receiveShadow = true; if (glass) o.renderOrder = 3; node.add(o); } if (p.decal) { const o = new THREE.Mesh(stickerGeometry(p.decal, ink.cells[p.art]), ink.mat); o.userData.own = true; o.receiveShadow = true; o.renderOrder = LAYER + p.layer; node.add(o); } delete it.a; delete it.g; group.add(node); items.push(it); pose(it); return it; };
  // ตัวหนังสือบนป้ายและบนตัวรถ (names.js) เกาะไปกับป้ายหรือชื่อรุ่นของฝั่งเดียวกัน
  const text = plates => { for (const k in plates || {}) { const g = names.quads({ q: { id }, m }, { [k]: plates[k] }); if (!g.attributes.position.count) continue; const o = new THREE.Mesh(g, names.mat), kind = k.startsWith('brand') ? 'badge' : 'plate', where = /front|F$/.test(k) ? 'Front' : 'Rear'; g.computeBoundingBox(); const box = [g.boundingBox.min.toArray(), g.boundingBox.max.toArray()]; (items.find(i => i.id === kind + where) || add({ id: kind + where, kind, where, step: 'fit', order: KINDS[kind].order, tris: 2, box, ...place(kind, where, box, tallOf(m)) })).node.add(o); } };
  const take = (half, r) => { if (dead) return; car.ev ||= r.ev; if (half === 'skin') car.lid = r.lid; const L = r.parts.filter(p => p.decal); if (L.length) { ink = sheet(L, RACE); hotInk = twin(ink.mat, { emissive: color, emissiveIntensity: .4 }); } r.parts.forEach(add); if (half === 'skin') text(r.plates); onpart?.(half); };
  const slow = async () => { for (const half of ['under', 'skin']) { await new Promise(f => setTimeout(f, 30)); if (dead) return; take(half, packed(assembly(m, { under: half === 'under', skin: half === 'skin' }), q)); } };
  const ready = !code || typeof Worker === 'undefined' ? slow() : new Promise((ok, no) => { const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), quit = () => { worker?.terminate(); worker = null; URL.revokeObjectURL(url); }; try { worker = new Worker(url); } catch { quit(); slow().then(ok, no); return; } let got = 0;
    worker.onmessage = e => { if (e.data.err) { quit(); no(Error(e.data.err)); return; } take(e.data.half, e.data.r); if (++got === 2) { quit(); ok(); } }; worker.onerror = e => { e.preventDefault?.(); quit(); got ? no(Error(e.message)) : slow().then(ok, no); }; worker.postMessage({ key: id, id, q }); });
  return { group, items, car, ready, pin, get end() { return car.steps.length + 1; }, get T() { return T; },
    set(t) { T = t; for (const it of items) { pose(it); if (it.dark !== (under.has(it.step) && T > car.steps.indexOf('shell') + 1.45)) dress(it); } },
    // แกนที่ชิ้นลอยแยกออกในภาพแยกทั้งคัน [x, y, z] ต่อความสูงหนึ่งเมตร   จอแคบตั้งตรง [0, 1, 0] จอกว้างเอนไปด้านข้าง
    lean(...v) { lean = v; for (const it of items) { tilt(it); pose(it); } },
    focus(kind) { picked = kind; for (const it of items) if (it.on !== (kind === it.kind)) dress(it); },
    glow(c) { color.set(c); hot.emissive.copy(color); hotGlass.emissive.copy(color); },
    // กรอบของทุกชิ้นที่เห็นในจังหวะ t [ต่ำสุด, สูงสุด, ชิ้น]
    boxes(t) { return items.filter(it => !away(it, it.k, t)).map(it => { const o = offset(it, it.k, t); return [it.box[0].map((v, i) => v + o[i]), it.box[1].map((v, i) => v + o[i]), it]; }); },
    dispose() { dead = true; worker?.terminate(); group.traverse(o => o.geometry?.dispose()); hot.dispose(); hotGlass.dispose(); names.dispose(); ink?.dispose(); hotInk?.dispose(); group.removeFromParent(); } }; }
