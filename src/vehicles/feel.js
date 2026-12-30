// ---------- แรงต้านที่พวงมาลัย ----------
// const F = createWheelFeel(มุมสุด); มุมที่วาด = F.step(มุมที่ต้องการ, sim.state, dt)   มือไม่ได้หมุนตามใจทันที: เริ่มหมุนช้าๆ แล้วค่อยเร็วขึ้น ยิ่งหมุนลึก ยิ่งเร็ว และยิ่งแรงเข้าโค้งมาก พวงมาลัยยิ่งต้าน
// ล้อหน้าที่ขยับกลับไปกลับมานิดๆ (ตัวช่วยแก้ทาง หรือแตะปุ่มถี่ๆ) มือไม่หมุนตาม ต้องต่างเกิน slack ก่อน พวงมาลัยจึงไม่สะบัดซ้ายขวารัวๆ   ไถลหรือดริฟต์ = หักสวนได้ไวขึ้น และเบาหวิวเมื่อล้อหน้าลื่น
// สะบัดเมื่อล้อหน้าขึ้นขอบทางหรือเจอหลุม   เปลี่ยนแค่ภาพพวงมาลัยกับมือ ไม่แตะมุมล้อหน้า
export function createWheelFeel(full = 2.27, { slack = .1, pace = 3 } = {}) { const { max, min, abs, sin, sign, exp, atan, PI } = Math, D = PI / 180, R = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; let w = 0, v = 0, t = 0, kick = 0, l = 0, r = 0, fix = 0, aim = 0, wait = 0, load = 0, slip = 0, hand = 0, loose = 0, calm = 0, n = 7;
  const roll = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  return { get load() { return load; }, get slip() { return slip; }, reset(a = 0) { w = hand = a; v = kick = fix = aim = loose = calm = 0; return w; },
    step(target, s, dt) { dt = min(dt, .05); const speed = s.speed || 0, [a, b] = s.wheels || [], g = abs(s.ay || 0); const want = a ? max(abs(a.angle || 0), abs(b.angle || 0)) : 0, peak = a?.a?.tire ? atan(a.a.tire.peakAngle) : .14; load += (min(1.4, g / 11 + speed / 160) - load) * min(1, dt * 5); slip += (R(1, 1.9, want / peak) * R(4, 9, speed) - slip) * min(1, dt * 8); // slip = ล้อหน้าเลยจุดเกาะไปแค่ไหน
      loose += (R(.12, .35, abs(s.slide || 0)) * R(3, 7, speed) - loose) * min(1, dt * 9); // loose = ท้ายออกแค่ไหน
      const sweep = abs(s.sway || 0) > .02; calm += (sweep - calm) * min(1, dt * (sweep ? 12 : 1.2)); // calm = กำลังกวาดท้ายบนหิมะ: ล้อหน้าหักเข้าแล้วหักสวนถี่ มือคนขับไล่ช้าลงครึ่งหนึ่ง จึงเห็นเป็นจังหวะยาวๆ ไม่สะบัด
      // มือตามล้อเฉพาะส่วนที่ต่างเกินระยะหลวม และค่อยๆ ไล่ส่วนที่เหลือตอนล้อนิ่ง
      const gap = target - hand, room = slack * (1 - .6 * loose); hand += abs(gap) > room ? gap - sign(gap) * room : gap * min(1, dt * 1.6);
      // ล้อหน้าซ้ายขวายุบไม่เท่ากันทันที = พวงมาลัยถูกกระชาก
      const [u0, u1] = s.up || [0, 0], jl = (u0 - l) / dt, jr = (u1 - r) / dt; l = u0; r = u1; kick += (jr - jl) * dt * 5 * R(2, 14, speed); kick *= exp(-dt * 9);
      // คนขับแก้ทีละนิด ช้าๆ: ยิ่งโหลดมากยิ่งแก้มากขึ้นนิดเดียว
      if ((wait -= dt) <= 0) { wait = .45 + roll() * .6; aim = (roll() - .5) * 2 * D * (.5 + 1.1 * load + 1.5 * slip) * R(3, 15, speed); } fix += (aim - fix) * min(1, dt * 4); t += dt; const buzz = D * R(6, 45, speed) * (.1 + .12 * (1 - slip)) * (sin(t * 61) * .6 + sin(t * 83 + 1.3) * .4) * (1 - .5 * slip);
      // แรงต้าน: om = มือไล่ทันแค่ไหน  most = หมุนได้เร็วสุดเท่าไร ลดลงเมื่อหมุนลึกและรับแรงเข้าโค้ง  หมุนคืนตรงไวกว่าเพราะล้อดึงกลับเอง   ท้ายออกหมุนได้ไวขึ้น แต่ไม่เกินราว 245 องศาต่อวินาที จะได้ไม่ดูสะบัด
      const goal = max(-full, min(full, hand + fix + max(-.14, min(.14, kick)))), back = (goal - w) * w < 0, om = (9 - 2.5 * min(1, load) + 6 * loose) * (1 - .5 * calm), most = pace * min(1.42, (back ? 1.15 : 1 - .4 * min(1, abs(w) / full) - .2 * min(1, load)) * (1 + 1.1 * loose)); let left = dt; while (left > 1e-5) { const h = min(left, 1 / 240); v += (om * om * (goal - w) - 2 * om * v) * h; v = max(-most, min(most, v)); w += v * h; left -= h; } if (abs(w) > full) { w = sign(w) * full; v *= -.15; } return w + buzz; } }; }
