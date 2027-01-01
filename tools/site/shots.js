// ภาพประกอบเว็บเอกสาร: ทุกภาพเรนเดอร์จากของจริงในคลัง ขนาดเป็นเมตรจริง   สั่งด้วย pnpm run site:images
import * as THREE from 'three';
import { ready, images, LIGHT } from '../../src/look/surface.js'; import { PHOTOS } from '../../src/look/photos.js';
import { createSky, skyEnv } from '../../src/look/sky.js'; import { flicker } from '../../src/look/fire.js'; import { createStyle, LOOKS } from '../../src/look/styles.js';
import { TREES, tree } from '../../src/assets/trees.js'; import { STYLES, building, sample, buildingHeight } from '../../src/assets/buildings.js';
import { PROPS, prop } from '../../src/assets/props.js'; import { SKINS, skin } from '../../src/assets/skins.js'; import { nature } from '../../src/assets/nature.js';
import { home } from '../../src/assets/home.js'; import { radio } from '../../src/assets/radios.js'; import { toy } from '../../src/assets/toys.js';
import { rail, track } from '../../src/assets/rail.js'; import { camp } from '../../src/assets/camp.js';
import { MODELS } from '../../src/vehicles/models.js'; import { buildRig } from '../../src/vehicles/rig.js'; import { CLASSICS, classic } from '../../src/vehicles/classics.js'; import { stick, RACE } from '../../src/vehicles/stickers.js'; import { createExplode } from '../../src/vehicles/explode.js';
import { PEOPLE } from '../../src/characters/people.js'; import { createCharacter } from '../../src/characters/rig.js'; import { clay } from '../match/clay.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
let R, env, style;
const at = (o, x = 0, z = 0, a = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = a; return o; };
const car = (id, q, pose, show) => { const g = buildRig(MODELS[id], q); g.pose(pose || {}); if (show) g.show(show); return g.root; };
const human = async (id, o = {}, pose) => { const P = createCharacter({ ...PEOPLE[id], ...o }); await P.ready; if (pose) P.pose?.(pose); P.step?.(0); return P.root; };
const old = { glasses: null, earring: null, necklace: null, watch: null, bracelet: null, tattoo: null };

// ฉากเปล่าพร้อมแดด   ground: null = พื้นใสรับแต่เงา ภาพจึงวางบนพื้นหลังสีใดก็ได้
function stage({ span = 12, map = 8192, ground = null, bg = null } = {}) {
  const s = new THREE.Scene(), hemi = new THREE.HemisphereLight(0xe6eff5, 0x9a9284, 1.1), sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
  sun.position.set(-span * .7, span * 1.3, span * 1.1); sun.castShadow = true; sun.shadow.mapSize.set(map, map); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .1, far: span * 6 }); s.environment = env; s.environmentIntensity = .8; s.background = bg === null ? null : new THREE.Color(bg);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(400, 58), ground || new THREE.ShadowMaterial({ color: 0x0c1a22, opacity: .34 })); f.rotation.x = -PI / 2; f.position.z = 9; f.receiveShadow = true; s.add(hemi, sun, sun.target, f);
  return { s, hemi, sun, f };
}
const persp = (W, H, [px, py, pz], [tx, ty, tz], fov) => { const c = new THREE.PerspectiveCamera(fov, W / H, .05, 800); c.position.set(px, py, pz); c.lookAt(tx, ty, tz); return c; };
// ภาพด้านหน้าแบบแบบก่อสร้าง: ทุกชิ้นอยู่ในมาตราส่วนเดียวกัน วัดด้วยไม้บรรทัดได้   x0..x1 กับ y0..y1 เป็นเมตร
const front = (x0, x1, y0, y1, tilt = 4.5) => { const c = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (y0 - y1) / 2, .1, 600), t = tilt * PI / 180; const m = V((x0 + x1) / 2, (y0 + y1) / 2, 0); c.position.copy(m).add(V(0, Math.sin(t) * 200, Math.cos(t) * 200)); c.lookAt(m); return c; };
const size = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

async function draw(st, cam, W, H, { look, t = 4.3, more = { fog: 0, beam: 0, edge: 0 } } = {}) {
  R.setPixelRatio(1); R.setSize(W, H, false); await ready(); await new Promise(q => setTimeout(q, 300));
  if (look) { style.use(look, more); style.render(st.s, cam, t); } else { R.setRenderTarget(null); R.setClearColor(0, 0); R.render(st.s, cam); }
  const u = R.domElement.toDataURL('image/png'); st.s.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); st.sun.shadow.dispose(); return u;
}

// ---------- ภาพใหญ่หน้าแรก: x −12 ถึง 45 เมตร ----------
const HERO = { x0: -12, x1: 45, y0: -2.4, y1: 15.6 };
async function hero(night, W) {
  const H = Math.round(W * (HERO.y1 - HERO.y0) / (HERO.x1 - HERO.x0)), st = stage({ span: 34, bg: night ? 0x16303f : 0xb9d3e0, ground: skin('concrete', { color: night ? 0x9aa3a6 : 0xd5d0c4, macro: .1, vary: .25, stain: 0 }) }), { s, sun, hemi } = st;
  sun.target.position.set(16, 0, 0); sun.position.x += 16; if (night) { sun.intensity = .5; sun.color.set(0x9ec4e8); hemi.intensity = .42; hemi.color.set(0x86aac8); s.environmentIntensity = .16; }
  const way = track([[-40, 0], [15.6, 0]], { seed: 4 }), T = new THREE.Group(); T.add(way); const L = rail('loco-switcher', { on: 1, steam: .3 }), B = rail('boxcar', { door: [.85, .85] }); T.add(L, B); s.add(at(T, 0, -5));
  const nose = 40 + 14 - 9.7; way.userData.put(L, nose); way.userData.put(B, nose - L.userData.couple - B.userData.couple); L.userData.step(4.3);
  const fire = at(camp('fire-barrel'), 17.3, -.6); fire.userData.step(2.1); s.add(fire, at(camp('bedroll'), 15.6, .3, .5), at(camp('lantern-oil'), 15.2, .9));
  s.add(at(await human('wit', { ...old, hat: 'fedora', top: 'suit', colors: { top: 0x6d6a5c, bottom: 0x3e3a34 } }), 16.35, -.7, 1.3), at(await human('marcus', { ...old, top: 'shirt', hat: 'newsboy', colors: { top: 0xa08a60, bottom: 0x40444a } }), 18.3, -.5, -1.2));
  s.add(at(car('toyota-hilux', { c: 0xeef0ef, met: .1 }), 23, -.8, PI / 2), at(tree('flame-tree'), 23.4, -8), at(prop('lamp-post'), 27.6, -2.4));
  s.add(at(building('shophouse', [[0, 0], [20, 0], [20, 12], [0, 12]], { floors: 3, seed: 3 }), 29, -17));
  s.add(at(prop('food-stall', 0xd2452f), 32.4, -2.6), at(await human('lamai'), 31, -1.6, .5), at(await human('ton'), 33.9, -1.2, -1.1), at(prop('motorbike'), 36.6, -1.6, 0), at(prop('bench-wood'), 39.6, -3), at(tree('coconut'), 43.4, -3));
  if (night) { const lamp = (x, y, z, k, c, d = 16) => { const l = new THREE.PointLight(c, k, d, 1.7); l.position.set(x, y, z); s.add(l); return l; }; lamp(17.3, 1.35, -.2, 26 * flicker(2.1), 0xff9440, 14); lamp(32.4, 2, -1.2, 22, 0xffd9a0, 11); lamp(27.6, 6, -1.6, 50, 0xffe2b0, 18); lamp(15.2, .4, 1, 2, 0xffa850, 5); lamp(37, 2.2, -3.2, 18, 0xffd9a0, 11); lamp(17, 4.4, -5, 40, 0xfff0cc, 14); }
  return draw(st, front(HERO.x0, HERO.x1, HERO.y0, HERO.y1), W, H);
}

// จัดกล้องให้ของเต็มกรอบพอดีและยืนบนเส้นพื้นเดียวกันทุกภาพ   pad = ซ้าย ขวา บน ล่าง เป็นสัดส่วนของกรอบ
function fit(objs, W, H, dir = [.55, .3, 1], [l, r, t, b] = [.05, .05, .05, .1], fov = 24) {
  const B = new THREE.Box3(); for (const o of objs) B.union(size(o)); const m = B.getCenter(V()), rad = B.getSize(V()).length() / 2, d = rad / Math.sin(fov * PI / 360) * 1.05, c = persp(W, H, m.clone().add(V(...dir).normalize().multiplyScalar(d)).toArray(), m.toArray(), fov); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const q = new THREE.Box2(), p = V(); for (const o of objs) o.traverseVisible(x => { if (!x.isMesh || x.userData.fx) return; const a = x.geometry.attributes.position, n = Math.max(1, Math.floor(a.count / 3000)); if (x.isInstancedMesh) { const bb = new THREE.Box3().setFromObject(x); for (let i = 0; i < 8; i++) { p.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).project(c); q.expandByPoint(p); } return; } for (let i = 0; i < a.count; i += n) { x.getVertexPosition(i, p).applyMatrix4(x.matrixWorld).project(c); q.expandByPoint(p); } });
  const w = q.max.x - q.min.x, h = q.max.y - q.min.y, k = Math.min(2 * (1 - l - r) / w, 2 * (1 - t - b) / h), sx = -(q.min.x + q.max.x) / 2 * k + (l - r), sy = -1 + 2 * b - q.min.y * k;
  c.projectionMatrix.premultiply(new THREE.Matrix4().set(k, 0, 0, sx, 0, k, 0, sy, 0, 0, 1, 0, 0, 0, 0, 1)); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return c;
}

// ---------- สามชั้น: ฉากเดียวกัน เปิดทีละชั้น ----------
async function layers(n, W) {
  const H = Math.round(W * .66), st = stage({ span: 20 }), keep = ['structure', 'skin', 'dressing'].slice(0, n);
  const shop = at(building('shophouse', [[0, 0], [12, 0], [12, 9], [0, 9]], { floors: 3, seed: 3 }), -8, -10), t = at(tree('rain-tree-young'), 9.4, -4.5), g = at(car('toyota-hilux', { c: 0xeef0ef, met: .1 }, {}, { skin: n > 1 }), 2.2, 3.6, .75);
  st.s.add(shop, t, g); const cam = fit([shop, t, g], W, H, [.62, .2, 1], [.03, .12, .03, .05]);
  for (const o of [shop, t]) o.traverse(x => { if (['structure', 'skin', 'dressing'].includes(x.name) && !keep.includes(x.name)) x.visible = false; });
  return draw(st, cam, W, H);
}

// ---------- ภาพหมวดบนหน้าแรก พื้นใส ----------
const TILES = {
  vehicles: async s => [at(car('toyota-hilux', { c: 0xeef0ef, met: .1 }, { doors: { doorFL: 1 }, steer: .3 }), -4.1, .2, .75), at(car('porsche-911', { c: 0xd8a514, met: .3 }), 0, .2, .75), at(classic('car-tourer-1928'), 3.7, .2, .75)],
  characters: async s => [at(await human('khaopun'), -1.05, .15, .3), at(await human('amara'), -.35, -.2, .1), at(await human('leo'), .35, .1, -.1), at(await human('boonmee'), 1.05, -.1, -.3)],
  trees: async s => [at(tree('flame-tree'), -4.5, -1), at(tree('coconut'), 1.2, -2), at(tree('banana'), 4.6, 1.5), at(tree('shrub-ixora'), 1.7, 2.5)],
  buildings: async s => [at(building('shophouse', [[0, 0], [12, 0], [12, 10], [0, 10]], { floors: 4, seed: 3 }), -13, -5), at(building('office', [[0, 0], [15, 0], [15, 15], [0, 15]], { floors: 7, seed: 2 }), 1.5, -9)],
  railway: async s => { const T = track([[-11, 0], [17, 0]], { seed: 4 }), L = rail('loco-switcher', { on: 1, steam: 1 }), g = new THREE.Group(), f = at(camp('fire-barrel'), 11, 4); T.userData.put(L, 17.5); L.userData.step(4.3); f.userData.step(2.1); g.add(T, L); return [g, f, at(await human('marcus', { ...old, top: 'shirt', hat: 'newsboy' }), 12.1, 4.1, -1.2)]; },
  rooms: async s => { const d = at(home('dresser'), .2, -.6), top = size(d).max.y; return [d, at(home('lamp-table', { on: 1 }), .58, -.6, 0, top), at(radio('radio-cathedral', { on: 1 }), -.1, -.58, .1, top), at(home('chair-wood'), -1.05, .1, .6), at(toy('doll-bear'), 1.1, .1, -.3)]; },
  props: async s => [at(prop('food-stall', 0xd2452f), 0, -.4), at(prop('plastic-chair', 0xa31418), -1.9, .6, .5), at(prop('cone'), 1.8, 1.1), at(prop('bench-wood'), 2.9, -.6, -.3), at(prop('bin', 0x2f7a52), -2.8, -.5)],
  nature: async s => [at(nature('rock-moss'), -.2, -.3), at(nature('fern'), 1, .3), at(nature('grass-tall'), -1.2, .1), at(nature('grass-dry'), 1.6, -.4), at(nature('leaves-pile'), .2, 1)],
  surfaces: async s => ['rooftile', 'terrazzo', 'bark', 'blocks', 'pooltile'].map((id, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), skin(id)); m.castShadow = m.receiveShadow = true; return at(m, [-2.3, 0, 2.3, -1.15, 1.15][i], [0, 0, 0, 1.7, 1.7][i], 0, 1); }),
};
// สไตล์ภาพ: ฉากเดียวตัดเป็นสี่แถบ สีจริง แฟ้มคดี มังงะ อนิเมะ
async function looks(W) {
  const H = Math.round(W * .74), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  for (const [i, k] of ['real', 'case', 'manga', 'anime'].entries()) { const st = stage({ span: 5, bg: 0xb9d3e0, ground: skin('concrete', { color: 0xc9c4b6 }) }), g = [at(classic('car-sedan-1932'), .4, 0, .75), at(await human('wit', { ...old, hat: 'fedora', top: 'suit' }), -1.75, 1.2, .3)]; st.s.add(...g);
    const im = new Image(); im.src = await draw(st, fit(g, W, H, [.3, .2, 1], [.03, .03, .1, .09]), W, H, { look: k }); await im.decode(); const w = W / 4; x.drawImage(im, i * w, 0, w - (i < 3 ? W * .008 : 0), H, i * w, 0, w - (i < 3 ? W * .008 : 0), H); }
  return c.toDataURL('image/png');
}
// ฉากเทียบสไตล์: มุมกล้อง ของ และไฟเดียวกันทุกภาพ ต่างกันแค่ชื่อสไตล์ และใช้ค่าตั้งต้นของสไตล์นั้นครบทั้งหมอกและขอบภาพ
const lampAt = (s, x, y, z, k, c, d = 12) => { const l = new THREE.PointLight(c, k, d, 1.7); l.position.set(x, y, z); s.add(l); return l; };
const SCENES = {
  street: async () => { const st = stage({ span: 16, bg: 0xb9d3e0, ground: skin('concrete', { color: 0x8d897d }) }), { s, sun } = st; sun.position.set(-14, 15, 12);
    s.add(at(building('shophouse', [[0, 0], [44, 0], [44, 10], [0, 10]], { floors: 3, seed: 3 }), -15, -16), at(tree('rain-tree-young'), 6.4, -4.2), at(classic('car-sedan-1932'), 1.5, .2, .95), at(prop('bench-wood'), -4.6, -2.6, .1));
    s.add(at(await human('wit', { ...old, hat: 'fedora', top: 'suit' }), -1.5, 2.2, .35), at(await human('lamai'), -2.6, 1.2, .5)); return [st, W => persp(...W, [-1.2, 1.6, 7.6], [.35, 1.5, 0], 38)]; },
  camp: async () => { const st = stage({ span: 18, bg: 0x101c26, ground: skin('concrete', { color: 0x6f6858, macro: .3, vary: .4, stain: 0 }) }), { s, sun, hemi } = st;
    sun.intensity = .55; sun.color.set(0x9ec4e8); hemi.intensity = .3; hemi.color.set(0x86aac8); s.environmentIntensity = .12;
    const T = track([[-30, 0], [30, 0]], { seed: 4 }), g = new THREE.Group(), L = rail('loco-switcher', { on: 1, steam: .8 }); T.userData.put(L, 32); L.userData.step(4.3); g.add(T, L); s.add(at(g, 0, -5));
    const f = at(camp('fire-barrel'), -.4, .6); f.userData.step(2.1); s.add(f, at(camp('shack'), -5.6, -.4, .5), at(camp('bedroll'), 2.6, 1.5, .5), at(camp('lantern-oil'), 1.9, 2));
    s.add(at(await human('wit', { ...old, hat: 'fedora', top: 'suit', colors: { top: 0x6d6a5c, bottom: 0x3e3a34 } }), -1.5, .5, 1.3), at(await human('marcus', { ...old, top: 'shirt', hat: 'newsboy', colors: { top: 0xa08a60, bottom: 0x40444a } }), .75, .8, -1.2));
    lampAt(s, -.4, 1.4, .9, 34 * flicker(2.1), 0xff9440, 15); lampAt(s, 1.9, .5, 2.1, 3, 0xffa850, 5); lampAt(s, -2, 4.6, -3.4, 16, 0xfff0cc, 12); return [st, W => persp(...W, [1.3, 1.6, 8.2], [-.5, 1.75, 0], 40)]; },
  room: async () => { const st = stage({ span: 5, bg: 0x2a2622, ground: skin('concrete', { color: 0x6d4c34 }) }), { s, sun, hemi } = st; sun.intensity = .5; sun.position.set(-4, 3, 4); hemi.intensity = .22; s.environmentIntensity = .16;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), skin('paint', { color: 0xb9b49a })); w.position.set(0, 2.5, -1); w.receiveShadow = true; const d = at(home('dresser'), .75, -.66), top = size(d).max.y; s.add(w, d, at(home('lamp-table', { on: 1 }), 1.15, -.66, 0, top), at(radio('radio-cathedral', { on: 1 }), .5, -.64, .1, top), at(home('chair-wood'), -1.25, -.35, .5));
    s.add(at(await human('leo', { ...old, top: 'suit', hat: null }), -.2, .3, .35)); lampAt(s, 1.15, top + .45, -.3, 5, 0xffc27a, 6); return [st, W => persp(...W, [.15, 1.45, 2.7], [.32, 1.27, 0], 36)]; },
};
async function look(scene, id, W) { const [st, cam] = await SCENES[scene](), H = Math.round(W * 9 / 16); st.f.scale.set(1, 8, 1); return draw(st, cam([W, H]), W, H, { look: id, more: {} }); }
async function tile(id, W) { const wide = id === 'vehicles' || id === 'railway', H = Math.round(W * (wide ? .36 : .74)), st = stage({ span: { buildings: 30, trees: 14, railway: 18, vehicles: 9, surfaces: 5 }[id] || 4 }), o = await TILES[id](st.s); st.s.add(...o); await ready(); return draw(st, fit(o, W, H, id === 'characters' ? [.1, .1, 1] : id === 'surfaces' ? [.2, .5, 1] : [.5, .28, 1], [.03, .13, id === 'railway' ? .3 : .04, .1]), W, H); }

// ---------- แผ่นรวมทุกชิ้นของหมวด พร้อมรหัสที่ใช้เรียกและความสูงจริง ----------
const INK = '#16303c', PANEL = '#e4edf1', m2 = v => (v < 1 ? v.toFixed(2) : v.toFixed(1)) + ' m';
const sheetCanvas = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = PANEL; x.fillRect(0, 0, W, H); x.fillStyle = INK; return [c, x]; };
const word = (x, t, px, X, Y, w, bold = 600, align = 'center') => { x.textAlign = align; x.font = `${bold} ${px}px Label`; const k = x.measureText(t).width; if (k > w) x.font = `${bold} ${px * w / k}px Label`; x.fillText(t, X, Y); };
async function sheet(items, cols, W, { ratio = .72, dir, span = 0 } = {}) {
  const w = Math.floor(W / cols), h = Math.round(w * ratio), rows = Math.ceil(items.length / cols), px = Math.round(w * .072), cap = px * 3.1, [c, x] = sheetCanvas(w * cols, rows * (h + cap) + px);
  for (const [i, it] of items.entries()) { const o = await it.make(), z = size(o), d = z.getSize(V()), st = stage({ span: Math.max(d.x, d.y, d.z) * .9 + .05, map: 2048 }); st.s.add(o); const u = await draw(st, fit([o], w, h, it.dir || dir || [.6, .34, 1], [.08, .08, .08, .1]), w, h), im = new Image(); im.src = u; await im.decode();
    const X = i % cols * w, Y = Math.floor(i / cols) * (h + cap) + px / 2; x.drawImage(im, X, Y); x.globalAlpha = 1; word(x, it.id, px, X + w / 2, Y + h + px * 1.1, w * .92); x.globalAlpha = .72; word(x, it.note ?? m2(z.max.y), px * .86, X + w / 2, Y + h + px * 2.2, w * .92, 500); x.globalAlpha = 1; }
  return c.toDataURL('image/png');
}
// เรียงแถวตามขนาดจริง มีคนสูง 1.7 ม. ยืนเทียบ และเส้นบอกความสูงทุก step เมตร
async function lineup(rows, W, { top, step, tilt = 3 }) {
  const wide = Math.max(...rows.map(r => r.w)), px = Math.round(W / 74), k = W / wide, cap = px * 3.4, h = Math.round(k * (top + 1)), [c, x] = sheetCanvas(W, rows.length * (h + cap));
  for (const [j, r] of rows.entries()) { const st = stage({ span: r.w * .62 }), Y = j * (h + cap); r.items.forEach(it => st.s.add(it.o)); x.strokeStyle = INK; for (let v = step; v <= top; v += step) { const y = Y + h - k - v * k; x.globalAlpha = .18; x.beginPath(); x.moveTo(px * 3.4, y); x.lineTo(W, y); x.stroke(); x.globalAlpha = .75; word(x, v + ' m', px * .9, px * .7, y + px * .32, 200, 500, 'left'); }
    x.globalAlpha = 1; const cam = front(0, r.w, -1, top, tilt), H = Math.round(k * r.w * (top + 1) / r.w), im = new Image(); im.src = await draw(st, cam, Math.round(k * r.w), H); await im.decode(); x.drawImage(im, 0, Y); for (const it of r.items) if (it.id) { word(x, it.id, px, it.x * k, Y + h + px * .6, it.w * k * .98); x.globalAlpha = .72; word(x, m2(it.h), px * .9, it.x * k, Y + h + px * 1.8, it.w * k); x.globalAlpha = 1; } }
  return c.toDataURL('image/png');
}
async function rowsOf(list, make, count, gap, lead) { const out = []; let i = 0; for (const n of count) { const items = []; let X = lead; const p = await human('ton'); items.push({ o: at(p, X - 1.1, 0) }); for (const e of list.slice(i, i += n)) { const o = make(e), b = size(o), w = b.max.x - b.min.x; const slot = Math.max(w, gap[1]) + gap[0]; o.position.x = X + slot / 2 - (b.min.x + b.max.x) / 2; o.position.z = -b.max.z; items.push({ o, id: e.id, x: X + slot / 2, w: slot, h: b.max.y }); X += slot; } out.push({ items, w: X + gap[0] / 2 }); } return out; }
const swatch = s => { const g = new THREE.Group(), m = skin(s.id), t = Math.max(1, s.o.tile * .8), a = new THREE.Mesh(new THREE.SphereGeometry(t * .5, 64, 48), m); a.position.y = t * .5; a.castShadow = true; g.add(a); return g; };
const pick = ['toyota-hilux', 'toyota-alphard', 'porsche-911', 'mb-g', 'honda-civic', 'tesla-3', 'suzuki-jimny', 'isuzu-dmax', 'mini-cooper', 'byd-seal5', 'ford-bronco', 'hyundai-staria', 'lexus-lm', 'mg-cyberster', 'wuling-mini', 'porsche-917'], paint = [0xeef0ef, 0x1f4fa8, 0xd8a514, 0x2a2d30, 0xb3202c, 0xe9ebec, 0x5d7a4a, 0x8f3a22, 0x2f6d5a, 0x7fa6bd, 0xc7592b, 0xb9bdc0, 0x23262b, 0xc21f30, 0xf0c9c2, 0x9fc3dc];

// รถที่แยกชิ้นทั้งคัน มุมเดียวกับหน้าแยกชิ้นส่วนรถ
async function apart(W) { const H = Math.round(W * .5), st = stage({ span: 9, bg: 0xe4edf1 }), x = createExplode('toyota-hilux', { q: { c: 0xc4482a, met: .25 } }); await x.ready; x.lean(.86, .8, .76); x.set(0); x.group.rotation.y = .72; st.s.add(x.group); return draw(st, fit([x.group], W, H, [0, .31, 1], [.02, .02, .03, .05], 22), W, H); }
// ชุดสติกเกอร์เดียวกันบนรถสามคัน แก้แค่เบอร์ ชื่อ และสี   เปิดประตูแล้วแผ่นบนประตูไปกับประตู
async function stickers(W) { const H = Math.round(W * .34), st = stage({ span: 8, bg: 0xe4edf1 }), kit = (id, q, L, pose) => { const g = buildRig(MODELS[id], q); g.pose(pose || {}); stick(g, { ...RACE, ...L, colors: { ...RACE.colors, ...L.colors } }); return g.root; };
  const g = [at(kit('porsche-917', { c: 0xf2f2ef, met: .1, c2: 0x1b3a74 }, {}), .3, 1.3, .95), at(kit('toyota-gr', { c: 0x23262b, met: .3 }, { number: '27', name: 'NIGHT RUN', driver: 'B. DRIVER', colors: { band: '#cf3f29', disc: '#f5f7f8' } }, { doors: { doorFR: .8 } }), 3.5, -1.2, .95), at(kit('toyota-hilux', { c: 0xe0a81a, met: .1 }, { number: '8', name: 'MUD CLUB', driver: 'C. DRIVER', colors: { band: '#12242d', disc: '#f5f7f8' } }), -3.1, -1.7, .95)]; st.s.add(...g); return draw(st, fit(g, W, H, [.05, .3, 1], [.02, .02, .04, .07]), W, H); }

// คนเดียวกัน ไฟดวงเดียวกัน ในสามแบบของโหมดลายเส้น
async function inks(W) {
  const H = Math.round(W * .32), w = Math.round(W / 3), [c, x] = sheetCanvas(W, H);
  for (const [i, look] of ['manga', 'dread', 'anime'].entries()) { const st = stage({ span: 3, bg: 0x1c2126, ground: skin('concrete', { color: 0x6d6a60 }) }), { s, sun, hemi } = st; hemi.intensity = .1; s.environmentIntensity = .04; sun.position.set(-4, 2.2, 1.5); sun.intensity = 2.6; const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), skin('paint', { color: 0x9a988a })); wall.position.set(0, 2.5, -.55); wall.receiveShadow = true; const post = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, .05), skin('paint')); post.position.set(-1.25, 3.2, .1); post.rotation.z = -.4; post.castShadow = true; s.add(post);
    const P = createCharacter({ ...PEOPLE.leo, ...old, beard: null, hat: 'newsboy', top: 'suit', colors: { top: 0x3a4650, hat: 0x3a3f48 } }); await P.ready; P.express('scared'); for (let k = 0; k < 60; k++) P.step(1 / 60); s.add(wall, at(P.root, 0, 0, .12)); const m = V(0, 0, 0).setFromMatrixPosition((P.root.updateMatrixWorld(true), P.bones.Head.matrixWorld)), im = new Image();
    im.src = await draw(st, persp(w, H, [m.x, m.y + .1, m.z + 1.5], [m.x, m.y + .06, m.z], 24), w * 2, H * 2, { look, more: { fog: 0 } }); await im.decode(); x.drawImage(im, i * w, 0, w - (i < 2 ? W * .004 : 0), H); P.dispose(); }
  return c.toDataURL('image/png');
}
// ตัวละครแนวอนิเมะ: ทั้งตัว หน้าใกล้ สีหน้า ตาข่ายของหน้า และผมที่แกว่งตอนหันกลับ   วาดใหญ่สองเท่าแล้วย่อ เส้นจึงเนียน
async function anime(W) {
  const k = W / 2000, n = v => Math.round(v * k), g = 14, [c, x] = sheetCanvas(W, n(1890)), day = () => stage({ span: 4, bg: 0xb9d3e0, ground: skin('concrete', { color: 0xc9c4b6 }) }), act = async (id, o) => { const P = createCharacter({ ...PEOPLE[id], ...o }); await P.ready; return P; }, run = (P, t) => { for (let i = 0; i < t * 60; i++) P.step(1 / 60); };
  const put = async (st, cam, X, Y, w, h, look = 'anime') => { const im = new Image(); im.src = await draw(st, cam(w, h), n(w) * 2, n(h) * 2, { look }); await im.decode(); x.drawImage(im, n(X), n(Y), n(w), n(h)); };
  const near = (P, yaw, d, { up = -.012, pitch = 3, fov = 22 } = {}) => (w, h) => { P.root.updateMatrixWorld(true); const m = V(0, 0, 0).setFromMatrixPosition(P.bones.Head.matrixWorld), r = P.frame.H.k, a = yaw * PI / 180, e = pitch * PI / 180, D = d * r * 1.6; m.y += .09 * r; return persp(w, h, [m.x + Math.sin(a) * Math.cos(e) * D, m.y + Math.sin(e) * D, m.z + Math.cos(a) * Math.cos(e) * D], [m.x, m.y + up * r, m.z], fov); };
  // ทั้งตัว
  const A = day(), three = [['tawan', 'fold', { happy: .35 }], ['praew', 'wave', { happy: .7 }], ['mook', 'cheer', { delight: .8 }]]; for (const [i, [id, pose, feel]] of three.entries()) { const P = await act(id); P.play(pose, { fade: 0 }); P.feel(feel); run(P, 1.5); at(P.root, (i - 1) * .86, i === 1 ? .1 : -.1, (1 - i) * .16); A.s.add(P.root); } await put(A, (w, h) => persp(w, h, [.1, 1.15, 7.4], [.1, .93, 0], 17), g, g, 1160, 980);
  // หน้าใกล้
  const B = day(), q = await act('mook'); q.feel({ happy: .8 }); run(q, 1); B.s.add(q.root); await put(B, near(q, -24, .84, { up: -.02 }), 1160 + 2 * g, g, 2000 - 1160 - 3 * g, 980);
  // หกอารมณ์: เปลือกตา ลูกตา และริมฝีปากขยับที่ตัวโมเดล
  const F = day(), p = await act('praew'), list = ['happy', 'laugh', 'surprised', 'angry', 'sob', 'sleepy'], w = (2000 - 7 * g) / 6; F.s.add(p.root); for (const [i, m] of list.entries()) { p.express(m); run(p, .8); await put(F, near(p, 8, .66), g + i * (w + g), 980 + 2 * g, w, 380); }
  // ตาข่ายของแพรว เฉียงกับข้าง: เบ้าตา จมูก ริมฝีปากเป็นรูปทรงจริง ผมเป็นช่อ
  const Y = 980 + 380 + 3 * g, h = 1890 - Y - g, wide = 760; p.express('neutral'); run(p, .8); const net = clay(p, { line: 0x3f3347, op: .3 }); net.traverse(m => { if (m.isMesh) m.material.emissive.copy(m.material.color).multiplyScalar(.3); }); F.s.add(net); p.root.visible = false; F.s.traverse(m => { if (m.geometry?.type === 'PlaneGeometry') m.visible = false; }); for (const [i, yaw] of [32, 90].entries()) await put(F, near(p, yaw, .84, { pitch: 0, up: -.004 }), g + i * (wide + g) / 2, Y, (wide - g) / 2, h, 'real');
  // หันกลับเร็วๆ ผมตามมาทีหลัง
  const T = day(), r = await act('praew'), times = [.1, .42, .62, .85, 1.5], v = (2000 - wide - 7 * g) / times.length; r.play('stand', { fade: 0 }); run(r, 1); T.s.add(r.root); let s = 0; for (const [i, e] of times.entries()) { for (; s < e; s += 1 / 60) { r.root.rotation.y = -.5 + Math.min(1, Math.max(0, (s - .15) / .45)) * PI; r.step(1 / 60); } await put(T, near(r, 0, 1.38, { up: -.11, fov: 24 }), wide + 2 * g + i * (v + g), Y, v, h); }
  for (const P of [p, q, r]) P.dispose(); return c.toDataURL('image/png');
}

// ผมที่ปั้นเป็นแผ่น: ผมจริง แผ่นละสี และแผ่นที่ดึงออกจากหัวให้เห็นกะโหลกเตี้ยข้างใน   หนึ่งแถวต่อหนึ่งคน
const sheets = (P, far) => { const g = new THREE.Group(), v = V(0, 0, 0), c = V(0, 0, 0).setFromMatrixPosition((P.root.updateMatrixWorld(true), P.bones.Head.matrixWorld)); c.y += .15 * P.frame.H.k; P.root.traverse(m => { const S = m.isMesh && m.geometry.attributes.strand; if (!S) return; const X = [], M = new Map(), T = m.geometry.index.array; for (let i = 0; i < S.count; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); X.push(v.clone()); } for (let t = 0; t < T.length; t += 3) { const k = S.getZ(T[t]); M.get(k)?.push(T[t], T[t + 1], T[t + 2]) ?? M.set(k, [T[t], T[t + 1], T[t + 2]]); }
  let n = 0; for (const L of M.values()) { const pts = L.map(i => X[i]), d = pts.reduce((a, q) => a.add(q), V(0, 0, 0)).divideScalar(pts.length).sub(c).multiplyScalar(far * (.75 + .9 * n / M.size)), f = new THREE.BufferGeometry().setFromPoints(pts.map(q => q.clone().add(d))); f.computeVertexNormals(); const C = new THREE.Color().setHSL(n++ * .381966 % 1, .62, .42); g.add(new THREE.Mesh(f, new THREE.MeshStandardMaterial({ color: C, emissive: C, emissiveIntensity: .1, roughness: .85, side: THREE.DoubleSide }))); } }); return g; };
async function hairSheets(W) {
  const k = W / 2000, n = v => Math.round(v * k), g = 14, [w, h] = [(2000 - 4 * g) / 3, 560], [c, x] = sheetCanvas(W, n(3 * h + 4 * g));
  for (const [row, [id, yaw, d, up]] of [['praew', 34, 1, -.03], ['mook', 34, 1.45, -.085], ['tawan', 34, 1, -.03]].entries()) { const A = stage({ span: 4, bg: 0xb9d3e0, ground: skin('concrete', { color: 0xc9c4b6 }) }), P = createCharacter({ ...PEOPLE[id] }); await P.ready; P.express('neutral'); for (let i = 0; i < 60; i++) P.step(1 / 60); A.s.add(P.root); A.s.traverse(m => { if (m.geometry?.type === 'PlaneGeometry') m.visible = false; }); const H = P.frame.H.k, m = V(0, 0, 0).setFromMatrixPosition((P.root.updateMatrixWorld(true), P.bones.Head.matrixWorld)), a = yaw * PI / 180, hair = []; P.root.traverse(q => { if (q.geometry?.attributes.strand) hair.push(q); });
    const put = async (col, look, D) => { const im = new Image(), r = D * H * 1.6; im.src = await draw(A, persp(w, h, [m.x + Math.sin(a) * r, m.y + (.13 + up) * H + r * .1, m.z + Math.cos(a) * r], [m.x, m.y + (.13 + up) * H, m.z], 22), n(w) * 2, n(h) * 2, { look }); await im.decode(); x.drawImage(im, n(g + col * (w + g)), n(g + row * (h + g)), n(w), n(h)); };
    await put(0, 'anime', d * .74); for (const q of hair) q.visible = false; const bare = clay(P, { line: 0x3f3347, op: 0 }); bare.traverse(q => { if (q.isMesh) { q.material.emissive.copy(q.material.color).multiplyScalar(.3); q.material.color.multiplyScalar(.75); } }); A.s.add(bare); P.root.visible = false; for (const [col, far] of [[1, 0], [2, 1.1]]) { const s = sheets(P, far); A.s.add(s); await put(col, 'real', d * (far ? 1.15 : .74)); A.s.remove(s); } P.dispose(); }
  return c.toDataURL('image/png');
}
// แพรวใส่ชิ้นธรรมดา แล้วใส่ชุดอนิเมะ: ตรง เฉียง ข้าง ในสไตล์เดียวกัน
async function animeSet(W) {
  const k = W / 2000, n = v => Math.round(v * k), g = 14, top = 64, w = (2000 - 4 * g) / 3, h = 560, [c, x] = sheetCanvas(W, n(2 * (h + top) + g)), plain = { face: 'oval', nose: 'straight', hair: 'bob', eyes: 'bright', brows: 'thin', mouth: 'line', shape: { ...PEOPLE.praew.shape, anime: 0 } };
  for (const [row, [name, o]] of [['Ordinary parts', plain], ['The anime set', {}]].entries()) { const A = stage({ span: 4, bg: 0xb9d3e0, ground: skin('concrete', { color: 0xc9c4b6 }) }), P = createCharacter({ ...PEOPLE.praew, ...o }); await P.ready; P.feel({ happy: .3 }); for (let i = 0; i < 90; i++) P.step(1 / 60); A.s.add(P.root); A.s.traverse(m => { if (m.geometry?.type === 'PlaneGeometry') m.visible = false; }); word(x, name, n(34), W / 2, n(row * (h + top) + 46), W);
    P.root.updateMatrixWorld(true); const m = V(0, 0, 0).setFromMatrixPosition(P.bones.Head.matrixWorld), H = P.frame.H.k, r = .84 * 1.6 * H; for (const [i, yaw] of [0, 35, 90].entries()) { const im = new Image(), a = yaw * PI / 180; im.src = await draw(A, persp(w, h, [m.x + Math.sin(a) * r, m.y + .1 * H, m.z + Math.cos(a) * r], [m.x, m.y + .08 * H, m.z], 21), n(w) * 2, n(h) * 2, { look: 'anime' }); await im.decode(); x.drawImage(im, n(g + i * (w + g)), n(row * (h + top) + top), n(w), n(h)); } P.dispose(); }
  return c.toDataURL('image/png');
}

window.go = async () => {
  LIGHT.uSkyUp.value.setRGB(1.1, 1.2, 1.35); images(PHOTOS); await document.fonts.load('600 20px Label'); R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); document.body.append(R.domElement);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; const sky = createSky(); sky.u.uSun.value.set(-.5, .7, .6).normalize(); env = skyEnv(R, sky); style = createStyle(R, 'real');
};
const L = ['layer1', 'layer2', 'layer3'];
window.shots = { hero: W => hero(false, W), night: W => hero(true, W), ...Object.fromEntries(L.map((k, i) => [k, W => layers(i + 1, W)])), 'tile-styles': looks, 'car-parts': apart, 'car-stickers': stickers, 'characters-anime': anime, 'characters-anime-hair': hairSheets, 'characters-anime-parts': animeSet, 'ink-styles': inks, ...Object.fromEntries(Object.keys(SCENES).flatMap(s => Object.keys(LOOKS).map(k => [`look-${s}-${k}`, W => look(s, k, W)]))), ...Object.fromEntries(Object.keys(TILES).map(k => ['tile-' + k, W => tile(k, W)])),
  'parts-trees': async W => lineup(await rowsOf(TREES, t => tree(t.id), [7, 6, 7], [.8, 4.4], 2.4), W, { top: 14, step: 5 }),
  'parts-buildings': async W => sheet(STYLES.map(b => ({ id: b.id, note: `${b.floors} floor${b.floors > 1 ? 's' : ''}, ${buildingHeight(b.id, b.floors).toFixed(0)} m`, make: () => building(b.id, sample[b.id], { floors: b.floors, seed: 3 }) })), 4, W, { ratio: .8 }),
  'parts-props': W => sheet(PROPS.map(p => ({ id: p.id, make: () => { const g = new THREE.Group(); g.add(prop(p.id, p.tint?.[0])); return g; } })), 8, W),
  'parts-surfaces': W => sheet(SKINS.map(k => ({ id: k.id, note: `repeats every ${k.o.tile} m`, make: () => swatch(k) })), 6, W, { ratio: .74, dir: [.2, .3, 1] }),
  'parts-cars': W => sheet(pick.map((id, i) => ({ id, note: `${MODELS[id].L.toFixed(2)} m long`, make: () => car(id, { c: paint[i], met: .2 }) })), 4, W, { ratio: .56, dir: [.95, .3, 1] }),
  'parts-classics': W => sheet(CLASSICS.map(t => ({ id: t.id, note: `${size(classic(t.id)).getSize(V()).z.toFixed(2)} m long`, make: () => classic(t.id) })), 5, W, { ratio: .62, dir: [.95, .3, 1] }) };
