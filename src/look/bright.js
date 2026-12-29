// หน้าที่สว่างเสมอ: ในสไตล์เซล (ink.js, face: 1) ทั้งหน้ารับแสงเป็นแผ่นเดียว ไม่มีเงาจมูกหรือเงาผมพาดหน้าเป็นรอยหยัก แบบที่อนิเมะวาด
// รูปหน้าไม่เปลี่ยน เปลี่ยนเฉพาะตอนลงสี เส้นขอบยังตามรูปหน้าจริง และสไตล์อื่นไม่โดนเลย
// ใช้ได้สองแบบ
//   (ผมแบบอนิเมะใช้ทางเดียวกัน: geometry ที่มี attribute ชื่อ litNormal ใช้แนวฉากนั้นตอนลงสีเซลเท่านั้น เงาบนผมจึงเป็นแผ่นใหญ่เรียบ ส่วนเส้นขอบยังตามปอยผมจริง)
//   ทั้งก้อนเป็นหน้า (ตา ปาก หรือหน้าของโมเดลอื่นที่แยกก้อนไว้แล้ว หันไปทาง +z): mesh.userData.face = 1 แค่นั้น
//   หน้าเป็นแค่ส่วนหนึ่งของก้อน (หัวที่มีคอติดอยู่): ใส่ attribute ชื่อ face (0..1) ให้ geometry และใช้วัสดุ real(m, null, { patch: brightFace, key: 'face' }) คอยังได้เงาคางตามจริง
import * as THREE from 'three';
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
