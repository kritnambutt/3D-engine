// คนขับคอมพิวเตอร์: ขับตามกลางถนนด้วยฝีมือเดียวกันทุกคัน เวลาต่อรอบที่ต่างกันจึงมาจากตัวรถล้วนๆ  คณิตศาสตร์ล้วน ไม่พึ่ง three.js
import { hands } from '../vehicles/physics.js';
const { min, max, abs, sin, cos, atan2, sqrt, sign, floor, PI } = Math, G = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// skill = ใช้แรงยางกี่ส่วนในโค้ง   keys = กดได้แค่สุดกับปล่อยแบบคีย์บอร์ด   lag = ช้ากว่าที่ตาเห็นกี่วินาที   quick = ความไวพวงมาลัยที่ตั้งไว้ (aids.quick)
export function createDriver(course, pf, { keys = false, lag = keys ? .2 : 0, skill = keys ? .5 : .66, quick = 0 } = {}) {
  const { vehicle: V } = pf, F = V.axles[0].tire, WB = V.axles[0].position - V.axles[1].position, lat = F.gripLat * G, tight = 2 / sqrt(max(1, V.turningCircle ** 2 - 4 * WB ** 2)), N = course.count, ds = course.step, top = (V.speedLimit || 400) / 3.6, plan = new Float64Array(N), queue = [];
  // ความเร็วที่แต่ละจุด: โค้งรับได้เท่าไร แล้วไล่ย้อนหลังว่าต้องเริ่มเบรกตรงไหน  ทางลงเขาเบรกได้น้อยลง
  for (let i = 0; i < N; i++) plan[i] = min(top, sqrt(lat * skill / max(1e-4, abs(course.K[i])))); for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) { const j = (i + 1) % N, slope = (course.Y[j] - course.Y[i]) / ds; plan[i] = min(plan[i], sqrt(plan[j] ** 2 + 2 * ds * max(1, F.gripLong * G * skill * .8 + G * slope))); }
  const ahead = (A, p, m) => A[(p.i + max(0, floor(m / ds))) % N]; let gas = 0;
  // หักตามความโค้งที่จะถึงในอีกครึ่งวินาที (พวงมาลัยใช้เวลาหมุน) แล้วแก้ตามระยะที่เยื้องจากกลางถนนกับหัวรถที่เบี่ยง
  return (s, dt) => { const p = course.near(s.x, s.z), v = max(s.v, 2), T = .42 + lag, d = s.yaw + s.slide * min(1, v / 5) - p.a, off = atan2(sin(d), cos(d)), side = p.side + v * sin(off) * T, w = 1.35 / max(v, 5), bend = ahead(course.K, p, v * T) - w * w * side - 1.9 * w * off, want = clamp(-bend / min(tight, .8 * lat / (v * v)), -1, 1);
    let e = 1e9; for (const m of [.15, .4, .7]) e = min(e, ahead(plan, p, v * (m + lag)) - s.v); if (abs(want) > .97) e = min(e, 0); let steer = want, power = clamp(e * .6, -1, 1); // หักสุดแล้วรถยังบานออก = ยกคันเร่ง
    if (keys) { let hand = s.turn; for (const q of queue) hand = hands(hand, q.steer, quick, dt); /* มือจำได้ว่าสั่งอะไรไปแล้วบ้าง */ steer = abs(want) < .1 ? 0 : want * hand < 0 || abs(hand) < abs(want) ? sign(want) : 0; power = gas = e > 1 ? 1 : e < -1 ? -1 : gas > 0 && e > 0 || gas < 0 && e < 0 ? gas : 0; }
    queue.push({ steer, throttle: max(0, power), brake: max(0, -power) }); return queue.length > lag / dt ? queue.shift() : {}; };
}
// นาฬิกาจับเวลา ใช้ทั้งกับคนและคอมพิวเตอร์: step คืนผลของรอบที่เพิ่งจบ หรือ null   ในผลมีเวลา ความเร็วสูงสุด และความเร็วต่ำสุดในช่วงที่มีชื่อ
export function createWatch(course) { const L = course.length, w = { t: 0, gone: 0, lap: 0, running: false }; let was = 0, top = 0, slow = {};
  w.reset = s => { was = course.along(course.near(s.x, s.z)); w.gone = was - course.line; if (w.gone > 0) w.gone -= L; w.t = w.lap = top = 0; slow = {}; w.running = false; };
  w.step = (s, dt) => { const at = course.along(course.near(s.x, s.z)); let d = at - was, done = null; if (d < -L / 2) d += L; else if (d > L / 2) d -= L; was = at; w.gone += d; if (w.running) w.t += dt; if (d > 0 && w.gone >= w.lap * L) { const over = min(dt, (w.gone - w.lap * L) / d * dt); if (w.running) done = { t: w.t - over, top, ...slow }; w.running = true; w.t = over; w.lap++; top = 0; slow = {}; }
    if (w.running) { const v = s.speed * 3.6; top = max(top, v); for (const k in course.spans) { const [a, b] = course.spans[k]; if (at > a && at < b) slow[k] = min(slow[k] ?? 1e9, v); } } return done; }; return w; }
// ให้คอมพิวเตอร์ขับหนึ่งรอบจากจอดนิ่ง ทำทีละช่วงได้: run(มิลลิวินาที) คืนผลเมื่อจบ หน้าเว็บจึงไม่กระตุก
// ในผลมี hits = ชนราวกี่เฟรม  off = อยู่นอกถนนกี่วินาที  room = เข้าใกล้ขอบถนนสุดกี่เมตร  lean = หัวรถหันเลยทางที่วิ่งมากสุดกี่องศา (ท้ายออก)
export function createLap(course, sim, pf, o = {}) { const { dt = 1 / 60, limit = 400 } = o, drive = createDriver(course, pf, { quick: sim.aids.quick, ...o }), watch = createWatch(course); let s = sim.reset(course.start), t = 0, hits = 0, off = 0, lean = 0, room = 9; watch.reset(s);
  return { run(ms = Infinity) { const end = performance.now() + ms; do { s = sim.step(dt, drive(s, dt), course.ground); t += dt; const p = course.near(s.x, s.z), edge = abs(p.side) - course.W[p.i]; if (s.bump > .2) hits++; if (edge > 0) off += dt; room = min(room, -edge); lean = max(lean, -s.slide * sign(s.yawRate)); const r = watch.step(s, dt); if (r || !(t < limit) || !Number.isFinite(s.x)) return { t: Infinity, ...r, hits, off, room, lean: lean * 180 / PI }; } while (performance.now() < end); return null; } }; }
export const lap = (...a) => createLap(...a).run();
