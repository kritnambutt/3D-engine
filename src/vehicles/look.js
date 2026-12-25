// วัสดุของรถทุกชิ้น: [สี, ความด้าน, ความเป็นโลหะ, เรืองแสง, เคลือบใส]
import * as THREE from 'three';
import { real } from '../look/surface.js';
export { MAT, GLASS, pack, paintBake } from './pack.js';
const c = new THREE.Color();
export function geometry(k) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(k.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(k.N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(k.C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(k.M, 4, true)); g.setIndex(new THREE.BufferAttribute(k.T, 1)); return g; }
// สีรถประจำคัน: iA สีหลัก, iB สีรอง (rgb = สี, a = ความเป็นเมทัลลิก)
const VERT = 'attribute vec4 aC, aM, iA, iB; varying vec4 vCar, vMat;', FILL = '#include <begin_vertex>\nvCar = aC.a < .2 ? vec4( aC.rgb * aC.rgb, -1. ) : aC.a < .8 ? iA : iB; vMat = aM;';
export const BRAKE = { value: 0 }; // ไฟเบรก 0 ถึง 1  shortcut: ค่าเดียวใช้ทั้งฉาก ถ้ามีรถเบรกแยกกันหลายคันต้องย้ายไปเป็นค่าประจำคัน
const carPatch = s => { s.uniforms.uBrake = BRAKE; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', FILL);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCar, vMat;\nuniform float uBrake;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = vCar.rgb;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vCar.a < 0. ? vMat.r : mix( .5, vMat.r, min( 1., vCar.a * 2. ) );').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vCar.a < 0. ? vMat.g : vCar.a;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vMat.b * 4.25;\nif ( vMat.b > .05 && vCar.r > 20. * vCar.g ) totalEmissiveRadiance += uBrake * vec3( 1.4, 0., 0. );')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = vMat.a; material.clearcoatRoughness = .085;\n#endif'); };
let solid, glass, solidLo; const list = []; const reg = m => { list.push(m); return m; };
export const carMaterial = () => solid ||= reg(real(new THREE.MeshPhysicalMaterial({ name: 'car', roughness: .5, metalness: .2, clearcoat: 1 }), null, { key: 'car', coat: true, patch: carPatch }));
// ความทึบ: โคมไฟใสสุด กระจกหน้า (glassF) ใสกว่ากระจกข้างซึ่งติดฟิล์ม กระจกดำจากโรงงาน (glassP) ทึบสุด แยกด้วยสีของวัสดุใน pack.js
let under; export const underMaterial = () => under ||= reg(real(new THREE.MeshPhysicalMaterial({ name: 'car-under', color: 0x2e2f31, roughness: .8, metalness: 0 }), null, { key: 'carunder', coat: true, patch: carPatch })); // ช่วงล่างรถจริงดำด้าน สีแยกชิ้นใช้ตอนถอดผิวดูโครงเท่านั้น
export const glassMaterial = () => glass ||= reg(real(new THREE.MeshPhysicalMaterial({ name: 'car-glass', color: 0xffffff, roughness: .02, metalness: 0, clearcoat: 1, transparent: true, depthWrite: false }), null, { key: 'carglass', coat: true, patch: s => { carPatch(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fr_ = pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 4. ); diffuseColor.a = mix( vCar.r > .5 ? .06 : vCar.r > .015 ? .24 : vCar.r > .0008 ? .5 : .84, .92, fr_ );\n#include <opaque_fragment>'); } }));
export const setEnv = (tex, k = 1) => { for (const m of list) { m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = m.userData.env !== !!tex; m.userData.env = !!tex; } };
export const paintAttr = (cars, n = cars.length) => { const A = new Float32Array(n * 4), B = new Float32Array(n * 4); cars.forEach((q, i) => putPaint(A, B, i, q)); return { A: new THREE.InstancedBufferAttribute(A, 4), B: new THREE.InstancedBufferAttribute(B, 4) }; };
export const putPaint = (A, B, i, q) => { c.set(q.c ?? 0xf2f2ef); A[i * 4] = c.r; A[i * 4 + 1] = c.g; A[i * 4 + 2] = c.b; A[i * 4 + 3] = q.met ?? .35; c.set(q.c2 ?? 0x0a0a0c); B[i * 4] = c.r; B[i * 4 + 1] = c.g; B[i * 4 + 2] = c.b; B[i * 4 + 3] = q.met2 ?? .3; };
