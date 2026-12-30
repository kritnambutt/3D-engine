// พื้นเปียก: ผิวเข้มขึ้นและมันขึ้น น้ำขังเป็นแอ่งตามแอ่งของพื้น เงาสะท้อนยืดเป็นเส้นบนผิวขรุขระและคมในแอ่งน้ำ
// WET.uWet = 0 แห้ง .. 1 เปียกเต็มที่   ใช้กับวัสดุพื้นไหนก็ได้: real(mat, 'asphalt', { ...wetPatch() })
// ภาพสะท้อนมาจาก createMirror (mirror.js) ถนนชันใช้ได้: หยิบภาพตามทิศที่แสงสะท้อนจริง ไม่ใช่ตามจุดบนพื้น
import { MIRROR } from './mirror.js';
export const WET = { uWet: { value: 0 }, uRainK: { value: 0 } }; // uRainK = ฝนกำลังตกแรงแค่ไหน ทำวงน้ำกระเพื่อมในแอ่ง
const PARS = /* glsl */`uniform sampler2D uRefl; uniform mat4 uReflM; uniform vec4 uReflK; uniform float uWet, uRainK, uTime; float pud = 0., damp = 0.; vec2 rip = vec2( 0. );
float wh( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
// วงน้ำจากเม็ดฝน: แต่ละช่องตกไม่พร้อมกัน วงขยายแล้วจาง
vec2 drops( vec2 p, float t ) { vec2 g = floor( p ), n = vec2( 0. ); for ( int j = 0; j < 2; j ++ ) for ( int i = 0; i < 2; i ++ ) { vec2 c = g + vec2( i, j ) + floor( fract( p ) - .5 ), o = vec2( wh( c ), wh( c + 7.3 ) ); float k = t + o.x * 5.; c += .2 + .6 * vec2( wh( c + floor( k ) ), wh( c + floor( k ) + 3.1 ) ); vec2 d = p - c; float r = length( d ), f = fract( k ), w = ( r - f * .75 ) * 22.; n += d / max( r, .01 ) * sin( w ) * exp( - w * w * .12 ) * ( 1. - f ) * ( 1. - f ); } return n; }`;
// k = เปียกได้แค่ไหน (0..1)  pool = แอ่งน้ำมากน้อย (0..1)
// mask = โค้ด GLSL ที่ให้ค่าแอ่งน้ำเอง 0..1 (แทนแอ่งสุ่ม) เช่นร่องล้อบนถนนดินที่น้ำขังจริง   soft = ตรงที่เปียกแต่ไม่ใช่แอ่ง ลบรอยนูนออกแค่ไหน   dark = สีเข้มลงเหลือกี่เท่า [เปียก, แอ่ง]   sheen = ความด้านของผิวเปียก   fade = โค้ด GLSL ลดความเปียกเป็นบางจุด 0..1
export const wetPatch = ({ k = 1, pool = .5, key = '', mask = '', soft = .5, dark = [.52, .34], sheen = .36, fade = '1.' } = {}) => ({ key: 'wet' + k + pool + key, patch: s => { Object.assign(s.uniforms, MIRROR, WET); s.fragmentShader = s.fragmentShader
  .replace('vec3 wN;', 'vec3 wN;\n' + PARS)
  .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{ damp = uWet * ${k.toFixed(2)} * smoothstep( .8, .96, vWN.y ) * ( ${fade} ); if ( damp > 0. ) { float a = texture2D( uNoise, vWP.xz * .027 + .13 ).r * .6 + texture2D( uNoise, vWP.zx * .11 ).g * .4, e = ${(.62 - pool * .2).toFixed(3)}; pud = ${mask || 'smoothstep( e, e + .07, a )'} * damp; float far = length( vWP - cameraPosition );
  if ( uRainK > 0. && far < 40. ) rip = ( drops( vWP.xz * 3.1, uTime * 1.7 ) + drops( vWP.zx * 4.7 + 9., uTime * 1.9 + 3. ) ) * uRainK * smoothstep( 40., 14., far ) * mix( .10, 1., pud );
  diffuseColor.rgb *= mix( 1., mix( ${dark[0].toFixed(3)}, ${dark[1].toFixed(3)}, pud ), damp ); roughnessFactor = mix( roughnessFactor, mix( ${sheen.toFixed(3)}, .05, pud ), damp ); } }`)
  // แอ่งน้ำผิวเรียบ: ไม่ใช้รอยนูนของพื้น และเมื่อมีภาพสะท้อนจริงแล้วไม่เอาภาพสะท้อนรวมมาซ้อน (ไม่งั้นขอบแอ่งเป็นเม็ดทราย)
  .replace('#include <lights_fragment_begin>', `normal = normalize( mix( normal, nonPerturbedNormal, max( pud, damp * ${soft.toFixed(2)} ) ) );\n#include <lights_fragment_begin>`)
  .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\nif ( uReflK.x > 0. ) radiance *= mix( 1., .45 * ( 1. - pud ), damp );\n#endif')
  .replace('#include <opaque_fragment>', `if ( uReflK.x > 0. && damp > 0. ) { vec3 wv = normalize( vWP - cameraPosition ), wn = normalize( vWN ), rr = reflect( wv, wn ); vec2 tilt = ( sN.rg * 2. - 1. ) * ( 1. - pud ) * .02 + rip * .04; rr = normalize( rr + vec3( tilt.x, 0., tilt.y ) ); vec4 rp = uReflM * vec4( vWP + rr * 16., 1. ); vec2 ru = clamp( rp.xy / rp.w, .001, .999 );
  float fr = pow( 1. - clamp( - dot( wv, wn ), 0., 1. ), 5. ), rf = mix( ${(sheen > .4 ? .03 : .10).toFixed(2)} + ${(sheen > .4 ? .3 : .55).toFixed(2)} * fr, .15 + .83 * fr, pud ) * damp, rl = max( mix( 3.2, .5, pud * pud ), min( 4., log2( max( 1., dot( fwidth( ru ) / uReflK.zw, vec2( .6 ) ) ) ) ) ) /* ผิวกระเพื่อมถี่กว่าจุดภาพ = ใช้ภาพเบลอขึ้น ไม่เป็นเม็ดทราย */, rs = exp2( rl ); vec3 rc = vec3( 0. ); float rw = 0.; for ( int i = -4; i <= 4; i ++ ) { float t = float( i ), g = exp( - t * t * .11 ); rc += textureLod( uRefl, ru + vec2( 0., t * mix( 2.6, .25, pud ) ) * rs * uReflK.zw, rl ).rgb * g; rw += g; } outgoingLight = outgoingLight * ( 1. - rf ) + min( rc / rw, vec3( 24. ) ) * rf; }
#include <opaque_fragment>`); } });
