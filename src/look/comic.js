// ภาพการ์ตูนสำหรับเกม: วาดฉากครั้งเดียวเหมือนภาพจริง แล้วแปลงเป็นอนิเมะหรือมังงะตอนท้าย จึงเบากว่า ink.js ที่วาดฉากสองสามครั้ง และรับแสงไฟเมือง ฝน ควัน เงาสะท้อน ได้ครบ
// const comic = createComic(COMICS.anime);  film.render(scene, camera, { finish: comic })   comic.set(COMICS.manga) สลับแบบ   comic.set({ rush: 0..1 }) เส้นความเร็วรอบขอบภาพ
// เส้นขอบมาจากความลึกอย่างเดียว   ผิวที่สร้างด้วย real(..., { mark }) บอกได้ว่าเป็นอะไร: .5 = ใบไม้และหญ้า (ลงสีเป็นพุ่ม เส้นบาง)  .75 = ตัวเอก เช่นรถและคน (คมชัด เส้นหนา)
import * as THREE from 'three';
import { full, pass, NOISE } from './lens.js';
import { LIGHT } from './surface.js';
const OFF = { manga: 0, rush: 0, at: [.5, .52] };
export const COMICS = Object.fromEntries(Object.entries({
  // สีแบนเป็นชั้น เงาอมม่วง ส่วนสว่างอุ่น แสงฟุ้ง   steps = จำนวนชั้นสี  smooth = ลงสีเป็นปื้น (จุดภาพที่ความสูงจอ 1080)  line = ความหนาเส้น  vivid = ความสด
  anime: { name: 'อนิเมะ', steps: 6, smooth: 2.2, line: 1.15, ink: 0x1a1430, vivid: 1.32, lift: 1.12, wash: 0xa39bd8, warm: 0xfff0d6, glow: .8, grain: 0 },
  // ขาวดำ เม็ดสกรีนสามระดับ เส้นหมึกหนา   dot = ระยะเม็ดสกรีน  white, black = ความสว่างที่เป็นขาวล้วนและดำล้วน
  manga: { name: 'มังงะ', manga: 1, steps: 4, smooth: 2.6, line: 1.5, ink: 0x0d0c10, paper: 0xf4f0e6, vivid: 1, lift: 1.1, wash: 0xffffff, warm: 0xffffff, glow: .35, grain: .5, dot: 5.2, white: .5, black: .05 }
}).map(([k, v]) => [k, { ...OFF, paper: 0xffffff, dot: 5, white: .6, black: .1, ...v }]));
const FRAG = /* glsl */`varying vec2 vUv; uniform sampler2D tIn, tGlow, tDepth; uniform vec2 px, clip, at; uniform vec3 ink, paper, wash, warm; uniform float exposure, scale, steps, smoothK, line, vivid, lift, glow, bloom, grain, dotK, white, black, rush, beat;
${NOISE}
vec3 aces( vec3 c ) { c *= exposure / .6; const mat3 A = mat3( .59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777 ), B = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ); c = A * c; c = ( c * ( c + .0245786 ) - .000090537 ) / ( c * ( .983729 * c + .432951 ) + .238081 ); return clamp( B * c, 0., 1. ); }
vec3 enc( vec3 c ) { return mix( c * 12.92, 1.055 * pow( max( c, vec3( 1e-5 ) ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, c ) ); }
vec3 col( vec2 u ) { return enc( aces( min( texture2D( tIn, u ).rgb, vec3( 60. ) ) ) ); }
float lum( vec3 c ) { return dot( c, vec3( .3, .55, .15 ) ); }
// 1 / ระยะ: บนผิวเรียบค่านี้เปลี่ยนเป็นเส้นตรงบนจอเสมอ ผลต่างชั้นที่สองจึงเป็นศูนย์ เหลือเฉพาะขอบและรอยพับจริง ไม่ว่ามองเฉียงแค่ไหน
float inv( vec2 u ) { return 1. / clip.x - texture2D( tDepth, u ).x * ( 1. / clip.x - 1. / clip.y ); }
// ลงสีเป็นปื้น: เฉลี่ยสี่มุมรอบจุด แล้วใช้มุมที่เรียบที่สุด ลายละเอียดหายไปแต่ขอบยังคม (Kuwahara)
vec3 smear( vec2 u, float r ) { vec3 best = vec3( 0. ); float low = 0., sum = 0.; vec2 s = px * r; for ( int k = 0; k < 4; k ++ ) { vec2 d = vec2( k == 0 || k == 3 ? 1. : -1., k < 2 ? 1. : -1. ) * s; vec3 a = col( u + d * vec2( .2, .2 ) ), b = col( u + d * vec2( .95, .3 ) ), c = col( u + d * vec2( .3, .95 ) ), e = col( u + d * vec2( .85, .85 ) ), m = ( a + b + c + e ) * .25; vec4 l = vec4( lum( a ), lum( b ), lum( c ), lum( e ) ); float q = dot( l, vec4( .25 ) ), v = dot( ( l - q ) * ( l - q ), vec4( 1. ) ), w = 1. / ( 1e-4 + v * v * 900. ); best += m * w; sum += w; } return best / sum; }
void main() { vec4 raw = texture2D( tIn, vUv ); float d = inv( vUv ), z = 1. / d, mark = raw.a; bool sky = z > clip.y * .9; float leaf = sky ? 0. : smoothstep( .24, .14, abs( mark - .46 ) ), own = sky ? 0. : smoothstep( .06, .03, abs( mark - .75 ) );
  // สี
  vec3 c0 = enc( aces( min( raw.rgb, vec3( 60. ) ) ) ), c = smear( vUv, smoothK * scale * mix( mix( 1., 1.7, leaf ), .55, own ) ); c = mix( c, c0, own * .45 );
  // เส้น: ขอบของ (ระยะกระโดด) รอยพับของผิว และรอยต่อของสี
  vec2 jit = ( vec2( noise( vUv / px / ( 34. * scale ) + beat * 17.3 ), noise( vUv / px / ( 34. * scale ) + 91.7 + beat * 11.9 ) ) - .5 ) * px * scale * MANGA * 1.6, u = ( floor( ( vUv + jit ) / px ) + .5 ) * px; /* อ่านความลึกตรงกลางจุดภาพและก้าวเต็มจุดเสมอ ก้าวเป็นเศษแล้วสองข้างไม่เท่ากัน พื้นเอียงจะกลายเป็นคราบดำ */ float w = max( 1., floor( line * scale * .75 * mix( 1., 1.25, own ) + .5 ) ); vec2 a = vec2( px.x * w, 0. ), b = vec2( 0., px.y * w ); float e0 = inv( u ), e1 = inv( u + a ), e2 = inv( u - a ), e3 = inv( u + b ), e4 = inv( u - b ), top = max( e0, max( max( e1, e2 ), max( e3, e4 ) ) ), dd = max( abs( e1 + e2 - 2. * e0 ), abs( e3 + e4 - 2. * e0 ) ) / top, far = 1. / top;
  float jump = smoothstep( .02, .07, dd ), fold = smoothstep( .0011, .0024, dd / w * ( 1080. * px.y * scale + 0. ) ) * smoothstep( 70., 25., far );
  vec3 c1 = col( u + a ), c2 = col( u - a ), c3 = col( u + b ), c4 = col( u - b ); float dl = max( abs( lum( c1 ) - lum( c2 ) ), abs( lum( c3 ) - lum( c4 ) ) ), dc = max( distance( c1, c2 ), distance( c3, c4 ) ), tint = smoothstep( .2, .42, max( dl, dc * .6 ) ) * smoothstep( 45., 12., far );
  float I = max( jump * mix( 1., .45, smoothstep( 60., 400., far ) ), max( fold * .8, tint * .7 ) * ( 1. - leaf ) ); I *= mix( 1., .5 * smoothstep( 50., 14., far ), leaf ); if ( sky ) I *= .8;
  float L = lum( c );
#if MANGA > 0
  float t = clamp( ( L - black ) / ( white - black ), 0., 1. ); t = pow( t, .8 ); vec2 g = vUv / px / ( dotK * scale ) * 6.2832; g = mat2( .7071, -.7071, .7071, .7071 ) * g; float cell = .5 + .25 * ( cos( g.x ) + cos( g.y ) ), lv = t > .74 ? 0. : t > .48 ? .13 : t > .27 ? .32 : t > .1 ? .6 : 1., aa = .9 / dotK / scale * 1.2, tone = lv >= 1. ? 1. : lv <= 0. ? 0. : smoothstep( 1. - lv - aa, 1. - lv + aa, cell ); if ( sky ) tone *= smoothstep( .75, .3, L );
  vec3 res = mix( paper, ink, tone );
  // ในที่มืดกลับเป็นเส้นขาวบนดำ รถและคนจึงไม่จมหาย
  float dark = smoothstep( .12, .04, t ) * mix( 1., .35, leaf ); res = mix( res, mix( ink, paper * .92, dark ), I * mix( 1., .8, dark ) );
#else
  float n = steps, q = L * n, f = fract( q ), aa = clamp( fwidth( q ) * .8, .03, .3 ), Lq = ( floor( q ) + smoothstep( .5 - aa, .5 + aa, f ) + .18 ) / n; Lq = mix( Lq, L, sky ? .85 : .25 ); vec3 res = c * min( Lq / max( L, .02 ), 2.2 ); res = mix( vec3( lum( res ) ), res, vivid ); float hi = smoothstep( .22, .6, Lq ); res *= mix( mix( vec3( 1. ), wash, .5 ), mix( vec3( 1. ), warm, .8 ), hi ) * lift; res = clamp( res, 0., 1. );
  res = mix( res, res * res * .18 + ink * .82, I );
#endif
  if ( bloom > 0. ) { vec3 h = enc( aces( texture2D( tGlow, vUv ).rgb * bloom ) ); res = 1. - ( 1. - res ) * ( 1. - h * glow ); }
  // เส้นพุ่งจากจุดที่รถมุ่งไป ยาวเข้ามาตามความเร็ว สลับชุดหลายครั้งต่อวินาทีเหมือนวาดใหม่ทุกภาพ
  if ( rush > 0. ) { vec2 p = ( vUv - at ) / px / 1080. / scale * vec2( .72, 1. ); float R = length( p ), an = ( atan( p.y, p.x ) / 6.28318 + .5 ) * 150., i = floor( an ), h = hash( vec2( i, 3. + beat ) ), from = mix( .82, .4, rush ) + .3 * hash( vec2( i, 9. + beat ) ), wd = smoothstep( from, from + .6, R ) * ( .12 + .5 * h ) * step( .42, h ); float k = smoothstep( wd * .5 + .04, wd * .5 - .04, abs( fract( an ) - .5 ) ) * step( .002, wd ); res = mix( res, MANGA > 0. ? ( lum( res ) > .5 ? ink : paper ) : vec3( 1. ), k * ( MANGA > 0. ? .92 : .42 ) ); }
  res *= 1. - grain * .1 * ( noise( vUv / px / scale ) - .3 ); gl_FragColor = vec4( res, 1. ); }`.replaceAll('* MANGA *', '* float( MANGA ) *').replaceAll('MANGA > 0. ?', 'MANGA > 0 ?');
const rgb = h => { const c = new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace); return new THREE.Vector3(c.r, c.g, c.b); };
export function createComic(opts = COMICS.anime) { const o = { ...COMICS.anime, ...opts }, NUM = ['exposure', 'scale', 'steps', 'smoothK', 'line', 'vivid', 'lift', 'glow', 'bloom', 'grain', 'dotK', 'white', 'black', 'rush', 'beat'], U = { tIn: { value: null }, tGlow: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2() }, clip: { value: new THREE.Vector2() }, at: { value: new THREE.Vector2() }, ink: { value: null }, paper: { value: null }, wash: { value: null }, warm: { value: null }, ...Object.fromEntries(NUM.map(k => [k, { value: 0 }])) }, mats = [0, 1].map(MANGA => full(U, FRAG, { MANGA }));
  return { options: o, set(v) { Object.assign(o, v); return this; }, begin() { LIGHT.uMark.value = 1; }, dispose() { for (const m of mats) m.dispose(); },
    // film.js เรียกหลังวาดฉากเสร็จ
    draw(renderer, { color, depth, glow, bloom, width, height, camera, time }, to = null) { LIGHT.uMark.value = 0; for (const k of ['steps', 'line', 'vivid', 'lift', 'glow', 'grain', 'white', 'black', 'rush']) U[k].value = o[k]; for (const k of ['ink', 'paper', 'wash', 'warm']) U[k].value = rgb(o[k]); U.smoothK.value = o.smooth; U.dotK.value = o.dot; U.at.value.set(...o.at); U.tIn.value = color; U.tDepth.value = depth; U.tGlow.value = glow; U.bloom.value = glow ? bloom : 0; U.px.value.set(1 / width, 1 / height); U.scale.value = height / 1080; U.clip.value.set(camera.near, camera.far); U.exposure.value = renderer.toneMappingExposure; U.beat.value = Math.floor(time * 10) % 97; pass(renderer, mats[o.manga ? 1 : 0], to); } }; }
