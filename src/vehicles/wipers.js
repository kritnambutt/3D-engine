// ที่ปัดน้ำฝนและหยดน้ำบนกระจกหน้า ใช้ได้กับรถทุกรุ่น วางตามผิวกระจกจริงของรุ่นนั้น
// const W = createWipers(chassis(m)); rig.body.add(W.root); W.step(dt, ฝน 0..1)   ฝนหยุดแล้วปัดจนจบรอบก่อนจึงกลับไปนอนที่โคนกระจก   ก้านชุดที่ปั้นติดตัวถังไว้ต้องไม่ปั้นซ้ำ: carMesh/buildRig ใส่ { wipers: false }
// const G = createDrops(W); rig.body.add(G.root)   หยดน้ำที่มองจากในรถ: เกาะเพิ่มทีละเม็ด หายไปตรงที่ใบปัดเพิ่งผ่าน แต่ละเม็ดหักแสงให้เห็นฉากกลับหัว (ใช้ภาพย่อของเฟรมก่อนจาก film.small)
import * as THREE from 'three';
import { LIGHT, real } from '../look/surface.js';
import { surfaceOf } from './dress.js';
const { min, max, abs, sin, cos, acos, PI, hypot, floor } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => max(a, min(b, v)), unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// ผิวกระจกหน้าเป็นตาราง: at(x, v) → { p, n }   x = ซ้ายเป็นบวก   v = ระยะไต่ขึ้นตามกระจกจากโคน (เมตร)   len = ความยาวกระจก   w(v) = ครึ่งความกว้าง
export function windscreen(C, nx = 9, ny = 7) { const { S, Z } = C, { d } = S, U = surfaceOf(S, Z), y0 = d.yC + .012, y1 = S.yH - .02, Y = Array.from({ length: ny }, (_, j) => mix(y0, y1, j / (ny - 1))), Wd = Y.map(y => S.glassW(S.ws(y), y) - .045), G = Y.map((y, j) => { const R = Array.from({ length: nx }, (_, i) => { const x = Wd[j] * i / (nx - 1), q = U.glass(x, y); return [x, y, q.p[2]]; }); for (let i = 2; i < nx; i++) { const e = 2 * R[i - 1][2] - R[i - 2][2]; if (abs(R[i][2] - e) > .07) R[i][2] = e - .012; } return R; }), V = [0]; for (let j = 1; j < ny; j++) V.push(V[j - 1] + hypot(Y[j] - Y[j - 1], G[j][0][2] - G[j - 1][0][2])); const len = V.at(-1);
  const row = v => { let j = 0; while (j < ny - 2 && V[j + 1] < v) j++; return [j, (v - V[j]) / (V[j + 1] - V[j])]; }, w = v => { const [j, t] = row(v); return mix(Wd[j], Wd[j + 1], t); };
  const pt = (x, v) => { const s = x < 0 ? -1 : 1, [j, t] = row(v), W = max(.1, mix(Wd[j], Wd[j + 1], t)), a = abs(x) / W * (nx - 1), i = min(nx - 2, floor(a)), u = a - i, A = G[j], B = G[j + 1], q = k => mix(mix(A[i][k], A[i + 1][k], u), mix(B[i][k], B[i + 1][k], u), t); return [s * q(0), q(1), q(2)]; };
  const at = (x, v) => { const p = pt(x, v), a = pt(x + .04, v), b = pt(x - .04, v), c = pt(x, v + .05), e = pt(x, v - .05), n = unit(cross(a.map((q, i) => q - b[i]), c.map((q, i) => q - e[i]))); return { p, n: n[2] < 0 ? n.map(q => -q) : n }; }; return { at, len, w, driver: Math.sign(C.eye[0]) || -1 }; }
// +X คือซ้ายรถ วางแกนใบหลักชิดเสาข้างคนขับแล้วกลับมุมทั้งคู่เมื่อสลับฝั่ง
// [แกน x, แกน v, รัศมีใน, รัศมีนอก, มุมนอน, มุมสุด] หน่วยเมตรและเรเดียน
export function blades(G) {
  const side = G.driver ?? -1, w = G.w(0), L = G.len;
  const angle = a => side > 0 ? PI - a : a;
  const reach = L + .018, pivot = w - .006;
  // ยางต้องเกือบขนานเสา A ตอนสุดระยะ แม้กระจกที่แคบลงด้านบน
  const slope = (pivot - G.w(reach - .028) + .006) / reach;
  const end = PI / 2 - Math.atan(slope);
  // กระจกเตี้ยใช้ใบรองช่วยปัดกลางกระจก ใบรองพักต่ำกว่าใบหลัก
  const inner = clamp(w - reach * .82, -.14 * w, .38 * w);
  return [
    [side * pivot, -.028, .048, hypot(reach, .9 * w), angle(.048), angle(end)],
    [side * inner, -.032, .065, min(L + .014, w * .96 + inner), angle(.033), angle(1.74)],
  ];
}
// ก้านยืดช่วงทแยงและหดก่อนถึงกรอบกระจก ปรับคู่กับ wiper.gdshader
export function bladeReach(G, blade, a) {
  return min(blade[3], (G.len - .01 - blade[1]) / sin(a), 1.6 * G.w(0) / abs(cos(a)));
}
let rubber = null; const skin = () => rubber ||= real(new THREE.MeshStandardMaterial({ name: 'wiper', color: 0x0b0b0c, roughness: .55, side: THREE.DoubleSide }), null, { key: 'wiper' });
const N = 9, SEC = [[-.0035, .001], [.0035, .001], [.0095, .012], [.0055, .021], [-.0055, .021], [-.0095, .012]], AR = 5, ARM = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // หน้าตัดใบยางและก้าน
export function createWipers(C, { phase = 0 } = {}) { const G = windscreen(C), B = blades(G), nb = N * SEC.length, na = AR * ARM.length, n = nb + na, P = new Float32Array(B.length * n * 3), g = new THREE.BufferGeometry(), T = []; const pos = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), nor = new THREE.BufferAttribute(new Float32Array(P.length), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('normal', nor);
  B.forEach((_, b) => { const o = b * n, tube = (o, rows, k) => { for (let i = 0; i < rows - 1; i++) for (let j = 0; j < k; j++) { const a = o + i * k + j, c = o + i * k + (j + 1) % k; T.push(a, a + k, c, c, a + k, c + k); } for (let j = 1; j < k - 1; j++) T.push(o, o + j, o + j + 1, o + (rows - 1) * k, o + (rows - 1) * k + j + 1, o + (rows - 1) * k + j); }; tube(o, N, SEC.length); tube(o + nb, AR, ARM.length); }); g.setIndex(T); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, skin()), root = new THREE.Group(); root.name = 'Wipers'; mesh.name = 'WiperBlades'; mesh.castShadow = false; mesh.frustumCulled = false; root.add(mesh);
  let ph = 0, turns = 0, rate = 1, live = false, last = -1, film = 0, want = false; const f = () => .5 - .5 * cos(ph * PI * 2);
  function lay() { const k = f(); if (abs(k - last) < 1e-4) return; const flip = ph < .5 ? 1 : -1; last = k; B.forEach(([px, pv, r0, , a0, a1], b) => { const a = mix(a0, a1, k), outer = bladeReach(G, B[b], a), ca = cos(a), sa = sin(a), o = b * n * 3, tilt = live ? flip * .5 : 0; let e = o; const mid = []; for (let i = 0; i < N; i++) { const r = mix(r0, outer, i / (N - 1)), q = G.at(px + ca * r, pv + sa * r), c = G.at(px + ca * r - sa * .02, pv + sa * r + ca * .02), s = unit(c.p.map((v, j) => v - q.p[j])), thin = i === 0 || i === N - 1 ? .5 : 1; if (i === 4) mid.push(q, s); for (const [u, h] of SEC) { const uu = u * thin - tilt * h * .35; for (let j = 0; j < 3; j++) P[e++] = q.p[j] + s[j] * uu + q.n[j] * h; } }
      // ก้านเหล็กจากแกนที่โคนกระจกโค้งขึ้นไปจับกลางใบ
      const base = G.at(px, max(0, pv)), top = mid[0], A = [base.p[0], base.p[1] - .025, base.p[2] + .030], E = top.p.map((v, j) => v + top.n[j] * .024); for (let i = 0; i < AR; i++) { const t = i / (AR - 1), h = .030 * sin(PI * min(1, t * 1.05)), c = A.map((v, j) => mix(v, E[j], t) + top.n[j] * h), w = mix(.0115, .0065, t); for (const [u, v] of ARM) for (let j = 0; j < 3; j++) P[e++] = c[j] + mid[1][j] * u * w + top.n[j] * v * .0042; } }); pos.needsUpdate = true; g.computeVertexNormals(); }
  lay(); return { root, glass: G, blades: B, get phase() { return ph; }, get turns() { return turns; }, get rate() { return rate; }, get live() { return live; }, get film() { return film; },
    // ปัดเองเมื่อกระจกเปื้อน: ส่งผลที่ได้ให้ step เป็นค่า rain   hit = หิมะหรือโคลนที่กำลังโดนกระจก 0..1   film = เปื้อนสะสมในส่วนที่ใบปัดถึง ใบปัดกวาดแล้วลดลง
    sense(dt, rain = 0, hit = 0) { film = min(1, film + dt * hit * .9); if (live) film *= Math.exp(-dt * rate * 2); if (film > .08) want = true; else if (film < .02 && hit < .05) want = false; return want ? max(rain, .3 + .7 * max(hit, film)) : rain; },
    step(dt, rain = 0, show = true) { if (rain > .03) { live = true; rate = mix(.62, 1.05, min(1, rain)); } if (live) { ph += dt * rate; if (ph >= 1) { ph -= floor(ph); turns++; if (rain <= .03) { live = false; ph = 0; } } } if (show) lay(); }, /* ใบปัดกำลังกวาดเร็วแค่ไหน 0..1 (ใช้กับเสียง) */ get sweep() { return live ? abs(sin(2 * PI * ph)) : 0; }, set(p) { ph = p; live = true; lay(); }, dispose() { root.removeFromParent(); g.dispose(); } }; }
// ---------- หยดน้ำบนกระจก มองจากในรถ ----------
export const SCENE = { tSmall: { value: null } }; // ภาพย่อของเฟรมก่อน film.js ใส่ให้
export function createDrops(W, { nx = 24, ny = 12 } = {}) { const G = W.glass, P = [], N = [], X = [], T = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = G.len * j / ny, x = G.w(v) * (i / nx * 2 - 1), q = G.at(x, v); P.push(...q.p.map((c, k) => c - q.n[k] * .006)); N.push(...q.n); X.push(x, v); if (i < nx && j < ny) { const a = j * (nx + 1) + i; T.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(X, 2)); g.setIndex(T); const B = W.blades, U = { tSmall: SCENE.tSmall, uB: { value: B.map(b => new THREE.Vector4(b[0], b[1], b[2], b[3])) }, uA: { value: B.map(b => new THREE.Vector2(b[4], b[5])) }, uPh: { value: new THREE.Vector4() }, uRain: { value: 0 }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uLight: LIGHT.uSkyUp, uGo: { value: 0 }, uSoil: { value: 0 }, uMuck: { value: 0 }, uDry: { value: 0 }, uSnow: LIGHT.uSnow };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vG; void main() { vG = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: `varying vec2 vG; uniform sampler2D tSmall; uniform vec4 uB[ 2 ], uPh; uniform vec2 uA[ 2 ], uRes; uniform vec3 uLight; uniform float uRain, uT, uGo, uSoil, uMuck, uDry, uSnow;
float h1( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( vec3( i, 1. ) ), h1( vec3( i + vec2( 1., 0. ), 1. ) ), f.x ), mix( h1( vec3( i + vec2( 0., 1. ), 1. ) ), h1( vec3( i + 1., 1. ) ), f.x ), f.y ); }
/* age = กี่วินาทีตั้งแต่ใบปัดผ่านจุดนี้ครั้งล่าสุด   id = ครั้งที่เท่าไร เม็ดชุดใหม่จึงไม่ซ้ำที่เดิม */
vec3 swept( vec2 q ) { vec3 o = vec3( 7., 0., 0. ); for ( int i = 0; i < 2; i ++ ) { vec2 d = q - uB[ i ].xy; float r = length( d ), f = ( atan( d.y, d.x ) - uA[ i ].x ) / ( uA[ i ].y - uA[ i ].x ); if ( r < uB[ i ].z || r > uB[ i ].w || f < 0. ) continue;
  // ยางแนบขอบเสาเมื่อปัดสุด นับส่วนโค้งระหว่างแนวใบหลักกับขอบกระจกด้วย
  if ( f > 1. && i != 0 ) continue;
  f = min( f, 1. ); o.z = 1.; float t = acos( 1. - 2. * f ) / 6.2831853, a = uPh.x - t, b = uPh.x - 1. + t, n = uPh.y * 2. + step( 0., a ) + step( 0., b ); a = fract( a ); b = fract( b ); float g = min( a, b ) / uPh.z + ( 1. - uPh.w ) * 7.; if ( g < o.x ) o.xy = vec2( g, n ); } return o; }
/* เม็ดน้ำหนึ่งชั้น: s = ขนาดช่อง (เมตร) */
vec4 bead( vec2 q, float s, float age, float id, float dens, float speed ) { vec2 c = floor( q / s ); vec4 o = vec4( 0. ); float px = 1.3 / uRes.y; /* ขนาดหนึ่งจุดภาพบนกระจก คิดเอง: fwidth พังตามรอยต่อสามเหลี่ยมบนการ์ดจอ Apple เห็นเป็นเส้นตาราง */ for ( int y = - 1; y <= 1; y ++ ) for ( int x = - 1; x <= 1; x ++ ) { vec2 k = c + vec2( x, y ); float a = h1( vec3( k, id + s * 900. ) ), b = h1( vec3( k.yx + 7.7, id ) ), born = h1( vec3( k + 3.1, id + 4. ) ) * speed; if ( dens <= 0. || a > dens || age < born ) continue; vec2 at = ( k + .5 + ( vec2( b, fract( b * 57.3 ) ) - .5 ) * .7 ) * s; float grow = smoothstep( 0., .09, age - born ), r = s * mix( .14, .44, a * a / dens / dens ) * mix( .6, 1., grow ); vec2 d = q - at; d.y *= .86; d += ( vec2( vn( q * 260. + k ), vn( q * 260. + k + 9. ) ) - .5 ) * r * .5; float l = length( d ) / r, e = max( px / r, .06 ), m = 1. - smoothstep( 1. - e, 1. + e, l ); if ( m > o.w ) o = vec4( d / r, l, m ); } return o; }
void main() { vec2 q = vG, sc = gl_FragCoord.xy / uRes; vec3 w = swept( q ); float age = w.x, wet = uRain;
  // หยดใหม่ค่อย ๆ เกาะหลังใบผ่าน โดยไม่มีฟิล์มหรือคราบเก่าค้าง
  if ( w.z > .5 ) {
    if ( uPh.w < .5 || age < .32 ) discard;
    age -= .32;
  } vec2 fl = q; /* ลมดันให้เม็ดที่ค้างไหลขึ้นเป็นทาง */
  vec4 A = bead( fl, .0085, age, w.y, .62 * wet, 1.5 ), B = bead( fl + 3., .021, age, w.y + 11., .55 * wet, 2.6 ), D = age > 3. ? bead( fl + 8., .034, age, 3., .5 * wet, 3. ) : vec4( 0. ); vec4 d = B.w > .02 ? B : A; if ( D.w > .02 ) d = D;
  float run = age > 3. ? smoothstep( .62, .8, vn( vec2( q.x * 70. + vn( q * 9. ) * 3., q.y * 5. - uT * mix( .5, 3., uGo ) ) ) ) * wet : 0.;
  vec2 n = d.xy * d.w; float a = d.w;
  if ( a < .05 ) { n = vec2( run * .5, 0. ); a = run * .5; }
  // โคลนและหิมะสะสมได้เฉพาะนอกแนวปัด
  if ( uSoil + uMuck > .02 ) { float inn = w.z, hit = uSoil, muck = uMuck * ( 1. - inn ) * ( 1. - .45 * uSnow ), slow = mix( 1., 2.2, uSnow ); vec4 m1 = bead( q + 21., mix( .062, .034, uSnow ), age, w.y + 5., mix( .42, .24, uSnow ) * hit, 1.3 * slow ), m2 = bead( q + 33., mix( .024, .015, uSnow ), age, w.y + 9., mix( .5, .34, uSnow ) * hit, 1.6 * slow ), m3 = muck > .01 && uDry < .5 ? bead( q + 41., .045, 9., 2., .85 * muck, 1. ) : vec4( 0. ); float mud = max( m1.w, max( m2.w, m3.w ) ), veil = ( muck > .01 ? smoothstep( .75 - .5 * muck, 1.1 - .4 * muck, vn( q * 23. ) * .5 + vn( q * 90. ) * .5 ) * .75 * muck : 0. ); mud = max( mud * .94, veil * ( 1. - .45 * uDry ) ); if ( mud > a * .6 ) { float k = .7 + .6 * vn( q * 140. ); gl_FragColor = vec4( mix( mix( vec3( .105, .067, .036 ), vec3( .40, .32, .22 ), uDry ), vec3( .84, .86, .89 ), uSnow ) * k * ( uLight + uSnow * texture2D( tSmall, clamp( sc, .01, .99 ) ).rgb ), mud );
#include <tonemapping_fragment>
#include <colorspace_fragment>
  return; } }
  if ( a < .01 ) discard; vec2 look = sc - n * vec2( .16, .24 ) * step( .05, d.w ) * ( 1. - .75 * uSnow ) - n * .03; vec3 c = texture2D( tSmall, clamp( look, .01, .99 ) ).rgb; float edge = d.w > .05 ? 1. - .55 * ( 1. - uSnow ) * smoothstep( .55, 1., d.z ) : 1.; c = mix( c, max( c, vec3( .80, .86, .94 ) * ( .35 * uLight + dot( c, vec3( .5 ) ) ) ), .6 * uSnow * step( .05, d.w ) ); c = c * edge + c * smoothstep( .55, .1, length( d.xy - vec2( -.35, .4 ) ) ) * d.w * .5; gl_FragColor = vec4( c, a * ( d.w > .05 ? .88 : .7 ) );
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const mesh = new THREE.Mesh(g, m), root = new THREE.Group(); root.name = 'GlassDrops'; mesh.renderOrder = 6; mesh.frustumCulled = false; root.add(mesh); root.visible = false;
  return { root, uniforms: U, /* soil = โคลนที่กำลังกระเด็นใส่กระจก 0..1   muck = คราบสะสมตรงที่ใบปัดไม่ถึง 0..1   dry = คราบเป็นฝุ่นแห้งสีอ่อน ไม่ใช่โคลน 0..1 */ step(dt, rain, speed, w, h, soil = 0, muck = 0, dry = 0) { root.visible = rain > .03 || soil + muck > .03; U.uSoil.value = soil; U.uMuck.value = muck; U.uDry.value = dry; U.uRain.value = min(1, rain); U.uT.value = (U.uT.value + dt) % 600; U.uGo.value = min(1, speed / 45); U.uPh.value.set(W.phase, W.turns % 400, W.rate, W.live ? 1 : 0); U.uRes.value.set(w, h); }, dispose() { root.removeFromParent(); g.dispose(); m.dispose(); } }; }
