// ลม: ธงและใบไม้ขยับจริงในการ์ดจอ ไม่ต้องคำนวณทีละชิ้น   ผ้าใช้ attribute aWave (0 = ติดเสา, 1 = ปลายผ้า) ชิ้นที่ไม่มี aWave จะไม่ขยับ
import * as THREE from 'three';
import { LIGHT } from '../look/surface.js';
export const WIND = { value: 1 };
const PH = `float ph = 0.;
#ifdef USE_INSTANCING
ph = instanceMatrix[ 3 ].x * .23 + instanceMatrix[ 3 ].z * .31;
#endif
`;
const HEAD = `#include <common>
attribute float aWave; uniform float uTime, uWind;
// ผ้าแกว่งตามแกน x ของชิ้น คลื่นวิ่งจากเสาไปปลายผ้า ลมแรงบ้างเบาบ้าง   คืน xyz = ระยะที่ขยับ, w = ความชันของผ้า
vec4 clothAt( vec3 p, float ph ) { float t = uTime, g = uWind * ( .66 + .24 * sin( t * .43 + ph * .35 ) + .1 * sin( t * 1.13 + ph ) ), a = p.z * 4.1 - t * 5.2 + ph + p.y * .5, b = p.z * 8.6 - t * 8.4 + ph * 1.7 - p.y * .9;
  return vec4( aWave * g * ( .19 * sin( a ) + .055 * sin( b ) ), - aWave * aWave * ( .3 - .24 * g ) + aWave * .025 * sin( a * .5 + 1. ), - aWave * aWave * ( .05 + .1 * ( 1. - g ) ) , aWave * g * ( .19 * 4.1 * cos( a ) + .055 * 8.6 * cos( b ) ) ); }`;
const uni = s => { s.uniforms.uTime = LIGHT.uTime; s.uniforms.uWind = WIND; };
export function cloth(s) { uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', HEAD).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${PH}vec4 cw = aWave > 0. ? clothAt( position, ph ) : vec4( 0. ); objectNormal = normalize( objectNormal - vec3( 0., 0., objectNormal.x * cw.w ) );`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += cw.xyz;'); }
// เงาของธงต้องขยับตามผ้า
let depth; export const clothDepth = () => { if (depth) return depth; depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = s => { uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', HEAD).replace('#include <begin_vertex>', `#include <begin_vertex>\n${PH}if ( aWave > 0. ) transformed += clothAt( position, ph ).xyz;`); }; return depth; };
// ใบไม้ไหวเบาๆ ยอดไหวมากกว่าโคน
export function sway(s) { uni(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${PH}{ float t = uTime * 1.25 + ph, h = uWind * min( 1., position.y * .16 ) * .055; transformed += h * vec3( sin( t + position.y * .8 + position.z * 1.1 ) + .4 * sin( t * 2.7 + position.x * 2.3 ), .35 * sin( t * 1.9 + position.x * 1.7 ), sin( t * 1.17 + position.x * 1.2 + position.y * .5 ) ); }`); }
