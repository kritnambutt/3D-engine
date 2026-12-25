// กันหลุดโค้ง (aids.road): มองถนนข้างหน้าแล้วแก้คำสั่งของคนขับเท่าที่จำเป็นให้รถอยู่ระหว่างขอบถนน  คณิตศาสตร์ล้วน ไม่พึ่ง three.js
// ดึงเบรกมือดริฟต์ได้ตามปกติ ตัวช่วยเปลี่ยนไปคุมให้ทางที่รถไถลอยู่บนถนน  ถอยหลัง หรือช้ากว่าราว 10 กม./ชม. แล้วกดเลี้ยวอยู่ ปล่อยให้คนขับทำเอง จึงกลับรถและจอดได้
import { steering, STICK } from '../vehicles/physics.js';
const { min, max, abs, sin, cos, tan, sqrt, sign, round, PI } = Math, G = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ramp = (a, b, v) => clamp((v - a) / (b - a), 0, 1), wrap = a => a - 2 * PI * round(a / 2 / PI);
// corner = เข้าโค้งด้วยแรงยางกี่ส่วน  late = รอจนต้องใช้แรงเบรกกี่ส่วนจึงเริ่มเบรกให้  edge = ตัวถังห่างขอบถนนกี่เมตร  delay = พวงมาลัยกว่าจะมีผลกี่วินาที  look = มองไปข้างหน้ากี่วินาที: มากไปรถเข้าโค้งเองก่อนคนขับ น้อยไปแก้ไม่ทัน
// ตอนดริฟต์: slide = เข้าโค้งด้วยแรงกี่เท่าของแรงเกาะ  outer = ไถลออกนอกโค้งได้กี่ส่วนของครึ่งถนน
export function createAssist(course, pf, { corner = .8, late = .7, edge = .6, delay = .16, look = 1.2, slide = 1.5, outer = .3 } = {}) {
  const { vehicle: V, S } = pf, [F, R] = V.axles, half = (S?.d?.W ?? F.trackWidth + .2) / 2, nose = S?.d?.zF ?? F.position + .85, side = F.tire.gripLat * STICK * G, long = F.tire.gripLong * STICK * G, tight = tan(steering(pf).lock) / (F.position - R.position), pedal = V.mass * F.wheelRadius / V.maxBrakeTorque / 3, out = {}, help = { brake: 0, steer: 0, gas: 1 }; let awake = 0, slowing = false;
  // คืนคำสั่งใหม่ (วัตถุเดิมทุกครั้ง)   help = ตอนนี้ช่วยอยู่แค่ไหน 0..1 ไว้โชว์บนจอ
  const step = (s, input, dt) => { Object.assign(out, { steer: 0, throttle: 0, brake: 0, handbrake: 0 }, input); out.guide = help.brake = help.steer = 0; help.gas = 1;
    out.lo = out.hi = 0; const slip = s.drifting || out.handbrake > .3; awake = s.v < .3 || s.range === 'R' ? 0 : min(1, awake + dt * 3); if (!awake) { slowing = false; return out; }
    const v = s.speed, here = course.near(s.x, s.z), at = course.along(here), dir = s.yaw + s.slide, rel = wrap(dir - here.a), way = cos(rel) < 0 ? -1 : 1;
    // พุ่งเข้าหาราว: ต้องใช้แรงแค่ไหน (rush) จึงแตะราวไม่เกิน 5 กม./ชม. เทียบกับที่เลี้ยวหลบหรือเบรกได้ (hold)
    const head = s.yaw - here.a, push = v * sin(rel) + s.yawRate * nose * cos(head), to = sign(push), gap = (to > 0 ? course.L : course.R)[here.i] - here.side * to - abs(sin(head)) * nose - abs(cos(head)) * half, rush = max(0, push * push - 2) / 2 / max(.2, gap) / max(.85 * side * abs(cos(rel)), .6 * long * abs(sin(rel)));
    // ความเร็ว: แต่ละจุดข้างหน้ารับได้เท่าไร (top) ต้องหน่วงแค่ไหนจึงทัน (need)
    let need = 0, room = 9; for (let d = 0, reach = v * v / long + 8; d < reach; d += 2) { const top = sqrt((slip ? slide / STICK : corner) * side / max(1e-4, abs(course.point(at + way * d).k))), left = d - v * .1; if (left < v * .35) room = min(room, top - v); if (top < v) need = max(need, (v * v - top * top) / 2 / max(left, 1.5)); }
    // ทิศ: จากจุดที่รถจะไปถึงเมื่อพวงมาลัยมีผล ลากส่วนโค้งไปหาขอบถนนสองข้าง ได้ช่วงความโค้งที่ยังอยู่บนถนน lo..hi (+ = ซ้าย)
    const lag = slip ? 0 : delay, on = v * lag, bent = dir + s.yawRate * lag / 2, x = s.x + sin(bent) * on, z = s.z + cos(bent) * on, D = dir + s.yawRate * lag, wide = half * abs(cos(head)) + 1.2 * abs(sin(head)), lean = slip ? sign(-out.steer || -s.slide) : 0, /* ดริฟต์ไปข้างไหน + = ซ้าย */ fx = sin(D), fz = cos(D), from = course.along(course.near(x, z)), off = h => wrap(D - h - (way < 0 ? PI : 0)); let lo = -9, hi = 9;
    const d0 = max(4, v * .35), d1 = max(d0 + 6, v * look), across = off(course.point(from + way * d0).h); if (abs(across) > 1.3) lo = hi = -sign(across) * tight; // ขวางถนนอยู่: หักสุดกลับหาทาง
    else for (let n = 0; n < 12; n++) { const d = d0 + (d1 - d0) * n / 11, p = course.point(from + way * d); if (abs(off(p.h)) > 1.3) break; const w = (p.w - wide - edge) * way, c = cos(p.h), q = -sin(p.h), arc = e => { const rx = p.x + c * e - x, rz = p.z + q * e - z; return 2 * (rx * fz - rz * fx) / max(1, rx * rx + rz * rz); }, a = max(lo, arc(lean > 0 ? -outer * w : -w)), b = min(hi, arc(lean < 0 ? outer * w : w)); if (a > b) { if (!n) lo = hi = (a + b) / 2; break; } lo = a; hi = b; }
    const cap = u => min(tight, .85 * u * side / max(v * v, 1)), full = cap(1), most = cap(sqrt(max(.15, 1 - (s.ax / long) ** 2))), use = max(lo, -hi, 0) / full;
    slowing = need > long * late || slowing && need > long * late / 2; help.brake = max(slowing ? min(1, need * 1.1 * pedal) : 0, .3 * ramp(1, 1.4, use), ramp(.8, 1.1, rush)) * awake; out.brake = max(out.brake, help.brake);
    help.gas = help.brake > .05 ? 0 : min(clamp(room * .6, 0, 1), ramp(1.05, .75, use), ramp(.8, .4, rush)); out.throttle = min(out.throttle, max(help.gas, 1 - awake));
    // พวงมาลัยของคนขับอยู่ในช่วงนั้น = ตามใจคนขับ  เกิน = ดึงกลับมาแค่ขอบของช่วง
    // ดริฟต์: คนขับคุมเอง ฟิสิกส์ดึงทางวิ่งให้อยู่ใน lo..hi  ไถลไปจนชิดขอบในหรือดริฟต์ผิดข้าง = ผ่อนพวงมาลัยกับเบรกมือให้จบดริฟต์
    const mine = -out.steer * most, spare = (mine > 0 ? hi : -lo) * v * v / side; if (slip && (s.drifting || spare > 0)) { out.lo = lo; out.hi = hi; if (s.drifting) { help.steer = ramp(.2, 0, spare) * abs(out.steer) * awake; out.steer *= 1 - help.steer; out.handbrake *= 1 - help.steer; } return out; }
    const k = clamp(mine, lo, hi); if (k !== mine) { const f = awake * (abs(out.steer) > .1 ? ramp(2.5, 5, v) : ramp(.3, 1.5, v)), aim = clamp(-k / most, -1, 1); help.steer = min(1, abs(aim - out.steer)) * f; out.steer += (aim - out.steer) * f; out.guide = f; }
    return out; };
  return { step, help, reset() { awake = 0; slowing = false; } };
}
