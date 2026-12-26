// หน้าตาที่หยิบเปลี่ยนได้: ตา คิ้ว ปาก แต่ละแบบวาดเป็นเส้นสองมิติบนหน้า แล้วแปะลงผิวหัว
// ทุกแบบรับ "คำสั่งสีหน้า" ชุดเดียวกัน (EMOTIONS และ CONTROLS) เปลี่ยนตาหรือปากแล้วอารมณ์เดิมจึงยังใช้ได้
const { min, max, abs, sin, cos, PI, sign, sqrt } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
// ---------- อารมณ์ ----------
// ตา: open ลืมแค่ไหน · arc เส้นตาตอนปิด (บวก = โค้งขึ้นแบบยิ้ม) · low เปลือกตาล่างยกขึ้น · slant เปลือกตาบนเอียง (บวก = หัวตาต่ำ โกรธ) · x y มองไปทางไหน · iris ขนาดตาดำ   L R = เฉพาะข้าง
// คิ้ว: up ยก · tilt เอียง (บวก = หัวคิ้วต่ำ) · arch โค้ง    ปาก: smile มุมปาก · w กว้าง · open อ้า · round ห่อ · skew เบี้ยว · wave เส้นหยัก · teeth เห็นฟัน
export const EMOTIONS = {
  neutral: { name: 'เฉย' },
  happy: { name: 'ยิ้ม', eye: { low: .22 }, brow: { up: .3 }, mouth: { smile: 1, w: 1.25, open: .32, teeth: 1 }, blush: .5 },
  laugh: { name: 'หัวเราะ', eye: { open: 0, arc: 1 }, brow: { up: .7 }, mouth: { smile: 1.1, w: 1.45, open: 1, teeth: 1 }, blush: .8 },
  sad: { name: 'เศร้า', eye: { open: .74, slant: -.75, y: -.35 }, brow: { up: .35, tilt: -1 }, mouth: { smile: -.9, w: .8 } },
  cry: { name: 'ร้องไห้', eye: { open: 0, arc: -.75 }, brow: { up: .3, tilt: -1.25 }, mouth: { smile: -1, w: 1.1, open: .72, teeth: 1 }, tear: 1, blush: .5 },
  angry: { name: 'โกรธ', eye: { open: .84, slant: 1, low: .1, iris: .9 }, brow: { up: -.75, tilt: 1.3, arch: -.6 }, mouth: { smile: -.8, w: .95, open: .16, teeth: 1 } },
  surprised: { name: 'ตกใจ', eye: { open: 1.16, iris: .74 }, brow: { up: 1.35, arch: .5 }, mouth: { w: .5, open: .85, round: 1 } },
  shy: { name: 'เขิน', eye: { open: .8, low: .12, x: .5, y: -.45 }, brow: { up: .3, tilt: -.7 }, mouth: { smile: .55, w: .62, wave: .5 }, blush: 1.15 },
  scared: { name: 'กลัว', eye: { open: 1.1, iris: .62, slant: -.3 }, brow: { up: .9, tilt: -1.15 }, mouth: { smile: -.35, w: 1.1, open: .24, wave: 1, teeth: 1 } },
  sleepy: { name: 'ง่วง', eye: { open: .36, y: -.3 }, brow: { up: .15, tilt: -.35 }, mouth: { w: .5, open: .24, round: .8 } },
  think: { name: 'สงสัย', eye: { open: .86, x: -.6, y: .5, R: { open: .7 } }, brow: { L: { up: 1.15, arch: .5 }, R: { up: -.35, tilt: .5 } }, mouth: { smile: -.2, w: .6, skew: .8 } },
  wink: { name: 'ขยิบตา', eye: { low: .15, R: { open: 0, arc: .9 } }, brow: { L: { up: .7 }, R: { up: -.1 } }, mouth: { smile: 1, w: 1.1, open: .3, skew: .3, teeth: 1 }, blush: .4 },
  smug: { name: 'เจ้าเล่ห์', eye: { open: .6, slant: .45, low: .12, x: .35 }, brow: { L: { up: .8, tilt: .3 }, R: { up: -.4, tilt: .7 } }, mouth: { smile: .85, w: .95, skew: .7 } },
};
// สั่งแยกจากอารมณ์ได้: กะพริบตา มองซ้ายขวา และรูปปากตามเสียง (ชื่อตามมาตรฐาน VRM ใช้ลิปซิงก์ต่อได้)
export const CONTROLS = { blinkLeft: { eye: { L: { open: 0 } } }, blinkRight: { eye: { R: { open: 0 } } }, lookLeft: { eye: { x: 1 } }, lookRight: { eye: { x: -1 } }, lookUp: { eye: { y: 1 } }, lookDown: { eye: { y: -1 } }, aa: { mouth: { open: .85, w: 1.05, teeth: 1 } }, ih: { mouth: { open: .22, w: 1.15, teeth: 1 } }, ou: { mouth: { open: .3, w: .4, round: 1 } }, ee: { mouth: { open: .3, w: 1.3, teeth: 1, smile: .3 } }, oh: { mouth: { open: .62, w: .62, round: 1 } } };
export const MORPHS = [...Object.keys(EMOTIONS).slice(1), ...Object.keys(CONTROLS)];
const REST = { eye: { open: 1, arc: -.35, low: 0, slant: 0, x: 0, y: 0, iris: 1 }, brow: { up: 0, tilt: 0, arch: 0 }, mouth: { smile: .32, w: .8, open: 0, round: 0, skew: 0, wave: 0, teeth: 0 } };
const ask = (part, name, s) => { const e = (name && (EMOTIONS[name] || CONTROLS[name]))?.[part] || {}, { L, R, ...both } = e; return { ...REST[part], ...both, ...(s > 0 ? L : R) }; };
// ---------- ปั้นแผ่นบนหน้า ----------
// strip: แผ่นตาราง fn(i 0..1, j 0..1) → [u, v]   disc: วงกลม   ทุกอารมณ์ใช้จำนวนจุดเท่ากัน จึงผสมกันได้
const strip = (n, m, fn) => { const Q = [], T = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) Q.push(fn(i / n, j / m)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; T.push(a, b, d, a, d, c); } return { Q, T }; };
const disc = (n, m, fn) => { const Q = [fn(0, 0)], T = []; for (let r = 1; r <= m; r++) for (let i = 0; i < n; i++) Q.push(fn(r / m, i / n * PI * 2)); for (let i = 0; i < n; i++) T.push(0, 1 + i, 1 + (i + 1) % n); for (let r = 0; r < m - 1; r++) for (let i = 0; i < n; i++) { const a = 1 + r * n + i, b = 1 + r * n + (i + 1) % n; T.push(a, a + n, b + n, a, b + n, b); } return { Q, T }; };
// เส้นหนาตามแนว path(t)   th = ความหนาที่จุด t
const line = (n, path, th) => { const P = Array.from({ length: n + 1 }, (_, i) => path(i / n)), nor = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }); return strip(n, 1, (t, j) => { const i = Math.round(t * n), h = th(t) * (j - .5); return [P[i][0] + nor[i][0] * h, P[i][1] + nor[i][1] * h]; }); };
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
function eye(st, a, s) { const { cu, cv, hw, hh, sq } = st, sup = x => (1 - min(1, abs(x)) ** sq) ** (1 / sq), open = a.open * (a.open > 0 && st.lid ? mix(1, st.lid, min(1, a.open)) : 1), tilt = x => (st.up || 0) * hw * x * 1; // x −1 หัวตา → 1 หางตา
  const shut = x => tilt(x) + hh * (-.12 + .46 * a.arc * (1 - x * x)), full = x => tilt(x) + hh * sup(x) * (a.open > 1 ? a.open : 1), bot = x => tilt(x) - hh * sup(x) * (a.open > 1 ? a.open : 1);
  const o = min(1, open), lo = x => mix(shut(x), max(bot(x), -hh * (1 - a.low * 1.55) + a.low * hh * .25 * (1 - x * x)), min(1, open * 3.2) * (open <= 0 ? 0 : 1)), top = x => { let y = mix(shut(x), mix(lo(x), full(x), open >= 1 ? 1 : .08 + .92 * open), open <= 0 ? 0 : min(1, open * 3.2)); if (a.slant && open > 0) y = min(y, hh * (.62 + .1 * open) + hh * .42 * a.slant * x * sign(1)); return max(y, lo(x)); };
  const put = ([x, y]) => [s * (cu + x), cv + y], cx = (s * a.x) * hw * .3, cy = a.y * hh * .26 + tilt(0), ir = a.iris, clip = (x, y) => { const X = clamp(x / hw, -.985, .985); return [X * hw, clamp(y, lo(X), top(X))]; }, L = [];
  if (!st.solid) L.push(['white', .0012, strip(18, 6, (i, j) => { const x = (i * 2 - 1) * .99, X = sin(x * PI / 2); return put([X * hw, mix(lo(X), top(X), j)]); })]);
  const cxx = st.solid ? cx * .5 : cx, [rx, ry] = st.iris; L.push([st.solid ? 'pupil' : 'iris', .002, disc(26, 5, (r, t) => put(clip(cxx + cos(t) * r * rx * ir, cy + sin(t) * r * ry * ir)))]);
  if (!st.solid) L.push(['pupil', .0027, disc(20, 3, (r, t) => put(clip(cxx + cos(t) * r * rx * .56 * ir, cy + sin(t) * r * ry * .58 * ir)))]);
  // แสงสะท้อนอยู่ข้างเดียวกันทั้งสองตา
  const hl = (dx, dy, r) => disc(12, 2, (q, t) => put(clip(cxx + s * dx * rx + cos(t) * q * r, cy + dy * ry + sin(t) * q * r * 1.15))); L.push(['shine', .0034, hl(.38, .42, rx * .3)], ['shine', .0034, hl(-.36, -.42, rx * .16)]);
  const closed = 1 - min(1, open * 2), base = st.solid ? closed : 1; L.push(['lash', .0038, line(20, t => { const x = t * 2.1 - 1.03, X = clamp(x, -1, 1); return put([X * hw + (x > 1 ? (x - 1) * hw : 0), top(X) + max(0, x - .72) * st.wing * 2.2]); }, t => base * st.lash * (.35 + .65 * sin(min(1, t * 1.15) * PI * .62)) * (t > .93 ? (1 - t) / .07 : 1) * (t < .06 ? t / .06 : 1))]);
  // รอยพับเปลือกตาบน
  if (st.crease) L.push(['crease', .0011, line(16, t => { const x = t * 1.9 - .95; return put([x * hw * 1.04, max(top(clamp(x, -1, 1)), tilt(x) + hh * sup(x) * .35) + st.lash * .5 + .0034 + .0012 * (1 - x * x)]); }, t => .0013 * sin(t * PI) ** .5)]);
  return L; }
// ---------- แบบคิ้ว ----------
export const BROWS = { soft: { name: 'บาง', w: .021, th: .0052, arch: .0045, taper: .4 }, bold: { name: 'หนา', w: .0225, th: .0095, arch: .003, taper: .6 }, short: { name: 'สั้น', w: .012, th: .008, arch: .002, taper: .9 }, thin: { name: 'โก่ง', w: .0225, th: .0036, arch: .0085, taper: .3 }, strong: { name: 'เข้มคม', w: .024, th: .0078, arch: .0042, taper: .3, peak: 1 }, bushy: { name: 'ดกฟู', w: .0225, th: .0108, arch: .0035, taper: .75, tuft: 1 } };
function brow(st, a, s, E) { const cv = E.cv + E.hh + .0185, cu = E.cu + .002; return [['brow', .0022, line(14, t => { const x = t * 2 - 1; return [s * (cu + x * st.w), cv + a.up * .0085 + x * a.tilt * .0072 + (st.arch + a.arch * .004) * (1 - (st.peak ? x > .25 ? ((x - .25) / .75) ** 1.4 : ((.25 - x) / 1.25) ** 1.6 : x * x)) + (st.tuft ? .0011 * sin(t * 34) : 0)]; }, t => (st.tuft ? 1 + .16 * sin(t * 41) : 1) * st.th * mix(1, st.taper, t) * min(1, t * 8 + .3, (1 - t) * 6 + .15))]]; }
// ---------- แบบปาก ----------
export const MOUTHS = { line: { name: 'เส้นบาง', w: .022, th: .0032, lip: 0 }, lips: { name: 'ริมฝีปาก', w: .019, th: .0072, lip: 1 }, cat: { name: 'ปากแมว', w: .02, th: .0032, lip: 0, cat: 1 }, wide: { name: 'ยิ้มกว้าง', w: .032, th: .0034, lip: 0 }, thin: { name: 'บางนิ่ง', w: .0215, th: .0052, lip: 2, low: 1.15 }, natural: { name: 'ริมฝีปากธรรมชาติ', w: .0215, th: .0078, lip: 2, low: 1.35 }, plump: { name: 'ริมฝีปากอิ่ม', w: .0232, th: .0112, lip: 2, low: 1.45 } };
function mouth(st, a, cv = .0475, jaw = 1) { a = { ...a, open: a.open * jaw }; const w = st.w * a.w * mix(1, .8, a.round), h = .026 * a.open * mix(1, .85, a.round), up = x => { const c = (x * x - .45) * .0125 * a.smile * min(1.3, a.w), k = st.cat ? -.0038 * abs(sin(x * PI)) * (1 - a.open * .7) : 0; return c + k + a.wave * .0022 * sin(x * PI * 3) + x * a.skew * .0042 + (a.round ? h * .5 * a.round * (sqrt(max(0, 1 - x * x)) - .0) : 0) - (a.smile > 0 ? 0 : a.open * .002); };
  const belly = x => mix((1 - x * x) ** .62, sqrt(max(0, 1 - x * x)) * (1 + a.round * .5), a.round), lo = x => up(x) - h * belly(x), X = i => sin((i - .5) * PI * .998), at = (x, y) => [x * w, cv + y], L = [];
  L.push(['mouth', .0014, strip(18, 5, (i, j) => { const x = X(i); return at(x, mix(lo(x), up(x), j)); })]);
  L.push(['tongue', .002, disc(18, 3, (r, t) => { const x = clamp(cos(t) * r * .62, -.98, .98); return at(x, clamp(lo(0) + h * .06 + (sin(t) * r) * h * .42, lo(x), up(x))); })]);
  L.push(['teeth', .0021, strip(16, 2, (i, j) => { const x = X(i) * .9; return at(x, clamp(up(x) - a.teeth * min(h * .3, .0062) * (1 - j) * (1 - x ** 6), lo(x), up(x))); })]);
  const th = t => st.th * (st.lip ? (.25 + .75 * sin(t * PI)) : min(1, t * 9 + .35, (1 - t) * 9 + .35)); 
  // lip 2 = ริมฝีปากเต็มรูป: บนมีกระจับ ล่างหนากว่า แล้วเส้นรอยประกบทับอีกชั้น
  if (st.lip === 2) { const bow = x => 1 - .3 * Math.exp(-(x * x) / .02) + .14 * Math.exp(-((abs(x) - .28) ** 2) / .03), e = x => sqrt(max(0, 1 - x * x)) ** 1.15; L.push(['lipN', .0022, strip(24, 3, (i, j) => { const x = X(i); return at(x * 1.04, up(x) + st.th * .62 * e(x) * bow(x) * j); })], ['lipN', .0023, strip(24, 3, (i, j) => { const x = X(i); return at(x * 1.02, lo(x) - st.th * .62 * st.low * e(x) ** 1.3 * (1 - j)); })], ['line', .0029, line(20, t => { const x = X(t); return at(x, up(x)); }, t => .0021 * min(1, t * 9 + .3, (1 - t) * 9 + .3))]); return L; }
  L.push([st.lip ? 'lip' : 'line', .0028, line(20, t => { const x = X(t); return at(x, up(x)); }, th)], [st.lip ? 'lip' : 'line', .0027, line(20, t => { const x = X(t); return at(x, lo(x) - (st.lip ? .0022 * (1 - x * x) : 0)); }, t => th(t) * (st.lip ? 1.1 : .75))]); return L; }
// ---------- ริ้วรอยตามวัย ----------
export const LINES = { none: { name: 'เรียบ' }, some: { name: 'วัยกลางคน', smile: .7, bag: .6 }, elder: { name: 'สูงวัย', smile: 1, bag: 1, fore: 3, crow: 3, mar: 1 } };
const wrinkles = (st, E, mv) => { const L = [], put = (path, th, n = 12) => L.push(['crease', .0009, line(n, path, t => th * sin(max(.02, min(.98, t)) * PI) ** .7)]); for (const s of [1, -1]) { if (st.smile) put(t => [s * (.0195 + .0165 * t ** .8 + .003 * sin(t * PI)), mix(.088, mv - .002, t)], .0017 * st.smile); if (st.bag) put(t => { const x = t * 1.7 - .85; return [s * (E.cu + x * E.hw), E.cv - E.hh - .0052 - .0032 * (1 - x * x)]; }, .0014 * st.bag); for (let i = 0; i < (st.crow || 0); i++) { const a = (i - 1) * .42 - .08; put(t => [s * (E.cu + E.hw + .0055 + t * .0125 * cos(a)), E.cv + .001 + (i - 1) * .0035 + t * .0125 * sin(a) - .002 * t * t], .0012, 7); } if (st.mar) put(t => [s * (.029 + .003 * t), mix(mv - .006, mv - .021, t)], .0013, 8); } for (let i = 0; i < (st.fore || 0); i++) put(t => { const x = t * 2 - 1; return [x * (.045 - i * .006), E.cv + E.hh + .043 + i * .0135 + .0025 * (1 - x * x) + .0008 * sin(t * 13 + i)]; }, .0014, 18); return L; };
// แก้มแดงและน้ำตา: ซ่อนใต้ผิวตอนหน้าเฉย
const extra = (name, E, ev = 0) => { const e = (name && (EMOTIONS[name] || CONTROLS[name])) || {}, b = e.blush || 0, d = e.tear || 0, L = []; for (const s of [1, -1]) { const g = max(b, .3), q = max(d, .3); L.push(['blush', b ? .0011 : -.004, disc(22, 3, (r, t) => [s * (.062 + cos(t) * r * .0165 * g), ev * .7 + .0735 + sin(t) * r * .0095 * g])]); L.push(['tear', d ? .004 : -.004, disc(16, 3, (r, t) => [s * (E.cu + .012 + cos(t) * r * .0052 * q * (1 - .35 * max(0, sin(t)))), ev * .7 + .074 + (sin(t) * (sin(t) > 0 ? 1.9 : 1)) * r * .006 * q])]); } return L; };
// ---------- รวมเป็นตาข่ายพร้อมทุกอารมณ์ ----------
// คืน [{part, mat, P, N, T, morphs: {ชื่อ: ส่วนต่างของตำแหน่ง}}] หนึ่งก้อนต่อวัสดุ
export function faceMesh(H, { eyes = 'round', brows = 'soft', mouth: mo = 'line', lines = 'none', jaw = 1 } = {}) { const E = { ...EYES[eyes], cv: EYES[eyes].cv + H.ev }, B = BROWS[brows], M = MOUTHS[mo], make = n => ({ eyes: [1, -1].flatMap(s => eye(E, ask('eye', n, s), s)), brows: [1, -1].flatMap(s => brow(B, ask('brow', n, s), s, E)), mouth: mouth(M, ask('mouth', n, 1), H.mv, jaw), extra: extra(n, E, H.ev), lines: wrinkles(LINES[lines] || LINES.none, E, H.mv) });
  const lay = L => L.map(([mat, h, g]) => ({ mat, T: g.T, R: g.Q.map(([u, v]) => H.onFace(u, v, h * H.k)), Q: g.Q })), base = make(null), out = [];
  const all = Object.fromEntries(MORPHS.map(n => [n, make(n)]));
  for (const part in base) { const by = new Map(), b0 = lay(base[part]); b0.forEach((g, i) => { let o = by.get(g.mat); if (!o) { by.set(g.mat, o = { part, mat: g.mat, P: [], N: [], T: [], morphs: {} }); for (const n of MORPHS) o.morphs[n] = []; } const k = o.P.length / 3, area = g.T.slice(0, 3); for (const [p, n] of g.R) { o.P.push(...p); o.N.push(...n); }
      // แผ่นฝั่งขวาวาดกลับด้าน พลิกให้หน้าออกนอก
      let dir = 0; const src = all.laugh[part][i][2].Q.length && [base[part][i][2].Q, ...['laugh', 'surprised', 'cry'].map(n => all[n][part][i][2].Q)]; for (const Q of src) for (let t = 0; t < g.T.length; t += 3) { const [a, c, d] = [Q[g.T[t]], Q[g.T[t + 1]], Q[g.T[t + 2]]]; dir += (c[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (c[1] - a[1]); } for (let t = 0; t < g.T.length; t += 3) dir >= 0 ? o.T.push(g.T[t] + k, g.T[t + 1] + k, g.T[t + 2] + k) : o.T.push(g.T[t] + k, g.T[t + 2] + k, g.T[t + 1] + k);
      for (const n of MORPHS) { const Q = all[n][part][i][2].Q, h = all[n][part][i][1], same = h === base[part][i][1]; Q.forEach(([u, v], j) => { const q = g.Q[j]; if (same && abs(u - q[0]) + abs(v - q[1]) < 1e-7) { o.morphs[n].push(0, 0, 0); return; } const p = H.onFace(u, v, h * H.k)[0], r = g.R[j][0]; o.morphs[n].push(p[0] - r[0], p[1] - r[1], p[2] - r[2]); }); } }); out.push(...by.values()); }
  for (const o of out) for (const n of MORPHS) if (!o.morphs[n].some(v => v)) delete o.morphs[n]; return out; }
