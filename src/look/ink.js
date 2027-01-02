// ลายเส้นหมึก: วาดฉากเดิมใหม่ให้เหมือนการ์ตูนสยองขวัญ ไม่ต้องแก้วัสดุหรือโมเดล
// 1 วาดฉากตามปกติลงภาพกลาง  2 วาดซ้ำเก็บทิศของผิว  3 รวมเป็นเส้นขอบ เส้นแรเงาที่เกาะผิว เงาดำทึบ และกระดาษ
// createInk(renderer, { ...INKS.manga }) แล้วเรียก ink.render(scene, camera, เวลาเป็นวินาที) แทน renderer.render
import * as THREE from 'three';
import { NOISE, createBeams, createLens, full, pass } from './lens.js'; import { brighten } from './bright.js';
// ค่าที่ปิดไว้ก่อน ทุกแบบเริ่มจากชุดนี้ สลับแบบแล้วจึงไม่มีของเก่าค้าง
const OFF = { cel: 0, face: 0, shade: null, glow: 0, invert: 0, focus: null, edge: 0, hue: null, mute: 0, tinge: 0, fog: 0, fogTop: 0, beam: 0, dof: null, blur: 0, bend: 0, tape: 0, hole: 0, tone: 0, kinds: null };
export const INKS = Object.fromEntries(Object.entries({
  // หมึกดำบนกระดาษ   keep = [เริ่ม, เต็ม] เก็บสีที่สดเกินช่วงนี้ เช่น [.6, .8]   hue = [สี 0..1, ความกว้าง] เก็บเฉพาะโทนนั้น เช่น [0, .05] แดง
  manga: { name: 'มังงะขาวดำ', paper: 0xf1ede2, ink: 0x0b0a0c, color: 0, keep: [2, 3], line: 1.25, hatch: 1, black: .05, white: .62, gamma: 1, grain: .5, boil: 8, rim: .8 },
  // หมึกสยองแบบมีสี: สีหม่นหมอง เงาอมน้ำเงินเขียว หมอก ลำแสง แสงฟุ้ง   ใส่ dof และ blur ตามฉาก
  dread: { name: 'หมึกหม่นมีสี', paper: 0xefe6d2, ink: 0x080b10, color: 1, keep: [0, 1], line: 1.15, hatch: .72, black: .02, white: .46, gamma: .9, grain: .5, boil: 8, rim: .35, wash: 0x55707e, tinge: .6, mute: .5, cool: 0x1f3a42, high: 0xe2cf9c, glow: .5, fog: .03, fogC: 0x2b3d40, fogTop: 3, beam: 1 },
  // แฟ้มคดี: ลายเส้นวาดมือโทนน้ำตาลแบบหนังสืบสวนยุค 1930 ใช้กับเรื่องเล่าคดี   tone = ย้อมทั้งภาพเข้าหา toneC (0 = ไม่ย้อม)
  case: { name: 'แฟ้มคดี', paper: 0xf0e4cb, ink: 0x0b0907, color: 1, keep: [0, 1], line: 1.15, hatch: .8, black: .02, white: .54, gamma: .92, grain: .6, boil: 8, rim: .35, wash: 0x7a6552, tinge: .55, mute: .5, cool: 0x2a2620, high: 0xe2cf9c, tone: .45, toneC: 0x86684a, glow: .35, fog: .02, fogC: 0x2a2620, fogTop: 3, beam: .7, edge: .3 },
  // สีแบนสองสามชั้นแบบเซลอนิเมะ แสงฟุ้ง ไม่มีเส้นแรเงา   tones = [เงา/กลาง, กลาง/สว่าง] เทียบกับแสงที่ตกบนผิว
  // face = หน้าคนสว่างเป็นแผ่นเดียวเสมอ ไม่มีเงาจมูกหรือเงาผมพาดหน้า (0 = ปิด)   shade = สีที่คูณตรงที่เป็นเงา แยกตามผิว ผม ผ้า ผ้าสีเข้ม (dark) และของแข็ง   ดูการติดป้ายที่ SHADES
  anime: { name: 'อนิเมะเซล', paper: 0xffffff, ink: 0x140f1e, color: 1, keep: [0, 1], line: 1, hatch: 0, black: 0, white: 1, gamma: 1, grain: .12, boil: 0, rim: 0, cel: 1, tones: [.2, .75], wash: 0x6a5fa0, warm: 0xfff1dc, glow: .55, face: 1, shade: { skin: 0xf8d6ca, hair: 0xd2bcba, cloth: 0xc4c0e0, dark: 0xb0b0d2, gear: 0xb8b8d0 } }
}).map(([k, v]) => [k, { ...OFF, ...v }]));
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const FINISH = /* glsl */`vec3 finish(vec3 res){
  // ขอบภาพปาดหมึก และเส้นเร่งความรู้สึกพุ่งเข้าหาจุด focus
  vec2 e = min(vUv, 1. - vUv) / px / 1080. / scale; float rough = noise(vec2(vUv.x + vUv.y * 3., vUv.y - vUv.x) / px / (60. * scale)) * .6 + noise(vUv / px / (9. * scale)) * .4; if (edge > 0.) res = mix(inkC, res, smoothstep(0., .012, min(e.x, e.y) - edge * .16 * rough * rough));
  if (focus.z > 0.) { vec2 q = (vUv - focus.xy) / px / 1080. / scale; float R = length(q), a = (atan(q.y, q.x) / 6.2832 + .5) * 210., i = floor(a), w = hash(vec2(i, 3. + frame)), len = mix(1.15, .42, focus.z) + .3 * hash(vec2(i, 9. + frame)) , th = smoothstep(len, len + .55, R) * (.25 + .75 * w); vec3 tone = mix(paper * .9, inkC, step(.45, lum(res))); res = mix(res, tone, smoothstep(th * .5 + .05, th * .5 - .05, abs(fract(a) - .5)) * step(.001, th)); }
  // เฟรมกระแทก: เหลือขาวดำสองค่าแล้วกลับสี
  if (invert > 0.) { float v = smoothstep(.42, .5, lum(res)); res = mix(paper, inkC, invert > 1.5 ? 1. - v : v); }
  return res; }`;
const LUM = 'float lum(vec3 c){ return dot(c, vec3(.3, .55, .15)); }';
// ขั้นสุดท้ายเมื่อภาพผ่านเลนส์แล้ว ขอบหมึกและเส้นพุ่งจึงคมเสมอ
const LAST = /* glsl */`varying vec2 vUv; uniform sampler2D tLast; uniform vec2 px; uniform vec3 paper, inkC, focus; uniform float frame, scale, edge, invert, bend, tape, hole, clock; ${NOISE} ${LUM} ${FINISH}
// bend = เลนส์กว้างโค้งแบบตาแมวหรือกล้องวงจรปิด  tape = ภาพจากเทป  hole = รัศมีช่องมอง เทียบกับความสูงภาพ
void main(){ vec2 a = vec2(px.y / px.x, 1.), p = (vUv * 2. - 1.) * a, q = vUv; if (bend > 0.) q = p * (1. + bend * dot(p, p)) / (1. + bend * dot(a, a)) / a * .5 + .5;
  if (tape > 0.) { float row = floor(q.y / px.y / (2. * scale)), k = floor(clock * 12.), tear = smoothstep(.985, 1., noise(vec2(row * .02 - clock * 1.7, 3.))); q.x += tape * px.x * scale * ((hash(vec2(row, k)) - .5) * 1.6 + tear * 26.); }
  vec3 c = texture2D(tLast, q).rgb;
  if (tape > 0.) { c.r = mix(c.r, texture2D(tLast, q + vec2(px.x * 3. * scale, 0.)).r, tape); c.b = mix(c.b, texture2D(tLast, q - vec2(px.x * 3. * scale, 0.)).b, tape); c = mix(c, lum(c) * vec3(.86, 1.02, .92), tape * .45); c *= 1. - tape * .2 * step(.5, fract(vUv.y / px.y / (4. * scale))); c += tape * .09 * (hash(gl_FragCoord.xy + floor(clock * 24.) * 7.) - .5); }
  c = finish(c); if (bend > 0.) c *= 1. - min(1., bend * 2.) * .5 * smoothstep(.5, 1.9, length(p)); if (hole > 0.) c = mix(c, inkC * .4, smoothstep(hole - .05, hole + .03, length(p) + (noise(p * 9.) - .5) * .02)); gl_FragColor = vec4(c, 1.); }`;
const FRAG = /* glsl */`
varying vec2 vUv; uniform sampler2D tColor, tGlow, tNormal, tDepth, tFlat; uniform vec2 px; uniform mat4 invProj, camWorld; uniform vec3 paper, inkC, wash; uniform vec2 keep, clip;
uniform vec3 focus, hue, warm, dye[5]; uniform vec2 tones; uniform float face, shades;
uniform sampler2D tBeam; uniform vec3 cool, high, fogC; uniform vec2 dof; uniform vec3 toneC; uniform sampler2D tKind; uniform float hot, per, tone, mute, tinge, fog, fogTop, beam, post, clock;
uniform float exposure, color, line, hatch, black, white, gamma, grain, frame, unit, scale, rim, edge, cel, glow, invert;
${NOISE}
float viewZ(vec2 u){ float d = texture2D(tDepth, u).x; return clip.x * clip.y / (clip.y - d * (clip.y - clip.x)); }
vec3 viewPos(vec2 u){ vec4 p = invProj * vec4(u * 2. - 1., texture2D(tDepth, u).x * 2. - 1., 1.); return p.xyz / p.w; }
vec3 nor(vec2 u){ return texture2D(tNormal, u).xyz * 2. - 1.; }
vec3 aces(vec3 c){ if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); c = min(c, vec3(60.)) * exposure / .6; const mat3 A = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777), B = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); c = A * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(B * c, 0., 1.); }
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 col(vec2 u){ return enc(aces(texture2D(tColor, u).rgb)); }
vec3 paint(vec2 u){ return cel > .5 ? enc(clamp(texture2D(tFlat, u).rgb, 0., 1.)) : col(u); }
${LUM}
// ผ้าที่ระบายรอยพับไว้ในสีแล้ว (userData.drawn): calm = 1 เหลือเส้นเฉพาะตรงที่ผ้าซ้อนห่างกันจริง หรือสีต่างกัน
//   hush = 1 หน้าที่ปั้นตาจริง (eyes.js): ขนตา คิ้ว จมูก ปากเป็นเส้นอยู่แล้ว ไม่ต้องตัดขอบรอบเส้นซ้ำ   made: จุดนี้เป็นหน้าแบบนั้น (faceMask ใน head.js หรือชิ้นบนหน้าที่ติดป้าย drawn)
float calm = 0., hush = 0.; float drawn(vec2 u){ return step(abs(texture2D(tFlat, u).a - .64), .015); } float made(vec2 u){ float a = texture2D(tFlat, u).a; return step(.002, a) * step(a, .06); }
// เส้นขอบ: ขั้นของความลึก รอยพับของผิว และรอยต่อของสี
float edges(vec2 u, float w){ vec2 a = vec2(px.x * w, 0.), b = vec2(0., px.y * w); float z = viewZ(u); vec3 n = nor(u);
  float z1 = viewZ(u + a), z2 = viewZ(u - a), z3 = viewZ(u + b), z4 = viewZ(u - b), m = min(z, min(min(z1, z2), min(z3, z4)));
  float dz = max(abs(z1 + z2 - 2. * z), abs(z3 + z4 - 2. * z)) / m; vec3 v = normalize(viewPos(u)); float graze = clamp(-dot(n, v), .05, 1.);
  float ed = smoothstep(.012, .03, dz * mix(.35, 1., graze)) * (1. - calm * (1. - smoothstep(.008, .022, dz * m)));
  float dn = max(1. - dot(nor(u + a), nor(u - a)), 1. - dot(nor(u + b), nor(u - b))), en = smoothstep(.22, .5, dn) * (1. - calm);
  vec3 c1 = paint(u + a), c2 = paint(u - a), c3 = paint(u + b), c4 = paint(u - b); float l1 = lum(c1), l2 = lum(c2), l3 = lum(c3), l4 = lum(c4);
  float ch = max(distance(c1 / (l1 + .12), c2 / (l2 + .12)), distance(c3 / (l3 + .12), c4 / (l4 + .12))), dl = max(abs(l1 - l2), abs(l3 - l4));
  float ec = (smoothstep(.5, .9, ch) * .8 + smoothstep(.2, .42, dl) * .75) * (1. - hush);
  return clamp(max(ed, max(en * .85, ec * smoothstep(60., 20., m))), 0., 1.); }
// จุดนี้เป็นผมหรือไม่ (กลุ่มสีเงาที่ 2 ในช่อง alpha ของภาพสีพื้น)
float lock(vec2 u){ return step(abs(texture2D(tFlat, u).a - .4), .05); }
// ผมที่ปั้นเป็นช่อหนา (userData.drawn) ระบายร่องระหว่างช่อไว้ในสีแล้ว (HAIR_GLOSS ใน bright.js) เส้นหมึกข้างในจึงไม่ต้องวาดซ้ำเป็นจุดไข่ปลา
float lump(vec2 u){ return step(abs(texture2D(tFlat, u).a - .44), .015); }
// เส้นรูปนอกอย่างเดียว ใช้วาดเส้นขาวในที่มืด
float outline(vec2 u, float w){ vec2 a = vec2(px.x * w, 0.), b = vec2(0., px.y * w); float z = viewZ(u), z1 = viewZ(u + a), z2 = viewZ(u - a), z3 = viewZ(u + b), z4 = viewZ(u - b), m = min(z, min(min(z1, z2), min(z3, z4)));
  float dn = max(1. - dot(nor(u + a), nor(u - a)), 1. - dot(nor(u + b), nor(u - b))); return max(smoothstep(.03, .08, max(abs(z1 + z2 - 2. * z), abs(z3 + z4 - 2. * z)) / m), smoothstep(.45, .9, dn) * .7); }
// เส้นแรเงาหนึ่งชุด: ระนาบซ้อนกันตัดผิว เส้นจึงโค้งตามรูปทรงและอยู่กับผิว ไม่ไหลตามจอ
// gap = ระยะห่างเป็นพิกเซล  amt = ความเข้ม 0..1  un = ขนาดโลกต่อหนึ่งพิกเซลตรงจุดนั้น
float strokes(vec3 wp, vec3 wn, vec3 d, float gap, float amt, float seed, float un){ if (amt < .01) return 0.; float slope = length(d - wn * dot(d, wn)); if (slope < .12) return 0.;
  float p = dot(wp, d), g = clamp(length(vec2(dFdx(p), dFdy(p))), un * slope * .6, un * 5.), o = log2(1. / (gap * g)), f = exp2(floor(o)), mid = smoothstep(.35, .9, fract(o));
  float q = p * f + (noise3(wp * f * .22 + seed + frame * 3.1) - .5) * .55 + (noise3(wp * f * .9 + seed) - .5) * .16, s = dot(wp, normalize(cross(wn, d))) * f, aa = f * g * .7, r = 0.;
  for (int j = 0; j < 2; j++) { float b = q + float(j) * .5, i = floor(b), life = noise(vec2(s * .085 + hash(vec2(i, seed + float(j))) * 90., i * 7.31 + seed));
    float w = amt * mix(.35, 1.15, smoothstep(.2, .7, life)) * smoothstep(.5 - amt * .9, .72 - amt * .9, life) * (j == 0 ? 1. : mid), a = abs(fract(b) - .5); r = max(r, (1. - smoothstep(w * .5 - aa, w * .5 + aa, a)) * smoothstep(0., aa, w)); }
  return r; }
${FINISH}
void main(){
  vec2 cell = vUv / px / (42. * scale), jit = vec2(noise(cell + frame * 17.3), noise(cell + 91.7 + frame * 11.9)) - .5;
  float d = texture2D(tDepth, vUv).x; bool sky = d > .99999; vec3 vp = viewPos(vUv), wp = (camWorld * vec4(vp, 1.)).xyz, wn = normalize(mat3(camWorld) * (nor(vUv) + 1e-4));
  vec3 c = col(vUv); float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx > .02 ? (mx - mn) / mx : 0., L = lum(c), un = -vp.z * unit;
  float t = pow(clamp((L - black) / (white - black), 0., 1.), gamma); t = clamp(t + (noise(vUv / px / (7. * scale)) - .5) * .06, 0., 1.);
  // เส้นขอบสองรอบเหลื่อมกันนิดเดียว เหมือนลงหมึกซ้ำด้วยมือ
  // ค่าของแต่ละชนิด (รถ คน ตึก…): x เส้นขอบ y เส้นแรเงา z ความสดของสี w โทน   เส้นขอบใช้ค่ามากสุดของจุดข้างเคียง เส้นรอบนอกจึงหนาเท่ากันทั้งสองด้าน
  vec4 kd = vec4(1., 1., 1., tone); if (per > .5) { vec4 a = texture2D(tKind, vUv); vec2 q = px * 2. * scale; kd = vec4(max(a.x, max(max(texture2D(tKind, vUv + vec2(q.x, 0.)).x, texture2D(tKind, vUv - vec2(q.x, 0.)).x), max(texture2D(tKind, vUv + vec2(0., q.y)).x, texture2D(tKind, vUv - vec2(0., q.y)).x))) * 2., a.yz * 2., a.w); }
  float W = max(line * kd.x, .001) * scale; if (cel * shades > .5 && !sky) { vec2 a = vec2(px.x * W * 1.6, 0.), b = vec2(0., px.y * W * 1.6); calm = drawn(vUv) * drawn(vUv + a) * drawn(vUv - a) * drawn(vUv + b) * drawn(vUv - b); if (face > .5) { a *= 1.3; b *= 1.3; hush = made(vUv) * made(vUv + a) * made(vUv - a) * made(vUv + b) * made(vUv - b); calm = max(calm, hush); } }
  float E = max(edges(vUv + jit * px * 2.2 * W, W * .8), edges(vUv - jit.yx * px * 3.4 * W, W * .5) * .6), h = 0., sh = 1. - t, G = 5.4 * scale;
  // เส้นในผมจางลงเมื่ออยู่ไกล: ปอยที่บางกว่าหนึ่งพิกเซลจะขึ้นเป็นจุดไข่ปลา   เส้นรอบนอก และผมที่ซ้อนกันห่างๆ เช่นหางม้าหน้าหัว ยังอยู่
  if (cel * shades > .5 && !sky) { vec2 a = vec2(px.x * W * 1.6, 0.), b = vec2(0., px.y * W * 1.6); float far = max(smoothstep(.0006, .0016, un), lump(vUv)) * lock(vUv) * lock(vUv + a) * lock(vUv - a) * lock(vUv + b) * lock(vUv - b); if (far > 0.) E *= 1. - far * (1. - smoothstep(.012, .04, max(abs(viewZ(vUv + a) + viewZ(vUv - a) - 2. * viewZ(vUv)), abs(viewZ(vUv + b) + viewZ(vUv - b) - 2. * viewZ(vUv))))); }
  if (!sky) { h = strokes(wp, wn, normalize(vec3(.62, .7, .36)), G, smoothstep(.12, .85, sh) * .62, 3., un);
    h = max(h, strokes(wp, wn, normalize(vec3(-.58, .74, .34)), G * .95, smoothstep(.45, .95, sh) * .66, 17., un)); h = max(h, strokes(wp, wn, normalize(vec3(.12, .3, -.94)), G * .9, smoothstep(.68, 1., sh) * .75, 41., un)); }
  float mark = sky ? 1. : texture2D(tNormal, vUv).a, solid = smoothstep(.1, .02, t); if (mark < .9) { h *= mark > .6 ? 0. : 1.; solid *= mark > .6 ? 0. : 1.; if (mark < .3) solid = 1.; }
  E *= min(1., kd.x * 4.); float I = max(max(h * hatch * kd.y, solid), E); vec3 inkM = inkC;
  // สี: เก็บเฉพาะที่สดพอ (มังงะ) หรือทั้งภาพ (อนิเมะ)
  float hu = 0.; if (mx > mn) { vec3 k = (mx - c) / (mx - mn); hu = c.r == mx ? k.b - k.g : c.g == mx ? 2. + k.r - k.b : 4. + k.g - k.r; hu = fract(hu / 6. + 1.); }
  float hd = abs(fract(hu - hue.x + .5) - .5), kp = max(color, smoothstep(keep.x, keep.y, sat) * smoothstep(.1, .3, mx) * smoothstep(hue.y * 1.25 + .001, hue.y, hd)); if (mark < .6 && mark > .4) kp = 1.; vec3 flatC = c / max(mx, .001) * mix(.5, 1., smoothstep(.05, .45, mx)); flatC = mix(vec3(lum(flatC)), flatC, mix(1.05, .72, color));
  vec3 tint = paper * mix(mix(vec3(1.), wash, color) * flatC, flatC, smoothstep(.1, .55, t)), o = mix(paper, tint, kp);
  if (sky) { o = mix(mix(inkC, paper, smoothstep(.3, .75, L)), c, max(color, 0.)); I = E * .9; } else inkM = mix(inkC, enc(aces(texture2D(tColor, vUv).rgb * 2.5)) * wash * .3 + cool * .12, tinge);
  if (cel > .5 && !sky) { vec4 fl = texture2D(tFlat, vUv); vec3 al = max(fl.rgb, vec3(.004)), lit = texture2D(tColor, vUv).rgb * exposure; float il = lum(lit) / lum(al), w = clamp(fwidth(il) * .8, .004, .08); vec3 lc = lit / al; lc /= max(lc.r, max(lc.g, lc.b)) + 1e-4;
    float a1 = smoothstep(tones.x - w, tones.x + w, il), a2 = smoothstep(tones.y - w, tones.y + w, il); vec3 f = enc(clamp(al, 0., 1.)); f = mix(vec3(lum(f)), f, 1.12); lc = mix(vec3(1.), sqrt(lc), .55);
    float g = fl.a * 5., on = face * (1. - clamp(g, 0., 1.)), bare = shades * step(g, 1.5); vec3 sun = mix(warm * lc, mix(vec3(1.), warm * lc, .3), bare); // ผิวคนรับสีแดดแค่บางส่วน จึงไม่เหลือง
    vec3 mid = f * lc * .9, low = f * wash * .8 * mix(vec3(1.), lc, .4), hi = f * sun * 1.12; hi = mix(min(hi, vec3(1.)), hi / max(1., max(hi.r, max(hi.g, hi.b))), bare);
    // กลุ่มของผิวอยู่ในช่อง alpha ของภาพสีพื้น (SHADES): 0 หน้า 1 ผิว 2 ผม (เงาอมสีผมเอง: ผมทองเงาออกส้ม) 3 ผ้า 4 ของแข็ง 5 ไม่ได้ติดป้าย
    if (shades > .5 && g < 4.5) { vec3 s = g < 1.5 ? dye[0] : g < 2.5 ? dye[1] * sqrt(f / max(max(f.r, max(f.g, f.b)), .02)) : g > 3.5 ? dye[3] : mix(dye[4], dye[2], smoothstep(.12, .34, lum(f))); mid = hi * s; low *= mix(vec3(1.), s / max(s.r, max(s.g, s.b)), .6); }
    // ผมที่ปั้นเป็นช่อ (g = 2.2): ร่องและโคนช่อระบายเข้มไว้แล้ว เงาจากแสงจึงบางและไล่นุ่ม ไม่ตัดเป็นแผ่นแข็งพาดช่อ
    if (shades > .5 && abs(g - 2.2) < .08) { a1 = mix(a1, 1., .7); a2 = mix(.45, 1., smoothstep(tones.y - .45, tones.y + .2, il)); }
    o = mix(mix(low, mid, a1), hi, a2);
    // หน้า: ระดับแสงเดียวทั้งแผ่น กลางวันสว่างเต็มเสมอ กลางคืนหรี่ลงพร้อมกันทั้งหน้า และรับสีของแสงแค่ครึ่งเดียว
    if (on > 0. && face < 1.5) { float e = clamp(fwidth(on) * .7, .01, .5); o = mix(o, mix(low, hi, smoothstep(.1, .38, il)), smoothstep(.5 - e, .5 + e, on)); }
    if (on > 0. && face > 1.5) { float e = clamp(fwidth(il) * 1.2, .03, .12); o = mix(mix(f * wash * .86, f * .98, .45), mix(f * 1.03, hi, .2), smoothstep(.1 - e, .4 + e, il)); }
    I = max(E, h * hatch * kd.y); inkM = mix(inkC, f * wash * .25, .35); }
  float gr = noise(vUv / px / scale) * .55 + noise(vUv / px / (3.2 * scale)) * .45; o *= 1. - grain * .12 * (gr - .3); I *= 1. - grain * .22 * smoothstep(.6, .92, gr);
  vec3 res = mix(o, inkM, clamp(I, 0., 1.));
  // แสงฟุ้งแบบฟิลเตอร์ diffusion ที่อนิเมะใช้: เบลอส่วนสว่างแล้วบวกกลับ
  if (glow > 0.) { vec3 b = vec3(0.); for (int k = 0; k < 4; k++) { float lod = 2. + float(k), s = exp2(lod); vec2 r = px * s; b += textureLod(tGlow, vUv + r * vec2(1., .4), lod).rgb + textureLod(tGlow, vUv + r * vec2(-.4, 1.), lod).rgb + textureLod(tGlow, vUv + r * vec2(-1., -.4), lod).rgb + textureLod(tGlow, vUv + r * vec2(.4, -1.), lod).rgb; } b = aces(b / 16.); res = 1. - (1. - res) * (1. - clamp((b - .12) * glow, 0., 1.)); }
  // ในที่มืดสนิทกลับเป็นเส้นขาวบนดำ คนและของจึงไม่จมหาย
  if (rim > 0.) res = mix(res, paper * .86, rim * smoothstep(.16, .03, t) * step(.9, mark) * smoothstep(.35, .8, outline(vUv + jit * px * 2. * W, W * .55)) * (.55 + .45 * noise(vUv / px / (26. * scale))));
  // ความสดของแต่ละชนิด
  if (per > .5 && !sky) res = max(mix(vec3(lum(res)), res, kd.z), 0.);
  // โทนหม่น: ลดความสด ย้อมเงาเป็นสีเย็นและส่วนสว่างเป็นสีซีด
  if (mute > 0.) { float l = lum(res); vec3 g = mix(vec3(l), res, 1. - mute); g = mix(g, g * mix(vec3(1.), high * 1.12, smoothstep(.2, .9, l)), min(1., mute * 1.6)); res = g + cool * .55 * mute * (1. - l) * (1. - l); }
  // ย้อมโทน: มืดเป็นหมึก กลางเป็น toneC สว่างเป็นกระดาษ
  if (kd.w > 0.) { float l = clamp(lum(res), 0., 1.); res = mix(res, l < .45 ? mix(inkC, toneC, l / .45) : mix(toneC, paper, (l - .45) / .55), kd.w); }
  // เปลวไฟคงสีของตัวเอง ไม่ถูกกลืนเป็นกระดาษหรือย้อม (ช่อง alpha ลดลงตรงที่มีเปลว)
  if (hot > .5) { float k = clamp(1. - texture2D(tColor, vUv).a, 0., 1.); vec3 f = max(mix(vec3(lum(c)), c, max(color, .001) * (1. - mute * .3)), 0.); res = mix(res, f, smoothstep(.04, .5, k)); }
  // หมอกหนาใกล้พื้น ลอยเป็นหย่อม กลืนทั้งสีและเส้นหมึกตามระยะ
  if (fog > 0.) { vec3 ro = camWorld[3].xyz, rd = wp - ro; float D = sky ? 200. : length(rd); rd = normalize(rd); float path = D; if (fogTop > 0.) { float k = rd.y / fogTop, y0 = exp(-max(ro.y, 0.) / fogTop); path = abs(k) < 1e-3 ? y0 * D : y0 * (1. - exp(-clamp(k * D, -8., 30.))) / k; }
    vec3 q = ro + rd * min(D * .55, 7.), dr = vec3(clock * .1, -clock * .03, clock * .05); float wisp = noise3(q * .5 + dr) * .65 + noise3(q * 1.4 - dr) * .35; res = mix(res, fogC, 1. - exp(-fog * max(path, 0.) * (.3 + 1.4 * wisp))); }
  if (beam > 0.) { vec3 b = vec3(0.); for (int k = 0; k < 4; k++) b += texture2D(tBeam, vUv + px * 2. * vec2(k < 2 ? -1. : 1., k == 0 || k == 2 ? -1. : 1.)).rgb; b = enc(aces(b * .25 * beam)); b = mix(vec3(lum(b)), b, 1. - mute * .35); res = 1. - (1. - res) * (1. - b); }
  if (post > .5) { float z = sky ? clip.y : -vp.z, cc = dof.y * (z - dof.x) / max(z, .05); gl_FragColor = vec4(res, clamp(cc, -dof.y * 1.4, dof.y)); return; }
  gl_FragColor = vec4(finish(res), 1.); }`;
// เปลวไฟจาก look/fire.js ติดป้าย userData.hot = true ไว้แล้ว จึงคงสีของไฟในทุกสไตล์
// ติดป้ายให้ชิ้นส่วนได้ด้วย mesh.userData.ink   paper = ขาวเสมอแม้อยู่ในเงา (ตาขาว หน้าต่างที่เปิดไฟ)   color = เก็บสีจริง   ink = ดำทึบ
// ภาพครึ่งขนาดสำหรับแสงฟุ้ง: จุดที่แสงเพี้ยน (ไม่ใช่ตัวเลข หรือสว่างจัดจุดเดียว) ถูกกดไว้ ไม่งั้นย่อภาพแล้วบานเป็นวงเทา
const SOFT = `varying vec2 vUv; uniform sampler2D tColor; uniform vec2 px; vec4 one(vec2 q){ vec3 c = texture2D(tColor, q).rgb; if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); c = min(c, vec3(12.)); float w = 1. / (1. + max(c.r, max(c.g, c.b))); return vec4(c * w, w); }
void main(){ vec4 s = one(vUv + px * vec2(-.5, -.5)) + one(vUv + px * vec2(.5, -.5)) + one(vUv + px * vec2(-.5, .5)) + one(vUv + px * vec2(.5, .5)); gl_FragColor = vec4(s.rgb / s.w, 1.); }`;
export const MARK = { paper: .75, color: .5, ink: .25 };
// กลุ่มสีเงาในโหมดเซล ติดป้ายที่ mesh.userData.shade   ตัวละครของ engine ติดให้แล้ว โมเดลอื่นใส่เองได้ และใส่ mesh.userData.face = 1 ที่ก้อนหน้า (ดู bright.js)
export const SHADES = ['skin', 'hair', 'cloth', 'gear']; const DYES = [...SHADES, 'dark'];
// ค่าของแต่ละชนิดเก็บเป็นสี: ครึ่งหนึ่งของตัวคูณ (0..2) และโทน (0..1)   ชนิดอ่านจาก userData.kind ของชิ้นนั้นหรือกลุ่มที่ครอบอยู่ ไม่มี = 'thing'
const kindOf = o => { for (; o; o = o.parent) if (o.userData.kind) return o.userData.kind; return 'thing'; };
// วัสดุสีเดียวของชนิดนั้น เจาะรูใบไม้ตามภาพเดิม ไม่ปนสีประจำต้นหรือสีจุด
const kindMat = (src, cutout) => { const m = new THREE.MeshBasicMaterial({ side: src.side, alphaTest: cutout ? src.alphaTest : 0, map: cutout ? src.map : null, alphaMap: cutout ? src.alphaMap : null, blending: THREE.NoBlending, fog: false, toneMapped: false }), tone = m.userData.tone = { value: 0 }; m.onBeforeCompile = s => { s.uniforms.kTone = tone; s.fragmentShader = 'uniform float kTone;\n' + s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor = vec4(diffuse, kTone);'); }; return m; };
// สีพื้นของวัสดุหนึ่งแบบไม่มีแสง   code = กลุ่มสีเงา เก็บในช่อง alpha · part = หน้าเป็นแค่บางส่วนของก้อน (attribute face) · วัสดุที่วาดสีเองในเชเดอร์ (แผ่นตา) ส่งวิธีวาดมาทาง userData.paint = { key, patch }
const flatMat = (src, code, part) => { const f = new THREE.MeshBasicMaterial({ side: src.side, alphaTest: src.alphaTest, fog: false, toneMapped: false }), paint = src.userData.paint; if (src.transparent) return Object.assign(f, { transparent: true, opacity: src.opacity, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); if (code === 1 && !part && !paint) return f; const at = part ? ' * ( 1. - vFace )' : ''; f.customProgramCacheKey = () => 'flat' + (part ? 1 : 0) + (paint?.key || '');
  f.onBeforeCompile = s => { s.uniforms.uCode = { value: code }; if (part) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float face; varying float vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace = face;'); s.fragmentShader = `uniform float uCode;${part ? ' varying float vFace;' : ''}\n` + s.fragmentShader.replace('#include <dithering_fragment>', `gl_FragColor.a = uCode${at};`); paint?.patch(s); }; return f; };
const WHITE = new THREE.Color(1, 1, 1), GLOW = new THREE.Color();
const rgb = h => { const c = new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace); return new THREE.Vector3(c.r, c.g, c.b); };
export function createInk(renderer, opts = {}) { const o = { ...INKS.manga, ...opts }, size = new THREE.Vector2(), U = Object.fromEntries(['tColor', 'tGlow', 'tNormal', 'tDepth', 'exposure', 'color', 'line', 'hatch', 'black', 'white', 'gamma', 'grain', 'frame', 'unit', 'scale', 'rim', 'edge', 'cel', 'glow', 'invert', 'mute', 'tinge', 'fog', 'fogTop', 'beam', 'post', 'clock', 'bend', 'tape', 'hole', 'tone', 'per', 'tKind', 'tBeam', 'tLast'].map(k => [k, { value: k[0] === 't' && k[1] < 'a' ? null : 0 }]));
  Object.assign(U, { hot: { value: 0 }, px: { value: new THREE.Vector2() }, keep: { value: new THREE.Vector2() }, clip: { value: new THREE.Vector2() }, invProj: { value: null }, camWorld: { value: null }, paper: { value: null }, inkC: { value: null }, wash: { value: null }, focus: { value: new THREE.Vector3() }, hue: { value: new THREE.Vector3() }, tFlat: { value: null }, warm: { value: null }, tones: { value: new THREE.Vector2() }, face: { value: 0 }, shades: { value: 0 }, dye: { value: Array.from({ length: 5 }, () => new THREE.Vector3(1, 1, 1)) }, cool: { value: null }, high: { value: null }, toneC: { value: null }, fogC: { value: null }, dof: { value: new THREE.Vector2() } });
  let A = null, B = null, C = null, K = null, S2 = null, beams = null, lens = null; const at = new THREE.Vector3(), flats = new WeakMap(), flatOf = (m, n) => { const lit = o.face && n.userData.face, part = !!(lit && n.geometry.attributes.face), g = o.shade || lit ? SHADES.indexOf(n.userData.shade ?? (lit ? 'skin' : '')) : -1, code = lit && !part ? (n.userData.drawn ? .04 : 0) : g < 0 ? 1 : (g + 1) / 5 + ((g === 1 || g === 2) && n.userData.drawn ? .04 : 0), key = code + (part ? 10 : 0); let L = flats.get(m); if (!L) flats.set(m, L = new Map()); let f = L.get(key); if (!f) L.set(key, f = flatMat(m, code, part)); f.map = m.map || null; f.alphaMap = m.alphaMap || null; f.vertexColors = !!m.vertexColors; f.color.copy(m.color || WHITE); if (m.transparent) f.opacity = m.opacity; if (m.emissive && m.emissiveIntensity) f.color.add(GLOW.copy(m.emissive).multiplyScalar(m.emissiveIntensity)); return f; }; const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false })), softM = full(U, SOFT), last = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: LAST, depthTest: false, depthWrite: false, toneMapped: false }), look = quad.material, flat = new THREE.Scene(), eye = new THREE.Camera(), normal = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }), marks = Object.fromEntries(Object.entries(MARK).map(([k, v]) => [k, new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, opacity: v, blending: THREE.NoBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })])), old = new THREE.Color(), kindM = {}, paintKind = (k, src) => { const v = o.kinds[k] || {}, cutout = src.alphaTest > 0 && (src.map || src.alphaMap), m = kindM[k + src.side + (cutout ? src.uuid : '')] ||= kindMat(src, cutout); m.color.setRGB((v.line ?? 1) / 2, (v.hatch ?? 1) / 2, (v.color ?? 1) / 2, THREE.LinearSRGBColorSpace); m.userData.tone.value = v.tone ?? o.tone; return m; }; quad.frustumCulled = false; flat.add(quad);
  const fit = () => { renderer.getDrawingBufferSize(size); const w = size.x, h = size.y; if (A && A.width === w && A.height === h) return; A?.dispose(); B?.dispose();
    A = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); S2?.dispose(); S2 = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); C?.dispose(); C = null; K?.dispose(); K = null; B = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); U.px.value.set(1 / w, 1 / h); U.scale.value = h / 1080; };
  return { options: o, set(v) { Object.assign(o, v); }, cut() { lens?.cut(); }, dispose() { beams?.dispose(); lens?.dispose(); last.dispose(); softM.dispose(); S2?.dispose(); A?.dispose(); B?.dispose(); C?.dispose(); K?.dispose(); for (const k in kindM) kindM[k].dispose(); quad.geometry.dispose(); look.dispose(); normal.dispose(); for (const k in marks) marks[k].dispose(); },
    render(scene, camera, time = 0) { fit(); const to = renderer.getRenderTarget(), bg = scene.background, om = scene.overrideMaterial, hid = [], tagged = [], film = [], auto = renderer.shadowMap.autoUpdate, hot = [], faces = []; scene.traverseVisible(n => { if (n.userData.hot) hot.push(n.material); if (n.isMesh && o.cel && o.face && (n.userData.face || n.geometry.attributes.litNormal)) faces.push(n); }); U.hot.value = hot.length ? 1 : 0; for (const m of hot) m.blendSrcAlpha = THREE.ZeroFactor; const dim = faces.length ? brighten(faces) : null; renderer.setRenderTarget(A); renderer.render(scene, camera); dim?.(); for (const m of hot) m.blendSrcAlpha = null;
      // ของโปร่งใส สไปรต์ และโดมฟ้าไม่มีเส้นขอบของตัวเอง   ของใสบนหน้า (น้ำตา) อยู่ในภาพสีพื้นด้วย ไม่อย่างนั้นหน้าที่สว่างเสมอกลืนสีของมันหมด
      scene.traverse(n => { const m = Array.isArray(n.material) ? n.material[0] : n.material; if (m && n.visible && MARK[n.userData.ink]) tagged.push(n); else if (m && n.visible && (n.isSprite || n.isPoints || n.isLine || m.transparent || m.depthWrite === false)) { hid.push(n); if (o.cel && o.face && n.isMesh && n.userData.face && m.transparent) film.push(n); else n.visible = false; } });
      // สีพื้นไม่มีแสง ใช้แยกว่าผิวเข้มเพราะสีของมันหรือเพราะอยู่ในเงา   ช่อง alpha เก็บกลุ่มสีเงา ที่ว่างจึงต้องเป็น 1
      renderer.getClearColor(old); const oa = renderer.getClearAlpha();
      if (o.cel) { C ||= new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 }); const swap = []; scene.traverse(n => { if (n.isMesh && n.visible && n.material) { swap.push([n, n.material]); n.material = Array.isArray(n.material) ? n.material.map(m => flatOf(m, n)) : flatOf(n.material, n); } }); renderer.shadowMap.autoUpdate = false; scene.background = null; renderer.setClearColor(old, 1); renderer.setRenderTarget(C); renderer.render(scene, camera); for (const [n, m] of swap) n.material = m; for (const n of film) n.visible = false; }
      // ชิ้นที่วาดบนหน้า (ขนตา คิ้ว ปาก) ไม่ลงภาพแนวฉาก: วัสดุแนวฉากวาดสองหน้า คิ้วข้างไกลที่หันหลังให้กล้องจึงขึ้นเป็นวงเส้นลอยข้างหน้าผาก
      const flush = []; if (o.cel && o.face) scene.traverseVisible(n => { if (n.isMesh && n.userData.face && n.userData.drawn && !n.geometry.attributes.face) flush.push(n); }); for (const n of flush) n.visible = false;
      renderer.shadowMap.autoUpdate = false; scene.background = null; scene.overrideMaterial = normal; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(B); renderer.render(scene, camera); for (const n of flush) n.visible = true;
      if (tagged.length) { const rest = [], keepMat = tagged.map(n => n.material), ac = renderer.autoClear; scene.overrideMaterial = null; scene.traverse(n => { if (n.material && !tagged.includes(n)) for (const m of [n.material].flat()) if (m.visible) { m.visible = false; rest.push(m); } }); tagged.forEach(n => { n.material = marks[n.userData.ink]; }); renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = ac; for (const m of rest) m.visible = true; tagged.forEach((n, i) => { n.material = keepMat[i]; }); }
      // ค่าของแต่ละชนิด: วาดทุกชิ้นด้วยสีเดียวต่อชนิด
      if (o.kinds) { K ||= new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType }); const swap = [], base = o.kinds.thing || {}; scene.overrideMaterial = null; scene.traverse(n => { if (n.isMesh && n.visible && n.material) { swap.push([n, n.material]); n.material = paintKind(kindOf(n), [n.material].flat()[0]); } }); renderer.setClearColor(old.clone().setRGB(.5, .5, .5, THREE.LinearSRGBColorSpace), base.tone ?? o.tone); renderer.setRenderTarget(K); renderer.render(scene, camera); for (const [n, m] of swap) n.material = m; U.tKind.value = K.texture; } U.per.value = o.kinds ? 1 : 0;
      // เลนส์: ระยะโฟกัสเป็นเมตร หรือจุดในฉากที่อยากให้ชัด
      const near = o.dof ? (o.dof[0].isVector3 ? at.copy(o.dof[0]).applyMatrix4(camera.matrixWorldInverse).z * -1 : o.dof[0]) : 1, px1 = size.y / 1080, radius = o.dof ? o.dof[1] * px1 : 0, shutter = o.blur || 0, post = radius > .5 || shutter > 0 || o.bend > 0 || o.tape > 0 || o.hole > 0; scene.overrideMaterial = null;
      if (post) { lens ||= createLens(); lens.size(size.x, size.y); if (shutter) lens.track(renderer, scene, camera); else lens.cut(); }
      renderer.setClearColor(old, oa); scene.overrideMaterial = om; scene.background = bg; renderer.shadowMap.autoUpdate = auto; for (const n of hid) n.visible = true;
      U.tBeam.value = o.beam ? (beams ||= createBeams()).render(renderer, scene, camera, A.depthTexture, size.x, size.y, { density: (o.fog || .02), top: o.fogTop || 0, time }) : null;
      for (const k of ['bend', 'tape', 'hole', 'tone', 'mute', 'tinge', 'fog', 'fogTop', 'color', 'line', 'hatch', 'black', 'white', 'gamma', 'grain', 'rim', 'edge', 'cel', 'glow', 'invert']) U[k].value = o[k] ?? 0; U.focus.value.set(...(o.focus || [.5, .5, 0])); U.hue.value.set(...(o.hue || [0, 1]), 0); U.keep.value.set(...o.keep); U.paper.value = rgb(o.paper); U.inkC.value = rgb(o.ink); U.wash.value = rgb(o.wash ?? 0xffffff); U.warm.value = rgb(o.warm ?? 0xffffff); U.tones.value.set(...(o.tones || [.2, .75])); U.face.value = +o.face || 0; U.shades.value = o.shade ? 1 : 0; if (o.shade) DYES.forEach((k, i) => U.dye.value[i].copy(rgb(o.shade[k] ?? o.shade.cloth ?? 0xffffff))); U.tFlat.value = C?.texture || null; U.beam.value = U.tBeam.value ? o.beam : 0; U.clock.value = time; U.post.value = post ? 1 : 0; U.dof.value.set(near, radius); U.cool.value = rgb(o.cool ?? 0); U.high.value = rgb(o.high ?? 0xffffff); U.toneC.value = rgb(o.toneC ?? 0x86684a); U.fogC.value = rgb(o.fogC ?? 0x333333);
      U.tColor.value = A.texture; if (o.glow > 0) { U.tGlow.value = null; pass(renderer, softM, S2); U.tGlow.value = S2.texture; } U.tDepth.value = A.depthTexture; U.tNormal.value = B.texture; U.exposure.value = renderer.toneMappingExposure; U.clip.value.set(camera.near, camera.far); U.invProj.value = camera.projectionMatrixInverse; U.camWorld.value = camera.matrixWorld;
      U.unit.value = 2 * Math.tan(camera.fov * Math.PI / 360) / camera.zoom / A.height; U.frame.value = o.boil ? Math.floor(time * o.boil) % 97 : 0; quad.material = look; renderer.setRenderTarget(post ? lens.target() : to); renderer.render(flat, eye); if (post) { U.tLast.value = lens.blur(renderer, { radius, shutter }); quad.material = last; renderer.setRenderTarget(to); renderer.render(flat, eye); } } }; }
