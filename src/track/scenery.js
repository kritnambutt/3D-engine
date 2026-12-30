// ฉากรอบสนามลองขับ: เนินเขา ทะเลสาบ ทะเล ผิวถนน ราว ป้าย ต้นไม้ นาข้าว ท่าเรือ และย่านตึกแถว
// ทุกอย่างวางจากแนวถนนใน course.js และถูกกันออกจากเขตถนนก่อนวาง จึงไม่มีอะไรล้ำเข้ามาในทางวิ่ง
// ตำแหน่งในไฟล์นี้เขียนเป็นพิกัดแผนที่ [ตะวันออก, เหนือ] = [−x, z] อ่านตรงกับแผนที่ย่อบนจอ
import * as THREE from 'three';
import { skin, plain, water } from '../assets/skins.js';
import { rng } from '../assets/trees.js';
import { town } from '../assets/buildings.js';
import { Mesher } from '../mesher.js';
import { createLand, createSite, hash, mix, noise, ramp, smooth } from './site.js';
const { min, max, abs, hypot, sin, cos, floor, round, PI } = Math;
const SEA = -1.2, HILLY = { forest: 1, view: .8, coast: .25, start: .05, garden: .08 }, PORT = [378, -46, 482, 121]; // PORT = ลานท่าเรือ [ตะวันตก, ใต้, ตะวันออก, เหนือ]

// ---------- พื้นดิน ----------
const shore = z => mix(536 + 9 * sin(z / 37) + 5 * sin(z / 13), PORT[2] - 4, smooth(170, 128, z) * smooth(-96, -52, z)), lake = (m, z) => 1 - hypot((m - 250) / 185, (z - 238) / 70) + (noise(m / 38, z / 38) - .5) * .22;
function nature(x, z, e, b, h) { const m = -x, rim = max(ramp(-40, -200, m), ramp(575, 720, z) * ramp(560, 440, m), ramp(-150, -260, z) * ramp(480, 380, m)); let y = b + h * smooth(5, 75, e) * (noise(x / 64, z / 64) * 30 + noise(x / 24, z / 24) * 7 - 11) + rim * (14 + 34 * noise(x / 70 + 5, z / 70)) + noise(x / 17, z / 17) * .5 * (1 - rim); y = max(y, -.25); if (z < PORT[3] + 30 && m > PORT[0] - 40) y = mix(y, .5, smooth(PORT[0] - 40, PORT[0] - 8, m) * smooth(PORT[3] + 30, PORT[3], z)); const k = smooth(-.1, .12, lake(m, z)); if (k) y = mix(y, -3.6, k); return mix(y, -8, smooth(-8, 26, m - shore(z))); }

// grass = หญ้าใบจริงบนไหล่ทางกี่กอต่อตารางเมตร (0 = มีแค่ผิวพื้น)
export function createScenery(course, { grass = 0 } = {}) {
  const firm = z => z === 'town' || z === 'port', land = createLand(course, { hills: HILLY, nature }), { count: N, step: ds, length, point } = course;
  const { root, R, add, lawn, hard, zones, GAP, ribbon, side, turf, paint, at, strip, off, kerbs, grid, painted, barriers, rest, things, put, by, signs, taken, trees, inside, claim, beside, spot, plot, grow, any, kin, avenue, wood, wall, finish } = createSite(course, land, { firm }); root.name = 'course';
  add(land.geo, lawn, 'land');
  const sea = add(new THREE.PlaneGeometry(5200, 5200), water(0x2c6470, {}, .35), 'water'); sea.rotation.x = -PI / 2; sea.position.set(-250, SEA, 230);

  // ---------- ผิวถนน ไหล่ทาง สีบนถนน ----------
  // ผิวถนน: ตรงที่ล้อวิ่งเข้มกว่า ริมถนนซีดกว่า
  const road = q => [1, .6, .33, 0, -.33, -.6, -1].map((k, i) => [k * (q.w + .12), q.y, [1.12, .9, .86, 1, .86, .9, 1.12][i]]);
  add(ribbon(road, z => z !== 'port'), skin('asphalt', {}, { vertexColors: true }), 'road'); add(ribbon(road, (z, i) => z === 'port' || zones[min(N, i + GAP)] === 'port' || zones[max(0, i - GAP)] === 'port'), skin('concrete', { color: 0x9b9a94, joint: [5, 5, .03, .1], stain: .7, macro: .4 }, { vertexColors: true }), 'yard');
  const verges = []; for (const s of [1, -1]) { const g = ribbon(q => side(q, s), z => !firm(z)); verges.push(g); add(g, lawn, 'verge'); add(ribbon(q => side(q, s), (z, i) => firm(z) || firm(zones[min(N, i + GAP)]) || firm(zones[max(0, i - GAP)])), hard, 'pavement'); }
  const W0 = 0xeceae2, YEL = 0xe3b02a;
  for (let s = 0; s < length; s += 4) { const q = point(s + 2), e = min(length, s + 4); if (q.zone === 'port') continue; for (const d of [1, -1]) strip(paint, s, e, p => d * (p.w - .26) + .07, p => d * (p.w - .26) - .07, W0); if (s > 24) { if (abs(q.k) > 1 / 130) for (const d of [.09, -.21]) strip(paint, s, e, off(d + .12), off(d), YEL); else if (s % 12 < 4) strip(paint, s, e, off(.07), off(-.07), YEL); } } kerbs(); grid();
  // ช่องจอดตู้ในท่าเรือ
  const yard = course.plan.filter(q => q.zone === 'port'); for (let s = yard[0].s0 + 18; s < yard.at(-1).s1 - 16; s += 6) for (const d of [1, -1]) { const q = point(s); if (q.w > 10) strip(paint, s, s + .16, off(d > 0 ? q.w - .5 : -q.w + 4), off(d > 0 ? q.w - 4 : -q.w + .5), YEL); } painted();

  barriers(z => firm(z) || z === 'start'); signs();
  by('start-gate', course.line + 1, 1e-3); { const g = things.at(-1), q = point(course.line + 1); Object.assign(g, { x: q.x, z: q.z, y: q.y, a: q.h }); }

  // ลานท่าเรือ
  const [pw, ps, pe, pn] = PORT, slab = new Mesher(); slab.prism([[-pw, ps], [-pw, pn], [-pe, pn], [-pe, ps]].map(p => p), -7, .735); { const m = slab.mesh(hard, 'quay'); m.castShadow = false; m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 3).fill(1), 3)); root.add(m); }
  // ตู้คอนเทนเนอร์: แถวริมถนนเรียงเป็นกำแพง ลานในเรียงเป็นบล็อกมีทางรถระหว่างกลาง
  const box = (m, n, y, turn) => things.push({ id: 'container', x: -m, z: n, y: .74 + y * 2.6, a: turn ? PI / 2 : 0, k: R() }), stack = (m, n, high, turn) => { if (land.beyond(-m, n) < (turn ? 7.6 : 7)) return; for (let y = 0; y < high; y++) box(m + (R() - .5) * .08, n + (R() - .5) * .1, y, turn); };
  for (const [n, h] of [[116.4, 3], [113.6, 4]]) for (let m = 392; m < 466; m += 12.5) stack(m, n, max(1, h - floor(R() * 2.4)), true); for (const m0 of [388, 408, 428, 448]) for (const n0 of [-32, 12, 56]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) stack(m0 + i * 2.62, n0 + j * 12.6 + 4, max(1, 4 - floor(R() * R() * 5)), false);
  put('port-crane', 473, -4, 0); put('port-crane', 473, 62, 0); for (const n of [-40, 28, 100]) { put('flood-mast', 403, n); put('flood-mast', 443, n); } for (const [m, n] of [[462, 104], [462, 98], [401, 100], [421, 50]]) put('car-pickup', m, n, 1.57);
  // เรือตู้สินค้าจอดเทียบท่า
  { const h = new Mesher(), deck = 6.2, f = (y, w, k) => [[-(492 + (13 - w)), -52 - k], [-(492 + (13 - w)), 96], [-(505), 118 + k], [-(518 - (13 - w)), 96], [-(518 - (13 - w)), -52 - k]].map(([x, z]) => [x, y, z]); const A = f(-3, 10.5, -5), B = f(1.2, 13, 0), C = f(deck, 13, 5); h.tint(0x8a2a22); for (let i = 0; i < 5; i++) h.quad(A[i], A[(i + 1) % 5], B[(i + 1) % 5], B[i]); h.tint(0x24435f); for (let i = 0; i < 5; i++) h.quad(B[i], B[(i + 1) % 5], C[(i + 1) % 5], C[i]); h.tint(0x5a5f60); h.tri(C[0], C[1], C[2]); h.tri(C[0], C[2], C[3]); h.tri(C[0], C[3], C[4]); h.tint(0xeceae3); for (const [w, l, y0, y1] of [[24, 13, deck, 22], [30, 7, 22, 25], [7, 6, 25, 30]]) h.prism([[-(505 - w / 2), -38 + l / 2], [-(505 + w / 2), -38 + l / 2], [-(505 + w / 2), -38 - l / 2], [-(505 - w / 2), -38 - l / 2]], y0, y1); const m = h.mesh(plain(0xffffff, { roughness: .6 }), 'ship'); root.add(m); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const n = 2 + floor(R() * 3); for (let y = 0; y < n; y++) things.push({ id: 'container', x: -(496.2 + i * 2.5), z: -20 + j * 12.9, y: deck + y * 2.6, a: 0, k: R() }); } }
  // ย่านตึกแถว: หน้าตึกขนานถนนทั้งสองฝั่ง ด้านหลังมีตึกสูงเป็นฉาก
  const blocks = [], T = course.plan.filter(q => q.zone === 'town'), t1 = T.at(-1).s1; for (const S of [1, -1]) for (let s = T[0].s0 - 6; s < t1 + 8;) { const w = 4 * (2 + floor(R() * 3)), r = beside(s + w / 2, S * 2.8, 11.5, w - .06); if (claim(r, 2.4, -.1)) { blocks.push({ style: 'shophouse', p: plot(r), floors: 3 + floor(R() * 3), seed: round(s) + S }); s += w; } else s += 2; }
  for (const [style, m, n, w, l, a, f] of [['apartment', 292, -118, 13, 26, 1.3, 7], ['condo', 330, -132, 18, 38, 1.3, 14], ['office', 400, -74, 22, 22, .2, 9], ['apartment', 306, -26, 13, 24, 1.3, 6], ['condo', 392, -128, 18, 36, .5, 17], ['apartment', 215, -146, 13, 28, 1.4, 8], ['hall', 414, 176, 26, 42, 1.5, 1]]) { const r = { x: -m, z: n, a, w, l }; if (claim(r, 5)) blocks.push({ style, p: plot(r), floors: f, seed: m, lite: true }); }
  for (const [s, d] of [[1470, 9], [1560, 12], [1655, 8], [1735, -11], [1790, -13], [2095, 10], [2210, 14], [2245, -12]]) { const r = beside(s, d, 8.5, 11); if (!claim(r, 5)) continue; blocks.push({ style: 'house', p: plot(r), floors: 2, seed: s }); for (let k = 0; k < 7; k++) { const a = R() * 6.28; grow(any(['mango', 'banana', 'coconut', 'banana', 'foxtail-palm']), r.x + cos(a) * 11, r.z + sin(a) * 11, .85 + R() * .3); } }
  const homes = town(blocks); homes.position.y = .12; root.add(homes);
  // นาข้าว: แปลงแบนมีคันนาคั่น บางแปลงเพิ่งปักดำ น้ำยังสะท้อนฟ้า
  { const rice = new Mesher(), wet = new Mesher(), a = .26; for (let i = -6; i < 8; i++) for (let j = -9; j < 9; j++) { const u = i * 25.4, v = j * 16.6, r = { x: -104 + cos(a) * u + sin(a) * v, z: 42 - sin(a) * u + cos(a) * v, a, w: 24, l: 15.2 }; if (-r.x < 20 || -r.x > 186 || r.z < -62 || r.z > 148 || !claim(r, 4)) continue; const P = [[.5, .5], [.5, -.5], [-.5, -.5], [-.5, .5]].map(([u, v]) => spot(r, u, v)), y = max(...P.map(p => land.height(...p))) + .06, pond = R() < .2, g = pond ? wet : rice; g.tint(pond ? 0x8a9a86 : any([0x9fb845, 0x8aa83a, 0xb4bf55, 0x7f9f3a, 0xc6bd58])); g.prism(P, y - 1.6, pond ? y - .12 : y + .16); } for (const [g, m, n] of [[rice, skin('turf', { color: 0xffffff, tile: 1.7, bump: 1, vary: .9 }), 'rice'], [wet, water(0xffffff, {}, .12), 'pond']]) if (g.p.length) { const x = g.mesh(m, n); x.castShadow = false; root.add(x); } }
  // เจดีย์บนเนิน เห็นได้ตั้งแต่ทางตรง
  { const m = 138, n = 414; put('chedi', m, n); taken.push({ x: -m, z: n, a: 0, w: 16, l: 16 }); }

  // ---------- เสาไฟฟ้า สายไฟ ไฟถนน ธง และของบนทางเท้า ----------
  const Z = Object.fromEntries(['start', 'forest', 'view', 'coast', 'port', 'farm', 'town', 'garden'].map(z => { const L = course.plan.filter(q => q.zone === z); return [z, [L[0].s0, L.at(z === 'start' ? 0 : -1).s1]]; })), post = (id, s, d, turn = PI / 2, o) => { const t = by(id, s, d, turn, o); taken.push({ x: t.x, z: t.z, a: t.a, w: 1.2, l: 1.2 }); return t; }, wire = [];
  const hang = (a, b, spots, sag) => { for (const [z, y] of spots) { const p = t => { const k = hypot(b.x - a.x, b.z - a.z) * sag * 4 * t * (1 - t); return [mix(a.x + sin(a.a) * z, b.x + sin(b.a) * z, t), mix(a.y, b.y, t) + y - k, mix(a.z + cos(a.a) * z, b.z + cos(b.a) * z, t)]; }; for (let i = 0; i < 8; i++) wire.push(...p(i / 8), ...p((i + 1) / 8)); } };
  { let last = null; for (let s = Z.farm[0] + 14; s < Z.town[1]; s += 27) { const t = post('power-pole', s, firm(point(s).zone) ? 1 : 1.5); if (last) { hang(last, t, [-1.05, -.35, .35, 1.05].flatMap(z => [[z, 11.25], [z, 10.25]]), .02); hang(last, t, [[.3, 6.9], [.36, 6.7], [.28, 6.5], [.33, 6.3]], .032); } last = t; } }
  { let last = null; for (const [m, n] of [[-46, 150], [40, 152], [126, 150], [212, 146], [292, 150], [366, 176]]) { put('pylon', m, n, PI / 2 + .1); const t = things.at(-1); t.a = 0; taken.push({ x: t.x, z: t.z, a: 0, w: 9, l: 9 }); if (last) { const dx = t.x - last.x, dz = t.z - last.z, l = hypot(dx, dz); for (const [k, y] of [[5, 23.1], [-5, 23.1], [6.4, 27.6], [-6.4, 27.6], [5, 32.1], [-5, 32.1]]) { const p = q => [mix(last.x, t.x, q) + k, mix(last.y, t.y, q) + y - l * .03 * 4 * q * (1 - q), mix(last.z, t.z, q)]; for (let i = 0; i < 12; i++) wire.push(...p(i / 12), ...p((i + 1) / 12)); } } last = t; } }
  for (let s = 30; s < 262; s += 34) post('lamp-post', s, -1.1); for (let s = Z.town[0] + 12; s < Z.town[1]; s += 26) post('lamp-post', s, -.8); for (let s = Z.coast[0] + 20; s < Z.coast[1]; s += 38) post('lamp-post', s, -1.1);
  for (let i = -5; i < 9; i++) for (const d of [1, -1]) by('flag-rim', course.line + i * 8, d * 1.2, PI / 2, { c: [0xc6362c, 0xf4f2ea, 0x2f63a8][(i + 6) % 3], s: 1.25 }); for (const d of [2.4, -2.4]) by('flag-th', course.line + 1, d, 0, { s: 1.3 }); for (let i = 0; i < 6; i++) by('banner', course.line + 80 + i * 5, 1.3, PI / 2, { s: 1.4 });
  for (let s = Z.town[0]; s < Z.town[1]; s += 5.5) for (const d of [1, -1]) if (R() < .5) by(any(['food-stall', 'motorbike', 'planter', 'planter', 'bin', 'motorbike']), s + R() * 2, d * (1.7 + R() * .4), R() * .3 + (d > 0 ? PI : 0));
  for (let i = 0; i < 90; i++) { const s = mix(Z.view[0], Z.coast[1], R()), d = 5 + R() * 40, q = point(s), x = q.x + cos(q.h) * (q.l + d), z = q.z - sin(q.h) * (q.l + d); if (land.beyond(x, z) < 3) continue; const a = R() * 6, k = .8 + R() * R() * 3.4, r = k * .8, H = [0, 1, 2, 3, 4, 5, 6, 7].map(j => rest(x + cos(j * PI / 4) * r, z + sin(j * PI / 4) * r)), gx = (H[0] - H[4]) / 2 / r, gz = (H[2] - H[6]) / 2 / r, y = min(...H.map((h, j) => h - (gx * cos(j * PI / 4) + gz * sin(j * PI / 4)) * r)); things.push({ id: 'boulder', x, z, y: max(y, rest(x, z) - .3 * k) - .03 * k, a, s: k, up: [-gx, 1, -gz] }); } // หินเอียงตามเนิน ขอบฐานจึงไม่ลอยจากพื้น
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x22282c, transparent: true, opacity: .75 })); m.name = 'wires'; root.add(m); }

  // ---------- ต้นไม้ ----------
  avenue(6, 262, 17, [1], 7.5, ['rain-tree', 'rain-tree-young', 'rain-tree'], .92); avenue(12, 262, 13, [-1], 3.2, ['royal-palm']); avenue(...Z.garden, 9, [1, -1], 3.4, ['tabebuia', 'tabebuia', 'tabebuia', 'flame-tree']); avenue(Z.garden[1], length - 4, 10, [1], 4, ['golden-shower', 'flame-tree']);
  wall(Z.forest[0] - 4, Z.forest[1] + 16, [1, -1], ['oak', 'hornbeam', 'beech'], ['spruce', 'beech', 'spruce'], { rows: 5, from: 3.6 }); wood(Z.forest[0] - 8, Z.forest[1] + 20, 900, 62, ['padauk', 'bungur', 'black-afara', 'bamboo', 'banyan', 'sea-almond'], 1.05); wood(...Z.view, 110, 60, ['golden-shower', 'flame-tree', 'black-afara', 'padauk', 'bungur']);
  avenue(Z.coast[0], Z.coast[1], 11, [1], 4.5, ['coconut'], 1, .8); wood(...Z.coast, 70, 34, ['coconut', 'sea-almond']); wood(...Z.farm, 170, 46, ['coconut', 'banana', 'bamboo', 'mango', 'rain-tree-young']); wood(Z.garden[0], length, 60, 40, ['mango', 'golden-shower', 'rain-tree-young', 'flame-tree']);
  for (let i = 0; i < 260; i++) { const s = R() * length, q = point(s), S = R() < .5 ? 1 : -1, d = (S > 0 ? q.l : q.r) + 1 + R() * 2.5; if (!firm(q.zone)) grow('shrub-ixora', q.x + cos(q.h) * S * d, q.z - sin(q.h) * S * d, .7 + R() * .6, .8); }
  // ป่าบนเนินรอบนอก
  const wild = [], B = land.box; for (let i = 0; i < 5200 && wild.length < 620; i++) { const x = mix(B[0], B[2], R()), z = mix(B[1], B[3], R()), y = land.height(x, z); if (y < 2.5 || noise(x / 58 + 3, z / 58) < .46 || land.beyond(x, z) < 46 || taken.some(t => inside(t, x, z, 5)) || wild.some(t => hypot(t.x - x, t.z - z) < 6)) continue; wild.push({ id: kin(['padauk', 'bungur', 'black-afara', 'padauk', 'bamboo'], x, z), x, z, y: y - .2, s: .95 + R() * .55, a: R() * 6.28, k: R() }); }
  if (grass) for (const g of verges) turf(g, grass); return Object.assign(finish(wild), { blocks });
}
