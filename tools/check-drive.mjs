// ตรวจฟิสิกส์การขับแบบไม่ใช้เบราว์เซอร์: node tools/check-drive.mjs [ชื่อรุ่น ...]   ตัวเลขเผยแพร่มาจาก src/vehicles/specs.js
// ตกเมื่อพฤติกรรมผิด (ค่าเพี้ยน พลังงานงอก ดริฟต์ไม่ค้าง ฯลฯ) หรือห่างจากตัวเลขเผยแพร่เกินขอบเขตด้านล่าง
import { MODELS } from '../src/vehicles/models.js';
import { platform } from '../src/vehicles/chassis.js';
import { createSim } from '../src/vehicles/physics.js';
import { SPECS } from '../src/vehicles/specs.js';
const D = 180 / Math.PI, dt = .004, { abs, max, min, hypot, sign } = Math, LIMIT = { t100: .2, t50: .2, stop: .15 };
const only = process.argv.slice(2), tested = only.length ? only : Object.keys(SPECS), bad = [], must = (ok, msg) => { if (!ok) bad.push(msg); return ok; };
const make = (id, aids) => { const pf = platform(MODELS[id]); return { id, pf, sim: createSim(pf, aids) }; };
const launch = ({ sim }, kmh) => { let t = 0, s = sim.reset(); while (s.v < kmh / 3.6 && t < 60) { s = sim.step(dt, { throttle: 1 }); t += dt; } return t; };
const stop = ({ sim }, abs = true) => { sim.aids.abs = abs; let t = 0, s = sim.reset({ v: 100 / 3.6 }); while (s.speed > .05 && t < 20) { s = sim.step(dt, { brake: 1 }); t += dt; } sim.aids.abs = true; return hypot(s.x, s.z); };
// ความเร็วสูงสุดที่แรงลมกับกำลังเครื่องยอมให้ โดยไม่จำกัดความเร็ว
const drag = id => { const pf = platform(MODELS[id]); pf.vehicle.speedLimit = 0; const sim = createSim(pf); let s = sim.reset({ v: 30 }); for (let t = 0; t < 240; t += dt) s = sim.step(dt, { throttle: 1 }); return s.v * 3.6; };
// ค่อยๆ เพิ่มมุมเลี้ยวที่ 80 กม./ชม. จนยางหมดแรง: คืนแรงเข้าโค้งสูงสุด (g) กับมุมลื่นหน้า−หลัง ณ จุดนั้น
function corner(id) { const { sim } = make(id, { steer: false }); let s = sim.reset({ v: 80 / 3.6 }), I = 0, g = 0, under = 0; for (let t = 0; t < 40; t += dt) { const e = 80 / 3.6 - s.v; I = max(0, min(1, I + e * dt * .5)); s = sim.step(dt, { throttle: max(0, min(1, e * .8 + I)), steer: min(1, t * .008) }); const n = abs(s.ay) / 9.81, w = s.wheels; if (n > g) { g = n; under = (abs(w[0].angle + w[1].angle) - abs(w[2].angle + w[3].angle)) / 2 * D; } if (abs(s.slide) > .6) break; } return { g, under }; }
// ผู้ขับดึงเบรกมือเข้าโค้งที่ 65 กม./ชม. แล้วเหยียบคันเร่งค้าง 8 วินาที: เวลาที่ท้ายไถล 12–60 องศาโดยล้อหน้าสวนทาง
function drift(id) { const { sim } = make(id); let s = sim.reset({ v: 65 / 3.6 }), hand = true, held = 0, most = 0; for (let t = 0; t < 9; t += dt) { if (t > .5 && s.slide > .4 || t > 1.4) hand = false; s = sim.step(dt, { steer: 1, throttle: 1, handbrake: +(hand && t > .4) }); const b = abs(s.slide * D); most = max(most, b); if (t > 1 && b > 12 && b < 60 && s.steer * s.slide < 0 && s.speed > 5) held += dt; } return { held, most }; }
// หักเลี้ยวที่ 50 กม./ชม. 2.5 วินาที: มุมที่ท้ายไถลออกมากสุด กับมุมที่รถหมุนไป
const turn = (id, handbrake) => { const { sim } = make(id); let s = sim.reset({ v: 50 / 3.6 }), out = 0; for (let t = 0; t < 2.5; t += dt) { s = sim.step(dt, { steer: 1, handbrake }); out = max(out, abs(s.slide * D)); } return { out, yaw: abs(s.yaw * D) }; };
// วงเลี้ยวแคบสุดวัดที่ล้อหน้าตัวนอก
function circle(id) { const { sim, pf } = make(id), a = pf.vehicle.axles[0]; let s = sim.reset(), lo = 1e9, hi = -1e9; for (let t = 0; t < 45; t += dt) { s = sim.step(dt, { throttle: s.v < 1.2 ? .15 : 0, brake: s.v > 1.8 ? .1 : 0, steer: 1 }); if (t > 8) { const x = s.x + Math.cos(s.yaw) * a.trackWidth / 2 + Math.sin(s.yaw) * a.position; lo = min(lo, x); hi = max(hi, x); } } return hi - lo; }

const cell = (v, want, d = 1) => v.toFixed(d) + (want ? `/${want}` : ''), rows = [], near = (id, k, got, want, unit) => want && must(abs(got / want - 1) <= LIMIT[k], `${id} ${k}: จำลอง ${got.toFixed(1)} เผยแพร่ ${want} ${unit}`);
for (const id of tested) { const c = make(id), q = SPECS[id] || {}, t100 = launch(c, 100), t50 = launch(c, 50), s100 = stop(c), locked = stop(c, false), k = corner(id), r = drift(id), hb = turn(id, 1), no = turn(id, 0), o = circle(id), drv = c.pf.drv, rear = /^(rwd|evr)$/.test(drv), fwd = /^(fwd|evf)$/.test(drv), want = c.pf.vehicle.turningCircle;
  near(id, 't100', t100, q.t100, 'วิ'); near(id, 't50', t50, q.t50, 'วิ'); near(id, 'stop', s100, q.stop, 'ม.');
  must(locked > s100, `${id}: ปิด ABS แล้วเบรกสั้นกว่าเดิม (${locked.toFixed(1)} กับ ${s100.toFixed(1)} ม.)`); must(k.g > .65 && k.g < 1.5, `${id}: แรงเข้าโค้ง ${k.g.toFixed(2)} g ผิดปกติ`); if (fwd) must(k.under > 1, `${id}: ขับหน้าแต่ไม่ดื้อโค้ง (${k.under.toFixed(1)}°)`); must(r.most < 60, `${id}: หมุนตอนดริฟต์ (${r.most.toFixed(0)}°)`); must(hb.out > 45 && hb.yaw > 90 && no.out < 25, `${id}: เบรกมือไม่ทำให้ท้ายกวาด (ไถล ${hb.out.toFixed(0)}° หมุน ${hb.yaw.toFixed(0)}° ไม่ดึงไถล ${no.out.toFixed(0)}°)`); must(abs(o / want - 1) < .06, `${id}: วงเลี้ยว ${o.toFixed(1)} ไม่ตรงกับ ${want} ม.`);
  rows.push({ id, ขับ: drv, '0-50': cell(t50, q.t50), '0-100': cell(t100, q.t100), 'สูงสุด': cell(drag(id), q.vmax, 0), '100-0': cell(s100, q.stop), 'ไม่มี ABS': cell(locked), 'โค้ง g': cell(k.g, 0, 2), 'หน้าดื้อ °': cell(k.under), 'ดริฟต์ค้าง วิ': cell(r.held), 'เบรกมือ °': `${hb.yaw.toFixed(0)} (${hb.out.toFixed(0)}/${no.out.toFixed(0)})`, 'วงเลี้ยว': cell(o, want), rear, held: r.held }); }
console.log('จำลอง/เผยแพร่   (สูงสุด = ก่อนจำกัดความเร็ว  เบรกมือ = มุมที่รถหมุนใน 2.5 วิ (มุมท้ายไถล ดึงค้าง/ไม่ดึง))'); console.table(rows.map(({ rear, held, ...r }) => r));
if (!only.length) { const R = rows.filter(r => r.rear), n = R.filter(r => r.held > 5).length; must(n > R.length / 2, `รถขับหลังดริฟต์ค้างเกิน 5 วิ แค่ ${n} จาก ${R.length} รุ่น`);
  const all = Object.keys(MODELS), seen = new Set(); let runs = 0; for (const id of all) { const { sim, pf } = make(id); seen.add([launch({ sim }, 100).toFixed(2), stop({ sim }).toFixed(1), pf.vehicle.mass].join());
    // ป้อนมั่ว 20 วินาทีบนพื้นขรุขระ ทุกค่าต้องเป็นตัวเลขและไม่พุ่งเกินที่รถทำได้
    let seed = 7, s = sim.reset(), ok = true, v = 0, inp = {}; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, hill = (x, z) => Math.sin(x * .3) * .06 + Math.sin(z * .21) * .08; for (let i = 0; i < 1250; i++) { if (i % 20 === 0) inp = { throttle: rnd() * 2 - 1, brake: rnd() > .7 ? rnd() : 0, handbrake: +(rnd() > .8), steer: rnd() * 2 - 1 }; s = sim.step(.016, inp, hill); ok &&= [s.x, s.z, s.yaw, s.y, s.roll, s.pitch, s.rpm, ...s.up, ...s.spin].every(Number.isFinite); v = max(v, s.speed); } must(ok, `${id}: มีค่าที่ไม่ใช่ตัวเลข`); must(v < 90, `${id}: ความเร็วพุ่ง ${v.toFixed(0)} ม./วิ`);
    // ปล่อยไหลแล้วหักเลี้ยว พลังงานต้องลดอย่างเดียว
    s = sim.reset({ v: 25 }); const m = pf.vehicle.mass, Iz = m * pf.vehicle.axles[0].position ** 2, E = () => m * s.speed ** 2 / 2 + Iz * s.yawRate ** 2 / 2; let e = E(), grow = 0; for (let i = 0; i < 1500; i++) { s = sim.step(dt, { steer: sign(Math.sin(i / 150)) }); const n = E(); grow = max(grow, n - e); e = min(e, n); } must(grow < m * 25 ** 2 / 2 * .01, `${id}: พลังงานเพิ่มเองตอนปล่อยไหล ${(grow / 1000).toFixed(1)} kJ`); runs++; }
  must(seen.size > all.length * .6, `รถ ${all.length} รุ่นให้ผลต่างกันแค่ ${seen.size} แบบ`);
  // จอ 60 กับ 144 ครั้งต่อวินาทีต้องได้ที่เดียวกัน และป้อนซ้ำต้องได้ค่าเดิมทุกหลัก
  const lap = f => { const { sim } = make('porsche-911'); let s; for (let i = 0; i < 8 * f; i++) s = sim.step(1 / f, { throttle: .8, steer: .3 }); return s; }, a = lap(60), b = lap(144), c = lap(60); must(hypot(a.x - b.x, a.z - b.z) < .1, `ผลขึ้นกับความถี่จอ ${hypot(a.x - b.x, a.z - b.z).toFixed(2)} ม.`); must(a.x === c.x && a.yaw === c.yaw, 'ป้อนอย่างเดิมได้ผลไม่เหมือนเดิม');
  console.log(`ขับครบ ${runs} รุ่น ผลต่างกัน ${seen.size} แบบ · 60 กับ 144 เฟรมห่างกัน ${(hypot(a.x - b.x, a.z - b.z) * 1000).toFixed(0)} มม. หลังวิ่ง 8 วิ`); }
if (bad.length) { console.error(`ไม่ผ่าน ${bad.length} ข้อ\n- ` + bad.join('\n- ')); process.exit(1); } console.log('ผ่านทุกข้อ');
