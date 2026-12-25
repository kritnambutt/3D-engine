// ตรวจสนามลองขับแบบไม่ใช้เบราว์เซอร์: node tools/check-course.mjs [ชื่อรุ่น ...]   แบ่งงานตามจำนวนซีพียู ราว 20 วินาทีครบทุกรุ่น
// ตกเมื่อปลายสนามไม่ต่อกัน ถนนทับกันเอง มีของล้ำเข้าทางวิ่ง รถเด้งตอนวางบนเนิน หรือคอมพิวเตอร์ขับแล้วหลุดถนน ชนราว ไม่จบรอบ
import { spawn } from 'node:child_process'; import os from 'node:os';
import { MODELS } from '../src/vehicles/models.js';
import { platform } from '../src/vehicles/chassis.js';
import { createSim } from '../src/vehicles/physics.js';
import { createCourse } from '../src/track/course.js';
import { lap } from '../src/track/driver.js';
const [, me, ...args] = process.argv, part = args[0]?.startsWith('--part=') ? args.shift().slice(7).split('/').map(Number) : null, ids = args.length ? args : Object.keys(MODELS), course = createCourse(), { ground, near, point, count: N, step, length } = course, { abs, max, min, hypot, cos, sin, round } = Math;
for (const id of ids) if (!MODELS[id]) { console.error(`ไม่มีรุ่น ${id}`); process.exit(1); }

// วางรถบนทางลาดสี่แห่ง ทั้งตามถนนและขวางถนน ไม่กดปุ่มอะไรเลย 2 วินาที: ล้อห่างจากพื้นมากสุดเท่าไร และรถไหลไปไกลแค่ไหน
function park(pf) { const sim = createSim(pf), A = pf.vehicle.axles; let gap = 0, roll = 0; for (const s of [390, 600, 1050, 2110]) for (const turn of [0, Math.PI / 2]) { const p = point(s); let q = sim.reset({ x: p.x, z: p.z, yaw: p.h + turn }); for (let t = 0; t < 2; t += 1 / 60) { q = sim.step(1 / 60, {}, ground); roll = max(roll, hypot(q.x - p.x, q.z - p.z)); let y = 0; for (const a of A) y += ground(q.x + sin(q.yaw) * a.position, q.z + cos(q.yaw) * a.position) / A.length; gap = max(gap, abs(q.y - y)); } } return { gap, roll }; }
// ดริฟต์พลาดไปชนราว แล้วเหยียบคันเร่งต่อโดยไม่ถอยก่อน: ราวต้องพาหัวรถให้ขนานทาง ไม่หันกลับหลัง ไม่จอดคาราว   [จุดบนสนาม, กม./ชม., ดึงเบรกมือกี่วินาที, เลี้ยวขวา 1 ซ้าย −1, ยกคันเร่งตอนดึง]
const CRASH = [[30, 58, .6, 1, 0], [30, 58, 1.4, 1, 1], [1500, 75, 1, 1, 1], [1793, 88, .9, 1, 1]];
function rail(pf) { return CRASH.map(([at, kmh, H, side, lift]) => { const p = point(at), sim = createSim(pf); let q = sim.reset({ x: p.x, z: p.z, yaw: p.h, v: kmh / 3.6 }), hit = 0; for (let t = 0; t < H + 4.45; t += 1 / 60) { q = sim.step(1 / 60, { throttle: +!(lift && t > .3 && t < H + .55), steer: t < H + .55 ? side : 0, handbrake: +(t > .45 && t < H + .45) }, ground); hit = max(hit, q.bump); } return { v: q.speed * 3.6, ahead: cos(q.yaw - near(q.x, q.z).a), hit }; }); }
// งานของแต่ละซีพียู: ขับหนึ่งรอบสองแบบ คุมคันเร่งละเอียดหนึ่งครั้ง กดปุ่มแบบคีย์บอร์ดหนึ่งครั้ง
if (part) { ids.forEach((id, i) => { if (i % part[1] !== part[0]) return; const pf = platform(MODELS[id]), run = keys => lap(course, createSim(pf), pf, { keys }); console.log(JSON.stringify({ id, park: park(pf), rail: rail(pf), smooth: run(false), keys: run(true) })); }); process.exit(); }

const bad = [], must = (ok, msg) => { if (!ok) bad.push(msg); }, n = min(os.availableParallelism?.() ?? os.cpus().length, 8, ids.length), t0 = performance.now();
const work = Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => { const c = spawn(process.execPath, [me, `--part=${i}/${n}`, ...ids], { stdio: ['ignore', 'pipe', 'inherit'] }); let out = ''; c.stdout.on('data', d => { out += d; }); c.on('close', k => k ? no(new Error(`ตัวตรวจย่อยหยุดด้วยรหัส ${k}`)) : ok(out.trim().split('\n').filter(Boolean).map(l => JSON.parse(l)))); })));

// ---------- แนวถนน ----------
must(hypot(course.end[0] - course.X[0], course.end[1] - course.Z[0]) < .05, `ปลายสนามห่างจากจุดเริ่ม ${hypot(course.end[0] - course.X[0], course.end[1] - course.Z[0]).toFixed(2)} ม.`);
must(course.corners.length >= 20, `เหลือแค่ ${course.corners.length} โค้ง`);
{ let steep = 0, jump = 0, off = 0; for (let i = 0; i < N; i++) steep = max(steep, abs(course.Y[(i + 1) % N] - course.Y[i]) / step); must(steep < .14, `ทางชัน ${(steep * 100).toFixed(0)}%`);
  for (let i = 0; i < N; i += 3) for (let j = i + 60; j < N - max(0, 60 - i); j += 3) { const d = hypot(course.X[i] - course.X[j], course.Z[i] - course.Z[j]); if (d < 40 && d < max(course.L[i], course.R[i]) + max(course.L[j], course.R[j])) { must(false, `ถนนที่ ${round(i * step)} ม. ทับกับที่ ${round(j * step)} ม.`); i = j = N; } }
  for (let s = 0; s < length; s += 1.7) { const p = point(s); let was; for (let d = -p.r; d <= p.l; d += .05) { const x = p.x + cos(p.h) * d, z = p.z - sin(p.h) * d, y = ground(x, z); if (was !== undefined) jump = max(jump, abs(y - was)); was = y; off = max(off, abs(near(x, z).side - d)); } }
  must(jump < .03, `พื้นถนนกระโดด ${(jump * 1000).toFixed(0)} มม. ในระยะ 5 ซม.`); must(off < .05, `ตำแหน่งบนถนนคลาดไป ${(off * 100).toFixed(0)} ซม.`); }

// ---------- ของข้างทาง: ทุกจุดมุมของทุกชิ้น รวมกิ่งใบของต้นไม้ทุกต้น ต้องไม่อยู่ในช่องทางวิ่งที่สูง 4.2 เมตร ----------
const THREE = await import('three'), { createScenery } = await import('../src/track/scenery.js'), view = createScenery(course), flat = /^(land|road|yard|verge|pavement|paint|curb|water|quay)$/, m = new THREE.Matrix4(), v = new THREE.Vector3(), block = new Map(); let corners = 0; view.update(0, 0, null, 100);
view.root.traverse(o => { if (!o.isMesh || flat.test(o.name)) return; o.updateWorldMatrix(true, false); const P = o.geometry.attributes.position, many = o.isInstancedMesh; for (let i = 0; i < (many ? o.count : 1); i++) { if (many) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); if (abs(near(m.elements[12], m.elements[14]).side) > 45) continue; } else m.copy(o.matrixWorld);
  for (let j = 0; j < P.count; j++) { v.fromBufferAttribute(P, j).applyMatrix4(m); corners++; const p = near(v.x, v.z); if (abs(p.side) > course.W[p.i] + .1) continue; const up = v.y - ground(v.x, v.z); if (up > .2 && up < 4.2) block.set(o.name || o.parent.name || 'ของข้างทาง', round(course.along(p))); } } });
for (const [k, s] of block) must(false, `${k} ล้ำเข้าทางวิ่งที่ ${s} ม.`); must(view.trees > 1000, `ต้นไม้เหลือ ${view.trees} ต้น`);

// ---------- ผลการขับ ----------
const rows = (await work).flat(), show = r => ({ รุ่น: r.id, 'เวลา': r.smooth.t.toFixed(1), 'คีย์บอร์ด': r.keys.t.toFixed(1), 'เร็วสุด': round(r.smooth.top), 'โค้งกิ๊บ': round(r.smooth.hairpin), 'โค้งเร็ว': round(r.smooth.fast), 'ห่างขอบ ม.': min(r.smooth.room, r.keys.room).toFixed(1) });
for (const r of rows) { r.rail.forEach((q, i) => must(q.v > 25 && q.ahead > .5, `${r.id}: ชนราวที่ ${CRASH[i][0]} ม. แล้วเหยียบคันเร่งไปต่อไม่ได้ 4 วิหลังปล่อยเบรกมือได้ ${q.v.toFixed(0)} กม./ชม.${q.ahead < 0 ? ' หันกลับหลัง' : ''}`)); must(r.park.gap < .05, `${r.id}: วางบนเนินแล้วลอยหรือจม ${(r.park.gap * 100).toFixed(0)} ซม.`); must(r.park.roll < .05, `${r.id}: จอดบนเนินแล้วไหลเอง ${r.park.roll.toFixed(1)} ม. ใน 2 วิ`); for (const [k, name] of [['smooth', 'คอมพิวเตอร์'], ['keys', 'คีย์บอร์ด']]) { const q = r[k]; must(q.t > 0 && q.t < 300, `${r.id}: ${name}ขับไม่จบรอบ`); must(!q.hits, `${r.id}: ${name}ขับชนราว ${q.hits} ครั้ง`); must(!q.off, `${r.id}: ${name}ขับหลุดถนน ${q.off?.toFixed(1)} วิ`); must(q.lean < 8, `${r.id}: ${name}ขับแล้วท้ายออก ${q.lean?.toFixed(0)}° ทั้งที่ไม่ได้ดึงเบรกมือ`); } }
rows.sort((a, b) => a.smooth.t - b.smooth.t); console.table((rows.length > 16 ? [...rows.slice(0, 6), ...rows.slice(-6)] : rows).map(show));
if (!args.length) { const spread = rows.at(-1).smooth.t - rows[0].smooth.t, kinds = new Set(rows.map(({ smooth: q }) => [q.t.toFixed(1), round(q.top), round(q.hairpin), round(q.fast)].join())).size; must(spread > 20, `คันช้าสุดกับเร็วสุดห่างกันแค่ ${spread.toFixed(1)} วิ`); must(kinds > rows.length / 2, `ตัวเลขในตารางเทียบรถต่างกันแค่ ${kinds} แบบจาก ${rows.length} รุ่น`); }
console.log(`สนาม ${round(length)} ม. ${course.corners.length} โค้ง · ต้นไม้ ${view.trees} ต้น · ตรวจมุมของข้างทาง ${(corners / 1e6).toFixed(1)} ล้านจุด · ขับ ${rows.length} รุ่น รุ่นละสองรอบ ท้ายออกมากสุด ${max(...rows.flatMap(r => [r.smooth.lean, r.keys.lean])).toFixed(1)}° · ${((performance.now() - t0) / 1e3).toFixed(0)} วิ`);
if (bad.length) { console.error(`ไม่ผ่าน ${bad.length} ข้อ\n- ` + bad.slice(0, 60).join('\n- ')); process.exit(1); } console.log('ผ่านทุกข้อ');
