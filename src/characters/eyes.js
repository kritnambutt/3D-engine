// ตาจากแผ่นตา (eye-sheet.js) บนผิวหัวของตัวละคร: วาดในเชเดอร์ของวัสดุผิวหน้า ไม่มีตาข่ายเพิ่มแม้แต่ชิ้นเดียว
//   rig.js สร้างให้เองเมื่อแบบตามี sheet (EYES.anime ใน face.js)   ใช้แผ่นของตัวเอง: c.eyeSheet(ภาพ) ดูใน rig.js
import * as THREE from 'three';
import { paintSheet, pixels, frameOf, cellOf, BOX, DROP, COLS, ROWS, FLAT, CELLS } from './eye-sheet.js';
const { min, max } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, V4 = (...a) => new THREE.Vector4(...a), IRIS = .455 * 2; // ตาดำกว้างกี่ส่วนของช่อง
export const canPaint = () => typeof document !== 'undefined' && !!document.createElement;
const texture = ({ data, width, height }) => { const t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
// ตัวละครที่สีและแบบตาเหมือนกันใช้แผ่นเดียวกัน   นับคนใช้ ไม่มีใครใช้แล้วคืนหน่วยความจำ
const shared = new Map(), borrow = (key, make) => { let e = shared.get(key); if (!e) shared.set(key, e = { t: make(), n: 0 }); e.n++; return e.t; }, giveBack = key => { const e = shared.get(key); if (e && !--e.n) { e.t.dispose(); shared.delete(key); } };
const VERT_PARS = 'varying vec3 vHead; varying vec3 vSee; uniform vec4 uEyeO;', VERT = `{ vHead = vec3( position.x, position.y - uEyeO.x, position.z ) * uEyeO.y; mat3 hm = mat3( modelMatrix );
#ifdef USE_SKINNING
hm = hm * mat3( skinMatrix );
#endif
vec4 hp = vec4( transformed, 1. ); vSee = ( isOrthographic ? vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] ) : cameraPosition - ( modelMatrix * hp ).xyz ) * hm; }`;
const FRAG_PARS = /* glsl */`varying vec3 vHead; varying vec3 vSee; uniform sampler2D uEyeMap; uniform vec4 uEyeO, uEyeB, uEyeI, uNose, uBlush, uEyeC[ 2 ], uEyeG[ 2 ]; uniform vec3 uBlushC; uniform vec2 uGrid;
vec4 eyeCell( float id, vec2 p, vec2 dx, vec2 dy ){ if ( id < 0. || max( abs( p.x ), abs( p.y ) ) >= .995 ) return vec4( 0. ); vec2 c = vec2( mod( id + .5, uGrid.x ) - .5, floor( ( id + .5 ) / uGrid.x ) ), k = vec2( .5, -.5 ) / uGrid; return textureGrad( uEyeMap, ( floor( c + .5 ) + .5 ) / uGrid + p * k, dx * k, dy * k ); }
float eyeWet = 0.;
void paintEyes( inout vec3 c ){ if ( vHead.z < .02 ) return; vec2 X = dFdx( vHead.xy ), Y = dFdy( vHead.xy ); int s = vHead.x >= 0. ? 0 : 1; float side = s == 0 ? 1. : -1.;
  if ( uBlush.z > 0. ){ vec2 b = ( vec2( abs( vHead.x ), vHead.y ) - uBlush.xy ) / vec2( .0185, .0088 ); c = mix( c, uBlushC, uBlush.z * exp( - dot( b, b ) ) ); }
  mat2 R = mat2( uEyeB.z, -uEyeB.w, uEyeB.w, uEyeB.z ); vec2 m = vec2( side, 1. );
  vec2 q = R * vec2( abs( vHead.x ) - uEyeO.z, vHead.y - uEyeO.w ), p = q / uEyeB.xy; if ( max( abs( p.x ), abs( p.y ) ) < 1. ){ vec2 dx = R * ( X * m ) / uEyeB.xy, dy = R * ( Y * m ) / uEyeB.xy; vec4 id = uEyeC[ s ], g = uEyeG[ s ], w = eyeCell( id.y, p, dx, dy ), l = eyeCell( id.x, p, dx, dy );
    // ตาดำอยู่ลึกกว่าเปลือกตา มองจากข้างจึงเลื่อนเข้าหาคนดู   แสงสะท้อนเลื่อนสวนนิดหนึ่ง ตาจึงเป็นประกายเวลากล้องขยับ
    vec3 e = w.rgb; if ( w.a > .002 ){ vec2 see = clamp( vSee.xy / max( vSee.z, length( vSee ) * .35 ), -1.3, 1.3 ), z = uEyeI.xy * id.w, r = vec2( vHead.x - side * uEyeO.z, vHead.y - uEyeO.w ) - g.xy; vec2 a = ( r - see * uEyeI.z ) / z, b = ( r + see * uEyeI.w ) / z; vec4 i = eyeCell( uEyeG[ 0 ].w, a, X / z, Y / z ), h = eyeCell( id.z, b, X / z, Y / z ); e = mix( e, i.rgb, i.a ); e = mix( e, h.rgb, h.a * g.z ); }
    c = mix( c, e, w.a ); c = mix( c, l.rgb, l.a ); eyeWet = w.a * ( 1. - l.a ); }
  if ( uNose.z > 0. ){ vec2 n = vec2( vHead.x, vHead.y - uNose.x ) / uNose.yz; vec4 t = eyeCell( uEyeG[ 1 ].w, n, X / uNose.yz, Y / uNose.yz ); c = mix( c, t.rgb, t.a ); } }`;
export class SheetEyes {
  constructor() { this.u = { uEyeMap: { value: null }, uGrid: { value: new THREE.Vector2(COLS, ROWS) }, uEyeO: { value: V4(0, 1, 0, 0) }, uEyeB: { value: V4(1, 1, 1, 0) }, uEyeI: { value: V4(1, 1, 0, 0) }, uNose: { value: V4(0, 1, 0, 0) }, uBlush: { value: V4() }, uBlushC: { value: new THREE.Color() }, uEyeC: { value: [V4(), V4()] }, uEyeG: { value: [V4(), V4()] } }; this.key = null; this.own = null; this.was = [null, null];
    // แต้มลงบนวัสดุ: ใช้ได้ทั้งวัสดุรับแสงและวัสดุสีแบนของสไตล์เซล (ink.js เรียกผ่าน userData.paint)
    this.patch = s => { Object.assign(s.uniforms, this.u); const v = (c, t) => { s.vertexShader = s.vertexShader.replace(`#include <${c}>`, `#include <${c}>\n${t}`); }, f = (c, t) => { s.fragmentShader = s.fragmentShader.replace(`#include <${c}>`, `#include <${c}>\n${t}`); }; v('common', VERT_PARS); v('fog_vertex', VERT); f('common', FRAG_PARS); f('color_fragment', 'paintEyes( diffuseColor.rgb );'); f('roughnessmap_fragment', 'roughnessFactor = mix( roughnessFactor, .28, eyeWet );'); }; }
  // หัว H และแบบตาที่ปรับขนาดแล้ว E (faceKit ใน face.js)
  fit(H, E, nose = 1) { const { u } = this, a = Math.atan(E.up - E.up0); this.E = E; this.drop = DROP * E.hh / E.hh0; u.uEyeO.value.set(H.o[1], 1 / H.k, E.cu, E.cv + this.drop); u.uEyeB.value.set(BOX[0] * E.hw / E.hw0, BOX[1] * E.hh / E.hh0, Math.cos(a), Math.sin(a)); u.uEyeI.value.set(E.iris[0] / IRIS, E.iris[1] / IRIS, .0042, .0009); u.uNose.value.set(H.nv, .0092, nose ? .0069 : 0, 0); u.uBlush.value.set(.062 * E.wx, E.cy - .0055, 0, 0); }
  // สีของตัวละคร: เปลี่ยนแล้ววาดแผ่นใหม่ (ไม่กี่สิบมิลลิวินาที) แผ่นที่วาดมาเองไม่เปลี่ยนสี
  color(o, w = 256, blush) { if (blush !== undefined) this.u.uBlushC.value.setHex(blush); if (this.own) return; const key = JSON.stringify([o, w]); if (key === this.key) return; const old = this.key; this.u.uEyeMap.value = borrow(key, () => { const c = paintSheet(o, w); return texture(pixels(c, o)); }); this.key = key; if (old) giveBack(old); }
  // แผ่นของตัวเอง   image = canvas, img หรือ ImageBitmap · flat = วาดตาเต็มๆ ช่องละอารมณ์ (cols × rows เรียงตาม FLAT)   null = กลับไปใช้แผ่นที่วาดให้
  use(image, { flat = false, cols = flat ? 4 : COLS, rows = flat ? 3 : ROWS, cells } = {}) { this.own?.t.dispose(); if (!image) { this.own = null; this.key = null; this.u.uGrid.value.set(COLS, ROWS); this.was = [null, null]; return; } let c = image; if (!image.getContext) { c = document.createElement('canvas'); c.width = image.naturalWidth || image.width; c.height = image.naturalHeight || image.height; c.getContext('2d', { willReadFrequently: true }).drawImage(image, 0, 0); } const names = cells || (flat ? FLAT : CELLS); this.own = { t: texture(pixels(c, null)), flat, at: Object.fromEntries(names.map((n, i) => [n, i])) }; if (this.key) { giveBack(this.key); this.key = null; } this.u.uEyeMap.value = this.own.t; this.u.uGrid.value.set(cols, rows); }
  // ตาซ้ายขวาจากสีหน้า (toDraw ใน dials.js)   shine 0..1 ความสดของตา (0 = ตาไร้แวว)
  draw(L, { shine = 1, gleam = 0, blush = 0 } = {}) { const { u, E } = this; u.uBlush.value.z = min(1, blush) * .8; const at = this.own?.at || cellOf, flat = this.own?.flat; for (const s of [0, 1]) { const e = L[s], n = this.was[s] = frameOf(e, this.was[s]), c = u.uEyeC.value[s], g = u.uEyeG.value[s], has = n !== null, id = has ? at[n] ?? at.open ?? 0 : -1, k = clamp(e.iris, .3, 1.35); c.set(id, has && !flat ? at[n + '.white'] ?? -1 : -1, flat ? -1 : gleam > .5 ? at.gleam : at.light, k); g.set(e.x * (E.hw - E.iris[0] * .6) * .72, e.y * E.hh * .36 + E.hh * .04 - this.drop, min(1, shine) * clamp((k - .34) / .2, 0, 1), (s ? at.nose : at.iris) ?? -9); } }
  dispose() { if (this.key) giveBack(this.key); this.own?.t.dispose(); this.key = this.own = null; } }
