// หิมะบนพื้น: ผิวหิมะที่เม็ดน้ำแข็งวับเมื่อโดนแดดหรือไฟหน้ารถ   snowSkin() ใช้กับพื้นไหนก็ได้ที่ใส่สีต่อจุดเอง (สีขาว = หิมะ สีเข้ม = หินหรือดินที่โผล่)
// หิมะเกาะบนต้นไม้ ป้าย และของข้างทาง: real(mat, ผิว, { snow: 'top' | 'needle' | 'twig' | 'bark' }) แล้วตั้ง LIGHT.uSnow = 0..1 (createWeather ตั้งให้จากช่อง white ของสภาพอากาศ)
import * as THREE from 'three';
import { real } from './surface.js';
// glint(จุดบนโลก, ทิศไปหากล้อง, จุดภาพกว้างกี่เมตร) = 0..1   แต่ละเม็ดหันคนละทาง จึงวับทีละเม็ดเมื่อกล้องขยับ ไกลออกไปรวมเป็นเม็ดใหญ่ขึ้นแต่จางลง
export const GLINT = /* glsl */`float gh( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float glint( vec3 p, vec3 v, float px ) { float l = max( 0., ceil( log2( px / .006 ) ) ), c = .012 * exp2( l ); vec2 q = p.xz / c + p.y * 3., i = floor( q ), f = fract( q ) - .5; float a = gh( i ), b = gh( i + 37.3 ); vec2 o = vec2( gh( i + 11.1 ), gh( i + 5.7 ) ) - .5; float s = fract( a * 9. + dot( v, vec3( b - .5, a - .5, o.x ) ) * 26. ); return step( .84, b ) * smoothstep( .93, 1., s ) * smoothstep( .42, .12, length( f - o * .5 ) ) * exp2( - l * .6 ); }`;
// ต่อท้ายการคิดแสง: เม็ดที่วับสว่างตามแสงที่ตกจริงตรงนั้น ในเงาจึงไม่วับ   k = โค้ด GLSL ว่าตรงนั้นวับได้แค่ไหน
export const sparkle = (s, k = '1.') => { s.fragmentShader = s.fragmentShader.replace('vec3 wN;', GLINT + '\nvec3 wN;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ vec3 gv = normalize( cameraPosition - vWP ); reflectedLight.directSpecular += reflectedLight.directDiffuse * glint( vWP, gv, length( fwidth( vWP ) ) * .7 ) * 9. * ( ${k} ); }`); };
let skin; export const snowSkin = () => skin ||= real(new THREE.MeshStandardMaterial({ name: 'snow', vertexColors: true, roughness: .92, side: THREE.DoubleSide }), 'snow', { tile: 2.7, bump: .85, vary: .55, macro: .14, rough: .2, key: 'snow-ground', patch: s => sparkle(s, 'smoothstep( .35, .7, diffuseColor.g )') });
