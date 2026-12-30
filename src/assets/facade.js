// ตึกทั้งเมืองจากผังพื้นและความสูง: ผนังเป็นแผ่นเรียบ หน้าต่าง ห้องข้างใน และหน้าร้านชั้นล่างคิดใน shader จึงเบามาก ตึกหลายพันหลังวาดได้
// const b = createBlocks(); b.add({ p: [[x, z], ...], h, base, low, look, seed, front });  scene.add(new THREE.Mesh(b.geometry(), facadeMaterial()))
//   p = มุมตึกวนให้ผนังหันออก (ไม่ต้องสนทิศ จัดให้เอง)   base = พื้นหน้าตึกสูงเท่าไร   low = ผนังลงไปถึงระดับนี้   front(กลางผนัง x, z, ทิศที่หัน nx, nz) = 0..1 ผนังนี้หันหาถนนแค่ไหน
// CITY.uCityNight = 0 กลางวัน .. 1 กลางคืนไฟเปิด
import * as THREE from 'three';
import { real } from '../look/surface.js';
const { min, max, abs, hypot, round, floor } = Math;
export const CITY = { uCityNight: { value: 0 } };
// แบบตึก: 0 หน้าต่างเจาะช่อง  1 หน้าต่างแถบยาว  2 กระจกทั้งผืน  3 อพาร์ตเมนต์มีระเบียง  4 ตึกร้านค้าซ้อนชั้น (กระจกเต็มชั้น ไฟเปิดเกือบทุกชั้น)  5 บ้าน  6 หลังคาคลุม/โกดัง
//   [สูงต่อชั้น, กว้างต่อช่อง, สัดส่วนหน้าต่างแนวนอน, แนวตั้ง, โอกาสเปิดไฟ]
export const LOOKS = [[3.4, 2.6, .52, .48, .34], [3.8, 3.2, .94, .52, .42], [4, 1.8, .95, .9, .4], [3, 3.4, .72, .74, .46], [3.6, 3.6, .9, .72, .82], [2.9, 2.8, .4, .42, .4], [4.5, 6, .5, .2, .3]];
// สีผนังจริงที่เจอบ่อย: กระเบื้องเทา ครีม น้ำตาล คอนกรีต ขาว อิฐ ดำ
export const WALLS = [0xb9b3a6, 0xa79f92, 0xc9c5ba, 0x8f8d88, 0xd6d3ca, 0x8c7460, 0x9a6a50, 0x77726a, 0xa8adb0, 0xc4b59a, 0x5a5d61, 0xb2aaa0, 0xddd9cf, 0x7e5b4a], PANELS = [0x8d959b, 0x3c4348, 0xb9bfc2, 0x5f6b73, 0xa3a7a6, 0x2c3238, 0xcfd2d0];
export const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
// เลือกแบบจากชนิดและความสูง   kind: 0 ทั่วไป 1 บ้าน 2 อพาร์ตเมนต์ 3 ร้านค้า 4 สำนักงาน 5 ราชการ/โรงเรียน 6 วัด 7 โรงแรม 8 หลังคาคลุม   busy = ย่านคึกคักแค่ไหน 0..1
export function pickLook(kind, h, area, r, busy = .5) { if (kind === 1 || h < 8 && area < 160 && busy < .6) return 5; if (kind === 2) return 3; if (kind === 6 || kind === 8) return 6; if (kind === 5) return 1; if (kind === 7) return 0; if (h > 60) return r < .7 ? 2 : 1; if (kind === 4 || h > 34) return r < .45 ? 1 : r < .8 ? 2 : 0; if (area < 520 && r < .3 + busy * .55) return 4; return r < .55 ? 3 : r < .8 ? 0 : 1; }

export function createBlocks() {
  const P = [], N = [], U = [], F = [], C = [], B = [], T = [], c = new THREE.Color(), byte = v => max(0, min(255, round(v * 255)));
  function quad(a, b, y0, y1, n, u, v0, v1, len, top, f, col, look, lit, front, s1, s2) { const o = P.length / 3; for (const [p, x, y, v] of [[a, 0, y0, v0], [b, len, y0, v0], [b, len, y1, v1], [a, 0, y1, v1]]) { P.push(p[0], y, p[1]); N.push(n[0] * 127, 0, n[1] * 127, 0); U.push(u + x, v, len, top); F.push(...f); C.push(...col, look * 32); B.push(byte(lit), byte(front), s1, s2); } T.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  return { get walls() { return P.length / 12; },
    // คืนข้อมูลผนังแต่ละด้าน ใช้ติดป้าย ระเบียง และไฟ   lift = ตัวตึกเริ่มสูงจากพื้นเท่าไร (ตึกคร่อมถนน)
    add({ p, h, base, low = base - 2, look, seed, front = () => 0, wall, lit, lift = 0 }) {
      let A = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; } const q = A > 0 ? p : [...p].reverse(), R = rng(seed * 7919 + 13), L = LOOKS[look], tone = .86 + R() * .24, pick = look === 2 || look === 6 ? PANELS : WALLS; c.set(wall ?? pick[floor(R() * pick.length)]); const col = [c.r, c.g, c.b].map(v => byte(Math.sqrt(min(1, v * tone)))), jig = .9 + R() * .22, f = [byte(L[0] * (.95 + R() * .12) / 8), byte(L[1] * jig / 10), byte(min(.98, L[2] * (.9 + R() * .2))), byte(min(.95, L[3] * (.9 + R() * .2)))], s1 = floor(R() * 256), s2 = floor(R() * 256), on = (lit ?? L[4]) * (.6 + R() * .8), out = [], roof = base + h;
      for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], dx = b[0] - a[0], dz = b[1] - a[1], len = hypot(dx, dz); if (len < .3) continue; const n = [dz / len, -dx / len], e = front((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, n[0], n[1]), y0 = lift ? base + lift : low; quad(a, b, y0, roof, n, 0, y0 - base, h, len, h, f, col, look, on, e, s1, (s2 + i * 37) % 256); out.push({ a, b, n, len, front: e }); }
      // หลังคา: ขอบกันตกสูงกว่าพื้นดาดฟ้า 0.9 เมตร
      const o = P.length / 3, k = q.map(v => new THREE.Vector2(v[0], v[1])), y = roof - (look === 5 ? 0 : .9), cap = (y, up) => { const o = P.length / 3; for (const v of q) { P.push(v[0], y, v[1]); N.push(0, up * 127, 0, 0); U.push(0, -9, 1, h); F.push(...f); C.push(...col, look * 32); B.push(0, 0, s1, s2); } for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(k, [])) up > 0 ? T.push(o + a, o + d, o + b) : T.push(o + a, o + b, o + d); }; cap(y, 1); if (lift) cap(base + lift, -1); return { q, sides: out, roof: y, wall: c.getHex(), lit: on, floor: f[0] / 255 * 8 }; },
    geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 4)); for (const [k, a] of [['aF', F], ['aP', C], ['aB', B]]) g.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(a), 4, true)); g.setIndex(T); return g; } };
}

const VERT = 'attribute vec4 aU, aF, aP, aB; varying vec4 vU, vF, vP, vB;', PASS = 'vU = aU; vF = aF; vP = aP; vB = aB;', FRAG = /* glsl */`
varying vec4 vU, vF, vP, vB; uniform float uCityNight; vec3 cityGlow = vec3( 0. ); float cityGloss = 0.;
float ch( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
vec3 cityTint( float h ) { return h < .45 ? vec3( 1., .74, .44 ) : h < .8 ? vec3( 1., .92, .78 ) : h < .95 ? vec3( .82, .93, 1. ) : vec3( .7, .8, 1.15 ); }
float inBox( float x, float a, float b, float w ) { return smoothstep( a - w, a + w, x ) - smoothstep( b - w, b + w, x ); }
// ห้องหลังกระจก: ยิงสายตาเข้าไปในกล่องกว้าง r.x สูง r.y ลึก r.z เห็นเพดาน พื้น ผนัง ขยับตามมุมมองจริง
vec3 room( vec2 p, vec3 v, vec3 r, float h, vec3 lamp ) { vec3 t = vec3( ( ( v.x > 0. ? r.x : 0. ) - p.x ) / ( abs( v.x ) < 1e-3 ? 1e-3 : v.x ), ( ( v.y > 0. ? r.y : 0. ) - p.y ) / ( abs( v.y ) < 1e-3 ? 1e-3 : v.y ), r.z / max( v.z, 1e-3 ) ); float m = min( t.x, min( t.y, t.z ) ); vec3 q = vec3( p, 0. ) + v * m; float deep = 1. - .45 * q.z / r.z;
  if ( m == t.y ) { if ( v.y > 0. ) return lamp * ( .55 + 2.4 * inBox( fract( q.x / 1.6 ), .3, .7, .05 ) * inBox( fract( q.z / 1.5 ), .25, .75, .05 ) ) * deep; return lamp * .22 * deep; }
  float sh = m == t.z ? ch( vec2( floor( q.x * 1.6 ) + h * 91., floor( q.y * 1.5 ) ) ) : .5; vec3 w = m == t.z ? mix( vec3( .75 ), vec3( .55 + .5 * sh, .5 + .35 * fract( sh * 7. ), .45 + .4 * fract( sh * 13. ) ), step( q.y, r.y * .62 ) ) : vec3( .62 ); return lamp * w * ( .42 + .4 * q.y / r.y ) * deep; }
void facade( inout vec3 col, vec3 grain ) {
  float fh = vF.x * 8., style = floor( vP.a * 7.97 + .3 ), len = vU.z, top = vU.w, seed = floor( vB.z * 255. + .5 ) + floor( vB.w * 255. + .5 ) * .279, /* ปัดให้เป็นเลขเดิมทุกจุด ไม่งั้นตัวสุ่มต่างกันทีละจุดภาพ */ front = vB.y; vec3 wall = vP.rgb * vP.rgb; vec2 px = max( fwidth( vU.xy ), vec2( 1e-4 ) ); float dist = length( vWP - cameraPosition );
  if ( vU.y < -8.5 ) { col = grain * vec3( .30, .31, .32 ); return; } // ดาดฟ้า
  col = grain * wall; if ( vU.y > top - .95 && style < 4.5 ) { col *= .92; return; }
  vec3 N = normalize( vWN ), tn = vec3( - N.z, 0., N.x ), V = normalize( vWP - cameraPosition ), v = vec3( dot( V, tn ), V.y, max( .02, - dot( V, N ) ) ); float blank = step( ch( vec2( seed, 3.1 ) ), .55 ) * step( front, .3 ) * step( style, 4.5 ) * step( .5, abs( style - 2. ) );
  float gf = style > 4.5 ? 0. : 3.9;
  if ( vU.y < gf ) { // ---------- ชั้นล่าง: หน้าร้าน ----------
    float n = max( 1., floor( len / 5.4 + .5 ) ), w = len / n, x = vU.x / w, i = floor( x ), fx = ( x - i ) * w, h = ch( vec2( i + seed, 7.7 ) ), open = step( h, .25 + front * .62 ); if ( front < .12 || len < 2.2 ) { col *= .8; return; }
    float g = inBox( fx, .28, w - .28, px.x ) * inBox( vU.y, .42, 2.86, px.y ), mull = 1. - .85 * inBox( abs( fract( fx / 1.35 ) - .5 ) * 1.35, -.1, .045, px.x ) * step( px.x, .12 );
    if ( open > .5 ) { vec3 lamp = cityTint( fract( h * 37. ) * .92 ) * ( .8 + .9 * fract( h * 91. ) ); vec3 r = px.x < .5 ? room( vec2( fx, vU.y ), v, vec3( w, 2.95, 4.2 ), h, lamp ) : lamp * .42; col = mix( col, vec3( .035 ), g ); cityGlow = r * g * mull * mix( .35, 2.1, uCityNight ); cityGloss = g; }
    else { float sl = .5 + .5 * sin( vU.y * 78. ); col = mix( col, vec3( .30, .31, .32 ) * mix( .8 + .3 * sl, .95, smoothstep( .01, .05, px.y ) ), g ); }
    float fas = inBox( vU.y, 2.95, 3.75, px.y ) * open; vec3 fc = .5 + .5 * cos( 6.283 * ( fract( h * 17. ) + vec3( 0., .33, .67 ) ) ); col = mix( col, mix( vec3( .06 ), fc * .45, step( .45, fract( h * 53. ) ) ), fas ); return; }
  if ( blank > .5 ) { col *= .9; float j = inBox( fract( vU.y / fh ), .0, .025, px.y / fh ); col *= 1. - .18 * j; return; }
  // ---------- ชั้นบน: ตารางหน้าต่าง ----------
  float bn = max( 1., floor( len / ( vF.y * 10. ) + .5 ) ), bw = len / bn, bx = vU.x / bw, fl = ( vU.y - gf ) / fh; vec2 id = vec2( floor( bx ), floor( fl ) ), f = vec2( bx, fl ) - id, d = px / vec2( bw, fh ); float fade = smoothstep( .28, .8, max( d.x, d.y ) );
  vec2 s = vF.zw, lo = vec2( ( 1. - s.x ) * .5, min( 1. - s.y - .06, .26 ) ); if ( style == 2. ) lo = vec2( .02, .06 ); if ( style == 3. ) lo.y = .04; vec2 hi = lo + s; hi.y = min( hi.y, .97 ); float ok = step( ( id.y + 1. ) * fh + gf, top - .7 );
  float win = inBox( f.x, lo.x, hi.x, d.x * .7 ) * inBox( f.y, lo.y, hi.y, d.y * .7 ) * ok, area = s.x * ( hi.y - lo.y ) * ok; float m = mix( win, area, fade );
  float hf = ch( vec2( id.y, seed + 5. ) ), hr = ch( id + seed * vec2( 1.3, 2.7 ) ), pw = style == 1. || style == 2. ? clamp( vB.x * ( .25 + 1.6 * hf ), 0., 1. ) : clamp( vB.x * 1.12, 0., 1. ), on = step( hr, pw );
  vec3 lamp = cityTint( style == 1. || style == 2. ? .5 + .5 * fract( hf * 9. ) : style == 4. ? fract( hf * 23. ) : fract( hr * 41. ) * .85 ) * ( .5 + .75 * fract( hr * 77. ) ); vec3 lit;
  if ( d.x < .12 && dist < 90. ) { float shut = step( fract( hr * 19. ), style == 3. ? .62 : style == 4. ? .12 : .3 ); vec3 r = room( f * vec2( bw, fh ), v, vec3( bw, fh, style == 4. ? 5. : 3.6 ), hr, lamp ); vec3 cu = lamp * ( .34 + .08 * sin( vU.x * 34. ) ) * ( .7 + .4 * f.y ); lit = mix( r, cu, shut ); } else lit = lamp * .38;
  // ขอบบนของช่องมีเงาจากความหนาผนัง และกรอบกลางบานหน้าต่าง
  float shade = 1. - .5 * ( 1. - smoothstep( 0., .16, ( hi.y - f.y ) * fh ) ) * ( 1. - fade ), bar = 1. - .8 * inBox( abs( f.x - .5 ) * bw, -1., .035, px.x ) * step( px.x, .1 ) * step( style, 3.5 );
  col = mix( col, vec3( .02, .026, .032 ), m ); if ( style == 2. ) { float sp = inBox( f.y, 0., .1, d.y ) * ( 1. - fade ); col = mix( col, wall * .6, sp ); } if ( style == 3. ) col *= 1. - .25 * ( 1. - m ) * ( 1. - fade );
  cityGlow = mix( lit * on * win * shade * bar, lamp * .3 * pw * area, fade ) * mix( .06, 1.05, uCityNight ); cityGloss = m * ( 1. - .6 * fade ); }`;
let mat = null; export const facadeMaterial = () => mat ||= real(new THREE.MeshStandardMaterial({ name: 'facade', color: 0xffffff, roughness: .86, metalness: 0 }), 'plaster', { tile: 3.4, bump: .18, vary: .45, macro: .3, streak: .45, foot: .2, stain: .3, key: 'facade', patch: s => { Object.assign(s.uniforms, CITY); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PASS);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>').replace('vec3 wN;', 'vec3 wN;\n' + FRAG).replace('#include <roughnessmap_fragment>', 'facade( diffuseColor.rgb, diffuseColor.rgb );\n#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .07, cityGloss );').replace('normal = normalize( mat3( viewMatrix ) * wN );', 'normal = normalize( mat3( viewMatrix ) * mix( wN, normalize( vWN ), cityGloss ) );').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cityGlow;'); } });
