// ละอองน้ำที่ล้อสาดขึ้นท้ายรถบนถนนเปียก: หลายคันในการวาดครั้งเดียว ยิ่งเร็วยิ่งฟุ้งสูง สว่างตามไฟเมืองและไฟท้ายตรงที่ลอยอยู่
// const spray = createSpray({ cars: 8 }); scene.add(spray.mesh); ทุกเฟรม spray.set(i, s, pf, แรง 0..1) ทีละคัน แล้ว spray.step(dt)   s = ค่าที่ sim.step คืนมา   แรง = พื้นเปียกแค่ไหน (0 = ไม่มี)
// ไม่เก็บประวัติของแต่ละละออง: คิดย้อนจากความเร็วรถตอนนี้ใน shader จึงไม่ต้องส่งข้อมูลเข้าการ์ดจอทุกเฟรม
import * as THREE from 'three';
import { LIGHT } from '../look/surface.js';
const { sin, cos, min, max } = Math, ramp = (a, b, v) => max(0, min(1, (v - a) / (b - a)));

const VERT = N => `attribute vec4 aSeed; attribute float aCar; uniform vec4 uAt[${N}], uGo[${N}], uSize[${N}]; uniform float uTime; varying vec2 vQ; varying vec4 vC; varying float vS;
uniform sampler2D uShow; uniform mat4 uShowM; uniform vec4 uShowK; uniform vec3 uSkyUp, uSkySide;
#include <fog_pars_vertex>
vec3 lit(vec3 p) { vec3 c = (uSkyUp + uSkySide) * .4; if (uShowK.w > 0.) { vec4 L = texture2D(uShow, clamp((uShowM * vec4(p, 1.)).xy, .01, .99)); c += L.rgb * uShowK.z * .3 * exp(-max(p.y - L.a - 4., 0.) / 6.); } return c / (1. + .9 * max(c.r, max(c.g, c.b))); }
void main() {
  int i = int(aCar + .5); vec4 A = uAt[i], G = uGo[i], S = uSize[i]; float k = G.w, life = mix(.42, 1.05, aSeed.x), age = fract(uTime / life + aSeed.y) * life, t = age / life;
  if (k < .02 || aSeed.x > .25 + .75 * k) { gl_Position = vec4(2., 2., 2., 1.); return; }
  // เกิดที่ล้อหลัง ลอยตามรถไปหนึ่งในสี่ของความเร็ว แล้วถูกลมใต้ท้ายรถดูดเข้าหากลางคัน
  float s = sin(A.w), c = cos(A.w), side = aSeed.z < .5 ? 1. : -1., x = side * S.x + (aSeed.w - .5) * .3, z = S.y - .25;
  vec3 p = A.xyz + vec3(x * c + z * s, 0., -x * s + z * c), v = G.xyz; float sp = length(v.xz), back = 1. - .26 * (1. - exp(-3. * age)) / max(3. * age, .001);
  p -= v * age * back; p.xz += vec2(c, -s) * side * (.9 * aSeed.w - .35) * age * (1. + sp * .035);
  float size = mix(.14, .45 + .75 * k, sqrt(t)) * (.7 + .6 * aSeed.w); p.y += size * .34 + (1.1 + 1.5 * aSeed.w) * k * age * (1. - .42 * t);
  vec4 m = viewMatrix * vec4(p, 1.), g = viewMatrix * vec4(v / max(sp, 1.), 0.); vec2 d = normalize(g.xy + vec2(1e-4, 0.)); float tail = 1. + min(1.6, sp * .03) * length(g.xy);
  vQ = position.xy * 2.; vS = aSeed.y * 17. + aSeed.z * 5.; m.xy += (d * position.x * tail + vec2(-d.y, d.x) * position.y) * size;
  float near = smoothstep(1.2, 5.5, -m.z); vC = vec4(lit(p), k * S.z * near * smoothstep(0., .06, t) * (1. - t) * (1. - t)); vec4 mvPosition = m; gl_Position = projectionMatrix * m;
  #include <fog_vertex>
}`, FRAG = `varying vec2 vQ; varying vec4 vC; varying float vS; uniform sampler2D uPuff;
#include <common>
#include <fog_pars_fragment>
void main() {
  float r = dot(vQ, vQ); if (r > 1.) discard; vec2 u = vQ * .3 + vec2(fract(vS), fract(vS * 1.7)); float n = texture2D(uPuff, u).r * .65 + texture2D(uPuff, u * 2.3).r * .35, a = vC.a * (1. - r) * smoothstep(.34, .78, n + .3 * (1. - r) - .12); if (a < .003) discard;
  gl_FragColor = vec4(vC.rgb, a);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// ลายหมอกต่อกันได้ทุกด้าน
function mist(n = 64) { const d = new Uint8Array(n * n), h = (x, y, k) => { const v = sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, soft = t => t * t * (3 - 2 * t); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let f = 0, a = .55; for (let o = 0, p = 4; o < 4; o++, p *= 2, a *= .5) { const x = i / n * p, y = j / n * p, u = Math.floor(x), v = Math.floor(y), s = soft(x - u), t = soft(y - v), q = (e, g) => h((u + e) % p, (v + g) % p, o); f += a * ((q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t); } d[j * n + i] = 255 * min(1, f); }
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }

export function createSpray({ cars = 8, each = 90, dense = .3 } = {}) {
  const geo = new THREE.InstancedBufferGeometry(), n = cars * each, S = new Float32Array(n * 4), C = new Float32Array(n), V = () => Array.from({ length: cars }, () => new THREE.Vector4()); let seed = 5; const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < n; i++) { S.set([R(), R(), R(), R()], i * 4); C[i] = i % cars; } geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(S, 4)); geo.setAttribute('aCar', new THREE.InstancedBufferAttribute(C, 1)); geo.instanceCount = n;
  const U = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uShow: LIGHT.uShow, uShowM: LIGHT.uShowM, uShowK: LIGHT.uShowK, uAt: { value: V() }, uGo: { value: V() }, uSize: { value: V() }, uTime: { value: 0 }, uSkyUp: LIGHT.uSkyUp, uSkySide: LIGHT.uSkySide, uPuff: { value: mist() } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT(cars), fragmentShader: FRAG, uniforms: U, transparent: true, depthWrite: false, fog: true }), mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.name = 'spray'; mesh.visible = false; let any = 0;
  return { mesh,
    // k = พื้นเปียกแค่ไหน   thick = ทึบแค่ไหน (รถของผู้เล่นใส่น้อยลงได้ จะได้ไม่บังรถตัวเอง)
    set(i, s, pf, k, thick = 1) { const d = pf.S.d, a = s.yaw + s.slide, w = k * ramp(7, 42, s.speed); U.uAt.value[i].set(s.x, s.y, s.z, s.yaw); U.uGo.value[i].set(sin(a) * s.speed, 0, cos(a) * s.speed, w); U.uSize.value[i].set(d.W / 2 - .16, s.wheels[2].a.position, dense * thick, 0); any = max(any, w); },
    step(dt) { U.uTime.value = (U.uTime.value + dt) % 600; mesh.visible = any > .02; any = 0; },
    clear() { for (const g of U.uGo.value) g.w = 0; mesh.visible = false; }, dispose() { geo.dispose(); mat.dispose(); U.uPuff.value.dispose(); } }; }
