// ส่งออกรถทั้งคันเป็น GLB ที่ยังแยกชิ้นตามโครง: แต่ละโหนดคือกระดูกหนึ่งชิ้น (WheelFL, KnuckleFL, DamperRL, doorFL ...) จุดหมุนอยู่ที่จุดหมุนจริง
// วัสดุแยกตามชื่อ (paint, glass, rubber ...) เปลี่ยนสีหรือผิวใน Blender ได้  ค่าฟิสิกส์อยู่ใน extras ของโหนดบนสุด  มีท่าเคลื่อนไหวให้ 3 ชุด
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { MAT, GLASS, sq, pack } from './pack.js';
import { geometry } from './look.js';
import { BIKES, bikeId } from './bikes.js';
import { assembleBike, explodeBike } from './bike-assembly.js';
const FLAG = k => k === 'paint' ? 127 : k === 'paint2' ? 255 : 0, KEY = {}; for (const [k, m] of Object.entries(MAT)) KEY[[...sq(m[0]), FLAG(k), ...[m[1] * 255, m[2] * 255, Math.min(255, m[3] * 60), m[4] * 255].map(v => v | 0)]] ||= k;
const mats = q => { const M = {}; return k => M[k] ||= (() => { const [c, r, met, em, cc] = MAT[k], p = k === 'paint', p2 = k === 'paint2', g = GLASS.has(k), m = new THREE.MeshPhysicalMaterial({ name: k, color: p ? q.c ?? 0xf2f2ef : p2 ? q.c2 ?? 0x0a0a0c : c, roughness: r, metalness: p ? q.met ?? .35 : p2 ? q.met2 ?? .3 : met, clearcoat: cc, clearcoatRoughness: .085 }); if (em) { m.emissive.set(c); m.emissiveIntensity = Math.min(1, em); } if (g) { m.transparent = true; m.opacity = k === 'lens' ? .25 : k === 'glassF' ? .3 : k === 'glassP' ? .85 : .55; m.depthWrite = false; } return m; })(); };
// รูปทรงของเรามีสีติดจุด → แยกเป็นกลุ่มตามวัสดุ
function split(geo, mat) { const { position: P, normal: N, aC: C, aM: M } = geo.attributes, T = geo.index.array, by = new Map(), key = i => KEY[[C.array[i * 4], C.array[i * 4 + 1], C.array[i * 4 + 2], C.array[i * 4 + 3], M.array[i * 4], M.array[i * 4 + 1], M.array[i * 4 + 2], M.array[i * 4 + 3]]] || 'trim'; for (let i = 0; i < T.length; i += 3) { const k = key(T[i]); let L = by.get(k); if (!L) by.set(k, L = []); L.push(T[i], T[i + 1], T[i + 2]); } const g = new THREE.BufferGeometry(), nn = new Float32Array(N.count * 3); for (let i = 0; i < N.count; i++) { let x = N.array[i * 4], y = N.array[i * 4 + 1], z = N.array[i * 4 + 2]; const l = Math.hypot(x, y, z) || 1; nn[i * 3] = x / l; nn[i * 3 + 1] = y / l || (l === 1 ? 1 : 0); nn[i * 3 + 2] = z / l; } g.setAttribute('position', new THREE.BufferAttribute(P.array, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const idx = [], out = []; let o = 0; for (const [k, L] of by) { for (const v of L) idx.push(v); g.addGroup(o, L.length, out.length); o += L.length; out.push(mat(k)); } g.setIndex(idx); return [g, out]; }
const POSE = { steer: 0, up: [0, 0, 0, 0], spin: [0, 0, 0, 0], doors: {}, roll: 0, pitch: 0, heave: 0 };
export async function carGLB(rig, q = {}) { const m = rig.model, shut = Object.fromEntries(Object.keys(rig.panels).map(n => [n, 0])), keep = { ...rig.state, doors: { ...shut, ...rig.state.doors } }; rig.pose({ ...POSE, doors: shut }); const mat = mats(q), pair = [];
  const copy = o => { let x; if (o.isInstancedMesh) { const [g, L] = split(o.geometry, mat); x = new THREE.Mesh(g, L.length === 1 ? L[0] : L); if (L.length === 1) g.clearGroups(); } else x = new THREE.Group(); x.name = o.name; x.position.copy(o.position); x.quaternion.copy(o.quaternion); x.scale.copy(o.scale); if (o.userData.layer) x.userData.layer = o.userData.layer; const p = rig.panels[o.name]; if (p && p.g === o && p.h) x.userData.hinge = p.h.slide ? { slide: p.h.slide } : p.h.a ? { axis: p.h.a, openDegrees: +(p.h.s * p.h.max * 180 / Math.PI).toFixed(1) } : undefined; pair.push([o, x]); for (const c of o.children) if (!c.isMesh || c.isInstancedMesh) x.add(copy(c)); return x; };
  const root = copy(rig.root), { vehicle, motors, engine, gearbox, drv, from } = rig.settings; root.name = m.id; root.userData = { vehicle: { brand: m.brand, name: m.name, length: m.L, width: m.W, height: m.H, wheelbase: m.WB, dimensionsFrom: m.b === 'e' ? 'estimate' : 'published', drive: drv }, physics: JSON.parse(JSON.stringify({ vehicle, motors, engine, gearbox, from })), axes: 'metres, +Y up, +Z forward, +X left; origin on the ground midway between the axles', note: 'Shape is a hand-coded approximation, not manufacturer CAD. Physics values are estimates unless physics.from marks them s (published). Rig layout follows Vehicle Fundamentals (vehicle-fundamentals.prototypeeverything.com).' };
  // ท่าเคลื่อนไหว: เก็บจากโครงจริงทุกเฟรม โหนดไหนไม่ขยับไม่เก็บ
  const clip = (name, dur, n, f) => { const rec = pair.map(() => ({ p: [], q: [], s: [] })), t = []; for (let i = 0; i <= n; i++) { t.push(dur * i / n); rig.pose({ ...POSE, doors: shut, ...f(i / n) }); pair.forEach(([o], j) => { rec[j].p.push(...o.position.toArray()); rec[j].q.push(...o.quaternion.toArray()); rec[j].s.push(...o.scale.toArray()); }); } const moved = (a, w) => a.some((v, i) => i >= w && Math.abs(v - a[i % w]) > 1e-5), T = []; pair.forEach(([, x], j) => { const r = rec[j]; if (moved(r.p, 3)) T.push(new THREE.VectorKeyframeTrack(x.uuid + '.position', t, r.p)); if (moved(r.q, 4)) T.push(new THREE.QuaternionKeyframeTrack(x.uuid + '.quaternion', t, r.q)); if (moved(r.s, 3)) T.push(new THREE.VectorKeyframeTrack(x.uuid + '.scale', t, r.s)); }); return new THREE.AnimationClip(name, dur, T); };
  const all = v => Object.fromEntries(Object.keys(rig.panels).filter(n => rig.panels[n].h?.o || rig.panels[n].h?.slide).map(n => [n, v])), S = Math.sin, W = Math.PI * 2; const clips = [clip('OpenDoors', 1.4, 14, t => ({ doors: { ...shut, ...all(t * t * (3 - 2 * t)) } })), clip('Steer', 3, 24, t => ({ steer: S(t * W) * .5 })), clip('Suspension', 2, 32, t => ({ up: [0, .5, .25, .75].map(p => S((t * 2 + p) * W) * .05) })), clip('Drive', 1, 8, t => ({ spin: [1, 1, 1, 1].map(() => t * W) }))].filter(c => c.tracks.length);
  rig.pose(keep); const res = await new GLTFExporter().parseAsync(root, { binary: true, animations: clips }); root.traverse(o => o.isMesh && o.geometry.dispose()); return res; }
// Export native named meshes, keeping each material and axle pivot editable.
export async function bikeGLB(type, q = {}) {
  const mat=mats({ ...BIKES[bikeId(type)].paint, ...q });
  const root=assembleBike(type, bag=>{
    const packed=geometry(pack(bag)), [g,L]=split(packed,mat);
    packed.dispose();
    if(L.length===1)g.clearGroups();
    return new THREE.Mesh(g,L.length===1?L[0]:L);
  });
  const tracks=[];
  explodeBike(root,1);
  for(const group of root.children)for(const x of group.children){
    const rest=x.userData.rest;
    if(x.position.distanceToSquared(new THREE.Vector3(...rest))>0)
      tracks.push(new THREE.VectorKeyframeTrack(x.uuid+'.position',[0,1.5,2.5,4],[...rest,...x.position,...x.position,...rest]));
  }
  explodeBike(root,0);
  const animations=[new THREE.AnimationClip('Explode',4,tracks)];
  try {
    return await new GLTFExporter().parseAsync(root,{binary:true,animations});
  } finally {
    const materials=new Set();
    root.traverse(o=>{ if(o.isMesh){ o.geometry.dispose(); for(const m of [].concat(o.material))materials.add(m); } });
    for(const m of materials)m.dispose();
  }
}
