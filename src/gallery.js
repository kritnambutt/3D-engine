import { zipSync } from 'three/addons/libs/fflate.module.js'; // หน้าเว็บ claude.ai บันทึกได้เฉพาะ .zip จึงห่อ .glb ไว้ข้างใน
// หน้ารวมคลังแอสเซต: ดูทีละชิ้น เปิดปิดชั้นโครงสร้าง/ผิว/ของตกแต่ง และบันทึกเป็น GLB
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PHOTOS } from './look/photos.js';
import { images, ready, LIGHT } from './look/surface.js';
import { createSky, skyEnv } from './look/sky.js';
import { createSun, SUN } from './look/light.js';
import { TREES, tree } from './assets/trees.js';
import { STYLES, building, sample, buildingHeight } from './assets/buildings.js';
import { PROPS, prop } from './assets/props.js';
import { SKINS, skin } from './assets/skins.js';
import { HOME, home } from './assets/home.js'; import { RADIOS, radio } from './assets/radios.js'; import { TOYS, toy } from './assets/toys.js'; import { NATURE, nature } from './assets/nature.js';
import { toGLB } from './assets/export.js';
import { MODELS, TYPE_TH, DRV_TH } from './vehicles/models.js';
import { carMesh } from './vehicles/core.js';
import { solid } from './vehicles/rig.js';
import { pack, glassMaterial, putPaint, geometry } from './vehicles/look.js';
import { createLive, COLORS, carPaint, LAYERS as CAR } from './vehicles/live.js';
import { BIKES } from './vehicles/bikes.js';
import { assembleBike, explodeBike } from './vehicles/bike-assembly.js';
import { carGLB, bikeGLB } from './vehicles/glb.js';
import { PEOPLE, BLANK } from './characters/people.js';
import { createCharacter, boneView, LAYERS as BODY } from './characters/rig.js';
import { characterGLB } from './characters/glb.js';
import { PARTS, GROUPS, options, thumbId } from './characters/parts.js'; import { studio, thumb } from './characters/studio.js'; import { grips } from './characters/handles.js';
import { Maker, useWorker } from './characters/maker.js'; import personWorker from 'worker:./characters/worker.js';
import { openClip } from './characters/kimodo.js';
import dance from './characters/clips/dance.json'; import leap from './characters/clips/leap.json'; import pickup from './characters/clips/pickup.json'; import stroll from './characters/clips/stroll.json'; import pointing from './characters/clips/pointing.json'; import sneak from './characters/clips/sneak.json';
images(PHOTOS); const $ = s => document.querySelector(s), LAYERS = { structure: 'โครงสร้าง', skin: 'ผิว', dressing: 'ของตกแต่ง' };
const swatch = s => { const g = new THREE.Group(); g.name = s.id; const m = skin(s.id), a = new THREE.Mesh(new THREE.BoxGeometry(6, .3, 6), m), b = new THREE.Mesh(new THREE.BoxGeometry(6, 3, .3), m), c = new THREE.Mesh(new THREE.SphereGeometry(.9, 48, 32), m); a.position.y = .15; b.position.set(0, 1.8, -2.85); c.position.set(.3, 1.2, .4); for (const x of [a, b, c]) { x.castShadow = x.receiveShadow = true; g.add(x); } return g; };
const centered = (id, o) => { const p = sample[id], w = p[2][0] / 2, d = p[2][1] / 2; return building(id, p.map(q => [q[0] - w, q[1] - d]), o); };
// รถ: หน้ารวมใช้รูปทรงเบา เปิดดูทีละคันใช้รถที่ประกอบจากโครงข้างในทั้งคัน
const m2 = v => v.toFixed(2);
const mini = (m, q) => { const g = new THREE.Group(), r = carMesh(m.id, 1); g.add(solid(r.solid, q)); if (r.glass?.T.length) { const x = solid(r.glass, q, glassMaterial()); x.castShadow = false; x.renderOrder = 3; g.add(x); } return g; };
const cars = Object.values(MODELS).map(m => ({ id: m.id, name: m.name, cat: m.brand, q: carPaint(m), sub: `${TYPE_TH[m.type]} ${DRV_TH[m.drv] || ''} ยาว ${m2(m.L)} กว้าง ${m2(m.W)} สูง ${m2(m.H)} ฐานล้อ ${m2(m.WB)} ม. (${m.b === 'e' ? 'ขนาดประมาณ' : 'ขนาดจากข้อมูลที่เผยแพร่'}) รูปทรงปั้นให้ใกล้เคียง ไม่ใช่แบบจากโรงงาน`, mini() { return mini(m, this.q); }, make() { const f = { group: new THREE.Group(), names: null, hide() {}, paint() {} }, c = { m, q: { id: m.id, ...this.q }, g: new THREE.Object3D() }; f.group.userData.live = createLive(f, c); return f.group; } }));
const bikes = Object.values(BIKES).map(t => ({
  id:'bike-'+t.id, bike:t.id, name:t.name, q:{...t.paint},
  sub:[t.edition, t.engine.layout+' '+t.engine.cc+' cc', t.engine.powerKW ? t.engine.powerKW+' kW · '+t.engine.torqueNm+' Nm' : 'ทดสอบที่ล้อหลัง '+t.rearWheelTest.powerHP+' hp',
    'ฐานล้อ '+t.wheelbaseMm+' มม. เบาะ '+t.seatMm+' มม.', 'หน้า '+t.tyres[0]+' หลัง '+t.tyres[1]].filter(Boolean).join(' · '),
  make() { return assembleBike(t.id,(bag,name)=>solid(pack(bag),this.q,name==='Screen'?glassMaterial():undefined)); },
}));
// ตัวละคร: โครงกระดูกเดียวกันทุกตัว ปั้นใน worker หน้าจอจึงไม่ค้าง  คนหนึ่งสำหรับรูปย่อ อีกคนสำหรับตัวที่เปิดอยู่
useWorker(personWorker); const makers = {}, maker = k => makers[k] ||= new Maker(), person = (who, k, lod) => { const c = createCharacter(who, { lod, make: maker(k).make }); c.root.userData.person = c; return c.root; };
const CLIPS = [stroll, pointing, sneak, dance, leap, pickup].map(openClip), people = Object.entries(PEOPLE).map(([id, s]) => ({ id: 'person-' + id, person: id, name: s.name, sub: s.role || 'เปลี่ยนได้ทุกชิ้น', mini: () => person(id, 'mini', 1), make: () => person(id, 'live', 0) }));
// draft = ตัวที่กำลังประกอบ อยู่ต่อแม้กลับไปเลือกชิ้นอื่นจากหน้ารวม
let draft = null; const mine = { id: 'person-mine', person: 'mine', name: BLANK.name, sub: 'เลือกชิ้นส่วนจากแผงนี้ได้เลย', make: () => person(draft || BLANK, 'live', 0) };
const parts = PARTS.flatMap(p => options(p).map(o => ({ id: `part-${thumbId(p, o.id)}`, name: o.name, cat: p.name, group: p.group, part: [p.key, o.id], sprite: thumbId(p, o.id), make: mine.make })));
const CATS = [ { name: 'รถยนต์', items: cars }, { name: 'มอเตอร์ไซค์', items: bikes }, { name: 'ตัวละคร', items: people, build: 1 }, { name: 'ชิ้นส่วนตัวละคร', items: parts, build: 1 },
  { name: 'ต้นไม้', items: TREES.map((t, i) => ({ id: t.id, name: t.name, sub: `สูง ${t.h} ม. พุ่มกว้าง ${(t.r * 2).toFixed(1)} ม.`, make: () => tree(t.id) })) },
  { name: 'ตึก', items: STYLES.map((s, i) => ({ id: s.id, name: s.name, sub: `ตัวอย่าง ${s.floors} ชั้น สูง ${buildingHeight(s.id, s.floors).toFixed(0)} ม. ปรับผังและจำนวนชั้นได้`, make: () => centered(s.id, { seed: i + 3 }) })) },
  { name: 'โครงสร้างและของในอาคาร', items: PROPS.filter(p => ['โครงสร้าง', 'ของในอาคาร'].includes(p.cat)) }, { name: 'รถและของริมทาง', items: PROPS.filter(p => !['โครงสร้าง', 'ของในอาคาร'].includes(p.cat)) },
  { name: 'ห้องและวิทยุยุคเก่า', items: [...HOME.map(h => ({ id: h.id, name: h.name, cat: 'ของในห้อง', top: h.id === 'rug-braid' ? 1.1 : 0, sub: h.sub, make: () => home(h.id) })), ...RADIOS.map(r => ({ id: r.id, name: r.name, cat: 'วิทยุ', sub: r.era, make: () => radio(r.id) })), ...TOYS.map(t => ({ id: t.id, name: t.name, cat: 'ตุ๊กตา', sub: t.sub, make: () => toy(t.id) }))] },
  { name: 'หิน ใบไม้ หญ้า', items: NATURE.map(n => ({ id: n.id, name: n.name, cat: { rock: 'หิน', leaf: 'ใบไม้และกิ่ง', grass: 'หญ้าและพืชคลุมดิน' }[n.kind], top: /^leaf-/.test(n.id) ? 2.4 : 0, sub: n.sub, make: () => nature(n.id) })) },
  { name: 'ผิววัสดุ', items: SKINS.map(s => ({ ...s, sub: `ลายหนึ่งรอบกว้าง ${s.o.tile} ม.`, make: () => swatch(s) })) } ];
for (const c of CATS) for (const it of c.items) if (it.make.toString().includes('Clay') || PROPS.includes(it)) { const id = it.id, tint = it.tint; it.show = () => { const g = new THREE.Group(); g.name = id; g.add(prop(id, tint?.[0])); return g; }; } else it.show = () => it.make();

const canvas = document.createElement('canvas'); $('#view').prepend(canvas); const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .05, 2000), sky = createSky(), dir = new THREE.Vector3(.38, .62, .68).normalize(); sky.u.uSun.value.copy(dir); scene.environment = skyEnv(renderer, sky); scene.background = new THREE.Color(0xc3cfd6); scene.fog = new THREE.Fog(0xc3cfd6, 1, 2);
const sun = createSun(scene, new THREE.Vector3(), 60, 2048); for (const l of [sun.far, sun.near]) { l.color.set(0xffeccc); l.intensity = SUN.E; } LIGHT.uSkyUp.value.setRGB(1.1, 1.2, 1.35);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), skin('concrete', { color: 0xc6c5bf, macro: .1, vary: .3, stain: 0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const man = new THREE.Mesh(new THREE.CapsuleGeometry(.2, 1.3, 6, 12), new THREE.MeshStandardMaterial({ color: 0xcf3f29, roughness: .8 })); man.castShadow = true; man.position.y = .85; man.name = 'คนสูง 1.7 ม. สำหรับเทียบขนาด'; scene.add(man);
let cur = null; const box = new THREE.Box3(), c = new THREE.Vector3(), z = new THREE.Vector3();
let R = 1; const haze = () => { const d = camera.position.distanceTo(c); scene.fog.near = d + R * 1.5; scene.fog.far = d + R * 7; };
function put(it, small) { if (cur) { scene.remove(cur); if (cur.userData.live) cur.userData.live.dispose(); else if (cur.userData.person) cur.userData.person.dispose(); else if (cur.userData.own) cur.traverse(o => { if(o.isMesh){ o.geometry.dispose(); if(o.isInstancedMesh)o.dispose(); } }); } cur = small && it.mini ? it.mini() : it.show(); cur.userData.own = !!it.q; scene.add(cur); const who = cur.userData.person; if (who) { const h = who.frame.H.top + .03; box.set(z.set(-h * .3, 0, -h * .16), c.set(h * .3, h, h * .16)); } else box.setFromObject(cur); box.getCenter(c); box.getSize(z); const r = Math.max(.6, z.length() / 2); floor.scale.setScalar(r * 9); floor.position.y = -.005; R = r; man.visible = r > 1.2 && !it.surface && !it.bike; man.position.x = box.max.x + r * .16; man.position.z = box.max.z - r * .1; if (it.q) man.position.set(box.max.x + .55, .85, box.min.z + .5);
  for (const [l, h] of [[sun.far, r * 2.4], [sun.near, r * 1.25]]) { Object.assign(l.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 1, far: 1200 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.normalBias = r * .003; l.target.position.copy(c); l.position.copy(dir).multiplyScalar(500).add(c); l.target.updateMatrixWorld(); l.updateMatrixWorld(); l.shadow.needsUpdate = true; }
  const view = (it.bike ? new THREE.Vector3(-1,.26,.76) : who ? new THREE.Vector3(.3, .1, 1) : new THREE.Vector3(.62, it.top || (it.surface ? .55 : .34), 1)).normalize(), k = Math.tan(camera.fov / 2 * Math.PI / 180), wide = Math.hypot(z.x, z.z), d = Math.max((z.y + wide * .28) / 2 / k, wide * .5 / k / camera.aspect) * (open ? 1.32 : 1.12) + wide * .3; camera.position.copy(c).addScaledVector(view, d); camera.near = d / 100; camera.far = d * 30; camera.updateProjectionMatrix(); camera.lookAt(c); return r; }
// ภาพย่อ: วาดทีละชิ้นเมื่อเลื่อนมาถึง
const jobs = []; let busy = false, open = false; async function pump() { if (busy) return; busy = true; await ready(); while (jobs.length && !open) { const { it, img } = jobs.shift(); if (!it.thumb) { renderer.setPixelRatio(1); renderer.setSize(420, 350, false); camera.aspect = 1.2; put(it, true); await ready(); const who = cur.userData.person; if (who) { await who.ready; who.step(0); } if (open) { jobs.unshift({ it, img }); break; } man.visible = false; (haze(), renderer.render(scene, camera)); it.thumb = canvas.toDataURL('image/jpeg', .85); } img.src = it.thumb; await new Promise(r => setTimeout(r)); } busy = false; }
const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); jobs.push({ it: e.target.item, img: e.target }); } pump(); }, { rootMargin: '300px' });
function list(k) { document.querySelectorAll('#tabs button').forEach((b, i) => { b.setAttribute('aria-pressed', i === k); if (i === k) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); const L = $('#list'); L.replaceChildren(); jobs.length = 0; if (CATS[k].build) { const b = document.createElement('button'), t = document.createElement('b'), n = document.createElement('span'), go = document.createElement('em'); b.className = 'start'; t.textContent = 'ประกอบตัวละครเอง'; n.textContent = 'เลือกผิว ตา ผม และเสื้อผ้า แล้วลองสีหน้ากับท่าทาง'; go.textContent = draft ? 'ทำต่อ' : 'เริ่มประกอบ'; b.append(t, n, go); b.onclick = () => show(mine); L.append(b); } const box = document.createElement('div'); L.append(box); if (CATS[k].items === parts) sieve(L, box); else fill(box, CATS[k].items); scrollTo(0, 0); }
function fill(L, all) { L.replaceChildren(); const by = new Map(); for (const it of all) (by.get(it.cat || '') || by.set(it.cat || '', []).get(it.cat || '')).push(it);
  for (const [n, items] of by) { if (n) { const h = document.createElement('h2'); h.textContent = n; L.append(h); } const g = document.createElement('div'); g.className = items[0].sprite ? 'grid small' : 'grid'; for (const it of items) { const b = document.createElement('button'), im = document.createElement('img'), s = document.createElement('span'); b.className = 'it'; b.dataset.id = it.id; im.alt = ''; im.item = it; s.textContent = it.name; b.append(it.sprite ? thumb(it.sprite) : im, s); b.onclick = () => show(it); g.append(b); if (it.sprite) continue; if (it.thumb) im.src = it.thumb; else io.observe(im); } L.append(g); } }
// ปุ่มหมวดของแท็บชิ้นส่วน: แถวบนเลือกหมวด แถวล่างเลือกให้เหลือชนิดเดียว   sift จำหมวดล่าสุดไว้
const sift = { group: 'body', key: null }, FACE_OF = { body: 'skin:3', face: 'face:oval', hair: 'hair:curtain', wear: 'outer:denim', charm: 'hat:cap', mood: 'manga:burst', pose: 'pose:wave', all: 'shape:man' };
function sieve(L, box) { const top = document.createElement('nav'), sub = document.createElement('nav'); top.className = 'groups'; sub.className = 'kinds'; L.insertBefore(top, box); L.insertBefore(sub, box); const chip = (name, n, on, f, pic) => { const b = document.createElement('button'), t = document.createElement('span'), s = document.createElement('small'); b.className = pic ? 'group' : 'plain'; b.setAttribute('aria-pressed', on); t.textContent = name; s.textContent = n; if (pic) b.append(thumb(pic)); b.append(t, s); b.onclick = () => { f(); draw(); }; return b; };
  const draw = () => { const of = g => g === 'all' ? parts : parts.filter(x => x.group === g), here = of(sift.group), kinds = PARTS.filter(p => p.group === sift.group); top.replaceChildren(...Object.entries({ ...GROUPS, all: 'ทั้งหมด' }).map(([g, n]) => chip(n, of(g).length, sift.group === g, () => Object.assign(sift, { group: g, key: null }), FACE_OF[g])));
    sub.hidden = kinds.length < 2; sub.replaceChildren(chip('ทุกแบบ', here.length, !sift.key, () => { sift.key = null; }), ...kinds.map(p => chip(p.name, options(p).length, sift.key === p.key, () => { sift.key = p.key; }))); fill(box, sift.key ? here.filter(x => x.part[0] === sift.key) : here); }; draw(); }
CATS.forEach((c, i) => { const b = document.createElement('button'), n = document.createElement('small'); b.textContent = c.name; n.textContent = c.items.length; b.append(n); b.onclick = () => list(i); $('#tabs').append(b); });
// ---------- ดูทีละชิ้น ----------
const orbit = new OrbitControls(camera, canvas); orbit.enableDamping = true; orbit.autoRotateSpeed = 1.1; orbit.maxPolarAngle = Math.PI / 2 - .01; let raf = 0, dls = null; const save = window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve({ save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } }); save.then(d => { dls = d; const b = $('#dl'); if (b) b.hidden = !d; });
// เปิดตัวละคร = แบ่งจอให้แผงประกอบตัว: จอกว้างแผงอยู่ขวา จอมือถือแผงอยู่ล่าง
const PANEL = 400; function size() { const side = $('#view').className === 'person', wide = innerWidth > 820, w = side && wide ? innerWidth - PANEL : innerWidth, h = side && !wide ? Math.round(innerHeight * .44) : innerHeight; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; Object.assign($('#hold').style, { width: w + 'px', height: h + 'px' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } addEventListener('resize', () => open && size());
// กล้องเลื่อนไปที่หน้า เท้า หรือทั้งตัวเมื่อเลือกชิ้นส่วน (ยกตัวขึ้นนิดหนึ่ง ปุ่มข้างล่างไม่บังเท้า)   ลากหมุนเองเมื่อไรก็หยุดเลื่อน
let hands = null, aim = null; function focus(P, zoom, jump) { const h = P.frame.H.top, k = P.frame.H.k, n = P.frame.b.neck, sit = P.state.pose ? P.state.pose.hips[1] - P.frame.b.J.Hips[1] : 0, [y, span] = zoom === 'head' ? [n + .125 * k + sit, .52 * k] : zoom === 'feet' ? [.14, .7] : [h * .5, h * 1.32], half = Math.tan(camera.fov / 2 * Math.PI / 180); aim = { t: new THREE.Vector3(0, y - span * .07, zoom === 'head' && P.state.pose ? P.state.pose.hips[2] : 0), d: span / 2 / half / Math.min(1, camera.aspect * 1.25) }; if (jump) glide(1); }
function glide(k) { if (!aim) return; const o = camera.position.clone().sub(orbit.target), d = o.length(); orbit.target.lerp(aim.t, k); o.setLength(d + (aim.d - d) * k); camera.position.copy(orbit.target).add(o); if (Math.abs(aim.d - d) < .004 && orbit.target.distanceTo(aim.t) < .003) aim = null; }
function show(it) { open = true; const who = !!(it.person || it.part); $('#view').className = who ? 'person' : ''; $('#maker').hidden = !who; $('#view').hidden = false; document.body.style.overflow = 'hidden'; size(); put(it); orbit.target.copy(c); orbit.minDistance = who ? .5 : 0; orbit.autoRotate = !who && !matchMedia('(prefers-reduced-motion: reduce)').matches; canvas.onpointerdown = () => { orbit.autoRotate = false; aim = null; }; canvas.onwheel = () => { aim = null; }; $('#info b').textContent = it.name; $('#info i').textContent = it.sub || `กว้าง ${z.z.toFixed(1)} ยาว ${z.x.toFixed(1)} สูง ${z.y.toFixed(1)} ม.`;
  const T = $('#tools'); T.replaceChildren(); const btn = (t, f, on) => { const b = document.createElement('button'); b.textContent = t; if (on !== undefined) b.setAttribute('aria-pressed', on); b.onclick = () => f(b); T.append(b); return b; }; const ls = cur.userData.person ? [] : cur.children.filter(x => LAYERS[x.name] && x.children.length + (x.isMesh ? 1 : 0)); if (ls.length > 1) { for (const x of ls) btn(LAYERS[x.name], b => { x.visible = !x.visible; b.setAttribute('aria-pressed', x.visible); sun.far.shadow.needsUpdate = sun.near.shadow.needsUpdate = true; }, true); const s = document.createElement('div'); s.className = 'sep'; T.append(s); }
  const V = cur.userData.live, seg = () => { const s = document.createElement('div'); s.className = 'sep'; T.append(s); }, redo = () => sun.far.shadow.needsUpdate = sun.near.shadow.needsUpdate = true, chip = (k, f, i) => { const b = btn('', f); b.style.cssText = `width:44px;padding:0;background:#${k.toString(16).padStart(6, '0')};background-clip:content-box;border:8px solid transparent;border-radius:14px`; b.setAttribute('aria-label', 'สีที่ ' + (i + 1)); };
  if (V) { btn('เปิดประตู', b => b.setAttribute('aria-pressed', V.toggle('doors')), false); btn('ยกผิวขึ้น', b => b.setAttribute('aria-pressed', V.toggle('lift')), false); btn('ลองช่วงล่าง', () => V.test()); if (!window.claude?.use) btn('ลองขับ', () => { location.href = 'test-drive.html#' + it.id; }); seg(); for (const [l, n] of Object.entries(CAR)) btn(n, b => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); V.layer(l, v); redo(); }, true); seg(); COLORS.forEach(([k], i) => chip(k, () => { V.paint(i); [it.q.c, it.q.met] = COLORS[i]; it.thumb = null; }, i)); }
  if (it.bike) {
    const m=BIKES[it.bike], select=document.createElement('select');
    select.setAttribute('aria-label','เลือกชิ้นส่วน');
    const layerButtons=Array.from(T.querySelectorAll('button'));
    select.add(new Option('ทุกชิ้น',''));
    for(const layer of cur.children) for(const x of layer.children)select.add(new Option(x.name,x.name));
    let separated=false;
    function isolate(){
      ls.forEach((layer,i)=>{
        if(select.value && layer.getObjectByName(select.value)){
          layer.visible=true; layerButtons[i].setAttribute('aria-pressed',true);
        }
        layerButtons[i].disabled=!!select.value;
      });
      cur.traverse(x=>{if(x.isMesh)x.visible=!select.value||x.name===select.value;});
      redo();
    }
    btn('แยกชิ้น', b=>{
      separated=!separated;
      explodeBike(cur,separated?1:0);
      camera.position.sub(orbit.target).multiplyScalar(separated?1.61:1/1.61).add(orbit.target);
      b.textContent=separated?'ประกอบกลับ':'แยกชิ้น';
      b.setAttribute('aria-pressed',separated); redo();
    },false);
    T.append(select); select.onchange=isolate;
    const paint=q=>{
      Object.assign(it.q,q); it.thumb=null;
      cur.traverse(x=>{if(x.isMesh) {
        const {iA,iB}=x.geometry.attributes;
        putPaint(iA.array,iB.array,0,it.q); iA.needsUpdate=iB.needsUpdate=true;
      }});
    };
    btn('สีประจำรุ่น',()=>paint(m.paint)); seg();
    COLORS.forEach(([c,met],i)=>chip(c,()=>paint({c,met}),i));
    for(const [title,href] of [['สเปก',m.source],['ภาพอ้างอิง',m.reference],...(m.views?[['ภาพหลายมุม',m.views]]:[]),...(m.rearWheelTest?[['ผลไดโน',m.rearWheelTest.source]]:[])]){
      const a=document.createElement('a'); a.textContent=' · '+title+' ↗'; a.href=href;
      a.target='_blank'; a.rel='noopener'; a.style.color='inherit'; $('#info i').append(a);
    }
  }
  const P = cur.userData.person; if (P) { const wait = $('#wait'), edited = () => { draft = P.spec; }; wait.hidden = false; P.onbusy = v => { wait.hidden = !v; if (!v) redo(); }; P.onerror = () => { $('#info i').textContent = 'ปั้นตัวละครไม่สำเร็จ ลองเลือกใหม่อีกครั้ง'; }; if (it.part) $('#info b').textContent = BLANK.name; hands?.dispose(); hands = grips($('#hold'), camera, P, { after: () => st.sync(), hint: t => { $('#info i').textContent = t; } }); let grab = true, zone = null; const grabs = () => hands.show(grab ? zone : null); $('#info i').textContent = it.part ? mine.sub : it.sub; let sole = null, last = null;
    const only = btn('ดูเฉพาะชิ้นนี้', () => { sole = sole ? null : last; P.solo(sole && [sole]); only.setAttribute('aria-pressed', !!sole); redo(); }, false); only.hidden = true; const hold = btn('จับที่ตัวละคร', b => { grab = !grab; b.setAttribute('aria-pressed', grab); grabs(); }, true); hold.hidden = true;
    const st = studio($('#maker'), P, { clips: CLIPS, start: it.person === 'mine' || it.part ? BLANK : null, focus: z => focus(P, z), changed: edited, note: t => { $('#info i').textContent = t; }, tabbed: (m, k, head) => { zone = m === 'act' ? head ? 'face' : 'body' : null; grabs(); hold.hidden = m !== 'act'; }, picked: k => { const slot = { hairC: 'hair' }[k] || k; last = P.spec[slot] && !['skin', 'shape', 'face', 'nose', 'eyes', 'eyeC', 'brows', 'mouth', 'lines', 'mood', 'manga', 'pose'].includes(slot) ? slot : null; only.hidden = !last; if (sole) { sole = last; P.solo(sole && [sole]); only.setAttribute('aria-pressed', !!sole); } redo(); } });
    btn('เริ่มใหม่', () => { st.reset(); if (P.spec === draft) draft = null; focus(P, 'all'); }); let bones = null; btn('ดูกระดูก', b => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); bones ||= boneView(P); bones.show(v); }, false); btn(BODY.skin, b => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); P.show({ skin: v }); redo(); }, true);
    focus(P, 'all', true); if (it.part) { const [k, v] = it.part, p = PARTS.find(p => p.key === k); st.open(p.group, k); st.pick(k, v); } else if (it === mine) st.open('body'); }
  if (it.tint) it.tint.forEach((k, i) => { const b = btn('', () => { cur.children[0].material.color.set(k); }); b.style.cssText = `width:44px;padding:0;background:#${k.toString(16).padStart(6, '0')};background-clip:content-box;border:8px solid transparent;border-radius:14px`; b.setAttribute('aria-label', 'สีที่ ' + (i + 1)); });
  const d = btn('บันทึก GLB', async b => { b.textContent = 'กำลังเตรียมไฟล์…'; try { const glb = new Uint8Array(await (V ? carGLB(V.rig, it.q) : P ? maker('live').glb(P.spec, { id: it.person || 'character', clips: CLIPS }) : it.bike ? bikeGLB(it.bike, it.q) : toGLB(cur))); const name = it.part ? mine.id : it.id; await dls.save(window.claude?.use ? { filename: name + '.zip', data: new Blob([zipSync({ [name + '.glb']: glb }, { level: 0 })]) } : { filename: name + '.glb', data: new Blob([glb], { type: 'model/gltf-binary' }) }); b.textContent = 'บันทึก GLB'; } catch (e) { b.textContent = e?.code === 'declined' ? 'บันทึก GLB' : 'บันทึกไม่สำเร็จ ลองอีกครั้ง'; } }); d.id = 'dl'; d.hidden = !dls; cancelAnimationFrame(raf); let last = performance.now(); const loop = () => { const now = performance.now(), dt = Math.min(.05, (now - last) / 1e3); last = now; if (V) { V.step(dt); redo(); } if (P) { P.step(dt); glide(1 - Math.exp(-dt * 7)); redo(); } orbit.update(); (haze(), renderer.render(scene, camera)); if (P) hands.sync(); raf = requestAnimationFrame(loop); }; loop(); }
$('#x').onclick = () => { open = false; cancelAnimationFrame(raf); $('#view').hidden = true; document.body.style.overflow = ''; const go = $('.start em'); if (go && draft) go.textContent = 'ทำต่อ'; pump(); }; addEventListener('keydown', e => e.key === 'Escape' && open && $('#x').click());
list(location.hash==='#motorcycles'?1:0); window.__assets = { CATS, show, list, toGLB: async id => { const it = CATS.flatMap(c => c.items).find(x => x.id === id), b = new Uint8Array(await (it.bike ? bikeGLB(it.bike,it.q) : it.person ? characterGLB(PEOPLE[it.person] || BLANK, { id: it.person, clips: CLIPS }) : toGLB(it.show()))); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); } };
