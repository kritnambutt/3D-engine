// แดดและเงา: เงาหยาบทั้งย่าน + เงาคมตามตัวผู้ชมในระยะใกล้ และแสงฟ้า/แสงสะท้อนที่คำนวณไว้แล้วจาก data/<ย่าน>.light.bin
import * as THREE from 'three';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import { LIGHT } from './surface.js';
import { un85 } from './b85.js';
const C = THREE.ShaderChunk; // แดดดวงเดียวแต่มีเงาสองระยะ: ดวงที่สองใช้เฉพาะแผนที่เงา
if (C.fog_fragment) { // ปรับครั้งเดียว (ปรับแล้วช่องนี้ว่าง) ห้ามเช็กจากชื่อตัวแปรในเชเดอร์ เพราะ three 0.186 ขึ้นไปมีคำว่า sunShadow ของตัวเอง
  C.tonemapping_fragment = C.fog_fragment + '\n' + C.tonemapping_fragment; C.fog_fragment = ''; // หมอกต้องผสมก่อนปรับโทน สีจึงต่อกับขอบฟ้าพอดี
  C.opaque_fragment = 'outgoingLight = min( max( vec3( 0. ), outgoingLight ), vec3( 300. ) ); if ( any( isnan( outgoingLight ) ) ) outgoingLight = vec3( 0. );\n' + C.opaque_fragment; // จุดสว่างเกินช่วงตัวเลขลามเป็นรอยดำตอนย่อภาพ (แสงฟุ้ง ภาพสะท้อน)
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_DIR_LIGHTS; i \+\+ \)[\s\S]*?#pragma unroll_loop_end/, `directionalLight = directionalLights[ 0 ]; getDirectionalLightInfo( directionalLight, directLight );
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
	if ( receiveShadow ) { vec3 sunShadow = vDirectionalShadowCoord[ 1 ].xyz; float d = max( abs( sunShadow.x - .5 ), abs( sunShadow.y - .5 ) ), k = smoothstep( .40, .49, d ), a = 1., b = 1.;
	if ( k < 1. ) a = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1., directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );
	if ( k > 0. ) b = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1., directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
	directLight.color *= mix( a, b, k ); }
	#endif
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`);
}
export const SUN = { az: 72, el: 43, E: 5.2 }; // เช้าราว 9 โมงครึ่ง: แดดเข้าหน้าอาคารฝั่งตะวันออกและเหนือ
export const sunDir = ({ az, el } = SUN) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
export function createSun(scene, center, half, big = 4096) {
  const mk = (n, h) => { const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(n, n); Object.assign(l.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 20, far: 1100 }); l.shadow.autoUpdate = false; scene.add(l, l.target); return l; };
  const far = mk(big, half), near = mk(2048, 42); far.shadow.bias = -.0005; far.shadow.normalBias = .3; near.shadow.bias = -.0002; near.shadow.normalBias = .05; near.shadow.radius = 1.6;
  let dir = sunDir(); const at = new THREE.Vector3(1e9, 0, 0), q = new THREE.Vector3();
  const place = (l, c) => { l.target.position.copy(c); l.position.copy(dir).multiplyScalar(520).add(c); l.target.updateMatrixWorld(); l.updateMatrixWorld(); l.shadow.needsUpdate = true; };
  return { far, near, setDir(d) { dir = d; place(far, center); at.x = 1e9; },
    // เงาใกล้ขยับตามผู้ชมทีละช่วง จึงไม่ต้องวาดใหม่ทุกเฟรม
    follow(cam, fwd, h) { const s = Math.max(42, Math.min(130, h * 1.5)); q.copy(cam).addScaledVector(fwd, s * .55); q.y = Math.max(0, Math.min(cam.y - 2, 40)); if (Math.abs(near.shadow.camera.right - s) > s * .3) { Object.assign(near.shadow.camera, { left: -s, right: s, top: s, bottom: -s }); near.shadow.camera.updateProjectionMatrix(); } else if (q.distanceTo(at) < near.shadow.camera.right * .22) return false; at.copy(q); place(near, q); return true; } };
}
// ---------- แสงที่คำนวณไว้ ----------
let cpu = null; export function loadLight(b) {
  const z = unzlibSync(un85(b)), hl = new DataView(z.buffer, z.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(z.subarray(4, 4 + hl))); let o = 4 + hl;
  const vol = ([x, y, w]) => { const n = x * y * w, d = new Uint8Array(n * 4); for (let c = 0; c < 4; c++) { let p = 0; for (let i = 0; i < n; i++) { p = (p + z[o++]) & 255; d[i * 4 + c] = p; } } const t = new THREE.Data3DTexture(d, x, y, w); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return { t, d, n: [x, y, w] }; };
  const A = vol(H.a), B = vol(H.b); LIGHT.uVolA.value = A.t; LIGHT.uVolB.value = B.t; LIGHT.uVolMin.value.set(...H.min); LIGHT.uVolSize.value.set(...H.size); LIGHT.uVolOn.value = 1; cpu = { A, B, H };
}
// ความสว่างรอบตัวผู้ชม ใช้ปรับรูรับแสงเหมือนตาคน (1 = กลางแจ้ง)
export function lightAt(p) { if (!cpu) return 1; const { A, B, H } = cpu, q = [p.x, p.y, p.z].map((v, i) => (v - H.min[i]) / H.size[i]); if (q.some(v => v < 0 || v > 1)) return 1; const pick = V => { const [i, j, k] = q.map((v, a) => Math.min(V.n[a] - 1, Math.floor(v * V.n[a]))); return ((k * V.n[1] + j) * V.n[0] + i) * 4; }; const a = A.d[pick(A)] / 255, b = pick(B), g = c => (B.d[b + c] / 255) ** 2; return a * 1.1 + (g(0) + g(1) + g(2)) / 3 * 2 * LIGHT.uBounce.value + g(3) * 4; }
