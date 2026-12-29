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
// ทิศที่หน้าหันรับแสง: ไปข้างหน้าและเงยขึ้นนิดหนึ่ง แดดสูงแค่ไหนหน้าจึงยังได้แสง
export const FRONT = [0, .33, .944], BRIGHT = { value: 0 };
// ส่วนที่เป็นหน้า: ทิศผิวเป็นทิศเดียว และย้ายจุดที่ใช้หาเงาออกไปนอกแผนที่เงา จึงไม่มีเงาใครตกใส่
export const brightFace = s => { s.uniforms.uBright = BRIGHT; const at = (chunk, code) => { s.vertexShader = s.vertexShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
  at('common', 'attribute float face; uniform float uBright;'); at('morphnormal_vertex', `objectNormal = mix( objectNormal, vec3( ${FRONT.map(v => v.toFixed(3))} ), face * uBright );`); at('worldpos_vertex', '#ifdef USE_SHADOWMAP\nif ( face * uBright > .5 ) worldPosition.y += 1e4;\n#endif'); };
const even = g => { const n = g.attributes.position.count, a = g.attributes.litNormal; if (a?.count === n) return a; const L = new Float32Array(n * 3); for (let i = 0; i < n; i++) L.set(FRONT, i * 3); g.setAttribute('litNormal', new THREE.BufferAttribute(L, 3)); return g.attributes.litNormal; };
// เปิดก่อนวาดสี แล้วเรียกฟังก์ชันที่คืนมาเพื่อกลับเป็นเหมือนเดิม   faces = ก้อนที่ติดป้าย userData.face
export function brighten(faces) { const was = []; BRIGHT.value = 1; for (const m of faces) { const a = m.geometry.attributes; if (a.face || !a.normal) continue; was.push([m, m.receiveShadow, a, a.normal]); if (m.userData.face) { m.receiveShadow = false; a.normal = even(m.geometry); } else a.normal = a.litNormal; }
  // คืนจากหลังมาหน้า: หลายก้อนใช้ geometry เดียวกันได้
  return () => { BRIGHT.value = 0; for (const [m, shadow, a, normal] of was.reverse()) { m.receiveShadow = shadow; a.normal = normal; } }; }
