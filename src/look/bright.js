// หน้าที่สว่างเสมอ: ในสไตล์เซล (ink.js, face: 1) ทั้งหน้ารับแสงเป็นแผ่นเดียว ไม่มีเงาจมูกหรือเงาผมพาดหน้าเป็นรอยหยัก แบบที่อนิเมะวาด
// รูปหน้าไม่เปลี่ยน เปลี่ยนเฉพาะตอนลงสี เส้นขอบยังตามรูปหน้าจริง และสไตล์อื่นไม่โดนเลย
// ใช้ได้สองแบบ
//   (ผมแบบอนิเมะใช้ทางเดียวกัน: geometry ที่มี attribute ชื่อ litNormal ใช้แนวฉากนั้นตอนลงสีเซลเท่านั้น เงาบนผมจึงเป็นแผ่นใหญ่เรียบ ส่วนเส้นขอบยังตามปอยผมจริง)
//   ทั้งก้อนเป็นหน้า (ตา ปาก หรือหน้าของโมเดลอื่นที่แยกก้อนไว้แล้ว หันไปทาง +z): mesh.userData.face = 1 แค่นั้น
//   หน้าเป็นแค่ส่วนหนึ่งของก้อน (หัวที่มีคอติดอยู่): ใส่ attribute ชื่อ face (0..1) ให้ geometry และใช้วัสดุ real(m, null, { patch: brightFace, key: 'face' }) คอยังได้เงาคางตามจริง
import * as THREE from 'three';
// วงแสงบนผม: แถบสว่างหยักรอบหัวแบบอนิเมะ เลื่อนขึ้นลงตามมุมกล้อง หยักตามปอยผมจริง   ใส่ให้วัสดุผม material.userData.paint = HAIR_RING เห็นเฉพาะสไตล์เซลและก้อนที่มี litNormal (แนวฉากของทรงกลมรอบหัว y ขึ้น)
export const HAIR_RING = { key: 'ring', patch: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 litNormal; varying vec3 vRingN, vRingV; varying float vRingD;').replace('#include <fog_vertex>', `#include <fog_vertex>
{ mat3 rm = mat3( modelMatrix );
#ifdef USE_SKINNING
rm = rm * mat3( skinMatrix );
#endif
vec4 rp = vec4( transformed, 1. ); vRingN = litNormal; vRingV = ( isOrthographic ? vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] ) : cameraPosition - ( modelMatrix * rp ).xyz ) * rm; vRingD = dot( normal, normalize( vec3( litNormal.z + 1e-4, 0., - litNormal.x ) ) ); }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRingN, vRingV; varying float vRingD;
void hairRing( inout vec3 c ){ float l = length( vRingN ); if ( l < .5 ) return; vec3 n = vRingN / l, v = normalize( vRingV ); float e = asin( clamp( n.y, -1., 1. ) ), a = atan( n.x, n.z ), near = dot( normalize( n.xz + 1e-5 ), normalize( v.xz + 1e-5 ) ), at = .66 + .3 * asin( clamp( v.y, -1., 1. ) ) + .04 * sin( a * 8. + 1. ) + .03 * sin( a * 21. ) - .22 * vRingD * vRingD, w = .1 * smoothstep( .1, .85, near ) * ( .75 + .25 * sin( a * 13. + 2. ) ), d = abs( e - at ), q = fwidth( e ) + 1e-4;
  c = mix( c, 1. - exp( - c * 2.8 - .03 ), .8 * ( 1. - smoothstep( w - q, w + q, d ) ) * step( .004, w ) ); }`).replace('#include <color_fragment>', '#include <color_fragment>\nhairRing( diffuseColor.rgb );'); } };
// แสงบนผมที่ปั้นเป็นช่อ (clump ใน characters/blades.js): แต่ละช่อมีแสงของตัวเอง หยักเป็นฟันเลื่อย หายไปก่อนถึงขอบช่อ จึงเห็นร่องระหว่างช่อชัด   attribute strand = [ตำแหน่งขวางช่อ −1..1, ตามยาว 0..1, เลขสุ่มของช่อ]
//   ขอบช่อระบายเข้มเป็นร่อง และมีเส้นผมบางๆ ลากจากโคนกับจากปลายช่อละสองสามเส้น
export const HAIR_GLOSS = { key: 'gloss', patch: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 litNormal, strand; varying vec3 vRingN, vRingV, vStrand;').replace('#include <fog_vertex>', `#include <fog_vertex>
{ mat3 rm = mat3( modelMatrix );
#ifdef USE_SKINNING
rm = rm * mat3( skinMatrix );
#endif
vec4 rp = vec4( transformed, 1. ); vRingN = litNormal; vStrand = strand; vRingV = ( isOrthographic ? vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] ) : cameraPosition - ( modelMatrix * rp ).xyz ) * rm; }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRingN, vRingV, vStrand;
float saw( float x ){ return abs( fract( x ) - .5 ) * 2.; }
void hairGloss( inout vec3 c ){ float l = length( vRingN ), x = vStrand.x, s = vStrand.y, id = vStrand.z; if ( l < .5 || abs( x ) > 1.01 ) return; vec3 n = vRingN / l, v = normalize( vRingV ), dim = vec3( .3, .13, .11 ); float ax = fwidth( x ) + 1e-4;
  float line = 0.; for ( int k = 0; k < 3; k ++ ) { float h = fract( sin( id * 7.3 + float( k ) * 4.7 ) * 91.7 ), at = ( float( k ) - 1. ) * .52 + ( h - .5 ) * .3, top = .2 + .22 * h, low = .62 + .16 * h, w = .02 * max( 1. - s / top, 0. ) + .022 * smoothstep( low, .9, s ) * step( .3, h ); line = max( line, ( 1. - smoothstep( w, w + ax, abs( x - at * ( 1. - .25 * s ) ) ) ) * smoothstep( 0., .006, w ) ); }
  c *= mix( vec3( 1. ), dim, max( line * .7, .92 * smoothstep( .93 - ax, .965 + ax, abs( x ) ) ) );
  float e = asin( clamp( n.y, -1., 1. ) ), near = dot( normalize( n.xz + 1e-5 ), normalize( v.xz + 1e-5 ) ), at = .44 + .3 * asin( clamp( v.y, -1., 1. ) ) + .05 * sin( id * 5. ), side = ( 1. - smoothstep( .55, .9, abs( x ) ) ) * smoothstep( .15, .75, near ), q = fwidth( e ) + 1e-4;
  float up = at + side * ( .07 + .07 * saw( x * 1.7 + id ) + .04 * saw( x * 4.3 + id * 2. ) ), low = at - side * ( .05 + .13 * saw( x * 2.3 + id * 2. ) + .08 * saw( x * 5.1 + id * 3. ) );
  c = mix( c, 1. - exp( - c * 3.4 - .04 ), .86 * smoothstep( low - q, low + q, e ) * ( 1. - smoothstep( up - q, up + q, e ) ) * step( .02, side ) ); }`).replace('#include <color_fragment>', '#include <color_fragment>\nhairGloss( diffuseColor.rgb );'); } };
// ตาดำวาดในเชเดอร์สำหรับภาพใกล้: ไล่สีบนเข้มล่างสว่าง ขอบนอกเข้ม เส้นรัศมี รูม่านตา เงาเปลือกตาบน และแสงสะท้อน   attribute iris = พิกัดบนแผ่นตาดำ −1..1
export const IRIS_DRAW = { key: 'iris', patch: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iris; varying vec2 vIris;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvIris = iris;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vIris;
void irisDraw( inout vec3 c ){ float r = length( vIris ); if ( r > 1.08 ) return; float y = vIris.y, a = atan( vIris.y, vIris.x ), q = fwidth( r ) + 1e-4;
  vec3 top = c * .42, bot = mix( c, vec3( 1. ), .38 ), mid = mix( bot, top, smoothstep( -.72, .78, y ) );
  float streak = .5 + .5 * sin( a * 22. + r * 5. ) * sin( a * 9. - 1.3 ), band = smoothstep( .22, .55, r ) * ( 1. - smoothstep( .78, .96, r ) );
  mid *= mix( .86, 1.12, streak * band ); mid *= mix( 1., .22, smoothstep( .78 - q, .98 + q, r ) );
  float pupil = 1. - smoothstep( .26 - q, .4 + q, length( vIris * vec2( 1., .78 ) ) ); mid = mix( mid, mid * .12, pupil );
  mid *= mix( .52, 1., smoothstep( .08, .62, y + .12 ) );
  float h1 = 1. - smoothstep( .07, .15, length( vIris - vec2( -.3, .34 ) ) ), h2 = 1. - smoothstep( .035, .08, length( vIris - vec2( .34, -.3 ) ) );
  mid = mix( mid, vec3( 1. ), max( h1, h2 * .88 ) ); c = mid; }`).replace('#include <color_fragment>', '#include <color_fragment>\nirisDraw( diffuseColor.rgb );'); } };
// ทิศที่หน้าหันรับแสง: ไปข้างหน้าและเงยขึ้นนิดหนึ่ง แดดสูงแค่ไหนหน้าจึงยังได้แสง
export const FRONT = [0, .33, .944], BRIGHT = { value: 0 };
// ส่วนที่เป็นหน้า: ทิศผิวเป็นทิศเดียว และย้ายจุดที่ใช้หาเงาออกไปนอกแผนที่เงา จึงไม่มีเงาใครตกใส่
export const brightFace = s => { s.uniforms.uBright = BRIGHT; s.uniforms.uFaceEllipsoid ||= { value: 0 }; const at = (chunk, code) => { s.vertexShader = s.vertexShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
  at('common', 'attribute float face; attribute vec3 litNormal; uniform float uBright; uniform float uFaceEllipsoid;'); at('morphnormal_vertex', `float faceOn = max( uBright, uFaceEllipsoid ); vec3 faceN = ( uFaceEllipsoid > .5 && length( litNormal ) > .5 ) ? litNormal : vec3( ${FRONT.map(v => v.toFixed(3))} ); objectNormal = mix( objectNormal, faceN, face * faceOn );`); at('worldpos_vertex', '#ifdef USE_SHADOWMAP\nif ( face * uBright > .5 && uFaceEllipsoid < .5 ) worldPosition.y += 1e4;\n#endif'); };
const even = g => { const n = g.attributes.position.count, a = g.attributes.litNormal; if (a?.count === n) return a; const L = new Float32Array(n * 3); for (let i = 0; i < n; i++) L.set(FRONT, i * 3); g.setAttribute('litNormal', new THREE.BufferAttribute(L, 3)); return g.attributes.litNormal; };
// เปิดก่อนวาดสี แล้วเรียกฟังก์ชันที่คืนมาเพื่อกลับเป็นเหมือนเดิม   faces = ก้อนที่ติดป้าย userData.face
export function brighten(faces) { const was = []; BRIGHT.value = 1; for (const m of faces) { const a = m.geometry.attributes; if (a.face || !a.normal) continue; was.push([m, m.receiveShadow, a, a.normal]); if (m.userData.face) { m.receiveShadow = false; a.normal = even(m.geometry); } else a.normal = a.litNormal; }
  // คืนจากหลังมาหน้า: หลายก้อนใช้ geometry เดียวกันได้
  return () => { BRIGHT.value = 0; for (const [m, shadow, a, normal] of was.reverse()) { m.receiveShadow = shadow; a.normal = normal; } }; }
