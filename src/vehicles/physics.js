// ฟิสิกส์การขับ: คณิตศาสตร์ล้วน ไม่พึ่ง three.js เดินเวลาทีละ 4 มิลลิวินาทีเท่ากันทุกครั้ง ป้อนอย่างเดิมได้ผลเดิมเสมอ
// ลำดับในหนึ่งก้าว ชื่อค่า และแนวคิดหลักตามเว็บ Vehicle Fundamentals: คันเกียร์ → เลี้ยว → ล้อแตะพื้นและช่วงล่าง → เครื่อง → เบรก → แรงยาง → ล้อหมุน → ตัวรถ
// ที่ทำต่างจากเว็บ: เว็บใช้เครื่องฟิสิกส์สำเร็จรูปขยับตัวถัง ที่นี่คำนวณตัวถังเอง (6 ทิศทาง มุมเอียงเล็ก) และใช้กราฟยางเส้นเดียวกับแรงรวมสองทิศ
// แกน: x ซ้ายของรถเป็นบวก y ขึ้น z หน้ารถ เลี้ยว + คือขวา หน่วย SI
const { min, max, abs, hypot, sign, sqrt, sin, cos, tan, atan, atan2, exp, PI } = Math, G = 9.81, AIR = 1.2, RPM = 30 / PI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, v) => clamp((v - a) / (b - a), 0, 1), toward = (a, b, d) => a + clamp(b - a, -d, d);
export const STEP = .004;
// จูนแบบเกมขับรถ (aids.game): ยางเกาะเกินจริงให้ขับสนุกและคุมง่ายทุกรุ่น  เบรกเกาะ HOLD เท่า  เข้าโค้งเกาะ stick เท่า: รถที่ยางเกาะน้อยได้เพิ่มมากกว่า รถบ้านจึงเข้าโค้งเป็นรองรถสปอร์ตแค่นิดเดียว  อัตราเร่ง การดริฟต์ และตัวถังที่เอียงในโค้งยังเท่าของจริง
export const HOLD = 1.25, BEND = .9, stick = t => 1.45 * sqrt(1.18 / t.gripLat);
// ชนิดเกียร์: เวลาเปลี่ยน (วินาที) และแรงที่ยังส่งถึงล้อระหว่างเปลี่ยน
export const BOX = { manual: { time: .4, keep: 0 }, auto: { time: .22, keep: .6 }, dct: { time: .1, keep: .85 }, cvt: { time: 0, keep: 1 } };
// คันเกียร์ (วินาที): start = ออกจาก P  swap = สลับ D กับ R (มอเตอร์ไฟฟ้าเร็วกว่านี้ .6 เท่า)  park = จอดนิ่งเท่านี้แล้วเข้า P เอง   REST = ช้ากว่านี้ (ม./วิ) นับว่าจอดสนิท
export const SELECT = { start: .25, swap: .4, electric: .6, park: .6 }, REST = .3;
// พวงมาลัยของแต่ละรุ่น: lock = ล้อหน้าหักได้สุดกี่เรเดียน (จากวงเลี้ยวที่วัดที่ล้อหน้าตัวนอก)   ratio = พวงมาลัยหมุนกี่เท่าของล้อ (จากจำนวนรอบซ้ายสุดถึงขวาสุด)
export function steering({ vehicle: { axles: [f, r], turningCircle: o, steeringTurns: n } }) { const WB = f.position - r.position, lock = atan(WB / (sqrt((o / 2) ** 2 - WB ** 2) - f.trackWidth / 2)); return { lock, ratio: n * PI / lock }; }
// มือที่กดได้แค่สุดกับปล่อย: turn = หมุนไปถึงกี่ส่วนของมุมที่ยางหน้าเกาะดีที่สุด  หักออก: ส่วนแรก (quick) ถึงแทบทันที ที่เหลือตามความเร็วมือ  คืนหรือสลับข้างเร็วกว่า เพราะล้อดึงกลับเอง
export function hands(turn, want, quick, dt, sliding) { if (turn * want < 0 || abs(want) <= abs(turn)) return want + (toward(turn, want, (sliding ? 5 : 3) * dt) - want) * exp(-22 * quick * dt); const near = sign(want) * min(abs(want), quick); if (abs(turn) < abs(near)) turn = near + (turn - near) * exp(-30 * dt); return toward(turn, want, (sliding ? 5 : 1.4) * dt); }
// ค่าจากตาราง [[รอบ, สัดส่วน], ...] ต่อเส้นตรงระหว่างจุด
export const table = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const [a, p] = T[i - 1], [b, q] = T[i]; return mix(p, q, ramp(a, b, x)); };
// แรงยึดเทียบกับการไถล: 1 = จุดเกาะสูงสุด เลยไปแล้วแรงตกลงหาค่าตอนไถลเต็มที่
export const grip = (s, slide) => s < 1 ? s * (2 - s) : slide + (1 - slide) / (1 + ((s - 1) / 3) ** 2);
// แรงยางจากอัตราลื่น k (หมุนฟรี + ล็อก −) และ tan ของมุมลื่น a  แรงสองทิศแบ่งวงกลมแรงเสียดทานเดียวกัน  mu = ผิวทางเทียบยางมะตอยแห้ง (หญ้าราว .5)  ยางรับน้ำหนักมากขึ้นเกาะเพิ่มไม่เต็มส่วน
export function tireForce(t, N, k, a, mu = 1) { const sx = k / t.peakSlip, sy = a / t.peakAngle, use = hypot(sx, sy), f = N * mu * loadGrip(t, N) * (use > 1e-9 ? grip(use, t.slide) / use : 2); return { x: f * t.gripLong * sx, y: f * t.gripLat * sy, use }; }
const loadGrip = (t, N) => clamp(1 - t.loadLoss * (N / t.ratedLoad - 1), .6, 1.3);
// มุมล้อซ้าย (s = 1) หรือขวา (s = −1) จากมุมกลาง: ล้อในเลี้ยวมากกว่าล้อนอก
export const ackermann = (a, s, wb, hx) => abs(a) < 1e-4 ? a : atan(wb / (wb / tan(a) + s * hx));

// pf = ค่าจาก platform(m)   aids: abs กันล้อล็อก, tc กันล้อหมุนฟรี, esc กันท้ายปัด, steer ช่วยหักเลี้ยวและคุมดริฟต์ (คีย์บอร์ด) เปิดปิดได้ตลอดเวลา
// aids.game = จูนแบบเกม ดู stick: เกาะเกินจริง และเลี้ยวพร้อมเร่งแล้วเสียความเร็วน้อยลง (รถแรงน้อยขับหน้าไม่อืดในโค้ง)  ใช้คู่กับ track/assist.js ซึ่งมองถนนแล้วแก้คำสั่งให้ก่อนส่งเข้ามา  input.guide 0..1 = ตอนนี้ตัวช่วยเป็นคนหมุนพวงมาลัย จึงหมุนได้ทันทีไม่ต้องรอมือ
// aids.quick = ความไวพวงมาลัย 0..1: กดเลี้ยวแล้วหักให้ทันทีกี่ส่วนของมุมสุด ที่เหลือค่อยหมุนตามความเร็วมือคน  0 = มือคนล้วน (ราว .7 วินาทีจึงสุด)  1 = สุดทันที
export function createSim(pf, aids = {}) {
  aids = { abs: true, tc: true, esc: true, steer: true, quick: .6, ...aids };
  const { vehicle: V, engine: E, gearbox: B, motors } = pf, m = V.mass, [, h, zc] = V.centerOfMass, A = V.axles, WB = A[0].position - A[1].position, hx = A[0].trackWidth / 2;
  const front = (zc - A[1].position) / WB, Iz = m * (A[0].position - zc) * (zc - A[1].position), Ip = Iz * .95, Ir = m * .42; // รัศมีไจเรชันโดยประมาณ
  const { lock, ratio: gearing } = steering(pf), glue = stick(A[0].tire);
  const d = pf.S?.d, box = d ? [d.zF - zc, d.zR - zc, d.W / 2] : [A[0].position + .85 - zc, A[1].position - .9 - zc, A[0].trackWidth / 2 + .12]; // กันชนหน้า ท้าย และครึ่งความกว้าง ใช้ตอนครูดราว
  const W = [0, 1, 2, 3].map(i => { const a = A[i >> 1], s = i % 2 ? -1 : 1; return { a, s, front: i < 2, x: s * a.trackWidth / 2, z: a.position - zc, r: a.wheelRadius, I: a.wheelMass * a.wheelRadius ** 2 / 2, rest: m * G * (i < 2 ? front : 1 - front) / 2, N: 0, u: 0, w: 0, mu: 1, slip: 0, angle: 0, use: 0, side: 0, steer: 0, spin: 0, brake: 0, abs: false, tc: false }; });
  const share = A.map(a => a.driveShare), pairs = [[W[0], W[1]], [W[2], W[3]]], peakF = atan(A[0].tire.peakAngle), peakR = atan(A[1].tire.peakAngle);
  const s = { x: 0, z: 0, yaw: 0, v: 0, steer: 0, up: [0, 0, 0, 0], spin: [0, 0, 0, 0], y: 0, roll: 0, pitch: 0, range: 'P', refused: '', gear: 0, rpm: E ? E.idleRpm : 0, slide: 0, yawRate: 0, ax: 0, ay: 0, wheels: W, drifting: false, esc: 0, bump: 0, stopping: false };
  let x, z, yaw, vx, vz, yr, y, vy, roll, vr, pitch, vp, steer, turn, gear, ratio, shift, rpm, drift, range, lever, still, wind, wheel, held, slack, pull, keen, along, way, swing, left, ax, ay, fresh; const { coast } = pf.power;
  function reset(p = {}) { ({ x = 0, z = 0, yaw = 0, range = p.v ? p.v > 0 ? 'D' : 'R' : 'P' } = p); x += sin(yaw) * zc; z += cos(yaw) * zc; const v = p.v || 0; vx = sin(yaw) * v; vz = cos(yaw) * v; yr = y = vy = roll = vr = pitch = vp = steer = turn = gear = shift = keen = drift = lever = still = wind = wheel = along = left = ax = ay = 0; ratio = B?.ratios[0]; rpm = E ? E.idleRpm : 0; s.slide = s.esc = s.bump = 0; s.shiftPower = 1; s.refused = ''; s.stopping = false; fresh = true; for (const w of W) Object.assign(w, { N: w.rest, mu: 1, u: 0, w: v / w.r, slip: 0, angle: 0, use: 0, side: 0, spin: 0 }); if (B?.kind !== 'cvt' && v) while (gear < B?.ratios.length - 1 && v / W[2].r * B.ratios[gear] * B.finalDrive * RPM > B.shiftUp * .9) gear++; view(); return s; }

  // ---------- เครื่องยนต์และเกียร์ คืนแรงบิดกับแรงเฉื่อยที่แต่ละเพลา ----------
  function engine(dt, thr, back, u, grounded, busy, stay) {
    const T = abs(thr), wd = share[0] * (W[0].w + W[1].w) / 2 + share[1] * (W[2].w + W[3].w) / 2, tire = a => a.wheelRadius / (a.tireRadius || a.wheelRadius), fd = B.finalDrive * tire(A[share[1] > share[0] ? 1 : 0]), road = abs(u) / W[2].r * fd * RPM, cvt = B.kind === 'cvt', box = BOX[B.kind] || BOX.auto;
    // keen = เพิ่งเหยียบคันเร่งแรงแค่ไหน ค่อยๆ ลืม และแทบไม่ลืมตอนเบรกหรืออยู่ในโค้ง เกียร์จึงค้างต่ำรอเร่งออก  ลดเกียร์ข้ามขั้นได้ในครั้งเดียว เบรกหนักแล้วเหยียบต่อจึงมีแรงทันที
    shift = max(0, shift - dt); keen = max(T, keen - (busy ? .05 : .3) * dt);
    if (cvt) ratio = toward(ratio, clamp(mix(E.idleRpm * 1.5, B.shiftUp, T) / max(road, 1), B.ratios.at(-1), B.ratios[0]), 2.5 * dt);
    else if (!back && grounded && !shift) { const R = B.ratios, up = mix(mix(E.idleRpm, B.shiftUp, .42), B.shiftUp, keen ** 1.5), g = gear; if (gear < R.length - 1 && road * R[gear] > up) gear++; else if (!stay) while (gear && road * R[gear - 1] < up * .8) gear--; if (g !== gear) shift = box.time; ratio = R[gear]; }
    const k = (back ? B.reverse : ratio) * fd * (back ? -1 : 1), wheel = wd * k * RPM, launch = mix(E.idleRpm, B.launchRpm, T), slipping = wheel < launch;
    rpm = slipping || shift ? toward(rpm, max(launch, wheel), (rpm < wheel || slipping && T ? 9000 : 6000) * dt) : toward(rpm, wheel, 40000 * dt);
    // ตัดรอบดูล้อด้วย: ช่วงเปลี่ยนเกียร์ค่ารอบยังตามล้อที่หมุนฟรีไม่ทัน
    const pull = E.maxTorque * table(E.torqueCurve, rpm) * T * ramp(E.maxRpm + 100, E.maxRpm - 100, max(rpm, wheel)), hold = wheel > E.idleRpm * 1.25 ? E.engineBrakeTorque * ramp(E.idleRpm, E.maxRpm * .9, wheel) * (1 - T) : 0, on = shift ? box.keep : 1, out = (pull * B.efficiency - hold) * k * on, I = slipping || shift ? 0 : E.inertia * k * k;
    s.gear = cvt ? 1 : gear + 1; s.rpm = rpm; s.ratio = ratio; s.shiftPower = on;
    return share.map(q => [out * q, I * q]); }
  // ---------- มอเตอร์: แรงบิดคงที่ช่วงแรก แล้วจำกัดด้วยกำลัง ยกคันเร่งแล้วหน่วงคืนไฟเล็กน้อย ----------
  function electric(thr, u) { const out = [[0, 0], [0, 0]]; for (const M of motors) { const i = M.axle === 'front' ? 0 : 1, a = A[i], R = M.gearRatios || [M.gearRatio], q = a.wheelRadius / (a.tireRadius || a.wheelRadius), k = q * (R.find(g => abs(u) / a.wheelRadius * g * q * RPM < M.maxRpm * .75) ?? R.at(-1)), w = (pairs[i][0].w + pairs[i][1].w) / 2 * k, n = abs(w) * RPM, T = thr ? min(M.maxTorque, M.maxPower / max(1, abs(w))) * thr * ramp(M.maxRpm, M.maxRpm - 300, n) * M.efficiency : -sign(w) * M.maxTorque * M.regen * ramp(100, 900, n) * min(1, M.maxPower / M.maxTorque / max(1, abs(w))); out[i][0] += T * k; out[i][1] += M.inertia * k * k; s.rpm = n; } s.gear = 1; return out; }

  // ---------- คันเกียร์ P R D: เหมือนรถจริง สลับ D กับ R หรือเข้า P ได้เมื่อจอดสนิทเท่านั้น ----------
  // คันเร่ง + ขอ D  − ขอ R  รถยังไหลอยู่ = ไม่เปลี่ยน ไม่เบรกให้ และบอกไว้ใน s.refused  เหยียบเบรกค้างไว้ก็เปลี่ยนได้  จอดนิ่งโดยไม่แตะคันเร่งครู่หนึ่ง = เข้า P เอง
  // ที่มา: คู่มือ Kia กับ Mazda ให้หยุดสนิทก่อนเข้า P R D มิฉะนั้นเกียร์พังได้  Tesla ไม่เปลี่ยนเกียร์และเตือนเมื่อเร็วเกิน 8 กม./ชม.
  function select(dt, thr, speed) { const ask = thr > .05 ? 'D' : thr < -.05 ? 'R' : '', rest = speed < REST; still = rest && !ask ? still + dt : 0; s.refused = ''; if (lever) lever = max(0, lever - dt); else if (ask && ask !== range) { if (rest) { lever = (range === 'P' ? SELECT.start : SELECT.swap) * (motors ? SELECT.electric : 1); range = ask; gear = 0; } else s.refused = ask; } else if (range !== 'P' && still > SELECT.park) range = 'P';
    return !lever && ask === range ? thr : 0; }

  function tick(dt, inp, ground) {
    let thr = clamp(inp.throttle || 0, -1, 1), brake = clamp(inp.brake || 0, 0, 1); const hand = clamp(inp.handbrake || 0, 0, 1), sy = sin(yaw), cy = cos(yaw), u = vx * sy + vz * cy, w = vx * cy - vz * sy, speed = hypot(u, w);
    thr = select(dt, thr, speed); const back = range === 'R', way = back ? -1 : 1, on = range !== 'P' && !lever; if (back) { const most = mix(6.5, 3, abs(turn)); thr = max(thr, -mix(1, .5, ramp(.5, 1.6, -ax))) * ramp(most, most - 1.5, -u); } // ถอยเบาๆ ไม่เกินราว 23 กม./ชม. หักเลี้ยวสุดเหลือราว 11 รถไม่ค่อยไปค่อยเติมแรง (ถอยขึ้นเนินหรือบนหญ้า)
    if (brake > .05) thr = 0; // เหยียบสองแป้นพร้อมกัน เบรกชนะเสมอ
    // ปล่อยคันเร่งแล้วช้าลงจนเกือบหยุด: creep = เกียร์ออโต้ดันรถไหลเองราว 5 กม./ชม.  hold = มอเตอร์หน่วงจนหยุดแล้วเบรกค้างให้เอง (Tesla)  roll = ไหลฟรีเหมือนเหยียบคลัตช์
    const idle = on && !thr && !brake && !hand, creep = idle && coast === 'creep' ? m * .6 * ramp(1.8, .4, u * way) * way : 0; if (idle && coast === 'hold') brake = .12 * ramp(3.5, 1.5, abs(u)); s.stopping = inp.brake > .05 || !!motors && !thr && speed > 1 && ax < -1.3; // ไฟเบรก: แป้นเบรก หรือมอเตอร์หน่วงแรงกว่า 1.3 ม./วิ²
    // 1 เลี้ยว: turn ดู hands  กดค้างจนสุดแล้วมือหมุนต่อ (wind) ราว 1.2 รอบต่อวินาทีจนสุดพวงมาลัยได้ทุกความเร็วเหมือนรถจริง รถที่ทดพวงมาลัยช้าจึงใช้เวลานานกว่า
    const st = clamp(inp.steer || 0, -1, 1), Q = clamp(max(aids.quick, inp.guide || 0), 0, 1); turn = hands(turn, st, Q, dt, drift > .5); wind = turn * st > .85 && drift < .5 ? min(lock, wind + 7.5 / gearing * dt) : wind * exp(-(6 + 20 * Q) * dt);
    // ดริฟต์: เริ่มได้ทางเดียวคือดึงเบรกมือพร้อมหักเลี้ยวที่เร็วกว่า 25 กม./ชม. เลี้ยวกับแป้นเบรกไม่มีทางเข้ามาถึงตรงนี้  จบเมื่อท้ายกลับเข้าที่หรือช้าเกินจะไถล  ดึงเบรกมือทางตรงแค่ชะลอรถ
    const tail = atan2(w + yr * W[2].z, abs(u)), out = abs(tail), was = s.slide; s.slide = atan2(w, abs(u)); drift = hand > .3 && speed > (drift ? 3 : 7) && abs(turn) > .5 ? 1 : out > mix(.3, .1, ramp(3, 9, speed)) && speed > 3 ? drift : max(0, drift - dt * 4); s.drifting = drift > .5; const real = aids.game ? max(drift, ramp(0, .3, hand)) : 1, E = mix(glue, 1, real), EX = mix(HOLD, 1, real), carry = (1 - real) * .6, /* จูนแบบเกม: แรงข้างของล้อที่หักอยู่หน่วงรถน้อยลงเท่านี้ และยางที่ใช้เลี้ยวอยู่ยังรับแรงขับได้อย่างน้อยเท่านี้ */ latF = A[0].tire.gripLat * G * E, latR = A[1].tire.gripLat * G * E;
    // มุมล้อหน้าที่ยางเกาะดีที่สุดตอนนี้ (best): ยิ่งเร็วยิ่งน้อย  มีตัวช่วย = ราว 85% ของแรงยางหน้าที่เหลือหลังหักแรงเบรกและแรงขับ (spare)  ไม่มีตัวช่วย = เกินไปจนหน้าไถล ท้ายออกเมื่อไรจึงหักสวนได้เต็มวง   follow = ทิศที่ล้อหน้ากำลังวิ่งไปจริง
    const follow = atan2(-(w + yr * W[0].z), max(u, 1)), spare = sqrt(max(.15, 1 - (ax * (ax > 0 ? share[0] : 1) / A[0].tire.gripLong / G / EX) ** 2)), bend = WB * latF / max(u * u, 1), best = min(lock, aids.steer ? bend * (u < 0 ? .4 : .85 * spare) + .62 * (peakF - peakR) + .05 * peakF : mix(bend + 1.2 * peakF, lock, turn * follow > 0 ? ramp(.08, .25, abs(s.slide)) : 0));
    const extra = min(wind, lock - best), mine = turn * best + sign(turn) * extra; let aim = mine; // mine = มุมที่มือหมุนไปจริง
    // กันท้ายปัด (save + = เบรกล้อซ้าย): ท้ายเริ่มไถล (ล้อหลังเลย 80% ของแรงเกาะ) หรือรถหมุนเร็วกว่าที่ถนนรับไหว = ผ่อนคันเร่ง เบรกล้อหน้านอกโค้งข้างเดียว และคืนพวงมาลัย
    const most = 1.1 * latR / max(speed, 1), on4 = aids.esc && !s.drifting && speed > 4 && u > 0, save = on4 ? clamp(sign(tail) * ramp(.7, 1.15, out / peakR) - (yr - clamp(yr, -most, most)) * 2.5, -1, 1) : 0, esc = abs(save);
    // กันหน้าดื้อ (plough 0..1): หมุนพวงมาลัยเกินที่ยางหน้ารับไหว = เบรกล้อหลัง ล้อในโค้งแรงกว่า และผ่อนคันเร่งให้แค่พอรักษาความเร็ว รถจึงหันเข้าโค้งได้สุดแรงยาง เหมือน ESC ในรถจริง
    const plough = on4 ? (aids.steer ? extra / max(lock - best, .1) : ramp(1.2, 2.4, abs(steer - follow) / peakF)) * (1 - esc) : 0, pace = mix(3, 0, ramp(6, 20, u)); s.esc = max(esc, plough * (thr > 0 ? ramp(pace - .5, pace + .7, ax) : thr ? 0 : 1)); thr *= 1 - s.esc;
    // goal = อัตราหมุนที่ปุ่มสั่ง: ยังหมุนช้ากว่าก็หักเพิ่ม เกินหรือปล่อยปุ่มแล้วก็คืนเกินศูนย์นิดหน่อย รถจึงเข้าและออกโค้งตามปุ่มทันที  อีกส่วนผ่อนพวงมาลัยเมื่อรถหมุนเกินทางที่วิ่งจริง รถจึงไม่ส่าย  ล้อหน้าหักเลยจุดเกาะสูงสุดได้นิดเดียว (room) หมุนพวงมาลัยเกินกว่านั้นยางก็ไม่ช่วยเลี้ยวเพิ่ม
    if (aids.steer && u > 1 && !s.drifting) { const room = mix(lock, (.8 + .4 * plough) * peakF, ramp(1, 4, u)), goal = turn * min(u * tan(lock) / WB, .85 * spare * latF / u); aim = clamp(aim + ramp(2, 8, u) * (.1 * (yr + ay / max(u, 5)) + .2 * (yr + goal)), follow - room, follow + room); }
    // ดริฟต์มีตัวช่วย: คุมมุมไถล (want) ให้เหมือนคนขับที่ชำนาญ  ดึงเบรกมือค้าง = ราว 35 องศา  ปล่อยแล้วเหยียบคันเร่งพร้อมกดเลี้ยวเข้าโค้ง = รถขับหลังไถลต่อราว 25 องศา  ปล่อยเลี้ยว สวนทาง หรือยกคันเร่ง = กลับมาตรงแล้วพุ่งออก
    // go = อัตราไถลที่ยังขาด (เรเดียน/วิ + = ขวา)  ล้อหน้าหักหาหรือสวนตามนั้น  เบรกมือล็อกล้อหลังเฉพาะตอนต้องการให้ท้ายกวาด ได้มุมแล้วผ่อนให้ล้อหมุนพารถเข้าโค้ง
    held = 1; slack = .5; pull = hand; if (s.drifting && aids.steer) { const dir = hand > .3 && abs(st) > .3 ? sign(st) : sign(s.slide), into = max(0, st * dir), want = dir * (hand > .3 ? mix(.3, .62, into) : thr > .2 ? mix(.12, .44, share[1]) * into : 0), e = want - s.slide, go = clamp(sign(e) * min(sqrt(6 * abs(e)), 1.6) - (s.slide - was) / dt, -1.5, 1.5); aim = follow + clamp(go * 1.5, -1.1, 1.1) * peakF; held = ramp(.7, 1.4, dir * go); if (thr > .2) pull = hand * held; slack = .15 + .45 * abs(s.slide) + .4 * clamp(dir * go, 0, 1); }
    else if (esc && aids.steer) aim = mix(aim, follow, esc);
    const reel = max(mix(14, 42, Q) / gearing, esc || drift > .5 ? 3 : 0) * dt; steer = toward(steer, clamp(aim, -lock, lock), reel); wheel = toward(wheel, clamp(s.drifting ? aim : mine, -lock, lock), reel); // wheel = พวงมาลัยในมือคนขับ ไม่รวมการแก้เล็กๆ ของตัวช่วย
    // 2 ล้อแตะพื้น สปริง โช้ก เหล็กกันโคลง
    const flat = !ground; for (const q of W) { const gx = x + q.x * cy + q.z * sy, gz = z - q.x * sy + q.z * cy, g = flat ? 0 : ground(gx, gz), c = g - (y + q.x * roll - q.z * pitch), a = q.a; q.du = clamp((c - q.u) / dt, -3, 3); q.u = c; q.gx = flat ? 0 : (ground(gx + .1, gz) - g) / .1; q.gz = flat ? 0 : (ground(gx, gz + .1) - g) / .1; q.mu = ground?.grip ? ground.grip(gx, gz) : 1; q.F = q.rest + a.springRate * c + a.damperRate * q.du + a.springRate * 8 * max(0, c - a.suspensionTravel / 2); }
    for (const [l, r] of pairs) { const b = l.a.antiRollRate * (l.u - r.u); l.N = l.F > 0 ? max(0, l.F + b) : 0; r.N = r.F > 0 ? max(0, r.F - b) : 0; }
    // 3 แรงบิดจากเครื่องหรือมอเตอร์ ตัดเมื่อถึงความเร็วที่จำกัดไว้
    const D = motors ? electric(thr, u) : engine(dt, thr, back, u, W.some(q => q.N > 0 && share[q.front ? 0 : 1]), brake > .05 || abs(ay) > 3, drift && pull < .3), cap = V.speedLimit ? ramp(V.speedLimit / 3.6 + .5, V.speedLimit / 3.6 - .5, abs(u)) : 1;
    let fx = 0, fz = 0, Mz = 0, Mr = 0, Mp = 0, up = 0;
    pairs.forEach(([l, r], i) => { const a = l.a, lever = pull * a.handbrakeShare; let [T, Ia] = D[i]; T += creep * share[i] * W[2].r; if (T * u > 0) T *= cap; T *= 1 - pull; Ia *= 1 - pull; // ดึงเบรกมือ = เหยียบคลัตช์ ไม่มีล้อไหนถูกขับ  ดริฟต์แล้วกดเร่งค้างไว้ด้วย ตัวช่วยผ่อนเบรกมือ (pull) ให้เองเมื่อได้มุม แรงจึงกลับมาที่ล้อ
      const d = a.limitedSlip * abs(T) / 2 * clamp((l.w - r.w) / 4, -1, 1); // ลิมิเต็ดสลิปย้ายแรงไปล้อที่หมุนช้ากว่า
      for (const q of [l, r]) { let Tq = T / 2 - q.s * d; const t = a.tire, I = q.I + Ia / 2; q.steer = q.front ? ackermann(steer, q.s, WB, hx) : 0; const c = cos(q.steer), n = sin(q.steer), lx = w + yr * q.z, lz = u - yr * q.x, vl = lz * c - lx * n, vs = lx * c + lz * n, ref = max(abs(vl), 2), mu = q.mu * E, peak = q.N * q.mu * EX * loadGrip(t, q.N) * t.gripLong * q.r, rest = sqrt(max(.04, 1 - min(1, q.side * (q.front ? 1 : 1.25 + .5 * carry)) ** 2));
        // 4 ตัวช่วย: ไม่ให้แรงบิดเกินที่ยางรับได้หลังหักแรงเข้าโค้ง
        q.tc = false; if (aids.tc) { const lim = peak / EX * max(rest, carry) * (abs(q.slip) > 1.5 * t.peakSlip ? .4 : .97) + I * abs(ax) / q.r; if (abs(Tq) > lim) { q.tc = speed > .5; Tq = mix(sign(Tq) * lim, Tq * ramp(slack + .2, slack - .2, abs(q.slip)), q.front ? 0 : drift); } } // ดริฟต์: ล้อหลังหมุนฟรีได้พอให้ไถล ล้อหน้าเก็บแรงไว้หักสวน
        // เบรกในโค้ง: ล้อหน้ายังได้แรงเบรกอย่างน้อย 70% ล้อหลังเก็บแรงไว้ยึดทางข้างก่อน และแป้นเบรกไม่มีวันล็อกล้อหลังแม้ปิด ABS (วาล์วแบ่งแรงเบรก)   เบรกมือทางตรงดึงแค่เกือบล็อก หักเลี้ยวด้วยจึงล็อกให้ท้ายกวาด
        const hold = peak * .95 * (q.front ? max(rest, .7) : rest); let foot = V.maxBrakeTorque * brake * a.brakeShare + peak * (q.front ? .9 * max(0, save * q.s) : plough * (q.s * steer < 0 ? .7 : .25)); q.abs = false; if (speed > 1.5 && foot > hold && (aids.abs || !q.front)) { foot = hold * (q.slip < -1.3 * t.peakSlip ? .2 : 1); q.abs = aids.abs; } const pulled = V.maxHandbrakeTorque * lever * (q.slip < -mix(.15, 1.1, held) ? .1 : 1), Tb = max(foot, drift || speed < 1.5 ? pulled : min(pulled, hold));
        // 5 แรงยางกับการหมุนของล้อ แก้พร้อมกันแบบ implicit จึงนิ่งแม้ล้อเบามาก  เบรกมาทีหลังสุด หยุดล้อได้แต่ไม่ดันให้หมุนกลับ
        const ta = vs / ref, k0 = (q.w * q.r - vl) / ref, f0 = tireForce(t, q.N, k0, ta, mu), c0 = EX / E * (k0 ? f0.x / k0 : 2 * q.N * mu * t.gripLong / t.peakSlip), J = I + dt * c0 * q.r * q.r / ref; let wn = (I * q.w + dt * (Tq + c0 * vl / ref * q.r)) / J; wn = toward(wn, 0, dt * Tb / J); if (!q.N) wn *= 1 - dt * .3; q.w = wn;
        q.slip = (wn * q.r - vl) / ref; q.angle = atan2(vs, ref); const f = tireForce(t, q.N, q.slip, ta, mu); q.use = f.use; q.side = abs(ta / t.peakAngle); q.brake = Tb; q.spin += wn * dt;
        const Fl = f.x * EX / E - (t.rollingResistance + (1 - q.mu) * .16) * q.N * clamp(vl / .3, -1, 1), Fs = -f.y, X = Fs * c - Fl * n - q.N * (q.gx * cy - q.gz * sy), Z = Fl * c + Fs * n * (Fs * n * u < 0 && thr ? 1 - carry : 1) - q.N * (q.gx * sy + q.gz * cy);
        fx += X; fz += Z; Mz += q.z * X - q.x * Z; Mr += q.x * q.N + h * X / E; Mp -= q.z * q.N + h * Z / (Z * u < 0 ? EX : 1); up += q.N; } });
    // 6 ตัวรถ
    const drag = -AIR / 2 * V.dragArea * speed; fx += drag * w; fz += drag * u; ax = mix(ax, fz / m, .1); ay = mix(ay, -fx / m, .1);
    vx += (fz * sy + fx * cy) / m * dt; vz += (fz * cy - fx * sy) / m * dt; yr += Mz / Iz * dt; vy += (up / m - G) * dt; vr += Mr / Ir * dt; vp += Mp / Ip * dt;
    // ดริฟต์มีตัวช่วย: ทางที่รถวิ่งโค้งตามหัวรถมากกว่าที่ยางทำได้จริงอีก 40% ของแรงเกาะ เหมือนเกมขับรถ ไม่อย่างนั้นรถหันหัวเข้าโค้งแต่ไถลไปหาราว  แรงตั้งฉากกับทางวิ่ง จึงไม่เพิ่มหรือลดความเร็ว
    // ใช้คู่กับ track/assist.js: input.lo..hi = ช่วงความโค้งของทางวิ่งที่ยังอยู่บนถนน (+ = ซ้าย) หลุดช่วงนั้นเมื่อไรดึงกลับด้วยแรงอีกไม่เกิน BEND เท่าของแรงเกาะ รถจึงดริฟต์ไปตามถนน
    if (s.drifting && aids.steer && speed > 1) { const most = up / m * A[1].tire.gripLat * (W[0].mu + W[1].mu + W[2].mu + W[3].mu) / 4; let a = .4 * most * ramp(.1, .45, abs(s.slide)) * sign(s.slide); if (inp.hi > inp.lo) { const now = (fx * u - fz * w) / m / speed - a; a -= clamp(clamp(now, inp.lo * speed * speed, inp.hi * speed * speed) - now, -BEND * most, BEND * most); } const c = a / speed * dt; [vx, vz] = [vx - vz * c, vz + vx * c]; }
    if (ground?.wall) scrape(ground.wall);
    if (!thr && speed < REST && (brake + hand > 0 || abs(yr) < .3)) { vx = vz = yr = 0; for (const q of W) q.w = 0; } // หยุดแล้วอยู่กับที่จนกว่าจะเหยียบคันเร่ง แม้ปล่อยเบรกบนเนิน (รถรุ่นใหม่กันไหลให้เอง)  shortcut: ไม่คิดว่าทางชันจนยางรั้งไม่อยู่ แก้เมื่อมีเนินชันกว่า 40 องศา
    x += vx * dt; z += vz * dt; yaw += yr * dt; y += vy * dt; roll = clamp(roll + vr * dt, -.35, .35); pitch = clamp(pitch + vp * dt, -.35, .35); // shortcut: มุมเอียงเล็ก รถพลิกคว่ำไม่ได้ เปลี่ยนเป็นวัตถุแข็งเต็มตัวเมื่อเกมต้องการให้คว่ำ
  }
  // ชนหรือครูดราว: มุมตัวถังที่เลยราวถูกดันกลับ เด้งนิดเดียวและเสียความเร็วจากแรงเสียดทาน ซึ่งหน่วงทั้งคันแต่ไม่เหนี่ยวหัวรถให้หันกลับหลัง   wall(x, z) = null หรือ [ทิศเข้าถนน x, z, ระยะที่เลย]   s.bump = ความเร็วที่กระแทก (ม./วิ)
  // มีตัวช่วยเลี้ยว: มุมหน้าชนแล้วหัวรถปักเข้าหาราวเกินราว 7 องศา ถูกพาให้ขนานราวไปทางที่รถกำลังไถล ยิ่งชนเร็วยิ่งหันเร็ว เหมือนราวกั้นจริงที่ออกแบบให้เบนรถไปตามทาง เหยียบคันเร่งต่อได้โดยไม่ต้องถอยก่อน  จอดแนบราวหรือกำลังถอยไม่ต้องช่วย ถ้าช่วยท้ายจะไปเบียดราวจนรถไม่ไป
  function scrape(wall) { const sy = sin(yaw), cy = cos(yaw), fast = hypot(vx, vz); s.bump = max(0, s.bump - .02);
    if (along > 0) { along -= STEP; const a = way - yaw, off = atan2(sin(a), cos(a)); if (abs(off) < .06) along = 0; else yr += (clamp(off * 6, -swing, swing) - yr) * .15; }
    if (!wall(x, z, 6)) return; for (const [lx, lz] of [[box[2], box[0]], [-box[2], box[0]], [box[2], box[1]], [-box[2], box[1]]]) { const rx = lx * cy + lz * sy, rz = lz * cy - lx * sy, c = wall(x + rx, z + rz); if (!c) continue; const [nx, nz, deep] = c, px = vx + yr * rz, pz = vz - yr * rx, vn = px * nx + pz * nz; x += nx * deep * .4; z += nz * deep * .4; if (vn >= 0) continue;
      const tx = -nz, tz = nx, vt = vx * tx + vz * tz, an = rz * nx - rx * nz, jn = -1.15 * vn / (1 / m + an * an / Iz), jt = clamp(-vt * m, -.3 * jn, .3 * jn); vx += (nx * jn + tx * jt) / m; vz += (nz * jn + tz * jt) / m; yr += an * jn / Iz; s.bump = max(s.bump, -vn);
      if (aids.steer && lz > 0 && !(along > 0) && range !== 'R' && sy * nx + cy * nz < -.12) { const go = vt < 0 ? -1 : 1; way = atan2(tx * go, tz * go); swing = min(4, .3 * fast); along = .6; } } }
  // ค่าที่ใช้วาด: ต่อเวลาที่เหลือไม่ถึงหนึ่งก้าวด้วยความเร็วปัจจุบัน ภาพจึงไม่กระตุกเมื่อจอไม่ลงตัวกับ 250 ครั้งต่อวินาที
  function view() { const t = yaw + yr * left; s.gear = range === 'P' ? 0 : range === 'R' ? -1 : max(1, s.gear); Object.assign(s, { range, yaw: t, x: x + vx * left - sin(t) * zc, z: z + vz * left - cos(t) * zc, v: vx * sin(yaw) + vz * cos(yaw), speed: hypot(vx, vz), steer, y: y + pitch * zc, roll, pitch, yawRate: yr, ax, ay, turn, wheel: wheel * gearing }); for (let i = 0; i < 4; i++) { s.up[i] = clamp(W[i].u, -.12, .1); s.spin[i] = W[i].spin + W[i].w * left; } return s; }
  // input = { throttle −1..1 (ลบ = ถอย), brake 0..1, handbrake 0..1, steer −1..1 }   ground(x, z) = ความสูงพื้น ไม่ใส่ = พื้นราบ   ground.grip(x, z) = ความเกาะ 0..1   ground.wall(x, z, เผื่อ) = ราวกั้น ดู scrape
  // ก้าวแรกหลังวางรถ: ตั้งรถให้แนบพื้นตรงนั้นก่อน พื้นสูงกว่า 0 สปริงจึงไม่ดีดรถขึ้นฟ้า
  function settle(ground) { fresh = false; if (!ground) return; const sy = sin(yaw), cy = cos(yaw), [a, b, c, d] = W.map(q => ground(x + q.x * cy + q.z * sy, z - q.x * sy + q.z * cy)); y = (a + b + c + d) / 4; roll = (a - b + c - d) / (W[0].x - W[1].x + W[2].x - W[3].x); pitch = (c + d - a - b) / 2 / (W[0].z - W[2].z); }
  const step = (dt, input = {}, ground) => { if (fresh) settle(ground); left += min(dt, .25); while (left > STEP - 1e-9) { tick(STEP, input, ground); left = max(0, left - STEP); } return view(); };
  reset(); return { state: s, step, reset, aids };
}
