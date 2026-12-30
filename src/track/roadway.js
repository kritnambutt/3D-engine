// ผิวถนนที่ตีเส้นเองในตัววัสดุ: คิดจากระยะตามถนนกับระยะเยื้อง เส้นจึงคมทุกระยะและไม่ต้องมีแผ่นเส้นแยก   พื้นเปียกได้ (ดู look/wet.js)
//   aR = [เยื้องจากกลางถนน, ครึ่งถนน, แนวกั้นซ้าย, แนวกั้นขวา]   aS = สี่ค่าที่ลายเส้นแต่ละแบบใช้เอง
import * as THREE from 'three';
import { real } from '../look/surface.js';
import { wetPatch } from '../look/wet.js';
// ผืนสี่เหลี่ยมจากตาราง (แถวเดินหน้าตามถนน หลักเรียงซ้ายไปขวา หน้าหงายขึ้น): vert(แถว, หลัก) คืน { p: [x, y, z], a: [ค่าของแต่ละ attr] }   attrs = [[ชื่อ, กี่ค่า], ...]
export const sheet = (rows, cols, vert, attrs) => { const p = [], n = [], a = attrs.map(() => []), idx = []; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const v = vert(i, j); p.push(...v.p); v.a.forEach((q, k) => a[k].push(...q)); if (i && j) { const o = i * cols + j; idx.push(o - cols - 1, o - cols, o - 1, o - cols, o, o - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); attrs.forEach(([k, z], i) => g.setAttribute(k, new THREE.Float32BufferAttribute(a[i], z))); g.setIndex(idx); g.computeVertexNormals(); return g; };
// marks = โค้ดตีเส้น รันก่อนคิดความเปียก   o = ค่าผิวที่อยากแก้ (color, pool, wet, และตัวเลือกของ real)   more(s) = แก้เชดเดอร์เพิ่ม
export function roadSkin(name, marks, { color = 0x4b4d50, pool = .55, wet = 1, roughness = .92, more = null, ...o } = {}) { const w = wetPatch({ k: wet, pool, key: 'road-' + name }); return real(new THREE.MeshStandardMaterial({ name, color, roughness }), 'asphalt', { tile: 3.1, bump: .55, vary: .55, macro: .28, stain: .35, ...o, key: w.key, patch: s => { w.patch(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR, aS; varying vec4 vR, vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR; vS = aS;'); s.fragmentShader = s.fragmentShader.replace('vec3 wN;', 'vec3 wN; varying vec4 vR, vS;').replace('#include <map_fragment>', '').replace('{ damp = uWet', marks + '\n{ damp = uWet'); more?.(s); } }); }
// ถนนสองเลนสวนแบบญี่ปุ่น ใช้ทั้งในอุโมงค์และบนภูเขา: เส้นขอบขาว เส้นกลางส้มห้ามแซง ร่องล้อสีเข้ม   aS = [เมตรที่, เปียกได้แค่ไหน, เห็นฟ้าแค่ไหน (0 = ในอุโมงค์), ใบไม้ข้างทาง]
export const TWO_LANE = /* glsl */`{ gDay = vS.z; vec2 px = max( fwidth( vec2( vR.x, vS.x ) ), vec2( 1e-4 ) ); float a = abs( vR.x ), w = vR.y;
  #define BAND( v, h, p ) clamp( ( ( h ) - abs( v ) ) / ( p ) + .5, 0., 1. )
  vec4 wr = texture2D( uNoise, vWP.xz * .23 ), wb = texture2D( uNoise, vWP.xz * .037 + .4 ), wc = texture2D( uNoise, vWP.zx * .61 );
  float rut = exp( - pow( ( abs( a - w * .5 ) - .74 ) / .34, 2. ) ); diffuseColor.rgb *= 1. - .17 * rut * step( a, w );
  float patchy = smoothstep( .57, .6, wb.b ) * vS.z; diffuseColor.rgb *= mix( 1., .72, patchy ); float crack = smoothstep( .03, .0, abs( wr.b - .5 ) ) * smoothstep( .45, .62, wb.r ) * vS.z; diffuseColor.rgb *= 1. - .45 * crack * smoothstep( .05, .015, px.y );
  float worn = .5 + .5 * smoothstep( .32, .56, wr.r * .6 + wc.g * .4 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .76, .76, .73 ), BAND( a - w + .14, .075, px.x ) * worn * .95 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .78, .36, .04 ), BAND( vR.x, .08, px.x ) * worn * .95 );
  float litter = vS.w * smoothstep( w - .5, w + .55, a ) * smoothstep( .47, .56, wc.r * .55 + wr.g * .45 ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( .16, .075, .025 ), vec3( .30, .17, .05 ), wc.b ), litter * .9 ); }`;
// ที่ไหนไม่เห็นฟ้า (ในอุโมงค์) แสงฟ้า แดด และภาพสะท้อนฟ้าต้องหายไปด้วย เหลือแต่ไฟ   วัสดุตั้งค่า gDay เองก่อนถึงขั้นคิดแสง (1 = กลางแจ้ง 0 = ลึกในอุโมงค์)
export const indoors = s => { s.fragmentShader = s.fragmentShader.replace('vec3 wN;', 'float gDay = 1.; vec3 wN;').replace('+ se * show + city;', '+ se * show; E = E * gDay + city;').replace('lamp * .12, 0., 1. ), 1., show );', 'lamp * .12, 0., 1. ), 1., show ) * gDay;').replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nreflectedLight.directDiffuse *= gDay; reflectedLight.directSpecular *= gDay;'); };
let two; export const twoLane = () => two ||= roadSkin('two-lane', TWO_LANE, { color: 0x505256, pool: .5, stain: .45, macro: .4, more: s => { indoors(s); s.fragmentShader = s.fragmentShader.replace('damp = uWet *', 'damp = vS.y * uWet *'); } });
