// ไฟ ควัน และไอน้ำ: วาดด้วยสูตรทั้งหมด ไม่ใช้ไฟล์ภาพ เวลาเดียวกันได้ภาพเดียวกันเสมอ จึงใช้เรนเดอร์คลิปทีละเฟรมได้
// const f = createFire({ r: .2, h: .7 }); scene.add(f); ทุกเฟรม f.userData.step(t)   t เป็นวินาที   f.userData.power(0–1) หรี่หรือดับไฟ
// แสงที่ไฟส่องออกไปต้องวาง PointLight เอง แล้วคูณความสว่างด้วย flicker(t) ให้ไหวตามเปลว
// createPlume({ r, rise, color }) = ควันหรือไอน้ำที่ลอยขึ้นจากปล่อง
import * as THREE from 'three';
const { sin, cos, sqrt, PI } = Math, TAU = PI * 2, rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export const flicker = t => 1 + .1 * sin(t * 9.1) + .07 * sin(t * 15.7 + 1) + .04 * sin(t * 27);

const NOISE = /* glsl */`float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ return ns(p) * .55 + ns(p * 2.1 + 7.3) * .29 + ns(p * 4.3 + 3.1) * .16; }`;
const HEAD = /* glsl */`attribute vec4 aSeed; uniform float uTime, uPow; uniform vec4 uSize; uniform vec3 uWind; varying vec2 vP; varying vec3 vK;
#include <fog_pars_vertex>
`, TAIL = /* glsl */`gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const FOG = /* glsl */`
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogF = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
    float fogF = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
#else
  float fogF = 0.;
#endif
`;
// เปลว: แผ่นตั้งหันหากล้อง ขอบเลื่อนตามลายสุ่มที่ไหลขึ้น โคนเหลืองขาว ปลายแดง
const FLAME = [HEAD + /* glsl */`void main(){ vP = position.xy; vK = aSeed.xyw; vec3 p = vec3(aSeed.x, 0., aSeed.y) * uSize.x; float s = aSeed.z * uPow;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.); vec3 up = normalize((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz), side = normalize(cross(up, normalize(mvPosition.xyz))), k = vec3(length(modelMatrix[1].xyz));
  mvPosition.xyz += k * (-side * position.x * uSize.y * (.4 + .6 * s) + up * (position.y * .5 + .5) * uSize.z * s) + (viewMatrix * vec4(uWind * pow(position.y * .5 + .5, 1.6) * uSize.z * s, 0.)).xyz; ` + TAIL,
/* glsl */`uniform float uTime, uPow; varying vec2 vP; varying vec3 vK; ${NOISE}
#include <fog_pars_fragment>
void main(){ float y = vP.y * .5 + .5, s = vK.z * 37., t = uTime * (1.5 + fract(vK.z * 7.) * .5);
  float bend = (fbm(vec2(s, y * 1.3 - t * .9)) - .5) * 1.3 * y, x = vP.x + bend, n = fbm(vec2(x * 1.7 + s, y * 1.9 - t * 1.5)), m = fbm(vec2(x * 3.6 + s * 2., y * 3. - t * 2.3));
  float w = .78 * pow(y + .03, .3) * pow(max(0., 1. - y), .85), d = 1. - abs(x) / max(.001, w), body = smoothstep(.02, .62, d + (n - .5) * 1.5 * (.25 + y) + (m - .5) * .5 * y) * smoothstep(0., .07, y) * smoothstep(1., .86, y) * smoothstep(1., .8, abs(vP.x));
  float heat = clamp(body * (1.25 - y * 1.05) + (n - .5) * .35, 0., 1.);
  vec3 c = mix(vec3(.42, .035, .004), vec3(1.5, .3, .025), smoothstep(.08, .42, heat)); c = mix(c, vec3(1.7, .72, .1), smoothstep(.42, .8, heat)); c = mix(c, vec3(1.9, 1.35, .55), smoothstep(.82, 1.05, heat));
  ${FOG} float a = body * min(1., uPow * 3.); gl_FragColor = vec4(c * a * .62 * (1. - fogF), a * .62 * (1. - fogF));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`];
// ลูกไฟ: จุดเล็กลอยขึ้นแล้วดับ
const SPARK = [HEAD + /* glsl */`void main(){ vP = position.xy; float u = fract(aSeed.x + uTime * .3 * aSeed.z), a = aSeed.y; vK = vec3(u, 0., 0.);
  vec3 p = vec3(cos(a) * uSize.x * .7 + sin(uTime * 2.1 + a) * .22 * u, u * uSize.w, sin(a) * uSize.x * .7 + cos(uTime * 1.7 + a) * .22 * u) + uWind * u * uSize.w * .6; vec4 mvPosition = modelViewMatrix * vec4(p, 1.);
  mvPosition.xy += position.xy * uSize.y * (1.2 * (1. - u) + .15) * min(1., uPow * 2.); ` + TAIL,
/* glsl */`varying vec2 vP; varying vec3 vK;
#include <fog_pars_fragment>
void main(){ float r = length(vP), a = smoothstep(1., .35, r) * smoothstep(0., .05, vK.x) * (1. - vK.x); ${FOG} gl_FragColor = vec4(mix(vec3(1.8, .75, .16), vec3(1., .16, .02), vK.x) * a * (1. - fogF), a * .8 * (1. - fogF));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`];
// ก้อนควัน: พองขึ้นและจางไปตามทางลอย
const PUFF = [HEAD + /* glsl */`void main(){ float u = fract(aSeed.x + uTime / uSize.w), a = aSeed.y, q = aSeed.w * 40. + u * (aSeed.z - .5) * 3.; mat2 R = mat2(cos(q), sin(q), -sin(q), cos(q)); vP = R * position.xy; vK = vec3(u, aSeed.w, 0.);
  float e = 1. - pow(1. - u, 1.7); vec3 p = vec3(cos(a), 0., sin(a)) * uSize.x * (.35 + 1.2 * u) * aSeed.z + vec3(0., e * uSize.y, 0.) + uWind * u * u * uSize.y; vec4 mvPosition = modelViewMatrix * vec4(p, 1.); mvPosition.xy += position.xy * mix(uSize.x * 1.1, uSize.z, e) * (.7 + .6 * aSeed.z) * length(modelMatrix[1].xyz); ` + TAIL,
/* glsl */`uniform vec3 uColor; uniform float uAlpha, uPow; varying vec2 vP; varying vec3 vK; ${NOISE}
#include <fog_pars_fragment>
void main(){ float s = vK.y * 91., r = length(vP) + (fbm(vP * 1.6 + s) - .5) * .7, f = fbm(vP * 2.4 + s + 5.), a = smoothstep(.95, .2, r) * (.35 + .9 * f) * smoothstep(0., .1, vK.x) * pow(1. - vK.x, 1.4) * uAlpha * uPow * smoothstep(1., .85, length(vP)); ${FOG}
  vec3 c = uColor * (.72 + .5 * f) * (1. + .18 * vP.y);
  #ifdef USE_FOG
    c = mix(c, fogColor, fogF);
  #endif
  a = clamp(a, 0., 1.); gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`];
function cards([vert, frag], seeds, size, box, extra = {}, glow = true) { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seeds.flat()), 4)); g.instanceCount = seeds.length; g.boundingBox = box; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, size[3] / 2, 0), 50);
  const uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: { value: 0 }, uPow: { value: 1 }, uSize: { value: new THREE.Vector4(...size) }, uWind: { value: new THREE.Vector3() }, ...extra };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: true, ...(glow ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}) })); m.frustumCulled = false; m.userData.fx = true; if (glow) m.userData.hot = true; m.renderOrder = glow ? 4 : 3; return m; }
const bundle = (name, L) => { const g = new THREE.Group(), all = f => { for (const m of L) f(m.material.uniforms, m); }; g.name = name; g.userData.fx = true; g.add(...L); Object.assign(g.userData, { step(t) { all(u => { u.uTime.value = t; }); }, power(v) { all((u, m) => { u.uPow.value = v; m.visible = v > .01; }); }, wind(x, z = 0) { all(u => u.uWind.value.set(x, 0, z)); }, dispose() { all((u, m) => { m.geometry.dispose(); m.material.dispose(); }); } }); return g; };
// r = รัศมีโคนไฟ  h = สูงของเปลว  sparks = จำนวนลูกไฟ  smoke = ความเข้มควัน (0 = ไม่มี)
export function createFire({ r = .2, h = .7, tongues = 7, sparks = 12, smoke = .35, seed = 1 } = {}) { const R = rng(seed * 977 + 5), F = Array.from({ length: tongues }, (_, i) => { const a = i / tongues * TAU + R(), q = i ? sqrt(R()) * .8 : 0; return [cos(a) * q, sin(a) * q, i ? .5 + R() * .38 : 1, R()]; });
  const L = [cards(FLAME, F, [r, r * 1.15, h, h], new THREE.Box3(new THREE.Vector3(-r, 0, -r), new THREE.Vector3(r, h * .8, r)))]; if (sparks) L.push(cards(SPARK, Array.from({ length: sparks }, () => [R(), R() * TAU, .5 + R(), R()]), [r, .004 + r * .009, 0, h * 2.6], new THREE.Box3()));
  if (smoke) { const p = createPlume({ r: r * .8, rise: h * 4.2, width: r * 3.2, life: 3.4, n: 12, color: 0x3a3632, alpha: smoke, seed }).children[0]; p.position.y = h * .7; L.unshift(p); } return bundle('fire', L); }
// r = รัศมีปากปล่อง  rise = ลอยสูง  width = ก้อนโตสุด  life = วินาทีที่ลอยอยู่   ลม: userData.wind(x, z)
export function createPlume({ r = .2, rise = 5, width = 1.4, life = 4, n = 22, color = 0xe8e6e0, alpha = .6, seed = 1 } = {}) { const R = rng(seed * 613 + 9); return bundle('plume', [cards(PUFF, Array.from({ length: n }, (_, i) => [(i + R() * .7) / n, R() * TAU, R(), R()]), [r, rise, width, life], new THREE.Box3(), { uColor: { value: new THREE.Color(color) }, uAlpha: { value: alpha } }, false)]); }
