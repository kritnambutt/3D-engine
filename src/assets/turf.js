// พรมหญ้าใบจริง: ปักกอหญ้าสั้นลงบนผิวของเมชไหนก็ได้ ใบโอนตามลมกลางเดียวกับธงและต้นไม้   ใช้คู่กับพื้น skin('lawn') สีไล่เข้ากันตามพื้นเอง
// เบากว่าปูแผ่น 'grass-lawn' ของ nature.js หลายสิบเท่า จึงใช้กับสนามยาวเป็นกิโลเมตรได้: ใกล้คนดูขึ้นแน่น ไกลออกไปบางลงทีละกอจนเหลือแค่ผิวพื้น ไม่กะพริบ
//   const turf = carpet(geometry, { density: 9, size: (x, z, y) => 1 })   scene.add(turf.root)   แล้วเรียก turf.update(กล้อง x, กล้อง z) เมื่อกล้องขยับ
//   density = กี่กอต่อตารางเมตร   size คืน 0 = ไม่มีหญ้าตรงนั้น, 1 = หญ้าตัดสั้นราว 7 ซม., 3 = หญ้ายาว   far = มองเห็นใบไกลสุดกี่เมตร
import * as THREE from 'three';
import { real, LIGHT, cloudNoise } from '../look/surface.js';
import { WIND } from './wind.js';
import { rng } from './shape.js';
const { min, max, sin, cos, sqrt, floor, hypot, PI } = Math, GREEN = [0x6f8f3a, 0x86a046, 0x5a7a30, 0x94a050];

// กอหนึ่งกอ: ใบเรียวโค้งใบละสามเหลี่ยมสามรูป   aSide = ทิศครึ่งความกว้างใบ (ไกลออกไปขยายใบให้ยังเห็นเป็นหญ้า) และน้ำหนักลม
const tuft = (n = 14, r = .24) => { const R = rng(23), P = [], N = [], C = [], S = [], I = []; for (let b = 0; b < n; b++) { const a = R() * 2 * PI, q = r * sqrt(R()), f = R() * 2 * PI, fx = cos(f), fz = sin(f), H = .05 + R() * .045, w = .0032 + R() * .0022, lean = .25 + R() * .95, c = new THREE.Color(GREEN[floor(R() * 4)]).multiplyScalar(.86 + R() * .28), k = P.length / 3;
  for (const [t, wide] of [[0, .8], [.55, 1], [1, 0]]) { const o = H * lean * t * t * .8, y = H * t * (1 - .22 * lean * t); for (const s of wide ? [-1, 1] : [0]) { P.push(cos(a) * q + fx * o, y - .004, sin(a) * q + fz * o); const v = new THREE.Vector3(fx * .4 - fz * s * .3, 1, fz * .4 + fx * s * .3).normalize(), m = .5 + .62 * t; N.push(v.x, v.y, v.z); C.push(c.r * m, c.g * m, c.b * m); S.push(-fz * s * w * wide, fx * s * w * wide, t * t * H); } } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
  return { position: [P, 3], normal: [N, 3], color: [C, 3], aSide: [S, 3], index: I }; };

// aSpot = x y z มุม   aLook = ขนาด ความสว่าง ความแห้ง ระยะที่กอนี้หายไป
const grow = s => { Object.assign(s.uniforms, { uTime: LIGHT.uTime, uWind: WIND, uCloud: LIGHT.uNoise });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSpot, aLook; attribute vec3 aSide; uniform float uTime, uWind; varying vec2 vTone;')
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat ca = cos( aSpot.w ), sa = sin( aSpot.w ); objectNormal = vec3( ca * objectNormal.x + sa * objectNormal.z, objectNormal.y, ca * objectNormal.z - sa * objectNormal.x );')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
{ float away = distance( cameraPosition, aSpot.xyz ), k = 1. - smoothstep( aLook.w * .72, aLook.w, away ); vTone = aLook.yz; vec3 b = position; b.xz = b.xz * min( aLook.x, 1.5 ) + aSide.xy * clamp( away * .16, 1., 5. ); b.y *= aLook.x; b *= vec3( .4 + .6 * k, k, .4 + .6 * k );
float ph = aSpot.x * .9 + aSpot.z * .6 + position.x * 3., t = uTime * 1.7, g = uWind * aLook.x * ( .5 + .5 * sin( t * .33 + ph * .22 ) ); b = vec3( ca * b.x + sa * b.z, b.y, ca * b.z - sa * b.x ); b.xz += aSide.z * g * ( vec2( .3, .12 ) * sin( t + ph ) + .07 * vec2( sin( t * 3.1 + ph * 2.3 ), cos( t * 2.7 + ph * 1.9 ) ) ); transformed = b + aSpot.xyz; }`);
  // สีไม่สม่ำเสมอเป็นหย่อมตามลายเดียวกับพื้น lawn กอหญ้าจึงกลืนกับพื้นข้างใต้
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uCloud; varying vec2 vTone;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec4 m1 = texture2D( uCloud, vWP.xz * .021 + .37 ), m2 = texture2D( uCloud, vWP.zx * .11 ); diffuseColor.rgb *= max( 1. + ( m1.r - .5 ) * .91 + ( m2.g - .5 ) * .56, .1 ) * vTone.x; diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.3, 1.06, .7 ), clamp( smoothstep( .46, .72, m1.b * .55 + m2.r * .45 ) * .75 + vTone.y, 0., 1. ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .44, .33, .16 ) * ( .35 + 1.9 * diffuseColor.g ), clamp( vTone.y - 1., 0., .92 ) ); }`)
    .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
let blade; const matter = () => blade ||= (() => { LIGHT.uNoise.value ||= cloudNoise(); return real(new THREE.MeshStandardMaterial({ name: 'turf', vertexColors: true, roughness: .82, side: THREE.DoubleSide }), null, { mark: .5, key: 'turf', patch: grow }); })();

export function carpet(geo, { density = 9, size = () => 1, far = 75, cell = 22, seed = 5, dry = 0 } = {}) {
  const R = rng(seed), P = geo.attributes.position.array, I = geo.index?.array, n = I ? I.length : P.length / 3, cells = new Map(), root = new THREE.Group(); root.name = 'turf'; let count = 0;
  for (let t = 0; t < n; t += 3) { const [a, b, c] = [0, 1, 2].map(k => 3 * (I ? I[t + k] : t + k)), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], up = Math.abs(uz * vx - ux * vz), all = hypot(uy * vz - uz * vy, up, ux * vy - uy * vx); if (up < all * .6) continue; // ผนังตั้งไม่มีหญ้า
    for (let k = floor(up / 2 * density + R()); k > 0; k--) { let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const x = P[a] + ux * u + vx * v, z = P[a + 2] + uz * u + vz * v, y = P[a + 1] + uy * u + vy * v, s = size(x, z, y); if (!(s > 0)) continue; const key = floor(x / cell) + '|' + floor(z / cell), q = R(); (cells.get(key) || cells.set(key, []).get(key)).push([x, y, z, R() * 2 * PI, s * (.75 + R() * .5), .88 + R() * .24, max(0, R() - .8) * 2.5 + dry * 2, far * (.3 + .7 * q * q)]); count++; } }
  const { index, ...A } = tuft(), base = Object.fromEntries(Object.entries(A).map(([k, [a, m]]) => [k, new THREE.Float32BufferAttribute(a, m)])), idx = new THREE.Uint16BufferAttribute(index, 1), plots = [];
  // แปลงละ cell เมตร เรียงกอที่เห็นได้ไกลไว้ก่อน แปลงที่อยู่ไกลจึงวาดแค่ต้นรายการ
  for (const L of cells.values()) { L.sort((a, b) => b[7] - a[7]); const g = new THREE.InstancedBufferGeometry(); for (const k in base) g.setAttribute(k, base[k]); g.setIndex(idx); const f = o => new THREE.InstancedBufferAttribute(Float32Array.from(L.flatMap(q => q.slice(o, o + 4))), 4); g.setAttribute('aSpot', f(0)); g.setAttribute('aLook', f(4)); const lo = [0, 1, 2].map(k => L.reduce((m, q) => min(m, q[k]), 1e9)), hi = [0, 1, 2].map(k => L.reduce((m, q) => max(m, q[k]), -1e9));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...lo.map((v, k) => (v + hi[k]) / 2)), hypot(...lo.map((v, k) => hi[k] - v)) / 2 + .6); g.instanceCount = 0; const m = new THREE.Mesh(g, matter()); m.name = 'turf'; m.receiveShadow = true; m.visible = false; root.add(m); plots.push({ m, g, lo, hi, reach: Float32Array.from(L, q => q[7]) }); }
  // k น้อยกว่า 1 = เครื่องไม่แรง วาดเฉพาะแปลงใกล้ขึ้น   เผื่อ 6 เมตรให้กล้องที่วิ่งไปก่อนเรียกครั้งต่อไป
  function update(x, z, k = 1) { for (const { m, g, lo, hi, reach } of plots) { const d = max(0, hypot(max(lo[0] - x, x - hi[0], 0), max(lo[2] - z, z - hi[2], 0)) - 6) / k; let a = 0, b = d < far ? reach.length : 0; while (a < b) { const c = a + b >> 1; if (reach[c] > d) a = c + 1; else b = c; } g.instanceCount = a; m.visible = a > 0; } }
  return { root, update, count, far };
}
