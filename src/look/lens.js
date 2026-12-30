// เลนส์และอากาศสำหรับโหมดลายเส้น (ink.js): ลำแสงในหมอก หน้าชัดหลังเบลอ ภาพเบลอตามการเคลื่อนไหว
// ทุกอย่างคำนวณจากฉากจริง: ลำแสงใช้ไฟ เงา และลายที่ฉายของไฟดวงนั้น ภาพเบลอใช้ระยะที่จุดนั้นขยับจากเฟรมก่อน (รวมแขนขาตัวละคร)
import * as THREE from 'three';
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export const NOISE = /* glsl */`
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float hash3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y), mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z); }`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad);
export const pass = (renderer, material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(flat, eye); };
export const full = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms, defines, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
const u = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }])), fill = (n, f) => Array.from({ length: n }, f);

// ---------- ลำแสง ----------
// ไฟที่แรงสุด 6 ดวง สุ่มจุดตามแนวสายตาถี่ตรงที่ใกล้ไฟ (equiangular)   สปอตไลต์ 3 ดวงแรกมีเงาคนและของตัดลำแสง และย้อมสีตามลายที่ฉาย (light.map)
const NL = 6, NS = 3, BEAM = /* glsl */`
#include <packing>
varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 invProj, camWorld; uniform float dens, top, time; uniform int count;
uniform vec4 P[${NL}], K[${NL}]; uniform vec3 D[${NL}], C[${NL}]; uniform mat4 M[${NS}]; uniform vec2 has[${NS}]; ${fill(NS, (_, i) => `uniform sampler2D sh${i}, mp${i};`).join(' ')}
${NOISE}
vec3 seen(int l, vec3 p){ vec4 q; vec3 c = vec3(1.); ${fill(NS, (_, i) => `if (l == ${i}) { q = M[${i}] * vec4(p, 1.); q.xyz /= q.w; if (has[${i}].y > .5) c = texture2D(mp${i}, q.xy).rgb; if (has[${i}].x > .5) c *= step(q.z - .002, unpackRGBAToDepth(texture2D(sh${i}, q.xy))); }`).join(' else ')} return c; }
void main(){ vec4 v = invProj * vec4(vUv * 2. - 1., texture2D(tDepth, vUv).x * 2. - 1., 1.); vec3 e = v.xyz / v.w, ro = camWorld[3].xyz, rd = normalize(mat3(camWorld) * e), sum = vec3(0.); float far = min(length(e), 60.);
  vec2 g = mod(gl_FragCoord.xy, 4.); float jit = (mod(g.x * 5. + g.y * 7. + g.x * g.y * 3., 16.) + .5) / 16.;
  for (int l = 0; l < ${NL}; l++) { if (l >= count) break; float a = 0., b = far; vec3 co = ro - P[l].xyz;
    // ตัดเหลือเฉพาะช่วงที่สายตาอยู่ในกรวยแสง
    if (P[l].w > .5) { float m = K[l].x * K[l].x, dv = dot(rd, D[l]), cv = dot(co, D[l]), qa = dv * dv - m, qb = 2. * (dv * cv - dot(rd, co) * m), qc = cv * cv - dot(co, co) * m, dt = qb * qb - 4. * qa * qc;
      if (dt <= 0.) { if (qa < 0.) continue; if (dv > 0.) a = max(a, -cv / dv); else b = min(b, -cv / dv); }
      else { float s = sqrt(dt), t1 = (-qb - s) / (2. * qa), t2 = (-qb + s) / (2. * qa), lo = min(t1, t2), hi = max(t1, t2); if (qa < 0.) { if (cv + dv * (lo + hi) * .5 < 0.) continue; a = max(a, lo); b = min(b, hi); } else if (dv > 0.) a = max(a, hi); else b = min(b, lo); }
      if (b <= a) continue; }
    float dl = -dot(co, rd), r = max(length(co + rd * dl), .06), ta = atan(a - dl, r), tb = atan(b - dl, r); vec3 s = vec3(0.);
    for (int i = 0; i < STEPS; i++) { float t = r * tan(mix(ta, tb, (float(i) + jit) / float(STEPS))), d2 = r * r + t * t, d = sqrt(d2); vec3 p = ro + rd * (dl + t);
      float at = pow(max(d, .1), -K[l].w); if (K[l].z > 0.) { float q = d / K[l].z; q *= q; at *= pow(clamp(1. - q * q, 0., 1.), 2.); }
      if (P[l].w > .5) at *= smoothstep(K[l].x, K[l].y, dot(normalize(p - P[l].xyz), D[l]));
      float n = noise3(p * 1.3 + vec3(time * .12, -time * .05, time * .07)); at *= (.35 + 1.3 * n * n) * (top > 0. ? exp(-max(p.y, 0.) / top) : 1.); s += seen(l, p) * at * d2 / r; }
    sum += C[l] * s * (tb - ta) / float(STEPS); }
  gl_FragColor = vec4(sum * dens * .0796, 1.); }`;
export function createBeams() { const U = u({ tDepth: null, invProj: null, camWorld: null, dens: 0, top: 0, time: 0, count: 0, P: fill(NL, () => new THREE.Vector4()), K: fill(NL, () => new THREE.Vector4()), D: fill(NL, () => new THREE.Vector3()), C: fill(NL, () => new THREE.Vector3()), M: fill(NS, () => new THREE.Matrix4()), has: fill(NS, () => new THREE.Vector2()), ...Object.fromEntries(fill(NS, (_, i) => [['sh' + i, null], ['mp' + i, null]]).flat()) }), mat = full(U, BEAM, { STEPS: 12 }), a = new THREE.Vector3(), power = l => l.intensity * Math.max(l.color.r, l.color.g, l.color.b); let T = null;
  return { dispose() { T?.dispose(); mat.dispose(); }, /* lights = ไฟที่จะให้เห็นลำ (ไม่ต้องอยู่ในฉากก็ได้) ไม่ใส่ = หาเองจากฉาก */ render(renderer, scene, camera, depth, w, h, { density, top, time, lights = null }) { const L = lights ? [...lights] : [], see = n => { if (!n.visible) return; if ((n.isSpotLight || n.isPointLight) && power(n) > .01 && n.userData.beam !== false) L.push(n); n.children.forEach(see); }; if (!lights) see(scene); L.sort((p, q) => (q.isSpotLight || 0) - (p.isSpotLight || 0) || power(q) - power(p)); const N = L.slice(0, NL); if (!N.length) return null;
    w = Math.ceil(w / 2); h = Math.ceil(h / 2); if (T?.width !== w || T.height !== h) { T?.dispose(); T = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); }
    N.forEach((l, i) => { const k = l.userData.beam ?? 1; U.P.value[i].set(0, 0, 0, l.isSpotLight ? 1 : 0); a.setFromMatrixPosition(l.matrixWorld); U.P.value[i].x = a.x; U.P.value[i].y = a.y; U.P.value[i].z = a.z; U.C.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * k); U.K.value[i].set(l.isSpotLight ? Math.cos(l.angle) : -1, l.isSpotLight ? Math.cos(l.angle * (1 - l.penumbra)) : -1, l.distance, l.decay);
      if (l.isSpotLight) { U.D.value[i].setFromMatrixPosition(l.target.matrixWorld).sub(a).normalize(); if (i < NS) { const s = l.castShadow && l.shadow.map?.texture; U['sh' + i].value = s || null; U['mp' + i].value = l.map || null; U.has.value[i].set(s ? 1 : 0, l.map ? 1 : 0); U.M.value[i].copy(l.shadow.matrix); } } else if (i < NS) U.has.value[i].set(0, 0); });
    U.count.value = N.length; U.tDepth.value = depth; U.invProj.value = camera.projectionMatrixInverse; U.camWorld.value = camera.matrixWorld; U.dens.value = density; U.top.value = top; U.time.value = time; pass(renderer, mat, T); return T.texture; } }; }

// ---------- ความเร็วของแต่ละจุดบนจอ ----------
const VEL_V = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
uniform mat4 pM, pVP; uniform highp sampler2D pBone; varying vec4 vA, vB;
#ifdef USE_SKINNING
mat4 was(float i){ int size = textureSize(pBone, 0).x, j = int(i) * 4, x = j % size, y = j / size; return mat4(texelFetch(pBone, ivec2(x, y), 0), texelFetch(pBone, ivec2(x + 1, y), 0), texelFetch(pBone, ivec2(x + 2, y), 0), texelFetch(pBone, ivec2(x + 3, y), 0)); }
#endif
void main(){ vec4 p = vec4(position, 1.), a, b;
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
#ifdef USE_SKINNING
  p = bindMatrix * p; mat4 W = modelMatrix * bindMatrixInverse; a = W * (getBoneMatrix(skinIndex.x) * p * skinWeight.x + getBoneMatrix(skinIndex.y) * p * skinWeight.y + getBoneMatrix(skinIndex.z) * p * skinWeight.z + getBoneMatrix(skinIndex.w) * p * skinWeight.w);
  b = W * (was(skinIndex.x) * p * skinWeight.x + was(skinIndex.y) * p * skinWeight.y + was(skinIndex.z) * p * skinWeight.z + was(skinIndex.w) * p * skinWeight.w);
#else
  a = modelMatrix * p; b = pM * p;
#endif
  gl_Position = projectionMatrix * viewMatrix * a; vA = gl_Position; vB = pVP * b; }`;
const VEL_F = 'varying vec4 vA, vB; void main(){ gl_FragColor = vec4((vA.xy / vA.w - vB.xy / max(vB.w, .01)) * .5, vA.w, 1.); }';
// ฉากหลังไม่มีผิวให้วัด ใช้การหมุนของกล้องแทน   vel() คืนการขยับเป็นพิกเซลและระยะลึก
const VEL = /* glsl */`
uniform sampler2D tVel; uniform mat4 back; uniform vec2 px; uniform float shutter, most;
vec3 vel(vec2 q){ vec4 v = texture2D(tVel, q); if (v.z <= 0.) { vec4 b = back * vec4(q * 2. - 1., 1., 1.); v = vec4(q - (b.xy / b.w * .5 + .5), 1e4, 1.); } vec2 m = v.xy / px * shutter; float l = length(m); return vec3(m * min(1., most / max(l, 1e-3)), v.z); }`;
const TILE = `varying vec2 vUv; ${VEL} void main(){ vec2 best = vec2(0.); float bl = 0.; for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) { vec2 v = vel(vUv + (vec2(x, y) - 3.5) / 8. * most * px).xy; float l = dot(v, v); if (l > bl) { bl = l; best = v; } } gl_FragColor = vec4(best, 0., 1.); }`;
const NEAR = 'varying vec2 vUv; uniform sampler2D tTile; uniform vec2 cell; void main(){ vec2 best = vec2(0.); float bl = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 v = texture2D(tTile, vUv + vec2(x, y) * cell).xy; float l = dot(v, v); if (l > bl) { bl = l; best = v; } } gl_FragColor = vec4(best, 0., 1.); }';
// อ่านภาพด้วย textureLod เพราะแต่ละช่อง 32 พิกเซลหยุดไม่พร้อมกัน ถ้าให้การ์ดจอเลือกระดับย่อเอง ขอบช่องจะเป็นเส้นบางๆ (เห็นบน Mac)
// เบลอตามทิศของสิ่งที่เร็วที่สุดแถวนั้น ของที่ขยับจึงลากเลยขอบตัวเองไปทับฉากหลัง (McGuire 2012)
const SMEAR = /* glsl */`
varying vec2 vUv; uniform sampler2D tIn, tNear; ${VEL} ${NOISE}
float soft(float a, float b){ return clamp(1. - (a - b) / (.02 * min(a, b) + .02), 0., 1.); } float cone(float d, float v){ return clamp(1. - d / max(v, .5), 0., 1.); } float cyl(float d, float v){ return 1. - smoothstep(.95 * v, 1.05 * v + .01, d); }
void main(){ vec4 c = texture2D(tIn, vUv); vec2 n = texture2D(tNear, vUv).xy * .5; if (dot(n, n) < .3) { gl_FragColor = c; return; } vec3 v = vel(vUv); float lv = length(v.xy) * .5, w = 1. / max(lv, .6), j = hash(gl_FragCoord.xy) - .5; vec3 s = c.rgb * w;
  for (int i = 0; i < TAPS; i++) { float k = ((float(i) + .5 + j * .9) / float(TAPS)) * 2. - 1.; vec2 o = n * k, q = vUv + o * px; vec3 y = vel(q); float d = length(o), ly = length(y.xy) * .5, a = soft(y.z, v.z) * cone(d, ly) + soft(v.z, y.z) * cone(d, lv) + cyl(d, ly) * cyl(d, lv) * 2.; w += a; s += min(textureLod(tIn, q, 0.).rgb, vec3(1.2)) * a; }
  gl_FragColor = vec4(s / w, c.a); }`;
// ---------- หน้าชัดหลังเบลอ ----------
// จุดเดียวที่สว่างผิดปกติ (แสงสะท้อนบนขอบแหลม) ถูกตัดไว้ที่ 1.2 ไม่งั้นบานเป็นวงเทาทับหน้าคน
// ช่องอัลฟาของภาพ = รัศมีเบลอเป็นพิกเซล ลบ = อยู่หน้าจุดโฟกัส   จุดสว่างกลายเป็นวงกลมใหญ่ขึ้นเหมือนเลนส์จริง
const DOF = /* glsl */`
varying vec2 vUv; uniform sampler2D tIn; uniform vec2 px; uniform float rad;
void main(){ vec4 c = texture2D(tIn, vUv); float a0 = c.a, wide = 0.; for (int i = 0; i < 8; i++) { float t = float(i) * .785; float a = texture2D(tIn, vUv + vec2(cos(t), sin(t)) * rad * .6 * px).a; wide = max(wide, -a); } float R = min(rad, max(abs(a0), wide)); if (R < .7) { gl_FragColor = c; return; }
  vec3 s = min(c.rgb, vec3(1.2)); float w = 1., lod = max(0., log2(R * 1.7 / sqrt(float(TAPS)))); for (int i = 1; i < TAPS; i++) { float r = sqrt(float(i) / float(TAPS)) * R, t = float(i) * 2.39996; vec2 q = vUv + vec2(cos(t), sin(t)) * r * px; float a = textureLod(tIn, q, 0.).a, k = a < a0 ? abs(a) : min(abs(a), abs(a0)); vec3 y = min(textureLod(tIn, q, lod).rgb, vec3(1.2)); float l = dot(y, vec3(.3, .55, .15)), m = smoothstep(r - 1.5, r + 1.5, k) * (1. + 5. * l * l * l * l); s += y * m; w += m; }
  gl_FragColor = vec4(s / w, a0); }`;
export function createLens() { const Ud = u({ tIn: null, px: new THREE.Vector2(), rad: 0 }), shared = { tVel: { value: null }, back: { value: new THREE.Matrix4() }, px: Ud.px, shutter: { value: 0 }, most: { value: 32 } }, Un = u({ tTile: null, cell: new THREE.Vector2() }), Us = { ...shared, ...u({ tIn: null, tNear: null }) };
  const dofM = full(Ud, DOF, { TAPS: 48 }), tileM = full(shared, TILE), nearM = full(Un, NEAR), smearM = full(Us, SMEAR, { TAPS: 18 }), pVP = { value: new THREE.Matrix4() }, now = new THREE.Matrix4(), old = new THREE.Color(); let T = [], V = null, A = null, B = null, seen = false, mats = new WeakMap(), bones = new WeakMap(); const E = new THREE.Matrix4();
  const velOf = n => { let m = mats.get(n); if (!m) { m = new THREE.ShaderMaterial({ uniforms: { pM: { value: n.matrixWorld.clone() }, pVP, pBone: { value: null } }, vertexShader: VEL_V, fragmentShader: VEL_F, side: THREE.DoubleSide }); m.fresh = true; mats.set(n, m); } return m; };
  const size = (w, h) => { if (T[0]?.width === w && T[0].height === h) return; T.forEach(t => t.dispose()); [V, A, B].forEach(t => t?.dispose()); T = fill(2, () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })); V = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); Ud.px.value.set(1 / w, 1 / h); const k = Math.round(32 * h / 1080), tw = Math.ceil(w / k), th = Math.ceil(h / k); shared.most.value = k; [A, B] = fill(2, () => new THREE.WebGLRenderTarget(tw, th, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })); Un.cell.value.set(1 / tw, 1 / th); };
  return { size, target: () => T[0], cut() { seen = false; }, dispose() { T.forEach(t => t.dispose()); [V, A, B, dofM, tileM, nearM, smearM].forEach(t => t?.dispose()); },
    // เรียกก่อนรวมภาพ: เก็บความเร็วจากเฟรมก่อน แล้วจำตำแหน่งเฟรมนี้ไว้   ฉากที่ตัดใหม่เรียก cut() ก่อน
    track(renderer, scene, camera) { now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (!seen) pVP.value.copy(now); shared.back.value.copy(E.copy(now).invert()).premultiply(pVP.value); const swap = [], skel = new Set(); scene.traverse(n => { if (!n.isMesh || !n.visible) return; const v = velOf(n); if (!seen || v.fresh) v.uniforms.pM.value.copy(n.matrixWorld); v.fresh = false;
        if (n.isSkinnedMesh) { const s = n.skeleton; if (!s.boneTexture) s.computeBoneTexture(); let t = bones.get(s); if (!t) { t = new THREE.DataTexture(s.boneMatrices.slice(), s.boneTexture.image.width, s.boneTexture.image.height, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; bones.set(s, t); } else if (!seen && !skel.has(s)) { t.image.data.set(s.boneMatrices); t.needsUpdate = true; } skel.add(s); v.uniforms.pBone.value = t; }
        swap.push([n, n.material]); n.material = v; });
      renderer.getClearColor(old); const a = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(V); renderer.clear(); renderer.render(scene, camera); renderer.setClearColor(old, a); for (const [n, m] of swap) { n.material = m; mats.get(n).uniforms.pM.value.copy(n.matrixWorld); } for (const s of skel) { const t = bones.get(s); t.image.data.set(s.boneMatrices); t.needsUpdate = true; } pVP.value.copy(now); seen = true; },
    // คืนภาพที่เบลอแล้ว   radius = รัศมีเบลอมากสุดเป็นพิกเซล  shutter = สัดส่วนของเฟรมที่หน้ากล้องเปิด
    blur(renderer, { radius = 0, shutter = 0 }) { let i = 0; if (radius > .5) { Ud.tIn.value = T[0].texture; Ud.rad.value = radius; pass(renderer, dofM, T[1]); i = 1; }
      if (shutter > 0) { shared.tVel.value = V.texture; shared.shutter.value = shutter; pass(renderer, tileM, A); Un.tTile.value = A.texture; pass(renderer, nearM, B); Us.tIn.value = T[i].texture; Us.tNear.value = B.texture; pass(renderer, smearM, T[1 - i]); i = 1 - i; } return T[i].texture; } }; }
