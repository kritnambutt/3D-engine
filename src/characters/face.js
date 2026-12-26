// หน้าตาที่หยิบเปลี่ยนได้: ตา คิ้ว ปาก แต่ละแบบวาดเป็นเส้นสองมิติบนหน้า แล้วแปะลงผิวหัว
// ทุกแบบรับ "คำสั่งสีหน้า" ชุดเดียวกัน (EMOTIONS และ CONTROLS) เปลี่ยนตาหรือปากแล้วอารมณ์เดิมจึงยังใช้ได้
import { strip, disc, line, marks } from './marks.js'; import { DROP, lipDrop } from './flex.js';
const { min, max, abs, sin, cos, PI, sign, sqrt } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
// ---------- อารมณ์ ----------
// ตา: open ลืมแค่ไหน · arc เส้นตาตอนปิด (บวก = โค้งขึ้นแบบยิ้ม) · low เปลือกตาล่างยกขึ้น · slant เปลือกตาบนเอียง (บวก = หัวตาต่ำ โกรธ) · x y มองไปทางไหน · iris ขนาดตาดำ   L R = เฉพาะข้าง
// คิ้ว: up ยก · tilt เอียง (บวก = หัวคิ้วต่ำ) · arch โค้ง    ปาก: smile มุมปาก · w กว้าง · open อ้า · round ห่อ · skew เบี้ยว · wave เส้นหยัก · teeth เห็นฟัน
// เพิ่ม: ตา hide ซ่อนตาจริงแล้วใช้ตาแทนใน marks.js   ปาก y เลื่อนขึ้น · grit กัดฟันเห็นทั้งแถว · lick แลบลิ้น   marks รอยขีดและของลอย (ดู MARKS ใน marks.js)
export const EMOTIONS = {
  neutral: { name: 'เฉย' },
  happy: { name: 'ยิ้ม', eye: { low: .22 }, brow: { up: .3 }, mouth: { smile: 1, w: 1.25, open: .32, teeth: 1 }, blush: .5, marks: { fold: .8 } },
  laugh: { name: 'หัวเราะ', eye: { open: 0, arc: 1 }, brow: { up: .7 }, mouth: { smile: 1.1, w: 1.5, open: 1.1, teeth: 1 }, blush: .8, marks: { fold: 1, crinkle: .8, hatch: .7 } },
  sad: { name: 'เศร้า', eye: { open: .74, slant: -.75, y: -.35 }, brow: { up: .35, tilt: -1.2 }, mouth: { smile: -1, w: .8 }, marks: { gloom: .7, fold: -.8, bead: .8, bag: .7 } },
  cry: { name: 'ร้องไห้', eye: { open: 0, arc: -.75 }, brow: { up: .3, tilt: -1.35 }, mouth: { smile: -1, w: 1.15, open: .8, teeth: 1 }, tear: 1, blush: .5, marks: { hatch: .7, fold: -.8, knit: .7 } },
  angry: { name: 'โกรธ', eye: { open: .84, slant: 1, low: .1, iris: .9 }, brow: { up: -.75, tilt: 1.4, arch: -.6 }, mouth: { smile: -.9, w: 1.05, open: .2, teeth: 1 }, marks: { knit: 1, vein: 1, fold: -1 } },
  surprised: { name: 'ตกใจ', eye: { open: 1.2, iris: .7 }, brow: { up: 1.5, arch: .5 }, mouth: { w: .55, open: 1, round: 1 }, marks: { bang: 1 } },
  shy: { name: 'เขิน', eye: { open: .8, low: .12, x: .5, y: -.45 }, brow: { up: .3, tilt: -.7 }, mouth: { smile: .55, w: .62, wave: .5 }, blush: 1, marks: { hatch: 1.15 } },
  scared: { name: 'กลัว', eye: { open: 1.1, iris: .55, slant: -.3 }, brow: { up: .9, tilt: -1.3 }, mouth: { smile: -.35, w: 1.1, open: .24, wave: 1, teeth: 1 }, marks: { gloom: 1, sweat: 1, bag: .8 } },
  sleepy: { name: 'ง่วง', eye: { open: .36, y: -.3 }, brow: { up: .15, tilt: -.35 }, mouth: { w: .5, open: .3, round: .8 }, marks: { zz: 1, bag: 1 } },
  think: { name: 'สงสัย', eye: { open: .86, x: -.6, y: .5, R: { open: .7 } }, brow: { L: { up: 1.15, arch: .5 }, R: { up: -.35, tilt: .5 } }, mouth: { smile: -.2, w: .6, skew: .8 }, marks: { ask: 1 } },
  wink: { name: 'ขยิบตา', eye: { low: .15, R: { open: 0, arc: .9 } }, brow: { L: { up: .7 }, R: { up: -.1 } }, mouth: { smile: 1, w: 1.1, open: .3, skew: .3, teeth: 1 }, blush: .4, marks: { spark: .8, fold: .8 } },
  smug: { name: 'เจ้าเล่ห์', eye: { open: .6, slant: .45, low: .12, x: .35 }, brow: { L: { up: .8, tilt: .3 }, R: { up: -.4, tilt: .7 } }, mouth: { smile: .85, w: .95, skew: .7 }, marks: { fold: 1 } },
  // ---------- หน้าเวอร์แบบมังงะ (big) ----------
  delight: { big: 1, name: 'ดีใจสุดๆ', eye: { open: 0, arc: 1.25 }, brow: { up: 1.3 }, mouth: { smile: 1.25, w: 2.1, open: 1.5, teeth: 1, y: .5 }, blush: 1, marks: { hatch: 1.1, spark: 1, fold: 1, bead: .8 } },
  burst: { big: 1, name: 'ขำกลิ้ง', eye: { hide: 1 }, brow: { up: 1, tilt: -.6 }, mouth: { smile: 1, w: 2.3, open: 1.65, teeth: 1, y: .6 }, marks: { squint: 1, hatch: 1.2, bead: 1.3, fly: .9, fold: 1 } },
  love: { big: 1, name: 'ตกหลุมรัก', eye: { hide: 1 }, brow: { up: 1.2 }, mouth: { smile: 1.1, w: 1.35, open: .8, teeth: 1 }, blush: 1.1, marks: { loveEyes: 1, hearts: 1, hatch: 1 } },
  fluster: { big: 1, name: 'เขินจัด', eye: { open: 1.12, iris: .62, slant: -.3 }, brow: { up: 1, tilt: -1.3 }, mouth: { w: .95, open: .16, wave: 1.5 }, marks: { hatch: 1.1, band: 1, fly: 1, steam: .6 } },
  sulk: { big: 1, name: 'บึ้งตึง', eye: { open: .5, slant: .55, x: -.35 }, brow: { up: -.95, tilt: 1.1, arch: -.6 }, mouth: { smile: -1.7, w: .95 }, marks: { knit: 1.1, gloom: .7, fold: -1.2, sigh: .9 } },
  furious: { big: 1, name: 'โกรธจัด', eye: { open: 1, slant: 1.35, iris: .45, low: .25 }, brow: { up: -1, tilt: 2, arch: -.6 }, mouth: { smile: -.7, w: 2, open: 1.25, grit: 1, y: .3 }, marks: { heat: 1, band: 1, knit: 1.3, vein: 1.35, steam: 1, fold: -1.2 } },
  sob: { big: 1, name: 'ร้องไห้โฮ', eye: { open: 0, arc: -1.1 }, brow: { up: .5, tilt: -1.9 }, mouth: { smile: -.8, w: 1.9, open: 1.5, teeth: 1, wave: .5, y: .45 }, marks: { stream: 1, hatch: .9, knit: 1, fold: -.8 } },
  despair: { big: 1, name: 'หมดหวัง', eye: { open: .62, slant: -.9, iris: .5, y: -.5 }, brow: { up: .7, tilt: -1.7 }, mouth: { smile: -1.1, w: .7, open: .12, wave: .7 }, marks: { gloom: 1.3, bag: 1.2, sigh: 1, fold: -.8, sweat: .7 } },
  shock: { big: 1, name: 'ช็อก', eye: { hide: 1 }, brow: { up: 2, tilt: -.5, arch: .5 }, mouth: { w: 1.2, open: 1.75, round: 1, y: .4 }, marks: { goggle: 1, dot: 1, gloom: 1.15, fly: .9 } },
  nervous: { big: 1, name: 'เหงื่อตก', eye: { open: 1.1, iris: .5, x: .7 }, brow: { up: .9, tilt: -1.4 }, mouth: { smile: .6, w: 1.9, open: .7, grit: 1, wave: .5 }, marks: { sweat: 1.4, fly: .7, gloom: .6, fold: 1, bag: .7 } },
  dizzy: { big: 1, name: 'มึนตึ้บ', eye: { hide: 1 }, brow: { up: 1, tilt: -1.2 }, mouth: { w: 1.2, open: .45, wave: 1.7, smile: -.2 }, marks: { goggle: 1, spiral: 1, sweat: 1, hatch: .8 } },
  deadpan: { big: 1, name: 'หน้าตาย', eye: { hide: 1 }, brow: { up: .2, arch: -1.2 }, mouth: { smile: 0, w: 1.5 }, marks: { dash: 1, sweat: 1.2 } },
  villain: { big: 1, name: 'ยิ้มร้าย', eye: { open: .62, slant: 1.2, iris: .5, low: .2 }, brow: { up: -.7, tilt: 1.7, arch: -.3 }, mouth: { smile: 1.7, w: 2.1, open: 1, grit: 1 }, marks: { gloom: 1.3, fold: 1.2, knit: .8, crinkle: .8 } },
  // ---------- แนวสยองขวัญ (คู่กับ look/ink.js) ----------
  haunted: { big: 1, name: 'ตาค้าง', eye: { open: 1.32, iris: .36 }, brow: { up: .55, tilt: -.6 }, mouth: { smile: -.3, w: .75, open: .2 }, marks: { bag: 1.5, gloom: .6 } },
  uncanny: { big: 1, name: 'ยิ้มหลอน', eye: { open: 1.25, iris: .3, low: .1 }, brow: { up: 1, tilt: -.5 }, mouth: { smile: 1.9, w: 2.5, open: .85, grit: 1 }, marks: { bag: 1.5, gloom: 1, fold: 1.2 } },
  yuck: { big: 1, name: 'แหวะ', eye: { hide: 1 }, brow: { up: -.4, tilt: .9 }, mouth: { smile: -.9, w: 1.1, open: .6, lick: 1 }, marks: { squint: 1, knit: 1, gloom: .7, sweat: .8, fold: -1 } },
};
// สั่งแยกจากอารมณ์ได้: กะพริบตา มองซ้ายขวา และรูปปากตามเสียง (ชื่อตามมาตรฐาน VRM ใช้ลิปซิงก์ต่อได้)
export const CONTROLS = { blinkLeft: { eye: { L: { open: 0 } } }, blinkRight: { eye: { R: { open: 0 } } }, lookLeft: { eye: { x: 1 } }, lookRight: { eye: { x: -1 } }, lookUp: { eye: { y: 1 } }, lookDown: { eye: { y: -1 } }, aa: { mouth: { open: .85, w: 1.05, teeth: 1 } }, ih: { mouth: { open: .22, w: 1.15, teeth: 1 } }, ou: { mouth: { open: .3, w: .4, round: 1 } }, ee: { mouth: { open: .3, w: 1.3, teeth: 1, smile: .3 } }, oh: { mouth: { open: .62, w: .62, round: 1 } } };
export const MORPHS = [...Object.keys(EMOTIONS).slice(1), ...Object.keys(CONTROLS)];
const REST = { eye: { open: 1, arc: -.35, low: 0, slant: 0, x: 0, y: 0, iris: 1, hide: 0 }, brow: { up: 0, tilt: 0, arch: 0, knit: 0 }, mouth: { smile: .32, w: .8, open: 0, round: 0, skew: 0, wave: 0, teeth: 0, y: 0, grit: 0, lick: 0, lipUp: 0, press: 0, x: 0 } };
const ask = (part, name, s) => { const e = (name && (EMOTIONS[name] || CONTROLS[name]))?.[part] || {}, { L, R, ...both } = e; return { ...REST[part], ...both, ...(s > 0 ? L : R) }; };
// ---------- แบบตา ----------
// cu cv ตำแหน่ง · hw hh ครึ่งกว้างครึ่งสูง · sq ความเหลี่ยม · iris รัศมีตาดำ · lash หนาขนตา · wing หางตา
export const EYES = {
  round: { name: 'กลมโต', cu: .0435, cv: .113, hw: .0205, hh: .0262, sq: 2.3, iris: [.0148, .0185], lash: .0052, wing: .0035 },
  almond: { name: 'เรียว', cu: .0445, cv: .112, hw: .0225, hh: .0172, sq: 2, iris: [.0125, .0145], lash: .0046, wing: .006, up: .16 },
  dot: { name: 'จุดกลม', cu: .042, cv: .108, hw: .0108, hh: .0155, sq: 2, iris: [.0108, .0155], lash: .0036, wing: 0, solid: 1 },
  calm: { name: 'ผู้ใหญ่', cu: .043, cv: .112, hw: .0188, hh: .0118, sq: 2.1, iris: [.0098, .0112], lash: .0036, wing: .002, up: .06, crease: 1 },
  bright: { name: 'คมหวาน', cu: .0435, cv: .112, hw: .0205, hh: .0142, sq: 2, iris: [.0112, .0128], lash: .005, wing: .0062, up: .13, crease: 1 },
  deep: { name: 'ลึกเข้ม', cu: .0425, cv: .112, hw: .0196, hh: .0108, sq: 2.5, iris: [.0098, .0108], lash: .0044, wing: .0015, lid: .9, crease: 1 },
  narrow: { name: 'ตาชั้นเดียวคม', cu: .043, cv: .112, hw: .0205, hh: .0096, sq: 1.9, iris: [.0098, .0106], lash: .004, wing: .0046, up: .17 },
  elder: { name: 'หนังตาตก', cu: .043, cv: .1115, hw: .0178, hh: .0108, sq: 2, iris: [.0092, .0102], lash: .0026, wing: 0, up: -.16, lid: .76, crease: 1 },
  sleepy: { name: 'ตาปรือ', cu: .0445, cv: .11, hw: .022, hh: .0225, sq: 2.4, iris: [.0145, .0165], lash: .0062, wing: .003, lid: .7 },
};
// ตาเล็กแบบผู้ใหญ่เบิกได้มากกว่าตาโต เทียบกับขนาดตัวเอง ตกใจแล้วจึงเห็นชัดทุกแบบ
function eye(st, a, s) { const { cu, cv, hw, hh, sq } = st, sup = x => (1 - min(1, abs(x)) ** sq) ** (1 / sq), wide = a.open > 1 ? 1 + (a.open - 1) * (1 + 2.1 * clamp((.0262 - hh) / .0154, 0, 1)) : 1, open = a.open > 1 ? wide : a.open * (a.open > 0 && st.lid ? mix(1, st.lid, a.open) : 1), tilt = x => (st.up || 0) * hw * x * 1; // x −1 หัวตา → 1 หางตา
  const shut = x => tilt(x) + hh * (-.12 + .46 * a.arc * (1 - x * x)), full = x => tilt(x) + hh * sup(x) * wide, bot = x => tilt(x) - hh * sup(x) * wide;
  const o = min(1, open), lo = x => mix(shut(x), max(bot(x), -hh * (1 - a.low * 1.55) + a.low * hh * .25 * (1 - x * x)), min(1, open * 3.2) * (open <= 0 ? 0 : 1)), top = x => { let y = mix(shut(x), mix(lo(x), full(x), open >= 1 ? 1 : .08 + .92 * open), open <= 0 ? 0 : min(1, open * 3.2)); if (a.slant && open > 0) y = min(y, hh * (.62 + .1 * open) + hh * .42 * a.slant * x * sign(1)); return max(y, lo(x)); };
  const put = ([x, y]) => [s * (cu + x), cv + y], cx = (s * a.x) * (hw - st.iris[0] * .6) * .82, cy = a.y * hh * .4 + tilt(0), ir = a.iris, clip = (x, y) => { const X = clamp(x / hw, -.985, .985); return [X * hw, clamp(y, lo(X), top(X))]; }, L = [];
  if (!st.solid) L.push(['white', .0012, strip(18, 6, (i, j) => { const x = (i * 2 - 1) * .99, X = sin(x * PI / 2); return put([X * hw, mix(lo(X), top(X), j)]); })]);
  const cxx = st.solid ? cx * .5 : cx, [rx, ry] = st.iris; L.push([st.solid ? 'pupil' : 'iris', .002, disc(26, 5, (r, t) => put(clip(cxx + cos(t) * r * rx * ir, cy + sin(t) * r * ry * ir)))]);
  if (!st.solid) L.push(['pupil', .0027, disc(20, 3, (r, t) => put(clip(cxx + cos(t) * r * rx * .56 * ir, cy + sin(t) * r * ry * .58 * ir)))]);
  // แสงสะท้อนอยู่ข้างเดียวกันทั้งสองตา
  const hl = (dx, dy, r) => disc(12, 2, (q, t) => put(clip(cxx + s * dx * rx + cos(t) * q * r, cy + dy * ry + sin(t) * q * r * 1.15))); L.push(['shine', .0034, hl(.38, .42, rx * .3)], ['shine', .0034, hl(-.36, -.42, rx * .16)]);
  const closed = 1 - min(1, open * 2), base = st.solid ? closed : 1; const lash = t => { const x = t * 2.1 - 1.03, X = clamp(x, -1, 1); return put([X * hw + (x > 1 ? (x - 1) * hw : 0), top(X) + max(0, x - .72) * st.wing * 2.2]); }, lashW = t => base * st.lash * (.35 + .65 * sin(min(1, t * 1.15) * PI * .62)) * (t > .93 ? (1 - t) / .07 : 1) * (t < .06 ? t / .06 : 1); L.push(['lash', .0038, line(20, lash, lashW)]);
  // ยิ้มหรือร้องไห้จนตาปิด: วาดทับด้วยเส้นปากกา จึงเห็นชัดทุกสีผิว   กะพริบตา (ไม่มี arc) ใช้ขนตาอย่างเดิม
  const pen = a.arc && !a.hide ? clamp((closed - .55) / .4, 0, 1) : 0; L.push(['pen', pen ? .0044 : -.004, line(20, lash, t => pen ? max(lashW(t), .0042 * sin(max(.06, min(.94, t)) * PI) ** .5) * pen : 0)]);
  // รอยพับเปลือกตาบน
  if (st.crease) L.push(['crease', .0011, line(16, t => { const x = t * 1.9 - .95; return put([x * hw * 1.04, max(top(clamp(x, -1, 1)), tilt(x) + hh * sup(x) * .35) + st.lash * .5 + .0034 + .0012 * (1 - x * x)]); }, t => .0013 * sin(t * PI) ** .5)]);
  return a.hide ? L.map(([m, , g]) => [m, -.006, g]) : L; }
// ---------- แบบคิ้ว ----------
export const BROWS = { soft: { name: 'บาง', w: .021, th: .0052, arch: .0045, taper: .4 }, bold: { name: 'หนา', w: .0225, th: .0095, arch: .003, taper: .6 }, short: { name: 'สั้น', w: .012, th: .008, arch: .002, taper: .9 }, thin: { name: 'โก่ง', w: .0225, th: .0036, arch: .0085, taper: .3 }, strong: { name: 'เข้มคม', w: .024, th: .0078, arch: .0042, taper: .3, peak: 1 }, bushy: { name: 'ดกฟู', w: .0225, th: .0108, arch: .0035, taper: .75, tuft: 1 } };
const BROW_GLOW = .0044; // คิ้วที่ขยับแรงมีแถบสว่าง (rim) รองข้างใต้ เห็นเฉพาะบนผิวเข้ม
function brow(st, a, s, E) { const kn = a.knit || 0, cv = (E.bv ?? E.cv + E.hh + .0185) - kn * .0014, cu = E.cu + .002 + (st.gap || 0); const path = t => { const x = t * 2 - 1; return [s * (cu + x * st.w - kn * .0052 * (1 - t) ** .8), cv + a.up * (a.up > 0 ? .0118 : .0085) + x * (st.up || 0) * st.w + x * a.tilt * .0072 + (st.arch + a.arch * .004) * (1 - (st.peak ? x > .25 ? ((x - .25) / .75) ** 1.4 : ((.25 - x) / 1.25) ** 1.6 : x * x)) + (st.tuft ? .0011 * sin(t * 34) : 0)]; }, th = t => (st.tuft ? 1 + .16 * sin(t * 41) : 1) * st.th * mix(1, st.taper, t) * min(1, t * 8 + .3, (1 - t) * 6 + .15), v = min(1, (abs(a.tilt) + abs(a.up)) * .8); return [['rim', v > .3 ? .001 : -.004, line(14, path, t => v > .3 ? th(t) + BROW_GLOW * v : 0)], ['brow', .0022, line(14, path, th)]]; }
// ---------- แบบปาก ----------
// ผิวรอบปากเลื่อนลงตามกราม (flex.js): หาจุดบนผิวก่อนเลื่อนที่จะไปลงตรง v พอดี ช่องปากจึงได้รูปตามที่วาดเสมอ
const sag = (v, mv, j) => { let q = v; for (let i = 0; i < 4; i++) q = v + j * DROP * lipDrop(mv, q); return q; };
export const MOUTHS = { line: { name: 'เส้นบาง', w: .022, th: .0032, lip: 0 }, lips: { name: 'ริมฝีปาก', w: .019, th: .0072, lip: 1 }, cat: { name: 'ปากแมว', w: .02, th: .0032, lip: 0, cat: 1 }, wide: { name: 'ยิ้มกว้าง', w: .032, th: .0034, lip: 0 }, thin: { name: 'บางนิ่ง', w: .0215, th: .0052, lip: 2, low: 1.15 }, natural: { name: 'ริมฝีปากธรรมชาติ', w: .0215, th: .0078, lip: 2, low: 1.35 }, plump: { name: 'ริมฝีปากอิ่ม', w: .0232, th: .0112, lip: 2, low: 1.45 } };
function mouth(st, a, cv = .0475, jaw = 1, lift = 0) { a = { ...a, open: a.open * jaw }; if (jaw < 1) Object.assign(a, { open: min(a.open, .78 * jaw), w: min(a.w, 1.4), smile: min(a.smile, 1), smileR: min(a.smileR ?? a.smile, 1), y: a.y * .2 }); cv += a.y * .012; const sL = a.smile, sR = a.smileR ?? a.smile, sm = x => sL === sR ? sL : mix(sR, sL, clamp(x * .8 + .5, 0, 1)), pr = a.press || 0, lu = a.lipUp || 0, x0 = (a.x || 0) * .009; const w = min(.05, st.w * a.w) * mix(1, .8, a.round), h = .026 * a.open * mix(1, .85, a.round), fix = a.jaw ? y => sag(y, a.jawV, a.jaw) : y => y, up0 = x => { const c = (x * x - .45) * .0125 * sm(x) * min(1.3, a.w), k = st.cat ? -.0038 * abs(sin(x * PI)) * (1 - a.open * .7) : 0; return c + k + a.wave * .0022 * sin(x * PI * 3) + x * a.skew * .0042 + (a.round ? h * .5 * a.round * (sqrt(max(0, 1 - x * x)) - .0) : 0) - (sL + sR > 0 ? max(0, .5 - (sL + sR) * 2) * a.open * .004 : a.open * .002); }, up = lu ? x => up0(x) + lu * .0058 * (1 - x * x) ** .7 : up0;
  const belly = x => mix((1 - x * x) ** .62, sqrt(max(0, 1 - x * x)) * (1 + a.round * .5), a.round), lo = x => up0(x) - h * belly(x), X = i => sin((i - .5) * PI * .998), at = (x, y) => [x0 + x * w, fix(cv + y)], L = [], front = L => lift ? L.map(([m, h, g]) => [m, h > 0 ? h + lift : h, g]) : L; // มีเครา: ดันปากมาหน้าเครา
  L.push(['mouth', .0014, strip(18, 5, (i, j) => { const x = X(i); return at(x, mix(lo(x), up(x), j)); })]);
  L.push(['tongue', a.grit ? .0004 : .002, disc(18, 3, (r, t) => { const x = clamp(cos(t) * r * .62, -.98, .98); return at(x, clamp(lo(0) + h * .06 + (sin(t) * r) * h * .42, lo(x), up(x))); })]);
  L.push(['teeth', .0021, strip(16, 5, (i, j) => { const x = X(i) * .9; return at(x, clamp(up(x) - mix(max(a.teeth * min(h * .3, .0062), lu * .0062) * (1 - x ** 6), up(x) - lo(x), a.grit) * (1 - j), lo(x), up(x))); })]);
  // กัดฟัน: เส้นแบ่งฟันแนวนอนหนึ่งเส้น แนวตั้งเจ็ดเส้น    แลบลิ้น: แผ่นลิ้นห้อยพ้นริมฝีปากล่าง
  const G = a.grit, gap = (x, j) => mix(lo(x), up(x), j); L.push(['seam', G ? .0027 : -.004, line(16, t => { const x = (t * 2 - 1) * .9; return at(x, gap(x, .5)); }, () => G * .0016)]); for (let i = -3; i <= 3; i++) L.push(['seam', G ? .0027 : -.004, line(4, t => { const x = i * .245; return at(x, gap(x, .04 + t * .92)); }, () => G * .0015)]);
  L.push(['tongue', a.lick ? .0042 : -.004, disc(20, 4, (r, t) => at(.12 + cos(t) * r * .5 * a.lick, lo(0) + h * .55 - (.0145 - sin(t) * r * (sin(t) > 0 ? .0125 : .0175)) * a.lick))]); L.push(['lip', a.lick ? .0052 : -.004, line(6, t => at(.12, lo(0) + h * .55 - (.003 + t * .02) * a.lick), t => .0018 * a.lick * sin(max(.05, min(.95, t)) * PI))]);
  const th = t => st.th * (1 - .55 * pr) * (st.lip ? (.25 + .75 * sin(t * PI)) : min(1, t * 9 + .35, (1 - t) * 9 + .35)); 
  // lip 2 = ริมฝีปากเต็มรูป: บนมีกระจับ ล่างหนากว่า แล้วเส้นรอยประกบทับอีกชั้น
  if (st.lip === 2) { const fat = st.th * (1 - .62 * pr), bow = x => 1 - .3 * Math.exp(-(x * x) / .02) + .14 * Math.exp(-((abs(x) - .28) ** 2) / .03), e = x => sqrt(max(0, 1 - x * x)) ** 1.15; L.push(['lipN', .0022, strip(24, 3, (i, j) => { const x = X(i); return at(x * 1.04, up(x) + fat * .62 * e(x) * bow(x) * j); })], ['lipN', .0023, strip(24, 3, (i, j) => { const x = X(i); return at(x * 1.02, lo(x) - fat * .62 * st.low * e(x) ** 1.3 * (1 - j)); })], ['line', .0029, line(20, t => { const x = X(t); return at(x, up(x)); }, t => .0021 * min(1, t * 9 + .3, (1 - t) * 9 + .3))]); return front(L); }
  L.push([st.lip ? 'lip' : 'line', .0028, line(20, t => { const x = X(t); return at(x, up(x)); }, th)], [st.lip ? 'lip' : 'line', .0027, line(20, t => { const x = X(t); return at(x, lo(x) - (st.lip ? .0022 * (1 - x * x) : 0)); }, t => th(t) * (st.lip ? 1.1 : .75))]); return front(L); }
// ---------- ริ้วรอยตามวัย ----------
export const LINES = { none: { name: 'เรียบ' }, some: { name: 'วัยกลางคน', smile: .7, bag: .6 }, elder: { name: 'สูงวัย', smile: 1, bag: 1, fore: 3, crow: 3, mar: 1 } };
const wrinkles = (st, E, mv) => { const L = [], put = (path, th, n = 12) => L.push(['crease', .0009, line(n, path, t => th * sin(max(.02, min(.98, t)) * PI) ** .7)]); for (const s of [1, -1]) { if (st.smile) put(t => [s * (.0195 + .0165 * t ** .8 + .003 * sin(t * PI)), mix(.088, mv - .002, t)], .0017 * st.smile); if (st.bag) put(t => { const x = t * 1.7 - .85; return [s * (E.cu + x * E.hw), E.cv - E.hh - .0052 - .0032 * (1 - x * x)]; }, .0014 * st.bag); for (let i = 0; i < (st.crow || 0); i++) { const a = (i - 1) * .42 - .08; put(t => [s * (E.cu + E.hw + .0055 + t * .0125 * cos(a)), E.cv + .001 + (i - 1) * .0035 + t * .0125 * sin(a) - .002 * t * t], .0012, 7); } if (st.mar) put(t => [s * (.029 + .003 * t), mix(mv - .006, mv - .021, t)], .0013, 8); } for (let i = 0; i < (st.fore || 0); i++) put(t => { const x = t * 2 - 1; return [x * (.045 - i * .006), E.cv + E.hh + .043 + i * .0135 + .0025 * (1 - x * x) + .0008 * sin(t * 13 + i)]; }, .0014, 18); return L; };
// แก้มแดงและน้ำตา: ซ่อนใต้ผิวตอนหน้าเฉย
const extra = (e, E, ev = 0) => { const b = e.blush || 0, d = e.tear || 0, L = []; for (const s of [1, -1]) { const g = b || .3, q = d || .3; L.push(['blush', b ? .0011 : -.004, disc(22, 3, (r, t) => [s * (.062 + cos(t) * r * .0165 * g), ev * .7 + .0735 + sin(t) * r * .0095 * g])]); L.push(['tear', d ? .004 : -.004, disc(16, 3, (r, t) => [s * (E.cu + .012 + cos(t) * r * .0052 * q * (1 - .35 * max(0, sin(t)))), ev * .7 + .074 + (sin(t) * (sin(t) > 0 ? 1.9 : 1)) * r * .006 * q])]); } return L; };
// ---------- รวมเป็นตาข่ายพร้อมทุกอารมณ์ ----------
// คืน [{part, mat, P, N, T, morphs: {ชื่อ: ส่วนต่างของตำแหน่ง}}] หนึ่งก้อนต่อวัสดุ
// แบบที่เลือก + ค่าปรับขนาดและรูปทรง (tune) → ชุดเส้นที่ใช้วาดหน้าหนึ่งหน้า
//   tune: eyeSize eyeWide eyeTall eyeTilt eyeGap eyeY irisSize lash · browThick browWide browArc browY browGap browTilt · mouthSize lipThick mouthY  (0 = ตามแบบ, −1..1)
export const FACE_TUNE = { eyeSize: 'ขนาดตา', eyeWide: 'ความกว้างตา', eyeTall: 'ความสูงตา', eyeTilt: 'หางตา', eyeGap: 'ระยะห่างตา', eyeY: 'ตำแหน่งตา', irisSize: 'ขนาดตาดำ', lash: 'ขนตา', browThick: 'ความหนาคิ้ว', browWide: 'ความยาวคิ้ว', browArc: 'ความโก่งคิ้ว', browY: 'ความสูงคิ้ว', browGap: 'ระยะห่างคิ้ว', browTilt: 'หางคิ้ว', mouthSize: 'ความกว้างปาก', lipThick: 'ความหนาริมฝีปาก', mouthY: 'ตำแหน่งปาก' };
export function faceKit(H, { eyes = 'round', brows = 'soft', mouth: mo = 'line', lines = 'none', jaw = 1, lift = 0, tune } = {}) { const t = k => clamp(tune?.[k] || 0, -1, 1), up = (k, q) => 1 + t(k) * q, e = EYES[eyes], b = BROWS[brows], m = MOUTHS[mo], z = up('eyeSize', .3), r = up('irisSize', .3) * z;
  const E = { ...e, hw: e.hw * z * up('eyeWide', .22), hh: e.hh * z * up('eyeTall', .38), up: (e.up || 0) + t('eyeTilt') * .3, cu: e.cu * up('eyeGap', .14) + e.hw * (z - 1) * .35, cv: e.cv + H.ev + t('eyeY') * .009, iris: e.iris.map(v => v * r), lash: e.lash * up('lash', .75), wing: e.wing * up('lash', .9) + max(0, t('lash')) * .0022, tuned: !!tune };
  E.bv = E.cv + E.hh + .0185 + t('browY') * .0085; const B = { ...b, w: b.w * up('browWide', .3), th: b.th * up('browThick', .6), arch: b.arch + t('browArc') * .0052, gap: t('browGap') * .0055, up: t('browTilt') * .28 }, M = { ...m, w: m.w * up('mouthSize', .32), th: m.th * up('lipThick', .55) };
  return { E, B, M, lines: LINES[lines] || LINES.none, jaw, lift, ev: H.ev, mv: H.mv + t('mouthY') * .006 }; }
// คำสั่งสีหน้าของอารมณ์หรือคำสั่งแยกหนึ่งตัว ในรูปที่ drawFace ใช้
export const askAll = n => { const e = (n && (EMOTIONS[n] || CONTROLS[n])) || {}; return { eye: [1, -1].map(s => ask('eye', n, s)), brow: [1, -1].map(s => ask('brow', n, s)), mouth: ask('mouth', n, 1), blush: e.blush, tear: e.tear, marks: e.marks || {} }; };
// วาดหน้าหนึ่งหน้า → เส้นและแผ่นต่อส่วน   A ดู askAll และ toDraw ใน dials.js · only = วาดเฉพาะบางส่วน
export const FACE_PARTS = ['eyes', 'brows', 'mouth', 'extra', 'lines'];
export function drawFace(K, A, only) { const { E, B, M, jaw, ev, mv } = K, w = p => !only || only.includes(p), a = A.mouth, sL = a.smile, sR = a.smileR ?? sL, W = jaw < 1 ? min(a.w, 1.4) : a.w, my = mv + a.y * (jaw < 1 ? .0024 : .012), corner = s => my + .0069 * s * min(1.3, W);
  return { eyes: w('eyes') && [1, -1].flatMap((s, i) => eye(E, A.eye[i], s)), brows: w('brows') && [1, -1].flatMap((s, i) => brow(B, A.brow[i], s, E)), mouth: w('mouth') && mouth(M, a, mv, jaw, K.lift), extra: w('extra') && [...extra(A, E, ev), ...marks(A.marks || {}, E, { mw: min(.05, M.w * W) * mix(1, .8, a.round), corner: corner(sL), cornerR: corner(sR), mv: my, ev })], lines: w('lines') && wrinkles(K.lines, E, mv) }; }
// ---------- รวมเป็นตาข่ายพร้อมทุกอารมณ์ ----------
// คืน [{part, mat, P, N, T, morphs: {ชื่อ: ส่วนต่างของตำแหน่ง}}] หนึ่งก้อนต่อวัสดุ   ใช้ตอนส่งออก GLB และทำภาพ   ในหน้าเว็บใช้ live-face.js ที่วาดใหม่ทุกเฟรม
export const flips = (Qs, T) => { let d = 0; for (const Q of Qs) for (let t = 0; t < T.length; t += 3) { const a = Q[T[t]], c = Q[T[t + 1]], e = Q[T[t + 2]]; d += (c[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (c[1] - a[1]); } return d < 0; };
export function faceMesh(H, o = {}) { const K = faceKit(H, o), make = n => drawFace(K, askAll(n));
  const lay = L => L.map(([mat, h, g]) => ({ mat, T: g.T, R: g.S ? g.S.map((p, i) => [H.at(...p), g.N[i]]) : g.Q.map(([u, v]) => H.onFace(u, v, h * H.k)), Q: g.Q, S: g.S })), base = make(null), out = [];
  const all = Object.fromEntries(MORPHS.map(n => [n, make(n)]));
  for (const part in base) { const by = new Map(), b0 = lay(base[part]); b0.forEach((g, i) => { let o = by.get(g.mat); if (!o) { by.set(g.mat, o = { part, mat: g.mat, P: [], N: [], T: [], morphs: {} }); for (const n of MORPHS) o.morphs[n] = []; } const k = o.P.length / 3, area = g.T.slice(0, 3); for (const [p, n] of g.R) { o.P.push(...p); o.N.push(...n); }
      // แผ่นฝั่งขวาวาดกลับด้าน พลิกให้หน้าออกนอก
      const flip = !g.S && flips([g.Q, ...Object.values(all).map(a => a[part][i][2].Q)], g.T); for (let t = 0; t < g.T.length; t += 3) !flip ? o.T.push(g.T[t] + k, g.T[t + 1] + k, g.T[t + 2] + k) : o.T.push(g.T[t] + k, g.T[t + 2] + k, g.T[t + 1] + k);
      for (const n of MORPHS) { if (g.S) { all[n][part][i][2].S.forEach((p, j) => o.morphs[n].push(...g.S[j].map((v, q) => (p[q] - v) * H.k))); continue; } const Q = all[n][part][i][2].Q, h = all[n][part][i][1], same = h === base[part][i][1]; Q.forEach(([u, v], j) => { const q = g.Q[j]; if (same && abs(u - q[0]) + abs(v - q[1]) < 1e-7) { o.morphs[n].push(0, 0, 0); return; } const p = H.onFace(u, v, h * H.k)[0], r = g.R[j][0]; o.morphs[n].push(p[0] - r[0], p[1] - r[1], p[2] - r[2]); }); } }); out.push(...by.values()); }
  for (const o of out) for (const n of MORPHS) if (!o.morphs[n].some(v => v)) delete o.morphs[n]; return out; }
