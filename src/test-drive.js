// หน้าลองขับ: ลานกว้างเรียบ ทางตรง วงกลมไถล และกรวยสลาลม ขับได้ทุกรุ่นในคลัง   test-drive.html#<ชื่อรุ่น>   ?lang=en = ภาษาอังกฤษ
import * as THREE from 'three';
import { PHOTOS } from './look/photos.js';
import { images, LIGHT } from './look/surface.js';
import { createSky, skyEnv } from './look/sky.js';
import { createSun, SUN } from './look/light.js';
import { skin, plain } from './assets/skins.js';
import { propGeometry, propMaterial } from './assets/props.js';
import { MODELS } from './vehicles/models.js';
import { COLORS } from './vehicles/live.js';
import { buildRig, createDrive } from './vehicles/rig.js';
import { BRAKE } from './vehicles/look.js';
const EN = new URLSearchParams(location.search).get('lang') === 'en', $ = s => document.querySelector(s), { min, max, abs, sin, cos, round, PI } = Math;
const T = EN ? {
  title: 'Test drive', car: 'Car', specs: 'Specs behind this car', back: '← 3D library', kmh: 'km/h', rpm: 'rpm', gas: 'Gas', brake: 'Brake', hand: 'Handbrake', fwd: 'Fwd', rev: 'Back', left: 'Left', right: 'Right', pad: 'Driving controls', show: 'Controls', cam: "Driver's view", reset: 'Start again', steer: 'Steering help', esc: 'Stability',
  go: 'Click here to drive', keys: 'W or ↑ is the gas. S or ↓ is the brake, and reverse once you have stopped. A D or ← → steer. Space is the handbrake. To drift, hold the steering, pull Space, then stay on the gas. R starts again, C switches to the driver\'s view, H hides the on-screen controls.', s: 'published', e: 'estimate', none: 'No published figures for this car yet. Every value is worked out from its type and size.', src: 'Published figures come from', tires: 'Grip in use at each wheel',
  rows: { kw: 'Power', nm: 'Torque', drive: 'Drive', box: 'Gearbox', kg: 'Weight', front: 'On front wheels', sf: 'Front suspension', sr: 'Rear suspension', spring: 'Springs', tire: 'Tyres', grip: 'Tyre class', cd: 'Air drag area', vmax: 'Top speed', t100: '0–100 claimed' }, hp: 'hp', kgu: 'kg', m2: 'm²', sec: 's', kinds: { eco: 'low resistance', touring: 'touring', sport: 'sport', uhp: 'high performance', slick: 'racing', 'all-terrain': 'all-terrain' },
  drv: { fwd: 'front', rwd: 'rear', awd: 'all wheels', '4x4': 'four wheels', evf: 'electric, front', evr: 'electric, rear', eva: 'electric, front and rear' }, boxes: { manual: 'manual', auto: 'automatic', dct: 'dual clutch', cvt: 'CVT', single: 'single speed', rear2: 'single speed, rear 2-speed' }, sp: '-speed',
  susp: { macpherson: 'MacPherson strut', 'double-wishbone': 'double wishbone', 'multi-link': 'multi-link', 'twist-beam': 'twist beam', 'coil-live-axle': 'solid axle, coils', 'leaf-live-axle': 'solid axle, leaves' },
} : {
  title: 'ลองขับ', car: 'รถ', specs: 'สเปกที่ใช้คำนวณ', back: '← คลัง 3D', kmh: 'กม./ชม.', rpm: 'รอบ', gas: 'เร่ง', brake: 'เบรก', hand: 'เบรกมือ', fwd: 'หน้า', rev: 'หลัง', left: 'ซ้าย', right: 'ขวา', pad: 'ปุ่มบังคับรถ', show: 'ปุ่มบนจอ', cam: 'มุมมองคนขับ', reset: 'เริ่มใหม่', steer: 'ช่วยเลี้ยว', esc: 'กันท้ายปัด',
  go: 'คลิกตรงนี้แล้วขับได้เลย', keys: 'W หรือ ↑ เร่ง · S หรือ ↓ เบรก หยุดแล้วกดต่อคือถอยหลัง · A D หรือ ← → เลี้ยว · Space เบรกมือ · ดริฟต์: กดเลี้ยวค้าง ดึง Space แล้วเหยียบคันเร่งค้าง · R เริ่มใหม่ · C มุมมองคนขับ · H ซ่อนปุ่มบนจอ', s: 'เผยแพร่', e: 'ประมาณ', none: 'รุ่นนี้ยังไม่มีตัวเลขเผยแพร่ในคลัง ทุกค่าคำนวณจากชนิดและขนาดรถ', src: 'ตัวเลขเผยแพร่มาจาก', tires: 'แรงยึดที่ใช้อยู่ของแต่ละล้อ',
  rows: { kw: 'กำลัง', nm: 'แรงบิด', drive: 'ขับเคลื่อน', box: 'เกียร์', kg: 'น้ำหนัก', front: 'ลงล้อหน้า', sf: 'ช่วงล่างหน้า', sr: 'ช่วงล่างหลัง', spring: 'สปริง', tire: 'ยาง', grip: 'กลุ่มยาง', cd: 'พื้นที่ต้านลม', vmax: 'ความเร็วสูงสุด', t100: '0–100 ที่บอกไว้' }, hp: 'แรงม้า', kgu: 'กก.', m2: 'ตร.ม.', sec: 'วิ', kinds: { eco: 'ประหยัดพลังงาน', touring: 'ทัวริ่ง', sport: 'สปอร์ต', uhp: 'สมรรถนะสูง', slick: 'รถแข่ง', 'all-terrain': 'ทุกสภาพถนน' },
  drv: { fwd: 'ล้อหน้า', rwd: 'ล้อหลัง', awd: 'สี่ล้อ', '4x4': 'สี่ล้อ เฟรมบันได', evf: 'ไฟฟ้า ล้อหน้า', evr: 'ไฟฟ้า ล้อหลัง', eva: 'ไฟฟ้า สี่ล้อ' }, boxes: { manual: 'ธรรมดา', auto: 'อัตโนมัติ', dct: 'คลัตช์คู่', cvt: 'CVT', single: 'เกียร์เดียว', rear2: 'หน้าเกียร์เดียว หลัง 2 สปีด' }, sp: ' สปีด',
  susp: { macpherson: 'แม็กเฟอร์สันสตรัท', 'double-wishbone': 'ปีกนกคู่', 'multi-link': 'มัลติลิงก์', 'twist-beam': 'คานบิด', 'coil-live-axle': 'เพลาแข็ง คอยล์สปริง', 'leaf-live-axle': 'เพลาแข็ง แหนบ' },
};
document.documentElement.lang = EN ? 'en' : 'th'; document.title = T.title; $('#car label').textContent = T.car; $('summary').textContent = T.specs; $('#back').textContent = T.back; $('#speed + span').textContent = T.kmh; $('#hint b').textContent = T.go; $('#hint span').textContent = T.keys; $('#tires').title = T.tires;
const signs = [...document.querySelectorAll('#stick i')], pedals = [...document.querySelectorAll('#pedals button')]; [T.fwd, T.rev, T.left, T.right].forEach((v, i) => { signs[i].textContent = v; }); pedals.forEach((b, i) => { b.append([T.hand, T.gas, T.brake][i], Object.assign(document.createElement('kbd'), { textContent: ['Space', 'W ↑', 'S ↓'][i] })); }); $('#stick').setAttribute('aria-label', T.pad);

// ---------- ฉาก ----------
images(PHOTOS); const canvas = $('canvas'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .2, 3000), sky = createSky(), dir = new THREE.Vector3(.38, .62, .68).normalize(); scene.add(sky.mesh); sky.u.uSun.value.copy(dir); scene.environment = skyEnv(renderer, sky); scene.fog = new THREE.Fog(0xb9c8d4, 120, 900);
const sun = createSun(scene, new THREE.Vector3(), 60, 2048); for (const [l, h] of [[sun.far, 60], [sun.near, 9]]) { l.color.set(0xffeccc); l.intensity = SUN.E; Object.assign(l.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 1, far: 1200 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.normalBias = h * .003; } LIGHT.uSkyUp.value.setRGB(1.1, 1.2, 1.35);
// พื้นเลื่อนตามรถทีละช่วง ลายยึดกับโลก ลานจึงไม่มีขอบให้ตก
const floor = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), skin('asphalt')); floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
const paint = plain(0xe9e7df, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), PAD = { x: 75, z: 40, r: 30 };
{ const at = new THREE.Object3D(), M = []; const line = (x, z, w, l) => { at.position.set(x, .004, z); at.rotation.set(-PI / 2, 0, 0); at.scale.set(w, l, 1); at.updateMatrix(); M.push(at.matrix.clone()); };
  // ทางตรง 1.2 กม. เส้นขวางทุก 100 เมตร
  for (let z = -20; z < 1200; z += 12) line(0, z + 1.5 + 6, .15, 4); for (const x of [-7, 7]) line(x, 590, .15, 1220); for (let z = 0; z <= 1200; z += 100) line(0, z, 14, z ? .3 : .8);
  const I = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), paint, M.length); M.forEach((m, i) => I.setMatrixAt(i, m)); I.receiveShadow = true; I.frustumCulled = false; scene.add(I);
  for (const r of [PAD.r, PAD.r + 10]) { const g = new THREE.Mesh(new THREE.RingGeometry(r - .1, r + .1, 128), paint); g.rotation.x = -PI / 2; g.position.set(PAD.x, .004, PAD.z); g.receiveShadow = true; scene.add(g); } }
// กรวย: ชนแล้วกระเด็น เริ่มใหม่แล้วกลับที่เดิม
const HOME = []; for (let i = 0; i < 12; i++) HOME.push([-40, 20 + i * 18]); for (let i = 0; i < 24; i++) HOME.push([PAD.x + cos(i / 12 * PI) * (PAD.r - .6), PAD.z + sin(i / 12 * PI) * (PAD.r - .6)]); for (let z = 100; z <= 1200; z += 100) HOME.push([-8, z], [8, z]);
const cones = new THREE.InstancedMesh(propGeometry('cone'), propMaterial(), HOME.length), O = new THREE.Object3D(); cones.castShadow = cones.receiveShadow = true; cones.frustumCulled = false; scene.add(cones); let C = [];
const put = i => { const c = C[i]; O.position.set(c.x, c.y, c.z); O.rotation.set(c.tip * cos(c.a), 0, -c.tip * sin(c.a)); O.updateMatrix(); cones.setMatrixAt(i, O.matrix); cones.instanceMatrix.needsUpdate = true; };
function hit(dt, s, m) { const c = cos(s.yaw), n = sin(s.yaw); C.forEach((q, i) => { const dx = q.x - s.x, dz = q.z - s.z, side = dx * c - dz * n, along = dx * n + dz * c; if (!q.v && s.speed > .3 && abs(side) < m.W / 2 + .12 && abs(along) < m.L / 2 + .12) { q.v = min(14, s.speed * .9 + 1); q.a = s.yaw + s.slide + (side > 0 ? .35 : -.35); q.up = min(3.5, s.speed * .16); } if (!q.v) return; q.x += sin(q.a) * q.v * dt; q.z += cos(q.a) * q.v * dt; q.up -= 9.8 * dt; q.y = max(0, q.y + q.up * dt); if (!q.y) { q.up = 0; q.v = max(0, q.v - 7 * dt); } q.tip = min(PI / 2, q.tip + 6 * dt); q.y = max(q.y, q.tip / PI * .3); put(i); if (!q.v) q.v = 0; }); }

// ---------- รถ ----------
const ids = Object.keys(MODELS), brands = Map.groupBy ? Map.groupBy(Object.values(MODELS), m => m.brand) : Object.values(MODELS).reduce((a, m) => a.set(m.brand, [...a.get(m.brand) || [], m]), new Map()), pick = $('#pick'); let rig, drive, model, st = 0, gas = 0, clock = 0, best = 0;
for (const [b, list] of [...brands].sort((a, b) => a[0].localeCompare(b[0]))) { const g = document.createElement('optgroup'); g.label = b; for (const m of list) g.append(new Option(m.name.startsWith(b) ? m.name : `${b} ${m.name}`, m.id)); pick.append(g); }
const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
function load(id) { if (!MODELS[id]) id = 'toyota-gr'; if (rig) { scene.remove(rig.root); rig.dispose(); } model = MODELS[id]; const [c, met] = COLORS[ids.indexOf(id) % COLORS.length], aids = drive?.aids; rig = buildRig(model, { c, met }); drive = createDrive(rig, aids); shell(); scene.add(rig.root); pick.value = id; sheet(rig.settings); restart(); if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id); }
function restart() { drive.reset({ z: 2 }); st = gas = clock = best = 0; $('#run').textContent = ''; C = HOME.map(([x, z]) => ({ x, z, y: 0, v: 0, up: 0, a: 0, tip: 0 })); C.forEach((_, i) => put(i)); eye.set(0, 0, 0); }
function sheet(p) { const R = T.rows, F = p.from, A = p.vehicle.axles, V = p.vehicle, n = v => v.toLocaleString('en'), t = A.map(a => a.tire), sizes = [...new Set(t.map(x => x.size).filter(Boolean))].join(' · '), split = /^(awd|4x4|eva)$/.test(p.drv) && !p.motors ? ` ${round(A[0].driveShare * 100)}:${round(A[1].driveShare * 100)}` : '', gears = p.gearbox && p.power.box !== 'cvt' ? ` ${p.gearbox.ratios.length}${T.sp}` : '';
  const rows = [['kw', `${n(p.power.kw)} kW (${n(round(p.power.kw * 1.35962))} ${T.hp})`, F.kw], ['nm', `${n(p.power.nm)} Nm`, F.nm], ['drive', T.drv[p.drv] + split, split ? F.share : ''], ['box', T.boxes[p.motors?.some(q => q.gearRatios) ? 'rear2' : p.power.box] + gears, F.gears === 's' && F.fd !== 'e' ? 's' : 'e'], ['kg', `${n(V.mass)} ${T.kgu}`, F.kg], ['front', `${round((V.centerOfMass[2] / model.WB + .5) * 100)}%`, F.front], ['sf', T.susp[p.suspension[0]], F.susp], ['sr', T.susp[p.suspension[1]], F.susp], ['spring', A.map(a => round(a.springRate / 1000)).join(' / ') + ' N/mm', F.spring], sizes && ['tire', sizes, F.tire], ['grip', T.kinds[t[0].kind], F.grip], ['cd', `${V.dragArea.toFixed(2)} ${T.m2}`, F.cd], V.speedLimit && ['vmax', `${n(V.speedLimit)} ${T.kmh}`, F.vmax], p.claims.t100 && ['t100', `${p.claims.t100} ${T.sec}`, 's']].filter(Boolean);
  $('table').replaceChildren(...rows.map(([k, v, f]) => { const r = document.createElement('tr'), d = el('td', v); if (f) d.append(el('span', T[f], f)); r.append(el('td', R[k]), d); return r; }));
  const s = $('#src'); if (!p.claims.src) s.textContent = T.none; else { s.replaceChildren(`${EN ? '' : p.claims.of + ' · '}${T.src} `); p.claims.src.forEach((u, i) => { const a = el('a', new URL(u).hostname.replace(/^www\./, '')); a.href = u; a.target = '_blank'; a.rel = 'noopener'; s.append(i ? ', ' : '', a); }); } }

// ---------- ควบคุม ----------
const KEY = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hand' }, on = {}, hint = $('#hint');
// กดปุ่มตอนโฟกัสอยู่ที่ช่องเลือกหรือปุ่มบนจอ ให้ของนั้นทำงานตามปกติ
const busy = e => e.target.closest?.('select') || e.code === 'Space' && e.target.closest?.('button,a,summary');
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || busy(e)) return; if (e.code === 'KeyR') restart(); else if (e.code === 'KeyH' || e.code === 'KeyC') { if (!e.repeat) e.code === 'KeyH' ? show(!shown) : seat(!inside); return; } else if (KEY[e.code]) { on[KEY[e.code]] = 1; e.preventDefault(); } else return; hint.hidden = true; });
addEventListener('keyup', e => { if (KEY[e.code]) on[KEY[e.code]] = 0; });
// หน้าเว็บเอกสารฝังหน้านี้ไว้ในกรอบ ต้องคลิกก่อนปุ่มจึงมาถึง  ออกนอกกรอบแล้วปล่อยทุกปุ่ม ไม่ให้รถวิ่งค้าง
const wake = () => { hint.hidden = true; focus(); canvas.focus?.(); }; hint.onclick = canvas.onpointerdown = wake; addEventListener('blur', () => { for (const k in on) on[k] = 0; drop(); for (const k in held) held[k] = 0; if (!touch.matches) hint.hidden = false; });
const touch = matchMedia('(pointer: coarse)'), mode = () => { hint.hidden = touch.matches; }; touch.onchange = mode; mode();
// จอย: ซ้ายขวาคือพวงมาลัย ขึ้นลงคือเร่งกับเบรก  แต่ละปุ่มจำ pointerId ของตัวเอง จึงกดพร้อมกันหลายนิ้วได้
const stick = $('#stick'), knob = $('#knob'), pad = { x: 0, y: 0, id: null }, dead = (v, d) => Math.sign(v) * max(0, abs(v) - d) / (1 - d);
const aim = e => { const b = stick.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / 56, y = (b.top + b.height / 2 - e.clientY) / 56, l = max(1, Math.hypot(x, y)); pad.x = dead(x / l, .14); pad.y = dead(y / l, .3); }, drop = () => { pad.id = null; pad.x = pad.y = 0; stick.classList.remove('on'); };
stick.onpointerdown = e => { if (pad.id !== null) return; e.preventDefault(); wake(); pad.id = e.pointerId; stick.setPointerCapture(pad.id); stick.classList.add('on'); aim(e); }; stick.onpointermove = e => { if (e.pointerId === pad.id) aim(e); }; stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = e => { if (e.pointerId === pad.id) drop(); };
const held = {}; for (const b of pedals) { const k = b.dataset.k; let me = null; b.onpointerdown = e => { if (me !== null) return; e.preventDefault(); wake(); me = e.pointerId; b.setPointerCapture(me); held[k] = 1; }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => { if (e.pointerId === me) { me = null; held[k] = 0; } }; b.oncontextmenu = e => e.preventDefault(); }
// สิ่งที่กดอยู่จริงตอนนี้ รวมทุกทาง 0 ถึง 1  ใช้ทั้งขับรถและจุดไฟบนปุ่ม
const press = k => max(on[k] || 0, held[k] || 0, k === 'up' ? pad.y : k === 'down' ? -pad.y : k === 'left' ? -pad.x : k === 'right' ? pad.x : 0);
const lights = () => { const v = ['up', 'down', 'left', 'right'].map(press); signs.forEach((e, i) => e.classList.toggle('on', v[i] > 0)); for (const b of pedals) b.classList.toggle('on', press(b.dataset.k) > 0); knob.style.transform = `translate(${st * 20}px,${(v[1] - v[0]) * 20}px)`; };
// ซ่อนหรือโชว์ปุ่มบนจอ จำไว้ข้ามครั้ง  ปุ่มสลับอยู่นอกจอย จึงเรียกกลับได้เสมอแม้ไม่มีคีย์บอร์ด
const recall = k => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v ? 1 : 0); } catch { /* โหมดส่วนตัวบางแบบไม่ให้จำ */ } };
let shown = true, inside = false; const camBtn = el('button', T.cam), eyeBtn = el('button', T.show), key = (b, k) => b.append(Object.assign(document.createElement('kbd'), { textContent: k })); key(eyeBtn, 'H'); key(camBtn, 'C');
const show = v => { shown = v; $('#pad').hidden = !v; eyeBtn.setAttribute('aria-pressed', v); drop(); for (const k in held) held[k] = 0; keep('drive-pad', v); }; show(recall('drive-pad') !== '0');
// นั่งในรถ: ปิดตารางสเปกไม่ให้บังทาง
const seat = v => { inside = v; document.body.classList.toggle('inside', v); camBtn.setAttribute('aria-pressed', v); $('details').open = !v && innerWidth > 900; keep('drive-cam', v); size(); if (rig) shell(); };
// นั่งข้างในไม่ควรเห็นท่อโครงเก๋งซึ่งอยู่หลังผ้าบุ  รถแข่งไม่มีผนังห้องเครื่อง จึงซ่อนเครื่องกับเฟรมด้วย
const shell = () => { const v = !inside; rig.show(model.type === 'race' ? { cage: v, drive: v, frame: v } : { cage: v }); };
const done = e => e.detail && e.currentTarget.blur(); // กดด้วยเมาส์แล้วคืนโฟกัส ปุ่ม Space จะได้เป็นเบรกมือ
for (const [k, n] of [['abs', 'ABS'], ['tc', 'TC'], ['esc', T.esc], ['steer', T.steer]]) { const b = el('button', n); b.setAttribute('aria-pressed', true); b.onclick = e => { b.setAttribute('aria-pressed', drive.aids[k] = !drive.aids[k]); done(e); }; $('#aids').append(b); } { const b = el('button', T.reset); key(b, 'R'); b.onclick = e => { restart(); done(e); }; eyeBtn.onclick = e => { show(!shown); done(e); }; camBtn.onclick = e => { seat(!inside); done(e); }; $('#aids').append(camBtn, eyeBtn, b); }
pick.onchange = () => { load(pick.value); pick.blur(); wake(); }; addEventListener('hashchange', () => load(location.hash.slice(1)));
$('summary').addEventListener('click', done);

// ---------- วาด ----------
const AHEAD = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.07, PI, 0, 'YXZ')), neck = new THREE.Quaternion(), eye = new THREE.Vector3(), look = new THREE.Vector3(), go = (a, b, d) => a + max(-d, min(d, b - a)), tires = [...document.querySelectorAll('#tires b')], bar = $('#rpm i'); let head = 0, foot = 0, lean = 0;
function size() { renderer.setPixelRatio(min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = inside ? camera.aspect < 1 ? 78 : 60 : camera.aspect < 1 ? 66 : 50; camera.near = inside ? .04 : .2; camera.updateProjectionMatrix(); } addEventListener('resize', size);
function frame(dt) { st = press('right') - press('left'); const up = press('up'), down = press('down'), v = drive.state.v;
  // กดเร่งกับเบรกพร้อมกัน เบรกชนะ: ทิ้งคันเร่งทันทีแล้วกดเบรกเพิ่ม  เปลี่ยนแป้นก็ทิ้งแป้นเดิมก่อนเสมอ
  if (up && down) { foot = go(max(foot, gas * v < 0 ? abs(gas) : 0), max(up, down), dt * 6); gas = 0; } else { if (foot && down) gas = -foot; foot = 0; if (gas * (up - down) < 0) gas = 0; gas = go(gas, up - down, dt * 6); }
  BRAKE.value = go(BRAKE.value, foot || down && v > .5 || up && v < -.5 ? 1 : 0, dt * 12); lights(); const s = drive.step(dt, { throttle: gas, brake: foot, steer: st, handbrake: press('hand') }), g = rig.root, V = rig.settings; g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw; hit(dt, s, model);
  floor.position.set(round(s.x / 100) * 100, 0, round(s.z / 100) * 100); for (const l of [sun.far, sun.near]) { l.target.position.set(s.x, .5, s.z); l.position.copy(dir).multiplyScalar(500).add(l.target.position); l.target.updateMatrixWorld(); l.updateMatrixWorld(); l.shadow.needsUpdate = true; }
  // กล้องอยู่หลังรถ ล้อหลังไถลจริงเมื่อไรจึงหันไปตามทางที่รถวิ่ง (หัวรถ + มุมไถล) ให้เห็นมุมดริฟต์  เลี้ยวแคบตอนช้าล้อหลังไม่ไถล กล้องจึงไม่เหวี่ยง
  const tail = s.v > 3 ? (s.wheels[2].angle + s.wheels[3].angle) / 2 : 0, to = s.yaw + max(-.9, min(.9, tail)) * .8 * max(0, min(1, (abs(tail) - .14) / .2)), jump = !eye.lengthSq(), turn = Math.atan2(sin(to - head), cos(to - head)); head = jump ? to : head + turn * (1 - Math.exp(-dt * 9)); const d = model.L * 1.25 + 2.6 + min(2.5, s.speed * .035) + (lean += (max(-1.1, min(.8, s.ax * .12)) - lean) * (1 - Math.exp(-dt * 3))); /* เบรกแล้วกล้องเข้าใกล้ เร่งแล้วถอยห่าง */ eye.set(s.x - sin(head) * d, model.H + .9, s.z - cos(head) * d); look.set(s.x + sin(head) * 2, model.H * .62, s.z + cos(head) * 2); camera.position.copy(eye); camera.lookAt(look);
  // ตาคนขับติดกับตัวถัง แต่คอช่วยรับไว้ครึ่งหนึ่ง: ห้องโดยสารโคลงเต็มที่ เส้นขอบฟ้าเอียงแค่ครึ่งเดียว ไม่เวียนหัว
  if (inside) { const b = rig.body; g.updateMatrixWorld(true); camera.position.set(...rig.C.eye).applyMatrix4(b.matrixWorld); camera.quaternion.copy(g.quaternion).multiply(neck.identity().slerp(b.quaternion, .5)).multiply(AHEAD); }
  const auto = V.power.box === 'single' || V.power.box === 'cvt', top = V.engine ? V.engine.maxRpm : V.motors[0].maxRpm; $('#speed').textContent = round(s.speed * 3.6); $('#gear').textContent = s.gear < 0 ? 'R' : auto ? 'D' : s.gear; bar.style.width = min(100, s.rpm / top * 100) + '%'; bar.className = s.rpm > top * .92 ? 'red' : ''; $('#rpmN').textContent = `${(round(s.rpm / 50) * 50).toLocaleString('en')} ${T.rpm}`;
  s.wheels.forEach((w, i) => { const u = w.N ? w.use : 0; tires[i].textContent = round(min(9.99, u) * 100) + '%'; tires[i].className = u > 1.25 ? 'slip' : u > .85 ? 'max' : ''; });
  // จับเวลา 0–100 เองทุกครั้งที่ออกจากหยุดนิ่ง
  if (s.speed < .3) { clock = 0; best = 0; } else if (!best && s.v > 0) { clock += dt; if (s.v >= 100 / 3.6) { best = clock; $('#run').textContent = `0–100 ${best.toFixed(1)} ${T.sec}`; } }
  renderer.render(scene, camera); }
seat(recall('drive-cam') === '1'); load(location.hash.slice(1)); let last = performance.now(); const loop = now => { const dt = min(.05, max(0, now - last) / 1e3); last = now; frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
window.__drive = { ids, load, on, frame, get state() { return drive.state; }, get rig() { return rig; } };
