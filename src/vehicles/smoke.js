// ควันยางและฝุ่นจากล้อ: ล้อไถลหรือเบรกหนักบนถนน = ควันขาวเทา  วิ่งบนหญ้า = ฝุ่นดิน   ภาพควันคำนวณเองทั้งหมด ไม่ใช้ไฟล์ภาพ
// const smoke = createSmoke({ sun: ทิศแดด }); scene.add(smoke.mesh); smoke.fit(rig.settings);  ทุกเฟรมหลังขยับรถ smoke.step(s, dt, ground)   s = ค่าที่ createDrive().step คืนมา   วางรถใหม่เรียก smoke.clear()
import * as THREE from 'three';
import { LIGHT } from '../look/surface.js';
const { min, max, abs, hypot, tan, sin, cos, PI, random, floor } = Math, ramp = (a, b, v) => max(0, min(1, (v - a) / (b - a)));

// ล้อนี้ควันออกแค่ไหน 0..1  ดูสองอย่าง: หน้ายางไถลกับพื้นเร็วแค่ไหน (ม./วิ) และเบรกใช้แรงเกาะไปเท่าไร  ABS ทำงานแล้วล้อแทบไม่ไถล จึงต้องดูแรงเบรกด้วย
// ขับปกติหน้ายางไถลไม่ถึง 1.5 ม./วิ จึงไม่มีควัน  ดึงเบรกมือดริฟต์ราว 9  ล้อล็อกหรือหมุนฟรีเกิน 15
export const slipSpeed = (q, speed) => q.N > 0 ? hypot(q.slip, tan(q.angle)) * max(2, speed) : 0;
// loose = ทั้งสนามเป็นดิน: ไม่มีควันยาง มีแต่ฝุ่น
export function burn(q, speed, loose = false) {
  if (!(q.N > 0)) return 0; const calm = max(0, speed - 16) * .14, slide = ramp(2.6 + calm, 11 + calm, slipSpeed(q, speed)); // ยิ่งเร็ว ยางที่ยังเกาะดีก็ไถลข้างเร็วขึ้นเอง เข้าโค้งเต็มแรงเกาะที่ 160 จึงยังไม่มีควัน
  if (loose || q.mu < .8) return max(slide, .55 * ramp(3, 16, speed));
  return max(slide, .5 * ramp(.5, .95, q.brake / (q.N * q.mu * q.a.tire.gripLong * q.r)) * ramp(5, 16, speed));
}

// ก้อนควันสี่แบบในภาพเดียว แบบละช่องสี: เนื้อเมฆสุ่มหลายขนาดซ้อนกัน จางออกไปทางขอบ
function puffs(n = 128) {
  const d = new Uint8Array(n * n * 4), hash = (x, y, k) => { const v = sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); }, soft = t => t * t * (3 - 2 * t);
  const noise = (x, y, k) => { const i = floor(x), j = floor(y), u = soft(x - i), v = soft(y - j), a = hash(i, j, k), b = hash(i + 1, j, k), c = hash(i, j + 1, k), e = hash(i + 1, j + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  for (let c = 0; c < 4; c++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n * 2 - 1 + 1 / n, y = j / n * 2 - 1 + 1 / n, bend = noise(x * 2 + 9, y * 2 + 9, c + 20) - .5, r = hypot(x, y) + bend * .35, f = noise(x * 2.6 + 7, y * 2.6 + 7, c) * .5 + noise(x * 5.5 + 7, y * 5.5 + 7, c + 5) * .3 + noise(x * 11 + 7, y * 11 + 7, c + 10) * .2; d[(j * n + i) * 4 + c] = 255 * max(0, min(1, (1 - ramp(.25, .92, r)) * (.45 + .95 * f))); }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const VERT = `attribute vec4 aFrom, aGo, aLook; attribute float aKind; uniform float uTime, uNear; varying vec2 vUv, vBall; varying vec4 vMask; varying vec3 vTone, vGlow; varying float vAlpha, vCut; varying vec3 vWorld; uniform sampler2D uShow; uniform mat4 uShowM; uniform vec4 uShowK;
#include <fog_pars_vertex>
void main() {
  float t = uTime - aFrom.w, life = aGo.w, k = t / life; if (t < 0. || k >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float size = mix(aLook.x, aLook.y, 1. - exp(-2.6 * t)), seed = aLook.z, turn = seed * 40. + t * (fract(seed * 7.) - .5) * 1.6;
  vec3 p = aFrom.xyz + vec3(aGo.x, 0., aGo.z) * (1. - exp(-1.7 * t)) / 1.7; p.y += aGo.y * (1. - exp(-.9 * t)) / .9 + size * .3;
  vec4 mvPosition = viewMatrix * vec4(p, 1.); mvPosition.xy += position.xy * size;
  float up = p.y + (position.x * viewMatrix[1][0] + position.y * viewMatrix[1][1]) * size - aFrom.y; // สูงจากพื้นแค่ไหน ชิดพื้นค่อยๆ จาง จึงไม่เห็นรอยตัดกับถนน
  vAlpha = aLook.w * smoothstep(0., .08, k) * (1. - k * k) * smoothstep(-.02, .34 * size, up + .1 * size) * smoothstep(uNear, uNear * 2.6, -mvPosition.z);
  float s = sin(turn), c = cos(turn); vUv = mat2(c, s, -s, c) * position.xy + .5; vBall = position.xy * 2.; vCut = mix(.04, .5, k * sqrt(k));
  float pick = floor(fract(seed * 13.) * 4.); vMask = vec4(pick == 0., pick == 1., pick == 2., pick == 3.); vTone = mix(vec3(.86, .87, .89), vec3(.56, .44, .3), aKind);
  gl_Position = projectionMatrix * mvPosition; vWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
  vGlow = vec3(0.); if (uShowK.w > 0.) { vec4 L = texture2D(uShow, clamp((uShowM * vec4(p, 1.)).xy, .01, .99)); vGlow = L.rgb * uShowK.z * .3 * exp(-max(p.y - L.a - 4., 0.) / 6.); } // ไฟเมืองตอนกลางคืน (look/nightmap.js)
  #include <fog_vertex>
}`, FRAG = `uniform sampler2D uPuff; uniform vec3 uSunV, uSunC, uSky; varying vec2 vUv, vBall; varying vec4 vMask; varying vec3 vTone, vGlow; varying float vAlpha, vCut; varying vec3 vWorld; uniform vec4 uCar; uniform vec3 uBox;
#include <common>
#include <fog_pars_fragment>
void main() {
  float d = dot(texture2D(uPuff, vUv), vMask), a = smoothstep(vCut, vCut + .6, d) * vAlpha; if (a < .004) discard;
  vec3 q = vWorld - uCar.xyz; float s = sin(uCar.w), c = cos(uCar.w); q = vec3(q.x * c - q.z * s, q.y, q.x * s + q.z * c); // ในห้องโดยสารไม่มีควัน แม้ก้อนควันคร่อมตัวรถอยู่
  float inside = min(min(uBox.x - abs(q.x), uBox.z - abs(q.z)), min(q.y - .3 * uBox.y, uBox.y - q.y)); a *= 1. - smoothstep(-.02, .1, inside); if (a < .004) discard;
  vec3 n = vec3(vBall, sqrt(max(.05, 1. - dot(vBall, vBall)))); float lit = clamp(dot(n, uSunV) * .5 + .5, 0., 1.);
  gl_FragColor = vec4(vTone * (uSky + uSunC * lit * (.7 + .3 * d) + vGlow), a);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// most = จำนวนก้อนควันพร้อมกันมากที่สุด ก้อนเก่าสุดถูกใช้ซ้ำ
export function createSmoke({ most = 360, sun = new THREE.Vector3(.38, .62, .68) } = {}) {
  const geo = new THREE.InstancedBufferGeometry(), arr = (name, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n), n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.instanceCount = 0;
  const from = arr('aFrom', 4), go = arr('aGo', 4), look = arr('aLook', 4), kind = arr('aKind', 1), dir = sun.clone().normalize();
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uShow: LIGHT.uShow, uShowM: LIGHT.uShowM, uShowK: LIGHT.uShowK, uTime: { value: 0 }, uNear: { value: .4 }, uPuff: { value: puffs() }, uSunV: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color(.92, .84, .7) }, uSky: { value: new THREE.Color(.3, .34, .4) }, uCar: { value: new THREE.Vector4(0, -99, 0, 0) }, uBox: { value: new THREE.Vector3() } } }), U = mat.uniforms;
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.onBeforeRender = (r, sc, cam) => { U.uSunV.value.copy(dir).transformDirection(cam.matrixWorldInverse); };
  let time = 0, next = 0, last = null, mid = 0; const owed = [0, 0, 0, 0], was = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, z: 0 })), P = { x: 0, y: 0, z: 0 };
  const clear = () => { next = 0; last = null; owed.fill(0); geo.instanceCount = 1; from.array.fill(-1e6); from.needsUpdate = true; }; // เหลือก้อนที่หมดอายุแล้วหนึ่งก้อน มองไม่เห็นแต่ถูกวาด การ์ดจอจึงเตรียมโปรแกรมควันตั้งแต่ภาพแรก ไม่กระตุกตอนดริฟต์ครั้งแรก
  // near = ใกล้กล้องกว่านี้ (เมตร) ไม่วาด   density 0..1 = ลดจำนวนก้อนบนเครื่องช้า
  function step(s, dt, ground, { near = .35, density = 1, loose = false } = {}) {
    time += dt; U.uCar.value.set(s.x + mid * sin(s.yaw), s.y, s.z + mid * cos(s.yaw), s.yaw); U.uTime.value = time; U.uNear.value = near; const n = sin(s.yaw), c = cos(s.yaw), jump = !last || hypot(s.x - last.x, s.z - last.z) > 6, vx = jump || !dt ? 0 : (s.x - last.x) / dt, vz = jump || !dt ? 0 : (s.z - last.z) / dt; let made = 0;
    s.wheels.forEach((q, i) => { const o = q.a.position; P.x = s.x + q.x * c + o * n; P.z = s.z - q.x * n + o * c; P.y = ground ? ground(P.x, P.z) : 0; const w = was[i], heat = jump ? 0 : burn(q, s.speed, loose), dust = loose || q.mu < .8;
      if (heat > .02) { owed[i] += dt * density * (10 + 34 * heat); const all = owed[i]; for (; owed[i] >= 1; owed[i]--) { // เกิดกระจายตลอดทางที่ล้อผ่านในเฟรมนี้ ควันจึงเป็นสายต่อเนื่องทุกความเร็ว
        const t = 1 - (owed[i] - 1) / max(all, 1), j = next++ % most, r = () => random() - .5, spin = dust ? -.12 : max(-.25, min(.25, q.slip * .12)), carry = dust ? .16 : .3; made++;
        from.setXYZW(j, w.x + (P.x - w.x) * t + r() * .16, w.y + (P.y - w.y) * t, w.z + (P.z - w.z) * t + r() * .16, time - dt * (1 - t)); go.setXYZW(j, vx * carry - n * spin * 14 + r() * 1.1, .45 + random() * .6 + heat * .5, vz * carry - c * spin * 14 + r() * 1.1, (.8 + 1.7 * heat) * (.7 + random() * .6));
        look.setXYZW(j, .22 + .2 * heat, (.8 + (dust ? 1.4 : 2.1) * heat) * (.75 + random() * .5), random(), (dust ? .6 : .74) * (.25 + .75 * heat)); kind.setX(j, dust ? 1 : 0); } } else owed[i] = min(owed[i], .9);
      Object.assign(w, P); });
    last ||= {}; last.x = s.x; last.z = s.z; if (made) { geo.instanceCount = min(next, most); for (const a of [from, go, look, kind]) a.needsUpdate = true; }
  }
  clear(); return { mesh, step, clear, /* แสงของฉากที่เปลี่ยนเวลาได้: sun = แรงแดด 0..1 แสงฟ้าอ่านจาก LIGHT เอง ไม่เรียก = กลางวัน */ light(sun) { U.uSunC.value.setRGB(.92, .84, .7).multiplyScalar(sun); U.uSky.value.setRGB(...LIGHT.uSkyUp.value.toArray().map(v => v * .28)); }, fit({ S }) { mid = (S.d.zF + S.d.zR) / 2; U.uBox.value.set(S.d.W / 2, S.d.H, (S.d.zF - S.d.zR) / 2); }, dispose() { geo.dispose(); U.uPuff.value.dispose(); mat.dispose(); } };
}
