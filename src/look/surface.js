// พื้นผิววัสดุ: ลายสร้างจากสูตรทั้งหมด (ไม่มีไฟล์ภาพ) ปูตามพิกัดโลกเป็นเมตร จึงไม่ยืดตามขนาดผิว
// real(material, ชื่อผิว, ตัวเลือก) เติมลาย รอยนูน คราบ รอยต่อแผ่น และแสงฟ้า/แสงสะท้อนที่คำนวณไว้ล่วงหน้า
import * as THREE from 'three';
const ANI = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 4 : 8;
const N = 512, MASK = N - 1, hasDOM = typeof document !== 'undefined';
const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// ---------- ลายสุ่มที่ต่อขอบกันสนิท ----------
function noise(cells, seed) { const r = rng(seed), g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(N * N), k = cells / N; const ix = new Int32Array(N), f = new Float32Array(N); for (let i = 0; i < N; i++) { ix[i] = Math.floor(i * k); const t = i * k - ix[i]; f[i] = t * t * (3 - 2 * t); }
  for (let y = 0; y < N; y++) { const a = ix[y] * cells, b = ((ix[y] + 1) % cells) * cells, fy = f[y]; for (let x = 0; x < N; x++) { const c = ix[x], d = (c + 1) % cells, fx = f[x]; out[y * N + x] = (g[a + c] * (1 - fx) + g[a + d] * fx) * (1 - fy) + (g[b + c] * (1 - fx) + g[b + d] * fx) * fy; } } return out; }
function fbm(cells, oct, seed, gain = .5) { const out = new Float32Array(N * N); let a = 1, s = 0; for (let o = 0; o < oct && cells << o <= N; o++) { const n = noise(cells << o, seed + o * 17); for (let i = 0; i < out.length; i++) out[i] += n[i] * a; s += a; a *= gain; } for (let i = 0; i < out.length; i++) out[i] /= s; return out; }
// กรวด: ระยะถึงเม็ดที่ใกล้สุด (0 กลางเม็ด, 1 ขอบ) และรหัสสุ่มประจำเม็ด
function stones(cells, seed) { const r = rng(seed), pts = new Float32Array(cells * cells * 3).map(() => r()), d = new Float32Array(N * N), id = new Float32Array(N * N), k = cells / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x * k, Y = y * k, cx = Math.floor(X), cy = Math.floor(Y); let m = 9, m2 = 9, w = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((cy + j + cells) % cells) * cells + (cx + i + cells) % cells) * 3, dx = cx + i + pts[q] - X, dy = cy + j + pts[q + 1] - Y, e = dx * dx + dy * dy; if (e < m) { m2 = m; m = e; w = pts[q + 2]; } else if (e < m2) m2 = e; } d[y * N + x] = Math.min(1, Math.sqrt(m) / (Math.sqrt(m2) + .001)); id[y * N + x] = w; } return { d, id }; }

// h = ความนูน, a = ความสว่าง (0.5 = เท่าสีวัสดุ), r = ความด้าน (0.5 = เท่าวัสดุ)
const RECIPES = {
  concrete() { const L = fbm(4, 6, 3), F = fbm(64, 4, 9, .8), P = stones(46, 5), G = rng(11), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) { const pit = P.id[i] > .8 && P.d[i] < .28 ? 1 : 0; h[i] = L[i] * .5 + F[i] * .5 - pit * .5; a[i] = .5 + (L[i] - .5) * .42 + (F[i] - .5) * .2 + (G() - .5) * .07 - pit * .2; r[i] = .5 + (L[i] - .5) * .5; } return { h, a, r, bump: 3.2 }; },
  aggregate() { const s = stones(110, 21), s2 = stones(200, 27), L = fbm(3, 5, 33), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) { const e = 1 - s.d[i] ** 2; h[i] = e * .8 + (1 - s2.d[i]) * .2; a[i] = .16 + e * .24 + (s.id[i] - .5) * .42 + (L[i] - .5) * .3 + (s.id[i] > .93 ? .22 : 0); r[i] = .5 + (s.id[i] - .5) * .5; } return { h, a, r, bump: 2.6 }; },
  asphalt() { const s = stones(170, 41), L = fbm(3, 6, 43), C = fbm(5, 4, 47), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) { const e = 1 - s.d[i], crack = Math.max(0, 1 - Math.abs(C[i] - .5) * 95) * (L[i] > .5 ? 1 : 0); h[i] = e * .7 - crack; a[i] = .4 + (s.id[i] - .5) * .24 + e * .12 + (L[i] - .5) * .4 - crack * .3; r[i] = .5 + (L[i] - .5) * .5; } return { h, a, r, bump: 2 }; },
  grass() { const h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N).fill(.5), L = fbm(5, 5, 53), R = rng(59); for (let k = 0; k < 42000; k++) { let x = R() * N, y = R() * N; const an = R() * 6.283, l = 5 + R() * 11, v = .28 + R() * .5, dx = Math.cos(an), dy = Math.sin(an); for (let t = 0; t < l; t++) { const i = ((y | 0) & MASK) * N + ((x | 0) & MASK), z = t / l; h[i] = z * .8 + v * .2; a[i] = .2 + v * .42 * (.45 + z * .75); x += dx; y += dy; } } for (let i = 0; i < a.length; i++) { if (!a[i]) a[i] = .16; a[i] += (L[i] - .5) * .34; } return { h, a, r, bump: 1.6 }; },
  plaster() { const L = fbm(3, 6, 61), F = fbm(90, 3, 67, .7), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) { h[i] = F[i] * .7 + L[i] * .3; a[i] = .5 + (L[i] - .5) * .24 + (F[i] - .5) * .06; r[i] = .5 + (L[i] - .5) * .4; } return { h, a, r, bump: 1.3 }; },
  sheet() { const L = fbm(3, 6, 71), F = fbm(20, 4, 73), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, p = (x % 64) / 64, rib = p < .16 ? Math.sin(p / .16 * Math.PI) : 0; h[i] = rib * 2.2 + F[i] * .1; a[i] = .5 + (L[i] - .5) * .34 + (F[i] - .5) * .1 - (p > .16 && p < .21 ? .13 : 0); r[i] = .5 + (L[i] - .5) * .7; } return { h, a, r, bump: 3 }; },
  snow() { const L = fbm(4, 6, 131), F = fbm(40, 4, 137, .6), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N); for (let i = 0; i < h.length; i++) { h[i] = L[i] * 1.5 + F[i] * .32; a[i] = .5 + (L[i] - .5) * .2 + (F[i] - .5) * .14; r[i] = .5 + (F[i] - .5) * .6; } return { h, a, r, bump: 3 }; },
  bark() { const L = fbm(6, 5, 111), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N).fill(.6), V = fbm(24, 4, 113); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, q = V[((y >> 3) & MASK) * N + x] * .7 + L[i] * .3; h[i] = Math.abs(q - .5) * 3; a[i] = .22 + Math.abs(q - .5) * 1.8 + (L[i] - .5) * .3; } return { h, a, r, bump: 3 }; },
  palmbark() { const L = fbm(6, 5, 121), h = new Float32Array(N * N), a = new Float32Array(N * N), r = new Float32Array(N * N).fill(.6); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, q = ((y + L[i] * 26) % 64) / 64; h[i] = q; a[i] = .34 + q * .26 + (L[i] - .5) * .4 - (q < .08 ? .16 : 0); } return { h, a, r, bump: 3 }; },
};
function tex(data, n = N) { const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = ANI; t.needsUpdate = true; return t; }
const cache = {};
// ผิวจากไฟล์ภาพ: เติมด้วย images({ชื่อ: [สี, นูน+ความด้าน]}) ก่อนสร้างฉาก  ชื่อที่ไม่มีไฟล์ใช้ลายสำรอง
const IMG = {}, SPARE = { turf: 'grass', lawn: 'grass', dirt: 'concrete', sand: 'plaster', paving: 'concrete', blocks: 'concrete', terrazzo: 'plaster', wood: 'plaster', panel: 'concrete', rooftile: 'plaster', pooltile: 'plaster', poolline: 'plaster' };
export const images = m => Object.assign(IMG, m), hasImage = n => !!IMG[n];
function photo(url) { const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; t.flipY = false; const i = new Image(); const p = new Promise(r => { i.onload = () => { t.image = i; t.needsUpdate = true; r(); }; i.onerror = r; }); i.src = url.src ?? url; waits.push(p); return t; } // Next.js ส่งภาพมาเป็นวัตถุที่มี src
export const imageOf = n => { const s = surf(n), a = s.col.image; if (a instanceof Image) return [a]; const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(a.data), N, N), 0, 0); return [c]; };
const waits = []; export const ready = () => Promise.all(waits);
function surf(name) { if (cache[name]) return cache[name]; if (IMG[name]) return cache[name] = { col: photo(IMG[name][0]), nr: photo(IMG[name][1]) }; if (!RECIPES[name]) return cache[name] = surf(SPARE[name] || 'plaster'); const { h, a, r, bump } = RECIPES[name](), d = new Uint8Array(N * N * 4), col = new Uint8Array(N * N * 4), c = v => Math.max(0, Math.min(255, v * 255 + .5)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = h[y * N + ((x - 1) & MASK)] - h[y * N + ((x + 1) & MASK)], dy = h[((y - 1) & MASK) * N + x] - h[((y + 1) & MASK) * N + x], q = Math.hypot(dx * bump, dy * bump, 1); d[i * 4] = c(dx * bump / q * .5 + .5); d[i * 4 + 1] = c(dy * bump / q * .5 + .5); d[i * 4 + 2] = c(r[i]); d[i * 4 + 3] = 255; col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = c(a[i]); col[i * 4 + 3] = 255; } return cache[name] = { col: tex(col), nr: tex(d) }; }
// ลายคลื่นช้าใช้ทำคราบ เมฆ และสีไม่สม่ำเสมอ
export const cloudNoise = () => cache._n || (cache._n = (() => { const L = [fbm(4, 7, 81), fbm(8, 6, 89), fbm(16, 5, 97), fbm(4, 4, 103)], d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = Math.max(0, Math.min(255, ((L[k][i] - .5) * 1.7 + .5) * 255)); return tex(d); })());

// ---------- แสงที่คำนวณไว้ล่วงหน้า (ดู tools/bake.mjs) ----------
const v3 = (...a) => new THREE.Vector3(...a);
export const LIGHT = { uVolA: { value: null }, uVolB: { value: null }, uVolMin: { value: v3(0, 0, 0) }, uVolSize: { value: v3(1, 1, 1) }, uVolOn: { value: 0 }, uSkyUp: { value: new THREE.Color(.78, .94, 1.2) }, uSkySide: { value: new THREE.Color(.95, 1.05, 1.15) }, uBounce: { value: 1 }, uLamp: { value: new THREE.Color(1, .93, .82) }, uGround: { value: new THREE.Color(.42, .38, .32) }, uNoise: { value: null }, uTime: { value: 0 }, uShow: { value: null }, uShowM: { value: new THREE.Matrix4() }, uShowK: { value: new THREE.Vector4(0, 1, 1, 0) }, uCityFar: { value: new THREE.Color(0, 0, 0) }, uShowY: { value: 0 }, uCabin: { value: new THREE.Vector4(0, 0, 0, 2) } /* แสงฟ้าที่สะท้อนไปมาในห้องโดยสาร เปิดเฉพาะตอนกล้องอยู่ในรถ: rgb = เพิ่มเท่าไร w = รัศมีรอบกล้อง (เมตร) */, uBeam: { value: v3(0, 1, 1) } /* ไฟหน้ารถ (headlamp.js): [ผิวขรุขระรับแสงเฉียดได้เพิ่มแค่ไหน, ตัวถังรถรับแค่ไหน, ป้ายกับคนรับแค่ไหน] */, uSnow: { value: 0 } /* หิมะเกาะบนของแค่ไหน 0..1 (ดู snow.js) */, uMark: { value: 0 } /* 1 = กำลังวาดภาพการ์ตูน (comic.js) ช่องความทึบเก็บชนิดของผิวแทน */ };

const VERT = ['#include <common>\nvarying vec3 vWP; varying vec3 vWN;', `#include <project_vertex>
{ vec4 wp_ = vec4( transformed, 1.0 ); vec3 wn_ = objectNormal;
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_; wn_ = mat3( instanceMatrix ) * wn_;
#endif
vWP = ( modelMatrix * wp_ ).xyz; vWN = mat3( modelMatrix ) * wn_; }`];
const PARS = `#include <common>
varying vec3 vWP; varying vec3 vWN;
uniform highp sampler3D uVolA, uVolB; uniform vec3 uVolMin, uVolSize, uSkyUp, uSkySide, uLamp, uGround; uniform float uVolOn, uBounce; uniform sampler2D uShow; uniform mat4 uShowM; uniform vec4 uShowK; uniform vec3 uCityFar, uBeam; uniform vec4 uCabin; uniform float uShowY;
#ifdef SURF
uniform sampler2D uSurf, uNR, uNoise; uniform vec4 uS, uD; uniform vec4 uJ; uniform vec3 uJC; uniform float uRough;
#endif
vec3 wN; vec4 sN = vec4( .5 );
void ambient( vec3 p, vec3 n, vec3 rdir, out vec3 E, out float spec ) {
  vec3 q = ( p + n * 1.1 - uVolMin ) / uVolSize; vec3 e = min( q, 1. - q ); float inB = uVolOn * smoothstep( 0., .04, min( e.x, e.z ) ) * step( q.y, 1.2 );
  float vn = .5 + .5 * n.y, vm = 1. - vn, vr = smoothstep( -.25, .35, rdir.y ); vec3 b = uGround * uBounce; float lamp = 0.;
  if ( inB > 0. ) { vec4 a = texture( uVolA, q ); vec3 d = a.yzw * 2. - 1.; vec4 c = texture( uVolB, q ); c *= c;
    vn = mix( vn, clamp( a.x + dot( d, n ), 0., 1.05 ), inB ); vm = mix( vm, clamp( a.x - dot( d, n ), 0., 1. ), inB ); vr = mix( vr, clamp( a.x + 1.3 * dot( d, rdir ), 0., 1. ), inB ); b = mix( b, c.rgb * 2. * uBounce, inB ); lamp = c.a * 4. * inB; }
  // ไฟงานแสดง (ดู look/fair.js): แผนที่แสงที่ตกลงพื้นฮอลล์ rgb = รากของความสว่าง, a = เงาใต้รถ   ไฟเพดานเดิมของฮอลล์หรี่ลง
  float show = 0.; vec3 se = vec3( 0. ); if ( uShowK.x > 0. ) { vec3 h = ( uShowM * vec4( p, 1. ) ).xyz; vec2 ed = min( h.xy, 1. - h.xy ); if ( min( ed.x, ed.y ) > 0. && h.z > -.4 && h.z < 26. ) {
    show = uShowK.x; vec4 L = texture2D( uShow, h.xy + ( mat3( uShowM ) * vec3( n.x, 0., n.z ) ).xy * 1.1 ); float ao = mix( L.a, 1., smoothstep( .1, .75, h.z ) ), up = n.y;
    se = L.rgb * L.rgb * uShowK.z * ( up > 0. ? .42 + .58 * up : .42 + .26 * up ) * ( 1. - .86 * smoothstep( 4.5, 11., h.z ) ) * ao; lamp *= mix( 1., uShowK.y * ao, show ); vn *= mix( 1., .5, show ); b *= mix( 1., .4, show ); } }
  // ไฟเมืองกลางคืน (ดู look/nightmap.js): แผนที่แสงแบบเส้นตรง ช่องที่สี่ = ความสูงพื้น  จางลงเมื่อสูงจากพื้น
  vec3 city = vec3( 0. ); if ( uShowK.w > 0. ) { vec2 h = ( uShowM * vec4( p + vec3( n.x, 0., n.z ) * 1.6, 1. ) ).xy, ed = min( h, 1. - h ); float inn = smoothstep( 0., .05, min( ed.x, ed.y ) ); vec4 L = texture2D( uShow, h ); float up = max( p.y - mix( uShowY, L.a, inn ) - 3., 0. );
    city = mix( uCityFar, L.rgb, inn ) * uShowK.z * ( n.y > 0. ? .5 + .5 * n.y : .5 + .38 * n.y ) * ( .06 + .94 * exp( - up / uShowK.w ) ); }
  E = mix( uSkySide, uSkyUp, .5 + .5 * n.y ) * vn + b * 2. * ( vm + .12 ) / ( vn + vm + .24 ) + uLamp * lamp * ( .84 + .16 * n.y ) + vec3( .09, .095, .10 ) * uBounce * mix( 1., .5, show ) * step( uShowK.w, 0. ) + se * show + city;
  if ( uCabin.g > 0. ) E += uCabin.rgb * ( 1. - smoothstep( uCabin.w * .7, uCabin.w, distance( vWP, cameraPosition ) ) ) * ( .7 + .3 * n.y );
  spec = mix( clamp( vr + dot( b, vec3( .12 ) ) + lamp * .12, 0., 1. ), 1., show ); }`;
// ใช้ได้กับ three ตั้งแต่ 0.180: ส่วนที่รุ่นใหม่เปลี่ยน เติมให้เฉพาะรุ่นนั้น
// 0.188 รวมแสงรอบฉากไว้ใน irradiance ตัวแปรเดิมหายไป จึงประกาศไว้ให้แทน
const IBL = THREE.ShaderChunk.lights_fragment_begin.includes('vec3 iblIrradiance') ? '' : '\nvec3 iblIrradiance;';
// 0.181 สะท้อนฟ้าแรงขึ้นมากตรงที่นอร์มัลหันหนีผู้ชม แผ่นใบไม้มีนอร์มัลชี้ออกจากกลางพุ่ม ครึ่งต้นจึงเป็นฝ้าฟ้า ลดให้เท่าเดิม
const HAZE = THREE.ShaderChunk.lights_physical_pars_fragment.includes('dfgLUT') ? 'radiance *= .12 + .88 * smoothstep( 0., .8, dot( geometryNormal, geometryViewDir ) );\n' : '';
const ALBEDO = `#include <map_fragment>
wN = normalize( vWN ) * ( gl_FrontFacing ? 1. : -1. );
#ifdef SURF
{ vec3 an = abs( wN ), dx = dFdx( vWP ), dy = dFdy( vWP ); bool fl = an.y > .62, sx = an.x > an.z;
  vec2 uv = fl ? vWP.xz : sx ? vWP.zy : vWP.xy, gx = fl ? dx.xz : sx ? dx.zy : dx.xy, gy = fl ? dy.xz : sx ? dy.zy : dy.xy;
  #ifdef ROT
  uv = mat2( uRot.x, uRot.y, -uRot.y, uRot.x ) * uv; gx = mat2( uRot.x, uRot.y, -uRot.y, uRot.x ) * gx; gy = mat2( uRot.x, uRot.y, -uRot.y, uRot.x ) * gy;
  #endif
  float k = 1. / uS.x; sN = textureGrad( uNR, uv * k, gx * k, gy * k ); vec3 cT = textureGrad( uSurf, uv * k, gx * k, gy * k ).rgb;
  float px = max( length( gx ), length( gy ) );
  #ifdef GREEN
  if ( diffuseColor.r > diffuseColor.g ) { cT = mix( vec3( .5 ), cT, .25 ); sN.rg = mix( vec2( .5 ), sN.rg, .3 ); }
  #endif
  vec4 m1 = texture2D( uNoise, uv * .021 + .37 ), m2 = texture2D( uNoise, uv.yx * .11 );
  diffuseColor.rgb *= max( vec3( .05 ), 1. + ( cT - .5 ) * 2. * uS.z ); float lum = 1. + ( m1.r - .5 ) * uD.x * 1.3 + ( m2.g - .5 ) * uD.x * .8;
  #ifdef JOINT
  { vec2 c = uv / uJ.xy, g = abs( fract( c - .5 ) - .5 ) * uJ.xy; float w = uJ.z, aa = max( px, .002 ); vec2 l = 1. - smoothstep( w * .5, w * .5 + aa, g ); l *= min( 1., w / aa * 1.6 ); float j = max( l.x, l.y ); vec2 ce = floor( c ); float h = fract( sin( dot( ce, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); lum *= 1. + ( h - .5 ) * uJ.w; diffuseColor.rgb = mix( diffuseColor.rgb, uJC, j * .85 ); }
  #endif
  if ( ! fl ) { float s = texture2D( uNoise, vec2( uv.x * .33, uv.y * .018 ) ).b * .6 + texture2D( uNoise, vec2( uv.x * 1.1, uv.y * .03 ) ).r * .4; float st = smoothstep( .48, .8, s ) * uD.y; diffuseColor.rgb *= mix( vec3( 1. ), vec3( .5, .47, .42 ), st ); diffuseColor.rgb *= 1. - uD.z * .45 * exp( - max( vWP.y, 0. ) * 1.4 ) * ( .5 + m2.r ); }
  else { float s = smoothstep( .5, .78, m1.g * .6 + m2.b * .4 ); diffuseColor.rgb *= mix( vec3( 1. ), vec3( .6, .57, .52 ), s * uD.w ); }
  diffuseColor.rgb *= max( lum, .1 );
  #ifdef PATCHY
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.26, 1.08, .74 ), smoothstep( .46, .72, m1.b * .55 + m2.r * .45 ) * .75 );
  #endif
  vec2 nx = ( sN.rg * 2. - 1. ) * uS.y; vec3 T = fl ? vec3( 1, 0, 0 ) : sx ? vec3( 0, 0, 1 ) : vec3( 1, 0, 0 ), B = fl ? vec3( 0, 0, 1 ) : vec3( 0, 1, 0 );
  wN = normalize( wN + T * nx.x + B * nx.y ); }
#endif`;

// ไฟหน้ารถส่องพื้นแทบขนานกับพื้น: พื้นจริงขรุขระจึงยังสว่างไปไกล สูตรผิวเรียบทำให้มืดเร็วเกิน จึงเอียงผิวเข้าหาไฟ   รถคันอื่น ป้าย และคนรับแสงตรงๆ หรี่ลงไม่ให้ขาวโพลน
const SPOT = (() => { const t = THREE.ShaderChunk.lights_fragment_begin, i = t.indexOf('SpotLight spotLight;'), a = 'RE_Direct( directLight, geometryPosition, geometryNormal,', j = t.indexOf(a, i); return i < 0 || j < 0 ? null : k => t.slice(0, j) + (k === 'dirt' ? 'RE_Direct( directLight, geometryPosition, normalize( geometryNormal + directLight.direction * uBeam.x ),' : `directLight.color *= uBeam.${k}; ${a}`) + t.slice(j + a.length); })();
// หิมะเกาะ (o.snow): top = ด้านบนของของแข็ง   needle = กิ่งสน ขาวเมื่อมองจากด้านบน ท้องกิ่งยังเขียว   twig = น้ำแข็งเกาะกิ่งเปลือย   bark = ลำต้นด้านที่ลมพัดหิมะใส่
const CAP = { top: 'uSnow * smoothstep( .3, .72, normalize( vWN ).y * ( gl_FrontFacing ? 1. : - 1. ) + sin( vWP.x * 9. + vWP.z * 7. ) * .05 )', bark: 'uSnow * .85 * smoothstep( .25, .8, dot( normalize( vWN ).xz, vec2( .8, .6 ) ) + sin( vWP.y * 2.3 + vWP.x * 5. ) * .28 )', twig: 'uSnow * ( .55 + .25 * sin( vWP.y * 1.9 + vWP.x ) )',
  needle: `uSnow * ( vMapUv.x == .5 ? .12 : smoothstep( .16, .5, sampledDiffuseColor.g + ( sin( vWP.x * 2.1 + vWP.y * 1.7 ) + sin( vWP.z * 2.7 - vWP.y * 2.3 ) ) * .05 ) * mix( .3, .97, smoothstep( - .3, .35, dot( normalize( cross( dFdx( vWP ), dFdy( vWP ) ) ) * sign( cross( dFdx( vWP ), dFdy( vWP ) ).y + 1e-9 ), normalize( cameraPosition - vWP ) ) ) ) )` };
// tile = เมตรต่อหนึ่งรอบลาย, bump = ความนูน, vary = ความต่างสีของลาย, macro = สีไม่เท่ากันเป็นบริเวณ
// mark = ชนิดของผิวสำหรับภาพการ์ตูน (comic.js) .5 ใบไม้และหญ้า .75 ตัวเอก
// streak = คราบน้ำไหลบนผนัง, foot = คราบโคนผนัง, stain = คราบบนพื้น, joint = [กว้าง, ยาว, ร่อง, ต่างแผ่น], jointColor
export function real(mat, name, o = {}) {
  if (name && o.fallback && !IMG[name]) o = { ...o, ...o.fallback };
  const { tile = 3, bump = .5, vary = .5, macro = .25, streak = 0, foot = 0, stain = 0, joint = null, jointColor = 0x55534f, rot = 0, patchy = false } = o;
  mat.userData.surface = name || 'plain'; mat.userData.tile = tile; mat.userData.vary = vary; if (!hasDOM) return mat;
  mat.defines = { ...mat.defines, ...(name ? { SURF: 1 } : {}), ...(joint ? { JOINT: 1 } : {}), ...(patchy ? { PATCHY: 1 } : {}), ...(o.greenOnly ? { GREEN: 1 } : {}) };
  const own = name ? { uSurf: { value: surf(name).col }, uNR: { value: surf(name).nr }, uRough: { value: o.rough ?? .5 }, uS: { value: new THREE.Vector4(tile, bump, vary, 0) }, uD: { value: new THREE.Vector4(macro, streak, foot, stain) }, uJ: { value: new THREE.Vector4(...(joint || [1, 1, 0, 0])) }, uJC: { value: new THREE.Color(jointColor) } } : {};
  if (name) LIGHT.uNoise.value ||= cloudNoise();
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, LIGHT, own);
    let pars = PARS + IBL, alb = ALBEDO; if (rot) { s.uniforms.uRot = { value: new THREE.Vector2(Math.cos(rot), Math.sin(rot)) }; pars = pars.replace('vec3 wN;', 'uniform vec2 uRot; vec3 wN;'); alb = alb.replace('#ifdef ROT', '#if 1'); }
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT[0]).replace('#include <project_vertex>', VERT[1]);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', pars).replace('#include <map_fragment>', alb)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef SURF\nroughnessFactor = clamp( roughnessFactor + ( sN.b - .5 ) * uRough, .04, 1. );\n#endif')
      .replace('#include <lights_fragment_end>', (mat.alphaTest && mat.side === THREE.DoubleSide ? HAZE : '') + '#include <lights_fragment_end>')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (name ? 'normal = normalize( mat3( viewMatrix ) * wN );' : '') + (o.normalCode || ''))
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{ vec3 nW = normalize( ( vec4( normal, 0. ) * viewMatrix ).xyz ), vW = normalize( cameraPosition - vWP ); vec3 amb; float sp; ambient( vWP, normalize( vWN ) * ( gl_FrontFacing ? 1. : -1. ) * .6 + nW * .4, reflect( - vW, nW ), amb, sp ); iblIrradiance = vec3( 0. ); irradiance = amb; radiance *= sp;\n#ifdef USE_CLEARCOAT\nclearcoatRadiance *= sp;\n#endif\n}`);
    if (o.mark) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMark;').replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a = mix( gl_FragColor.a, ${o.mark.toFixed(2)}, uMark );`);
    if (o.snow) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;').replace('#include <color_fragment>', `#include <color_fragment>\nif ( uSnow > 0. ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .845, .905 ), clamp( ${CAP[o.snow]}, 0., 1. ) );`);
    o.patch?.(s); if (SPOT) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', SPOT(name || o.mark === .5 ? 'dirt' : o.coat ? 'y' : 'z'));
  };
  mat.customProgramCacheKey = () => 'real' + (name ? 1 : 0) + (rot ? 1 : 0) + (o.mark || '') + (o.snow || '') + (o.key || ''); return mat;
}
