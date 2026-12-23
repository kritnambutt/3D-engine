// ท้องฟ้ากลางวันของกรุงเทพฯ: ฟ้าไล่สี เมฆ และหมอกควันใกล้ขอบฟ้า ใช้ทั้งเป็นฉากหลังและเป็นแสงสะท้อนบนผิวมัน
import * as THREE from 'three';
import { cloudNoise, LIGHT } from './surface.js';
export function createSky() {
  const u = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uN: { value: cloudNoise() }, uNight: { value: 0 }, uT: LIGHT.uTime, uCover: { value: .47 }, uDisc: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 uSun; uniform sampler2D uN; uniform float uNight, uT, uCover, uDisc;
float cl( vec2 p ) { vec4 a = texture2D( uN, p ), b = texture2D( uN, p * 2.7 + .31 ), c = texture2D( uN, p * 7.1 + .7 ); return a.r * .55 + b.g * .27 + c.b * .18; }
void main() { vec3 v = normalize( d ); float h = max( v.y, 0. ), s = max( dot( v, uSun ), 0. );
 vec3 c = mix( vec3( .64, .78, .92 ), vec3( .13, .35, .76 ), pow( h, .42 ) ); c = mix( c, vec3( .07, .22, .58 ), smoothstep( .45, 1., h ) ); c += vec3( 1., .86, .62 ) * ( pow( s, 6. ) * .10 + pow( s, 64. ) * .30 );
 if ( v.y > .005 ) { vec2 p = v.xz / ( v.y + .16 ) * .085 + vec2( uT * .0006, uT * .0002 ); float n = cl( p ), e = 1. - uCover * .9; float a = smoothstep( e, e + .17, n ); vec2 q = p + uSun.xz * .022; float sh = clamp( ( cl( q ) - e ) * 3.2, 0., 1. ); vec3 k = mix( vec3( 1.24, 1.21, 1.16 ), vec3( .72, .78, .86 ), sh * .8 ); k += vec3( 1., .9, .7 ) * pow( s, 12. ) * .35 * ( 1. - sh ); c = mix( c, k, a * .93 * smoothstep( .02, .2, v.y ) ); }
 c = mix( c, vec3( .74, .82, .90 ), exp( - h * 16. ) * .9 ); c += vec3( 60., 54., 42. ) * smoothstep( .99985, .99996, s ) * uDisc;
 vec3 g = vec3( .36, .35, .31 ); if ( uDisc < .5 ) c = mix( c, g, smoothstep( .0, -.06, v.y ) );
 vec3 n = mix( vec3( .050, .055, .085 ), vec3( .012, .018, .042 ), pow( h, .5 ) ); gl_FragColor = vec4( mix( c, n, uNight ), 1. );
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.name = 'sky'; return { mesh, u };
}
// แผนที่สะท้อนจากท้องฟ้าเดียวกัน ใช้กับน้ำ กระจก และโลหะ
export function skyEnv(renderer, sky) { const p = new THREE.PMREMGenerator(renderer), s = new THREE.Scene(), q = sky.mesh.clone(); s.add(q); sky.u.uDisc.value = 0; const t = p.fromScene(s, .01, .1, 100).texture; sky.u.uDisc.value = 1; p.dispose(); return t; }
