// กล้องถ่ายรถที่กำลังวิ่ง: เลือกตำแหน่งได้หลายมุมแบบหนังแอ็กชัน ลากหมุนรอบรถ และเข้าใกล้หรือถอยห่างได้ในรัศมีจำกัด
// const cam = createCam(camera, { floor: (x, z) => ความสูงพื้น, open: (x, z) => จุดนี้อยู่ในที่โล่งไหม, posts: roadside(course), at: s => รถอยู่เมตรที่เท่าไรของสนาม, length, cut: เรียกทุกครั้งที่เปลี่ยนมุมหรือเปลี่ยนเลนส์ });
// cam.fit(rig) ทุกครั้งที่เปลี่ยนรถ  cam.pick('under') เลือกมุม  ทุกเฟรมหลังขยับรถ cam.step(s, dt, { free })   free = ไม่มีคนจับพวงมาลัย (Auto Pilot) มุมที่ลากไว้จึงค้าง ไม่กลับหลังรถเอง
import * as THREE from 'three';
const { min, max, abs, hypot, sin, cos, tan, atan, atan2, exp, sign, floor: down, PI } = Math, RAD = PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a)), ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));

// q = ขนาดรถเป็นเมตร: L W H, zF zR = หัวและท้ายรถ, ax = เพลาหลัง, gc = ใต้ท้องสูงจากพื้น
// orbit = ลอยรอบรถและมองที่รถ: az องศารอบรถ (0 = หลังรถ 90 = ขวา 180 = หน้า) d = ห่างจากกลางรถ h = สูงจากพื้น aim = มองที่ความสูงกี่ส่วนของรถ fwd = มองเลยไปข้างหน้ากี่เมตร pull = ยิ่งเร็วยิ่งถอยห่าง
// out = อยู่รอบรถเหมือนกันแต่หันออกไปดูวิว   mount = ยึดติดตัวรถ: at(q, C) = จุดบนรถ (+x = ซ้าย) C = chassis ของรถ   cabin = กล้องอยู่ในห้องโดยสาร yaw pitch = องศาที่มองเทียบหัวรถ (+ = ซ้าย, ขึ้น) sway = เอียงตามตัวถังกี่ส่วน   seat = ตาคนขับ (at = เลื่อนจากตาจริงกี่เมตร หรือ at(q, C) = จุดบนรถเหมือน mount   down = ก้มกี่เรเดียน)   road = กล้องริมทางหันตามรถ   film = ตัดสลับเอง
// back = ขับเองอยู่แล้วเลิกลาก กล้องกลับมามองทางข้างหน้าเอง   fov = เลนส์แนวตั้ง องศา  tall = เลนส์บนจอแนวตั้ง
export const VIEWS = {
  chase: { kind: 'orbit', az: 0, d: q => q.L * 1.25 + 2.6, h: q => q.H + .9, aim: .62, fwd: 2, fov: 50, pull: 1, back: 1, low: .7 },
  seat: { kind: 'seat', fov: 60, tall: 78, back: 1 },
  far: { kind: 'orbit', az: 0, d: q => q.L * 2.1 + 5.5, h: q => q.H + 2.1, aim: .8, fwd: 3, fov: 40, pull: 1, low: .7 },
  side: { kind: 'orbit', az: 96, d: q => q.L * .62 + q.W / 2 + 1.1, h: () => .85, aim: .46, fov: 46 },
  wheel: { kind: 'mount', at: q => [-q.W / 2 - .55, .5, q.ax - .95], yaw: 13, pitch: -5, sway: .6, fov: 56 },
  under: { kind: 'mount', at: q => [0, max(.05, q.gc * .5), q.ax - .75], yaw: 0, pitch: -4, sway: 1, fov: 74 },
  front: { kind: 'orbit', az: 158, d: q => q.L * .5 + 4.2, h: () => .95, aim: .5, fov: 46 },
  low: { kind: 'orbit', az: -16, d: q => q.L * .5 + 3, h: () => .42, aim: .55, fov: 56 },
  out: { kind: 'out', az: 118, d: q => q.L * .5 + .4, h: q => q.H + .55, fov: 58 },
  nose: { kind: 'mount', at: q => [0, .5, q.zF + .08], yaw: 0, pitch: 0, sway: .6, fov: 64 },
  road: { kind: 'road', fov: 62 }, film: { kind: 'film' },
};
// ลำดับฉากของ film: [มุม, กี่วินาที, หมุนไปอีกกี่องศา]  กล้องริมทางตัดเมื่อรถผ่านไปแล้ว
const REEL = [['road', 12], ['side', 5], ['low', 4.5], ['road', 12], ['wheel', 4], ['front', 5.5], ['road', 12], ['under', 4], ['far', 5.5], ['road', 12], ['side', 5, 168], ['nose', 4]];

// rush = ที่ 250 กม./ชม. เลนส์กว้างขึ้นอีกกี่องศา ของข้างทางจึงพุ่งผ่านเร็วขึ้นตามความเร็วจริง (0 = เลนส์คงที่)   views = ปรับค่าบางมุมเฉพาะโปรเจกต์นี้ เช่น { chase: { d: q => q.L + 1.6 } } หรือเพิ่มมุมใหม่ เช่น { close: { ...VIEWS.chase, rush: 8 } } (rush ของมุมใช้แทนค่ากลาง)   เปลี่ยนสนามเรียก cam.track({ posts, length })
// คิ้วหลังคาเหนือกระจกหน้าที่เห็นจากตาคนขับ วัดจากตาข่ายจริงของรถ (buildRig) ที่ระยะ x จากกลางรถ → [y, z] ในแกนของตัวถัง   null = ไม่มีอะไรบัง ใช้วางกล้องมุม seat ให้เห็นกระจกหน้าสูงพอ
export function brow(rig, x = rig.C.eye[0] * .6) { const [, ey, ez] = rig.C.eye, zC = rig.C.S.zC; let low = Infinity, out = null; rig.body.traverse(m => { if (m.name !== 'body_Panel') return; const P = m.geometry.attributes.position.array, I = m.geometry.index?.array, n = I ? I.length : P.length / 3; for (let t = 0; t < n; t += 3) for (let k = 0; k < 3; k++) { const a = 3 * (I ? I[t + k] : t + k), b = 3 * (I ? I[t + (k + 1) % 3] : t + (k + 1) % 3), d = P[b] - P[a]; if ((P[a] - x) * (P[b] - x) > 0) continue; const u = abs(d) < 1e-9 ? 0 : (x - P[a]) / d, y = P[a + 1] + (P[b + 1] - P[a + 1]) * u, z = P[a + 2] + (P[b + 2] - P[a + 2]) * u; if (y < ey + .02 || z < ez + .06 || z > zC) continue; const e = (y - ey) / (z - ez); if (e < low) { low = e; out = [y, z]; } } }); return out; }
export function createCam(camera, { floor = () => 0, open = () => true, posts = [], at = () => 0, length = 1, cut = () => {}, rush = 0, views = {} } = {}) {
  const ALL = { ...VIEWS }; for (const k in views) ALL[k] = { ...VIEWS[k], ...views[k] };
  const Q = {}, eye = new THREE.Vector3(), look = new THREE.Vector3(), aimed = new THREE.Quaternion(), tilt = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), kept = {}, none = { a: 0, e: 0, k: 1 };
  let rig, view = 'chase', shot = 'chase', plus = 0, fresh = true, dragging = false, still = 9, head = 0, arm = 0, lean = 0, jolt = 0, reel = 0, left = 0, post = -1, mid = 0, pace = 0, wide = 0;
  const mine = () => view === 'film' ? none : kept[view] ||= { ...none }, V = () => ALL[shot], round = () => V().kind === 'orbit', go = v => { shot = v; fresh = true; cut(); };
  const play = i => { reel = i % REEL.length; const [v, t, a = 0] = REEL[reel]; if (v === 'road' && (!posts.length || ahead() < max(20, pace * 2.5))) return play(reel + 1); left = t; plus = a; go(v); };
  // กล้องริมทางตัวที่ดูแลช่วงนี้ และอีกกี่เมตรจะพ้นช่วง
  let here = 0; const which = () => { let best = 0, gap = 1e9; posts.forEach((p, i) => { const d = ((p.end - here) % length + length) % length; if (d < gap) { gap = d; best = i; } }); return [best, gap]; }, ahead = () => which()[1];
  // ยึดกับตัวถัง เส้นขอบฟ้าเอียงตามรถแค่ sway ส่วน ไม่เวียนหัว
  const fixed = (p, yaw, pitch, sway) => { rig.root.updateMatrixWorld(true); camera.position.set(...p).applyMatrix4(rig.body.matrixWorld); camera.position.y = max(camera.position.y, floor(camera.position.x, camera.position.z) + .05); E.set(pitch, yaw + PI, 0); camera.quaternion.copy(rig.root.quaternion).multiply(tilt.identity().slerp(rig.body.quaternion, sway)).multiply(aimed.setFromEuler(E)); };
  const facing = (x, y, z) => { camera.position.copy(eye); camera.lookAt(look.set(x, y, z)); };
  // กล้องริมทาง: ตั้งนิ่ง หันตามรถ และซูมให้รถใหญ่พอดีจอ
  function trackside(s) { const [i] = which(); if (i !== post) { if (view === 'film' && !fresh) return play(reel + 1); post = i; } const p = posts[i]; eye.set(p.x, p.y, p.z); facing(s.x, s.y + Q.H * .5, s.z); const f = clamp(2 * atan(Q.L * .95 * mine().k / max(1, eye.distanceTo(look)) / clamp(camera.aspect, .7, 1.7)) / RAD, 8, 62); if (abs(f - camera.fov) > .02) { camera.fov = f; camera.updateProjectionMatrix(); } }
  function around(s, dt) { const v = V(), m = mine(), tail = s.v > 3 ? clamp((s.wheels[2].angle + s.wheels[3].angle) / 2, -.9, .9) : 0;
    // หัวกล้องตามหัวรถ ล้อหลังไถลจริงเมื่อไรจึงหันไปตามทางที่รถวิ่ง (หัวรถ + มุมไถล) ให้เห็นมุมดริฟต์  เลี้ยวแคบตอนช้าล้อหลังไม่ไถล กล้องจึงไม่เหวี่ยง
    const to = s.yaw + tail * .8 * clamp((abs(tail) - .14) / .2, 0, 1); head = fresh ? to : head + wrap(to - head) * (1 - exp(-dt * 9)); lean = ease(lean, clamp(s.ax * .12, -1.1, .8), 3, dt); // เบรกแล้วกล้องเข้าใกล้ เร่งแล้วถอยห่าง
    const outward = v.kind === 'out', c = v.pull ? 0 : mid, cx = s.x + sin(s.yaw) * c, cz = s.z + cos(s.yaw) * c, aim = Q.H * (v.aim ?? .6), base = v.d(Q) + (v.pull ? min(2.5, s.speed * .035) * v.pull + lean * min(1, v.pull * 1.4) : 0), rise = v.h(Q) - aim, R = hypot(base, rise) * (outward ? 1 : m.k), el = clamp(atan2(rise, base) + (outward ? 0 : m.e), -.5, 1.35), A = head + PI + (v.az + plus) * RAD + m.a, sa = sin(A), ca = cos(A), side = A - s.yaw;
    // ไม่ให้กล้องเข้าไปในตัวรถ และไม่ให้ทะลุราวกั้นไปอยู่ในตึกหรือพุ่มไม้ ใกล้ราวเมื่อไรขยับเข้าหารถ
    const y = R * sin(el), least = outward ? .3 : hypot((Q.L / 2 + .7) * cos(side), (Q.W / 2 + .7) * sin(side)); let d = min(18, R * cos(el)); if (y + aim < Q.H + .3) d = max(d, least); const want = d; for (let n = 0; n < 30 && d - .6 > least; n++, d -= .6) if (open(cx + sa * d, cz + ca * d)) break;
    arm = fresh || dragging ? d : ease(arm, d, d < arm ? 12 : 3, dt); const x = cx + sa * arm, z = cz + ca * arm, g = floor(x, z), near = min(1, arm / want); // ราวดันกล้องเข้าใกล้: ลดความสูงและมองใกล้เข้ามาด้วย รถจึงยังอยู่กลางภาพ
    eye.set(x, clamp((s.y + g) / 2 + aim + y * (v.back ? 1 : .4 + .6 * near), g + (v.low || .3), g + max(4.3, Q.H + 2.4)) + jolt * sin(jolt * 40) * .09, z); // ใบไม้คลุมถนนอยู่สูงกว่า 4.3 เมตร กล้องอยู่ใต้ใบไม้เสมอ
    if (outward) return facing(x + sa * 9, eye.y + 9 * tan(m.e - .05), z + ca * 9); const f = (v.fwd || 0) * max(0, cos(m.a)) * near; facing(cx + sin(head) * f, s.y + aim, cz + cos(head) * f); }
  return { get view() { return view; }, get shot() { return shot; }, get inside() { return view === 'seat' || !!ALL[view].cabin; }, get orbit() { return round(); },
    fit(r) { rig = r; const d = r.settings.S.d; Object.assign(Q, { L: d.zF - d.zR, W: d.W, H: d.H, zF: d.zF, zR: d.zR, gc: d.gc, ax: r.settings.vehicle.axles[1].position }); mid = (d.zF + d.zR) / 2; fresh = true; },
    pick(v) { view = ALL[v] ? v : 'chase'; still = 9; plus = 0; if (view === 'film') play(0); else go(view); }, track(o) { posts = o.posts; length = o.length; post = -1; fresh = true; }, home() { delete kept[view]; still = 9; cut(); }, jump() { fresh = true; },
    // ลากเมาส์หรือนิ้ว x y เป็นเรเดียน: รอบรถ = รถหมุนตามมือ  ยึดกับรถหรือมองออก = ภาพเลื่อนตามมือ
    hold(on) { dragging = on; still = 0; }, turn(x, y) { const m = mine(), o = round(); if (V().kind === 'road' || view === 'film') return; m.a = wrap(m.a + (o ? -x : x)); m.e = clamp(m.e + y, o ? -1.5 : -.9, o ? 1.5 : .9); if (V().kind === 'seat') m.a = clamp(m.a, -2.7, 2.7); still = 0; },
    // เข้าใกล้หรือถอยห่าง: รอบรถ = ระยะ  นอกนั้น = เลนส์
    zoom(k) { if (view === 'film') return; const m = mine(); m.k = clamp(m.k * k, .4, round() ? 2.2 : 1.35); still = 0; if (!round()) cut(); },
    lens() { const v = V(), k = round() || v.kind === 'road' ? 1 : mine().k; let fov = v.fov; if (camera.aspect < 1) fov = v.tall || min(80, fov * 1.32); return { fov: 2 * atan(tan(fov * RAD / 2) * k) / RAD, near: v.kind === 'mount' ? .04 : v.kind === 'seat' ? .06 : .2 }; },
    step(s, dt, { free = false } = {}) { if (!rig) return; here = at(s); pace = s.speed; const m = mine(); jolt = max(0, max(jolt, min(1, s.bump * .12), min(.8, max(0, (s.thud || 0) - 1) * .16)) - dt * 3); if (!dragging) still += dt;
      if (ALL[view].back && !free && !dragging && still > 1.5 && s.speed > 1.4) { m.a = ease(m.a, 0, 3, dt); m.e = ease(m.e, 0, 3, dt); } // จอดอยู่ปล่อยไว้ให้ดูรถได้
      if (view === 'film' && (left -= dt) <= 0) play(reel + 1); const draw = () => { const v = V(); if (v.kind === 'road') trackside(s); else if (v.kind === 'seat') fixed(typeof v.at === 'function' ? v.at(Q, rig.C) : v.at ? rig.C.eye.map((c, i) => c + v.at[i]) : rig.C.eye, m.a, m.e - (v.down ?? .07), .5); else if (v.kind === 'mount') fixed(v.at(Q, rig.C), v.yaw * RAD + m.a, v.pitch * RAD + m.e, v.sway); else around(s, dt); }, was = shot; draw(); if (shot !== was) draw();
      const fast = V().rush ?? rush; if ((fast || wide) && V().kind !== 'road') { const t = clamp((s.speed - 22) / 47, 0, 1), to = fast * t * t * (3 - 2 * t); wide = fresh ? to : ease(wide, to, 4, dt); const f = this.lens().fov + wide; if (abs(f - camera.fov) > .02) { camera.fov = f; camera.updateProjectionMatrix(); } } fresh = false; } }; }

// จุดตั้งกล้องริมทางตลอดสนาม: ชิดราวด้านนอกโค้ง แต่ละตัวดูแลไม่เกิน far เมตรหรือจนถนนเลี้ยวไป 60 องศา จึงเห็นรถตลอดช่วงของตัวเอง
export function roadside(course, far = 80) { const P = [], N = course.count, ds = course.step; let from = 0, bend = 0;
  for (let i = 1; i <= N; i++) { bend += abs(course.K[i % N]) * ds; if ((i - from) * ds < far && bend < 1.05 && i < N) continue; const j = down(from + (i - from) * .6) % N, k = course.K[j], out = abs(k) > .004 ? -sign(k) : P.length % 2 ? 1 : -1, p = course.point(j * ds, out * ((out > 0 ? course.L : course.R)[j] - .4)); P.push({ x: p.x, y: course.ground(p.x, p.z) + [1.2, 2.3, .7][P.length % 3], z: p.z, end: i * ds }); from = i; bend = 0; } return P; }
