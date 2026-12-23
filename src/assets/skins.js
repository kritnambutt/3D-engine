// คลังผิว: หยิบไปทาอะไรก็ได้ด้วย skin(id, {color, ...}) ลายปูตามขนาดจริงเป็นเมตรโดยไม่ต้องทำ UV
// ภาพผิวมาจาก Meshy (CC0) ใน data/skins/<surface>.webp ถ้ายังไม่มีไฟล์จะใช้ลายสำรองที่สร้างจากสูตร
import * as THREE from 'three';
import { real, LIGHT, cloudNoise } from '../look/surface.js';
export const SKINS = [
  { id: 'asphalt', name: 'ยางมะตอย', cat: 'พื้น', surface: 'asphalt', color: 0x5d6063, o: { tile: 3.2, bump: .6, vary: .7, macro: .25, stain: .3 } },
  { id: 'plaza', name: 'กรวดล้างสีเทา ร่องทุก 5 ม.', cat: 'พื้น', surface: 'aggregate', color: 0x8a8882, o: { tile: 1.6, bump: .6, vary: .75, macro: .4, stain: .5, joint: [5, 5, .06, .16], jointColor: 0xb5b2a8 } },
  { id: 'steps', name: 'กรวดล้างสีน้ำตาล (ขั้นบันได)', cat: 'พื้น', surface: 'aggregate', color: 0x9b8a78, o: { tile: 1.3, bump: .5, vary: .7, macro: .3, stain: .4 } },
  { id: 'concrete', name: 'คอนกรีตขัดเรียบ มีรอยเก่า', cat: 'พื้น', surface: 'concrete', color: 0xb9b5aa, o: { tile: 4, bump: .45, vary: .55, macro: .22, stain: .22, streak: .4, foot: .4 } },
  { id: 'paving', name: 'กระเบื้องทางเท้าสีเทา', cat: 'พื้น', surface: 'paving', color: 0xbdb8ac, o: { tile: 2.4, bump: .6, vary: .7, macro: .4, stain: .5, fallback: { joint: [.4, .4, .02, .18] } } },
  { id: 'blocks', name: 'บล็อกปูพื้น', cat: 'พื้น', surface: 'blocks', color: 0xa9a59c, o: { tile: 2, bump: .7, vary: .7, macro: .4, stain: .4, fallback: { joint: [.2, .1, .012, .25] } } },
  { id: 'terrazzo', name: 'กระเบื้องหินขัดครีม', cat: 'พื้น', surface: 'terrazzo', color: 0xcfc6b2, o: { tile: 2.4, bump: .25, vary: .7, macro: .2, stain: .3, rough: .3, fallback: { joint: [.6, .6, .012, .1] } } },
  { id: 'court', name: 'ไม้เมเปิล (สนามในร่ม)', cat: 'พื้น', surface: 'wood', color: 0xd9a566, o: { tile: 2.4, bump: .15, vary: .8, macro: .12, rough: .3, fallback: { joint: [1.2, .08, .006, .16] } } },
  { id: 'turf', name: 'หญ้าสนามฟุตบอล', cat: 'ธรรมชาติ', surface: 'turf', color: 0x52793a, o: { tile: 2.2, bump: .7, vary: .7, macro: .35 } },
  { id: 'lawn', name: 'สนามหญ้าทั่วไป', cat: 'ธรรมชาติ', surface: 'lawn', color: 0x62793f, o: { tile: 3, bump: .8, vary: .85, macro: .7, patchy: true } },
  { id: 'dirt', name: 'ดินอัด', cat: 'ธรรมชาติ', surface: 'dirt', color: 0xa39378, o: { tile: 4, bump: .7, vary: .8, macro: .6 } },
  { id: 'sand', name: 'ทรายชายหาด', cat: 'ธรรมชาติ', surface: 'sand', color: 0xdcc79c, o: { tile: 3, bump: .7, vary: .6, macro: .3 } },
  { id: 'paint', name: 'ผนังฉาบปูนทาสี', cat: 'ผนัง', surface: 'plaster', color: 0xe8e3d6, o: { tile: 3, bump: .35, vary: .6, macro: .22, streak: .28, foot: .5, stain: .25 } },
  { id: 'panel', name: 'แผ่นคอนกรีตสำเร็จ', cat: 'ผนัง', surface: 'panel', color: 0xc3c1ba, o: { tile: 4, bump: .5, vary: .7, macro: .3, streak: .6, foot: .4 } },
  { id: 'alu', name: 'แผ่นอะลูมิเนียมสีเงิน มีรอยต่อ', cat: 'ผนัง', surface: 'plaster', color: 0xcfd3d6, o: { tile: 4, bump: .06, vary: .1, macro: .06, streak: .05, foot: .05, stain: 0, joint: [2.4, 1.2, .022, .07], jointColor: 0x7d8286 } },
  { id: 'soffit', name: 'ท้องพื้นคอนกรีต', cat: 'ผนัง', surface: 'concrete', color: 0xb1aca0, o: { tile: 4, bump: .35, vary: .45, macro: .25, stain: .15, joint: [2.4, 1.2, .012, .1], jointColor: 0x87837a } },
  { id: 'sheet', name: 'หลังคาแผ่นลอน', cat: 'หลังคา', surface: 'sheet', color: 0xb4b9b9, o: { tile: 3, bump: .8, vary: .7, macro: .35, streak: .5, rough: .4 } },
  { id: 'rooftile', name: 'กระเบื้องหลังคาดินเผา', cat: 'หลังคา', surface: 'rooftile', color: 0x9c5a40, o: { tile: 2.4, bump: .8, vary: .8, macro: .4, fallback: { joint: [.33, .4, .03, .3], jointColor: 0x5a3425 } } },
  { id: 'pooltile', name: 'กระเบื้องสระสีฟ้า', cat: 'กระเบื้อง', surface: 'pooltile', color: 0x8ccfe0, o: { tile: 1.6, bump: .3, vary: .6, macro: .1, rough: .3, fallback: { joint: [.2, .2, .012, .14], jointColor: 0xdfeef0 } } },
  { id: 'poolline', name: 'กระเบื้องสระสีน้ำเงินเข้ม', cat: 'กระเบื้อง', surface: 'poolline', color: 0x1d3f74, o: { tile: 1.6, bump: .3, vary: .6, macro: .1, rough: .3, fallback: { joint: [.2, .2, .012, .14], jointColor: 0x8fa8c0 } } },
  { id: 'walltile', name: 'กระเบื้องผนัง', cat: 'กระเบื้อง', surface: 'plaster', color: 0xdfe3e1, o: { tile: 3, bump: .2, vary: .4, macro: .1, joint: [.3, .3, .008, .08], jointColor: 0xb9bdbb } },
  { id: 'bark', name: 'เปลือกไม้', cat: 'ธรรมชาติ', surface: 'bark', color: 0x7a6a58, o: { tile: 1.4, bump: 1, vary: .8, macro: .2, foot: .3 } },
  { id: 'palmbark', name: 'เปลือกต้นปาล์ม', cat: 'ธรรมชาติ', surface: 'palmbark', color: 0x9a9284, o: { tile: 1.2, bump: .9, vary: .7, macro: .2, foot: .3 } },
];
const by = Object.fromEntries(SKINS.map(s => [s.id, s]));
// over = ตัวเลือกของผิวที่อยากแก้ (color, tile, joint, streak ...), m = ตัวเลือกของวัสดุ (roughness, metalness ...)
export function skin(id, over = {}, m = {}) { const s = by[id]; if (!s) throw Error('ไม่มีผิวชื่อ ' + id); const { color = s.color, ...o } = over; return real(new THREE.MeshStandardMaterial({ name: id, color, roughness: .9, side: THREE.DoubleSide, ...m }), s.surface, { ...s.o, ...o }); }
export const plain = (color, m = {}) => real(new THREE.MeshStandardMaterial({ color, roughness: .8, side: THREE.DoubleSide, ...m }), null);

// ผิวน้ำ: คลื่นเล็กๆ ขยับตามเวลา สะท้อนฟ้ามากขึ้นเมื่อมองเฉียง
export const water = (color, m = {}, wave = .5) => real(new THREE.MeshStandardMaterial({ name: 'water', color, roughness: .06, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.5, ...m }), null, { key: 'water' + wave, patch: s => { LIGHT.uNoise.value ||= cloudNoise(); s.fragmentShader = s.fragmentShader.replace('varying vec3 vWP;', 'uniform sampler2D uNoise; uniform float uTime;\nvarying vec3 vWP;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 p = vWP.xz * .16, t = vec2( uTime * .016, uTime * .011 ); vec2 a = texture2D( uNoise, p + t ).rg - .5, b = texture2D( uNoise, p.yx * 2.3 - t * 1.7 ).gb - .5; normal = normalize( mat3( viewMatrix ) * normalize( vec3( ( a.x + b.x ) * ${wave.toFixed(2)}, 1., ( a.y + b.y ) * ${wave.toFixed(2)} ) ) ); }`).replace('#include <opaque_fragment>', 'if ( diffuseColor.a < 1. ) diffuseColor.a = mix( diffuseColor.a, .92, pow( 1. - abs( dot( normal, normalize( vViewPosition ) ) ), 4. ) );\n#include <opaque_fragment>'); } });
