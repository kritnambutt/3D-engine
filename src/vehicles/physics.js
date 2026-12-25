// ฟิสิกส์การขับ: คณิตศาสตร์ล้วน ไม่พึ่ง three.js เดินเวลาทีละ 4 มิลลิวินาทีเท่ากันทุกครั้ง ป้อนอย่างเดิมได้ผลเดิมเสมอ
// ลำดับในหนึ่งก้าว ชื่อค่า และแนวคิดหลักตามเว็บ Vehicle Fundamentals: เลี้ยว → ล้อแตะพื้นและช่วงล่าง → เครื่อง → เบรก → แรงยาง → ล้อหมุน → ตัวรถ
// ที่ทำต่างจากเว็บ: เว็บใช้เครื่องฟิสิกส์สำเร็จรูปขยับตัวถัง ที่นี่คำนวณตัวถังเอง (6 ทิศทาง มุมเอียงเล็ก) และใช้กราฟยางเส้นเดียวกับแรงรวมสองทิศ
// แกน: x ซ้ายของรถเป็นบวก y ขึ้น z หน้ารถ เลี้ยว + คือขวา หน่วย SI
const { min, max, abs, hypot, sign, sqrt, sin, cos, tan, atan, atan2, PI } = Math, G = 9.81, AIR = 1.2, RPM = 30 / PI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, v) => clamp((v - a) / (b - a), 0, 1), toward = (a, b, d) => a + clamp(b - a, -d, d);
export const STEP = .004;
// ชนิดเกียร์: เวลาเปลี่ยน (วินาที) และแรงที่ยังส่งถึงล้อระหว่างเปลี่ยน
export const BOX = { manual: { time: .4, keep: 0 }, auto: { time: .22, keep: .6 }, dct: { time: .1, keep: .85 }, cvt: { time: 0, keep: 1 } };
// ค่าจากตาราง [[รอบ, สัดส่วน], ...] ต่อเส้นตรงระหว่างจุด
export const table = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const [a, p] = T[i - 1], [b, q] = T[i]; return mix(p, q, ramp(a, b, x)); };
// แรงยึดเทียบกับการไถล: 1 = จุดเกาะสูงสุด เลยไปแล้วแรงตกลงหาค่าตอนไถลเต็มที่
export const grip = (s, slide) => s < 1 ? s * (2 - s) : slide + (1 - slide) / (1 + ((s - 1) / 3) ** 2);
// แรงยางจากอัตราลื่น k (หมุนฟรี + ล็อก −) และ tan ของมุมลื่น a  แรงสองทิศแบ่งวงกลมแรงเสียดทานเดียวกัน  mu = ผิวทางเทียบยางมะตอยแห้ง (หญ้าราว .5)  ยางรับน้ำหนักมากขึ้นเกาะเพิ่มไม่เต็มส่วน
export function tireForce(t, N, k, a, mu = 1) { const sx = k / t.peakSlip, sy = a / t.peakAngle, use = hypot(sx, sy), f = N * mu * loadGrip(t, N) * (use > 1e-9 ? grip(use, t.slide) / use : 2); return { x: f * t.gripLong * sx, y: f * t.gripLat * sy, use }; }
const loadGrip = (t, N) => clamp(1 - t.loadLoss * (N / t.ratedLoad - 1), .6, 1.3);
// มุมล้อซ้าย (s = 1) หรือขวา (s = −1) จากมุมกลาง: ล้อในเลี้ยวมากกว่าล้อนอก
export const ackermann = (a, s, wb, hx) => abs(a) < 1e-4 ? a : atan(wb / (wb / tan(a) + s * hx));

// พวงมาลัยของแต่ละรุ่น: lock = ล้อหน้าหักได้สุดกี่เรเดียน (จากวงเลี้ยวที่วัดที่ล้อหน้าตัวนอก)   ratio = พวงมาลัยหมุนกี่เท่าของล้อ   pace = ล้อหน้าหักได้กี่เรเดียนต่อวินาที มือหมุนได้ราว 680 องศาต่อวินาทีเท่ากันทุกคัน รถที่ต้องหมุนหลายรอบจึงหักสุดช้ากว่า
export function steering({ vehicle: V }) { const [f, r] = V.axles, WB = f.position - r.position, lock = atan(WB / (sqrt((V.turningCircle / 2) ** 2 - WB ** 2) - f.trackWidth / 2)), most = V.steeringTurns * PI; return { lock, ratio: most / lock, pace: 11.8 * lock / most }; }

// pf = ค่าจาก platform(m)   aids: abs กันล้อล็อก, tc กันล้อหมุนฟรี, esc กันท้ายปัด, steer ช่วยเลี้ยว (คีย์บอร์ด) เปิดปิดได้ตลอดเวลา
export function createSim(pf, aids = {}) {
  aids = { abs: true, tc: true, esc: true, steer: true, ...aids };
  const { vehicle: V, engine: E, gearbox: B, motors } = pf, m = V.mass, [, h, zc] = V.centerOfMass, A = V.axles, WB = A[0].position - A[1].position, hx = A[0].trackWidth / 2;
  const front = (zc - A[1].position) / WB, Iz = m * (A[0].position - zc) * (zc - A[1].position), Ip = Iz * .95, Ir = m * .42; // รัศมีไจเรชันโดยประมาณ
  const { lock, pace } = steering(pf);
  const d = pf.S?.d, box = d ? [d.zF - zc, d.zR - zc, d.W / 2] : [A[0].position + .85 - zc, A[1].position - .9 - zc, A[0].trackWidth / 2 + .12]; // กันชนหน้า ท้าย และครึ่งความกว้าง ใช้ตอนครูดราว
  const W = [0, 1, 2, 3].map(i => { const a = A[i >> 1], s = i % 2 ? -1 : 1; return { a, s, front: i < 2, x: s * a.trackWidth / 2, z: a.position - zc, r: a.wheelRadius, I: a.wheelMass * a.wheelRadius ** 2 / 2, rest: m * G * (i < 2 ? front : 1 - front) / 2, N: 0, u: 0, w: 0, mu: 1, slip: 0, angle: 0, use: 0, side: 0, steer: 0, spin: 0, brake: 0, abs: false, tc: false }; });
  const share = A.map(a => a.driveShare), pairs = [[W[0], W[1]], [W[2], W[3]]], peakF = atan(A[0].tire.peakAngle), peakR = atan(A[1].tire.peakAngle);
  const s = { x: 0, z: 0, yaw: 0, v: 0, steer: 0, up: [0, 0, 0, 0], spin: [0, 0, 0, 0], y: 0, roll: 0, pitch: 0, gear: 1, rpm: E ? E.idleRpm : 0, slide: 0, yawRate: 0, ax: 0, ay: 0, wheels: W, drifting: false, esc: 0, bump: 0 };
  let x, z, yaw, vx, vz, yr, y, vy, roll, vr, pitch, vp, steer, turn, wind, ask, exit, freed, gear, ratio, shift, rpm, drift, pull, wait, left, ax, ay, fresh;
  function reset(p = {}) { ({ x = 0, z = 0, yaw = 0 } = p); x += sin(yaw) * zc; z += cos(yaw) * zc; const v = p.v || 0; vx = sin(yaw) * v; vz = cos(yaw) * v; yr = y = vy = roll = vr = pitch = vp = steer = turn = wind = ask = exit = freed = gear = shift = drift = pull = wait = left = ax = ay = 0; ratio = B?.ratios[0]; rpm = E ? E.idleRpm : 0; s.slide = s.esc = s.bump = 0; fresh = true; for (const w of W) Object.assign(w, { N: w.rest, mu: 1, u: 0, w: v / w.r, slip: 0, angle: 0, use: 0, side: 0, spin: 0 }); if (B?.kind !== 'cvt' && v) while (gear < B?.ratios.length - 1 && v / W[2].r * B.ratios[gear] * B.finalDrive * RPM > B.shiftUp * .9) gear++; view(); return s; }

  // ---------- เครื่องยนต์และเกียร์ คืนแรงบิดกับแรงเฉื่อยที่แต่ละเพลา ----------
  function engine(dt, thr, back, u, grounded) {
    const T = abs(thr), wd = share[0] * (W[0].w + W[1].w) / 2 + share[1] * (W[2].w + W[3].w) / 2, tire = a => a.wheelRadius / (a.tireRadius || a.wheelRadius), fd = B.finalDrive * tire(A[share[1] > share[0] ? 1 : 0]), road = abs(u) / W[2].r * fd * RPM, cvt = B.kind === 'cvt', box = BOX[B.kind] || BOX.auto;
    shift = max(0, shift - dt);
    if (cvt) ratio = toward(ratio, clamp(mix(E.idleRpm * 1.5, B.shiftUp, T) / max(road, 1), B.ratios.at(-1), B.ratios[0]), 2.5 * dt);
    else if (!back && grounded && !shift) { const R = B.ratios, up = mix(mix(E.idleRpm, B.shiftUp, .42), B.shiftUp, T ** 1.5), g = gear; if (gear < R.length - 1 && road * R[gear] > up) gear++; else if (gear && !drift && road * R[gear - 1] < up * .8) gear--; if (g !== gear) shift = box.time; ratio = R[gear]; }
    const k = (back ? B.reverse : ratio) * fd * (back ? -1 : 1), wheel = wd * k * RPM, launch = mix(E.idleRpm, B.launchRpm, T), slipping = wheel < launch;
    rpm = slipping || shift ? toward(rpm, max(launch, wheel), (rpm < wheel || slipping && T ? 9000 : 6000) * dt) : toward(rpm, wheel, 40000 * dt);
    // ตัดรอบดูล้อด้วย: ช่วงเปลี่ยนเกียร์ค่ารอบยังตามล้อที่หมุนฟรีไม่ทัน
    const pull = E.maxTorque * table(E.torqueCurve, rpm) * T * ramp(E.maxRpm + 100, E.maxRpm - 100, max(rpm, wheel)), hold = wheel > E.idleRpm * 1.25 ? E.engineBrakeTorque * ramp(E.idleRpm, E.maxRpm * .9, wheel) * (1 - T) : 0, on = shift ? box.keep : 1, out = (pull * B.efficiency - hold) * k * on, I = slipping || shift ? 0 : E.inertia * k * k;
    s.gear = back ? -1 : cvt ? 1 : gear + 1; s.rpm = rpm; s.ratio = ratio;
    return share.map(q => [out * q, I * q]); }
  // ---------- มอเตอร์: แรงบิดคงที่ช่วงแรก แล้วจำกัดด้วยกำลัง ยกคันเร่งแล้วหน่วงคืนไฟเล็กน้อย ----------
  function electric(thr, back, u) { const out = [[0, 0], [0, 0]]; for (const M of motors) { const i = M.axle === 'front' ? 0 : 1, a = A[i], R = M.gearRatios || [M.gearRatio], q = a.wheelRadius / (a.tireRadius || a.wheelRadius), k = q * (R.find(g => abs(u) / a.wheelRadius * g * q * RPM < M.maxRpm * .75) ?? R.at(-1)), w = (pairs[i][0].w + pairs[i][1].w) / 2 * k, n = abs(w) * RPM, T = thr ? min(M.maxTorque, M.maxPower / max(1, abs(w))) * thr * ramp(M.maxRpm, M.maxRpm - 300, n) * M.efficiency : -sign(w) * M.maxTorque * M.regen * ramp(100, 900, n) * min(1, M.maxPower / M.maxTorque / max(1, abs(w))); out[i][0] += T * k; out[i][1] += M.inertia * k * k; s.rpm = n; } s.gear = back ? -1 : 1; return out; }

  function tick(dt, inp, ground) {
    let thr = clamp(inp.throttle || 0, -1, 1), brake = clamp(inp.brake || 0, 0, 1); let hand = clamp(inp.handbrake || 0, 0, 1); const sy = sin(yaw), cy = cos(yaw), u = vx * sy + vz * cy, w = vx * cy - vz * sy, speed = hypot(u, w);
    // ปุ่มถอยขณะรถยังไหลไปข้างหน้า = เบรก หยุดแล้วต้องกดค้างอีก .4 วินาทีจึงเข้าเกียร์ถอย และถอยเบาๆ ไม่เกินราว 20 กม./ชม. หักเลี้ยวสุดเหลือราว 10
    if (thr < 0) { wait = u > .5 ? .4 : max(0, wait - dt); if (wait) { brake = max(brake, -thr); thr = 0; } else { const most = mix(6.5, 3, abs(turn)); thr = max(thr, -.5) * ramp(most, most - 1.5, -u); } } else wait = 0;
    if (brake > .05) thr = min(thr, 0); // เหยียบสองแป้นพร้อมกัน เบรกชนะเสมอ
    // เหยียบคันเร่งค้างอยู่ = จะดริฟต์แล้วไปต่อ: ท้ายออกเกิน 20 องศาเมื่อไร ตัวช่วยปลดเบรกมือให้ แรงขับกลับมาทันทีแม้ยังกดปุ่มเบรกมือค้าง
    freed = aids.steer && hand > .3 && thr > .2 && (freed || drift > .5 && abs(s.slide) > .35); if (freed) hand = 0;
    const back = thr < 0 || !thr && s.gear < 0 && u < .5;
    // 1 เลี้ยว: turn = พวงมาลัยที่มือหมุนไปถึงแล้ว กดค้างราว .7 วินาทีจึงสุด รุ่นที่ต้องหมุนหลายรอบช้ากว่านั้นเล็กน้อย ปล่อยแล้วคืนเร็วกว่าเพราะล้อดึงกลับเอง
    const st = clamp(inp.steer || 0, -1, 1); turn = toward(turn, st, (drift > .5 ? 5 : turn * st < 0 || abs(st) < abs(turn) ? 3 : 1.4) * dt);
    // ดริฟต์: ทางเดียวคือดึงเบรกมือพร้อมหักเลี้ยวที่เร็วกว่า 25 กม./ชม. แล้วเหยียบคันเร่งค้าง เลี้ยวกับแป้นเบรกไม่มีทางเข้ามาถึงตรงนี้ ตัวช่วยจะปล่อยให้ท้ายไถลจนกว่ารถจะกลับมาตรง  ดึงเบรกมือทางตรงแค่ชะลอรถ
    const tail = atan2(w + yr * W[2].z, abs(u)), out = abs(tail), was = s.slide; s.slide = atan2(w, abs(u));
    // กดเลี้ยวค้างต่อ = มือหมุนต่อ ยางหน้าลื่นได้ถึงสองเท่าของจุดเกาะสูงสุด แรงเลี้ยวตรงนั้นยังเหลือราว 97%  หยุดหมุนเพิ่มเมื่อเบรกแรง ท้ายใกล้ลื่น หรือรถหมุนเร็วกว่าทางที่วิ่ง และค่อยๆ เลิกตั้งแต่ 60 ถึง 115 กม./ชม.
    const more = st * turn > .9 && ax > -.5 * G; wind = clamp(wind + (!more ? -5 : abs(yr) - abs(ay) / max(u, 5) < .08 && out < min(.75 * peakR, .09) ? 1.4 : -1) * dt, 0, 1);
    drift = hand > .3 && speed > (drift ? 4 : 7) && abs(turn) > .5 ? 1 : thr > .2 && out > .1 && speed > 4 ? drift : max(0, drift - dt * 2); s.drifting = drift > .5; exit = s.drifting ? 1 : thr < .2 || abs(st) < .2 ? 0 : max(0, exit - dt / 2.5); pull = hand > .3 && drift ? pull + (speed < 14 ? dt : 0) : 0;
    // กันท้ายปัด: ท้ายเริ่มไถล (ล้อหลังเลย 80% ของแรงเกาะ) หรือรถหมุนเร็วกว่าที่ถนนรับไหว = ผ่อนคันเร่ง เบรกล้อหน้านอกโค้งข้างเดียว และคืนพวงมาลัย   save + = เบรกล้อซ้าย
    if (s.drifting && aids.tc && thr > 0) thr *= ramp(1.1, .65, abs(s.slide)); // ท้ายออกเกินมุมดริฟต์ คนขับผ่อนคันเร่งไม่ให้หมุน
    const most = 1.1 * A[1].tire.gripLat * G / max(speed, 1), save = aids.esc && !s.drifting && speed > 4 && u > 0 ? clamp(sign(tail) * ramp(.7, 1.15, out / peakR) - (yr - clamp(yr, -most, most)) * 2.5, -1, 1) : 0, esc = s.esc = abs(save); thr *= 1 - esc;
    // ยิ่งเร็วยิ่งหักได้น้อย เหมือนคนขับจริง: มีตัวช่วย = เข้าโค้งราว 85% ของแรงยางหน้าที่เหลือหลังหักแรงเบรกและแรงขับ (spare) และล้อหน้าไม่บิดเลยมุมที่ยางยังเกาะ ไม่มีตัวช่วย = หักเกินจนหน้าไถลได้ ท้ายออกเมื่อไรจึงหักสวนได้เต็มวง
    const yields = aids.steer && aids.tc, wide = wind * (1 - exit) * ramp(32, 17, u), follow = atan2(-(w + yr * W[0].z), max(u, 1)), spare = sqrt(max(.15, 1 - (ax * (ax < 0 ? 1 : yields ? 0 : share[0]) / A[0].tire.gripLong / G) ** 2)), bend = WB * A[0].tire.gripLat * G / max(u * u, 1), far = aids.steer ? bend * (u < 0 ? .4 : mix(.85, .93, wide) * spare) + mix(.67 * peakF - .62 * peakR, 2 * peakF - .65 * peakR, wide) : mix(bend + 1.2 * peakF, lock, max(wind, turn * follow > 0 ? ramp(.08, .25, abs(s.slide)) : 0)); let aim = turn * min(lock, far);
    ask = yields && u > 0 && !s.drifting ? min(1, abs(turn) * 1.3) * min(1, lock / far) * (1 - exit) : 0; // เลี้ยวชนะคันเร่ง: มือขอแรงยางไปเลี้ยวกี่ส่วน คันเร่งได้เท่าที่เหลือ เหมือนคนขับจริงที่ผ่อนคันเร่งตอนหักเลี้ยว  เพิ่งจบดริฟต์ (exit) คันเร่งได้ก่อนราว 2.5 วินาที รถจึงพุ่งออกจากโค้งต่อได้
    if (aids.steer && u > 1 && !s.drifting) { const room = mix(lock, mix(.8, 2, wide) * peakF, ramp(1, 4, u)); aim = clamp(aim + .2 * ramp(2, 8, u) * (yr + ay / max(u, 5)), follow - room, follow + room); } // รถหมุนเกินทางที่วิ่งจริงเมื่อไร มือผ่อนพวงมาลัยให้เล็กน้อย รถจึงไม่ส่าย
    if (s.drifting && pull < .8 && aids.steer) { const dir = abs(s.slide) > .05 ? sign(s.slide) : sign(st), want = dir * .6 * max(0, st * dir); aim = follow + clamp((want - s.slide) * 5 - (s.slide - was) / dt, -1, 1) * peakF; } // ต่ำกว่า 50 กม./ชม. ดึงเบรกมือค้างเกิน .8 วินาทีโดยไม่เหยียบคันเร่ง = รถหมุนกลับตัว ดึงสั้นแล้วเหยียบคันเร่ง = ดริฟต์ ปุ่มเลี้ยวเลือกมุมไถล: เลี้ยวเข้าโค้งค้างไว้ = ไถลราว 34 องศา ปล่อยหรือสวนทาง = รถกลับมาตรง
    else if (esc && aids.steer) aim = mix(aim, follow, esc);
    steer = toward(steer, clamp(aim, -lock, lock), (esc || drift > .5 ? 3 : min(1.2, pace)) * dt);
    // 2 ล้อแตะพื้น สปริง โช้ก เหล็กกันโคลง
    const flat = !ground; for (const q of W) { const gx = x + q.x * cy + q.z * sy, gz = z - q.x * sy + q.z * cy, g = flat ? 0 : ground(gx, gz), c = g - (y + q.x * roll - q.z * pitch), a = q.a; q.du = clamp((c - q.u) / dt, -3, 3); q.u = c; q.gx = flat ? 0 : (ground(gx + .1, gz) - g) / .1; q.gz = flat ? 0 : (ground(gx, gz + .1) - g) / .1; q.mu = ground?.grip ? ground.grip(gx, gz) : 1; q.F = q.rest + a.springRate * c + a.damperRate * q.du + a.springRate * 8 * max(0, c - a.suspensionTravel / 2); }
    for (const [l, r] of pairs) { const b = l.a.antiRollRate * (l.u - r.u); l.N = l.F > 0 ? max(0, l.F + b) : 0; r.N = r.F > 0 ? max(0, r.F - b) : 0; }
    // 3 แรงบิดจากเครื่องหรือมอเตอร์ ตัดเมื่อถึงความเร็วที่จำกัดไว้
    const D = motors ? electric(thr, back, u) : engine(dt, thr, back, u, W.some(q => q.N > 0 && share[q.front ? 0 : 1])), cap = V.speedLimit ? ramp(V.speedLimit / 3.6 + .5, V.speedLimit / 3.6 - .5, abs(u)) : 1;
    let fx = 0, fz = 0, Mz = 0, Mr = 0, Mp = 0, up = 0;
    pairs.forEach(([l, r], i) => { const a = l.a, lever = hand * a.handbrakeShare; let [T, Ia] = D[i]; if (T * u > 0) T *= cap; T *= 1 - hand; Ia *= 1 - hand; // ดึงเบรกมือ = เหยียบคลัตช์ ไม่มีล้อไหนถูกขับ
      const d = a.limitedSlip * abs(T) / 2 * clamp((l.w - r.w) / 4, -1, 1); // ลิมิเต็ดสลิปย้ายแรงไปล้อที่หมุนช้ากว่า
      for (const q of [l, r]) { let Tq = T / 2 - q.s * d; const t = a.tire, I = q.I + Ia / 2; q.steer = q.front ? ackermann(steer, q.s, WB, hx) : 0; const c = cos(q.steer), n = sin(q.steer), lx = w + yr * q.z, lz = u - yr * q.x, vl = lz * c - lx * n, vs = lx * c + lz * n, ref = max(abs(vl), 2), peak = q.N * q.mu * loadGrip(t, q.N) * t.gripLong * q.r, rest = sqrt(max(.04, 1 - min(1, q.side * (q.front ? 1 : 1.25)) ** 2));
        // 4 ตัวช่วย: ไม่ให้แรงบิดเกินที่ยางรับได้หลังหักแรงเข้าโค้ง
        q.tc = false; if (aids.tc && drift < 1) { const lim = peak * min(rest, sqrt(1 - ask * ask)) * (abs(q.slip) > 1.5 * t.peakSlip ? .4 : .97) + I * abs(ax) / q.r; if (abs(Tq) > lim) { q.tc = speed > .5; Tq = mix(sign(Tq) * lim, Tq * ramp(.7, .3, abs(q.slip)), drift); } }
        // เบรกในโค้ง: ล้อหน้ายังได้แรงเบรกอย่างน้อย 70% ล้อหลังเก็บแรงไว้ยึดทางข้างก่อน และแป้นเบรกไม่มีวันล็อกล้อหลังแม้ปิด ABS (วาล์วแบ่งแรงเบรก)   เบรกมือทางตรงดึงแค่เกือบล็อก หักเลี้ยวด้วยจึงล็อกให้ท้ายกวาด
        const hold = peak * .95 * (q.front ? max(rest, .7) : rest); let foot = V.maxBrakeTorque * brake * a.brakeShare + (q.front ? max(0, save * q.s) * peak * .9 : 0); q.abs = false; if (speed > 1.5 && foot > hold && (aids.abs || !q.front)) { foot = hold * (q.slip < -1.3 * t.peakSlip ? .2 : 1); q.abs = aids.abs; } const pulled = V.maxHandbrakeTorque * lever, Tb = max(foot, drift || speed < 1.5 ? pulled : min(pulled, hold));
        // 5 แรงยางกับการหมุนของล้อ แก้พร้อมกันแบบ implicit จึงนิ่งแม้ล้อเบามาก  เบรกมาทีหลังสุด หยุดล้อได้แต่ไม่ดันให้หมุนกลับ
        const ta = vs / ref, k0 = (q.w * q.r - vl) / ref, f0 = tireForce(t, q.N, k0, ta, q.mu), c0 = k0 ? f0.x / k0 : 2 * q.N * q.mu * t.gripLong / t.peakSlip, J = I + dt * c0 * q.r * q.r / ref; let wn = (I * q.w + dt * (Tq + c0 * vl / ref * q.r)) / J; wn = toward(wn, 0, dt * Tb / J); if (!q.N) wn *= 1 - dt * .3; q.w = wn;
        q.slip = (wn * q.r - vl) / ref; q.angle = atan2(vs, ref); const f = tireForce(t, q.N, q.slip, ta, q.mu); q.use = f.use; q.side = abs(ta / t.peakAngle); q.brake = Tb; q.spin += wn * dt;
        const Fl = f.x - (t.rollingResistance + (1 - q.mu) * .16) * q.N * clamp(vl / .3, -1, 1), Fs = -f.y, X = Fs * c - Fl * n - q.N * (q.gx * cy - q.gz * sy), Z = Fl * c + Fs * n - q.N * (q.gx * sy + q.gz * cy);
        fx += X; fz += Z; Mz += q.z * X - q.x * Z; Mr += q.x * q.N + h * X; Mp -= q.z * q.N + h * Z; up += q.N; } });
    // 6 ตัวรถ
    const drag = -AIR / 2 * V.dragArea * speed; fx += drag * w; fz += drag * u; ax = mix(ax, fz / m, .1); ay = mix(ay, -fx / m, .1);
    vx += (fz * sy + fx * cy) / m * dt; vz += (fz * cy - fx * sy) / m * dt; yr += Mz / Iz * dt; vy += (up / m - G) * dt; vr += Mr / Ir * dt; vp += Mp / Ip * dt;
    if (ground?.wall) scrape(ground.wall);
    if (!thr && speed < .3 && (brake + hand > 0 || abs(yr) < .3)) { vx = vz = yr = 0; for (const q of W) q.w = 0; } // หยุดแล้วอยู่กับที่จนกว่าจะเหยียบคันเร่ง แม้ปล่อยเบรกบนเนิน (รถรุ่นใหม่กันไหลให้เอง)  shortcut: ไม่คิดว่าทางชันจนยางรั้งไม่อยู่ แก้เมื่อมีเนินชันกว่า 40 องศา
    x += vx * dt; z += vz * dt; yaw += yr * dt; y += vy * dt; roll = clamp(roll + vr * dt, -.35, .35); pitch = clamp(pitch + vp * dt, -.35, .35); // shortcut: มุมเอียงเล็ก รถพลิกคว่ำไม่ได้ เปลี่ยนเป็นวัตถุแข็งเต็มตัวเมื่อเกมต้องการให้คว่ำ
  }
  // ชนหรือครูดราว: มุมตัวถังที่เลยราวถูกดันกลับ เด้งนิดเดียวและเสียความเร็วจากแรงเสียดทาน  แรงเสียดทานหน่วงทั้งคันแต่ไม่เหนี่ยวหัวรถ ดริฟต์ไปแตะราวแล้วรถจึงไถลตามราวไปต่อ ไม่หมุนกลับหลัง  wall(x, z) = null หรือ [ทิศเข้าถนน x, z, ระยะที่เลย]   s.bump = ความเร็วที่กระแทก (ม./วิ)
  function scrape(wall) { const sy = sin(yaw), cy = cos(yaw); s.bump = max(0, s.bump - .02); if (!wall(x, z, 6)) return; for (const [lx, lz] of [[box[2], box[0]], [-box[2], box[0]], [box[2], box[1]], [-box[2], box[1]]]) { const rx = lx * cy + lz * sy, rz = lz * cy - lx * sy, c = wall(x + rx, z + rz); if (!c) continue; const [nx, nz, deep] = c, px = vx + yr * rz, pz = vz - yr * rx, vn = px * nx + pz * nz; x += nx * deep * .4; z += nz * deep * .4; if (vn >= 0) continue; const tx = -nz, tz = nx, an = rz * nx - rx * nz, jn = -1.15 * vn / (1 / m + an * an / Iz), jt = clamp(-(vx * tx + vz * tz) * m, -.3 * jn, .3 * jn); vx += (nx * jn + tx * jt) / m; vz += (nz * jn + tz * jt) / m; yr += an * jn / Iz; s.bump = max(s.bump, -vn); } }
  // ค่าที่ใช้วาด: ต่อเวลาที่เหลือไม่ถึงหนึ่งก้าวด้วยความเร็วปัจจุบัน ภาพจึงไม่กระตุกเมื่อจอไม่ลงตัวกับ 250 ครั้งต่อวินาที
  function view() { const t = yaw + yr * left; Object.assign(s, { yaw: t, x: x + vx * left - sin(t) * zc, z: z + vz * left - cos(t) * zc, v: vx * sin(yaw) + vz * cos(yaw), speed: hypot(vx, vz), steer, y: y + pitch * zc, roll, pitch, yawRate: yr, ax, ay, turn }); for (let i = 0; i < 4; i++) { s.up[i] = clamp(W[i].u, -.12, .1); s.spin[i] = W[i].spin + W[i].w * left; } return s; }
  // input = { throttle −1..1, brake 0..1, handbrake 0..1, steer −1..1 }   ground(x, z) = ความสูงพื้น ไม่ใส่ = พื้นราบ   ground.grip(x, z) = ความเกาะ 0..1   ground.wall(x, z, เผื่อ) = ราวกั้น ดู scrape
  // ก้าวแรกหลังวางรถ: ตั้งรถให้แนบพื้นตรงนั้นก่อน พื้นสูงกว่า 0 สปริงจึงไม่ดีดรถขึ้นฟ้า
  function settle(ground) { fresh = false; if (!ground) return; const sy = sin(yaw), cy = cos(yaw), [a, b, c, d] = W.map(q => ground(x + q.x * cy + q.z * sy, z - q.x * sy + q.z * cy)); y = (a + b + c + d) / 4; roll = (a - b + c - d) / (W[0].x - W[1].x + W[2].x - W[3].x); pitch = (c + d - a - b) / 2 / (W[0].z - W[2].z); }
  const step = (dt, input = {}, ground) => { if (fresh) settle(ground); left += min(dt, .25); while (left > STEP - 1e-9) { tick(STEP, input, ground); left = max(0, left - STEP); } return view(); };
  reset(); return { state: s, step, reset, aids, lock };
}
