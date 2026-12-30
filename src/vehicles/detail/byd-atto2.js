// BYD Atto 2 (Yuan Up) ปี 2025-2026 SUV EV ขนาดกะทัดรัด (L=4310, W=1830, H=1675, WB=2620)
// ล้อ 17 นิ้ว เทาเข้มกันเมทัล 5 ก้าน Y-blade (215/60 R17) หลังคาทึบสีตัวรถ + ราวหลังคาแนบ เบาะหนังดำ
// p = ขนาดและยางจากผู้ผลิต  m = วัดจากภาพคันจริง 7 มุม (front, f34, f34r, side, r34, r34r, rear) + close-ups  e = ประมาณ
// สันที่ต้องมี ([x] ปั้นแล้ว [~] มีแต่อ่อน [ ] ยังไม่มี):
//   [x] 1. สันข้างฝากระโปรงคู่ HOOD_CREST จากโคนเสา A วิ่งลงหามุมในไฟหน้า (crest + cut บน top)
//   [x] 2. แก้มกันชนหน้าเฉียง + ช่องลมข้างแนวทแยงพร้อมครีบ 4 ชั้น (draw + louvers ใน front)
//   [x] 3. โป่งไหล่หน้าเหนือซุ้มล้อจากปลายไฟหน้าสู่ขอบประตู (ridge บน side)
//   [x] 4. สันสะโพกหลังเหนือซุ้มล้อจากมือจับหลังสู่ปลายไฟท้าย (ridge บน side)
//   [x] 5. สันเว้าชายประตูล่างพุ่งขึ้นไปทางท้าย + กาบดำหนากับแถบเงินรูปตัวยูคู่แบบเบเวลหนา (ridge + out + loft ใน side)
//   [x] 6. ฝาท้ายเรียบ ขอบใต้แถบไฟท้าย ลายปมจีนหนา และหลุมป้ายทะเบียนในกันชนล่างดำ (dent + draw + loft ใน rear)
import { Bag } from '../bag.js';
import { edge, spread, onto, seam, loft, dot, letters, shellMirror, mirrorBox, mm as M } from '../detail.js';

const { max, min, cos, sin, abs, hypot, sign, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const P0 = (on, ...L) => L.map(([k, pts, lod, as, o]) => ({ on, k, pts, ...(lod >= 0 && { lod }), ...(as && { as }), ...o }));
const dense = (L, n = 3) => L.flatMap((a, i) => {
  const b = L[(i + 1) % L.length];
  return a[2] !== b[2] || hypot(a[0] - b[0], a[1] - b[1]) < .04 ? [a] : Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, ...a.slice(2)]);
});
const tools = (on, { U, Z }) => { const P = q => U.N(Z.pt(on, q)); return { P, at: (x, y) => P([x, y]), path: (L, n) => spread(L.map(q => P(q).p), n).map(p => onto(U, p)) }; };
const word = (at, x0, y0) => (x, y) => { const X = x0 + x, q = at(abs(X), y0 + y), s = sign(X || 1); return { p: [s * q.p[0], q.p[1], q.p[2]], n: [s * q.n[0], q.n[1], q.n[2]] }; };
const once = (H, k) => (H.once ||= {})[k] ||= new Bag();
const sink = (q, d) => ({ p: q.p.map((v, i) => v - q.n[i] * d), n: q.n });
const archPoly = (zc, yc, r, n = 22) => {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = mix(1.36, -1.36, i / n);
    pts.push([zc + sin(a) * r, yc + cos(a) * r]);
  }
  pts.push([zc - sin(1.36) * r, .195], [zc + sin(1.36) * r, .195]);
  return pts;
};
const roundRect = (x0, x1, y0, y1, r, n = 4) => {
  const pts = [], cx = [[x1 - r, y1 - r, 0, PI / 2], [x0 + r, y1 - r, PI / 2, PI], [x0 + r, y0 + r, PI, PI * 1.5], [x1 - r, y0 + r, PI * 1.5, PI * 2]];
  for (const [x, y, a0, a1] of cx) for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); pts.push([x + cos(a) * r, y + sin(a) * r]); }
  return pts;
};

// ---------- เส้นทรงหลัก [z, y] / [y, z] m ----------
const TOP = M('2158,842 2120,896 2020,942 1820,992 1520,1050 1200,1100 940,1128 0,1148 -800,1180 -1220,1208 -1640,1190 -1960,1152 -2142,1112');
const ROOF = M('360,1592 180,1628 -40,1648 -380,1654 -760,1648 -1140,1634 -1460,1608 -1668,1572');
const WS = M('1120,968 1245,795 1380,605 1510,432 1605,310');
const BS = M('1120,-2000 1235,-1925 1350,-1850 1465,-1778 1575,-1702');
const BELT = M('910,1095 460,1112 -220,1138 -740,1168 -1210,1196 -1690,1198');
const NOSE = M('220,-55 320,-18 460,2 600,6 730,-10 830,-32 895,-68 950,-125');
const REAR = M('250,122 360,55 480,14 620,2 760,20 920,38 1060,36 1135,58');
const PLAN = M('-200,12 0,0 200,12 430,36 640,86 800,185 910,335 1000,520');
const PLAN_LF = M('0,0 260,8 480,26 650,60 790,130 900,265 1000,430');
const PLAN_R = M('-200,10 0,0 200,10 460,24 690,54 835,125 930,245 1000,395');
const PLAN_LR = M('0,0 260,8 500,24 690,52 835,125 930,255 1000,425');

// ---------- ข้างรถ: กระจก เสา A/B/C/D ลอย กาบซุ้มล้อโค้งเรียบและชายล่าง มือจับ [z, y] m ----------
const WIN_F = M('790,1114 550,1285 280,1452 20,1528 -212,1538 -228,1148 260,1122');
const WIN_R = M('-292,1538 -620,1524 -940,1490 -1060,1452 -1195,1208 -800,1180 -296,1152');
const WIN_Q = M('-1242,1228 -1132,1418 -1188,1412 -1252,1368 -1318,1292 -1366,1232');
// ขอบดำเสา D โค้งลื่นต่อเนื่องตามภาพ side.jpg & r34.jpg (smooth S-curve floating roof)
const DLO = M('895,1094 600,1296 310,1484 55,1558 -380,1566 -800,1552 -1060,1528 -1122,1510 -1178,1476 -1230,1424 -1282,1370 -1332,1338 -1392,1326 -1495,1322 -1615,1312 -1680,1284 -1716,1238 -1725,1196 -1200,1196 -740,1168 -220,1138 400,1110');
const ARCH_F = archPoly(1.310, .345, .446, 22);
const ARCH_R = archPoly(-1.310, .345, .446, 22);
const SILL = M('905,368 720,384 220,394 -220,404 -680,414 -905,382 -905,195 905,195');
// มือจับประตูแบบกึ่งเรียบในเบ้าสีตัวรถโค้งมน (handle.jpg)
const HD_F = [-.06, .962], HD_R = [-1.05, .992];
// ฝาช่องชาร์จ EV บนแก้มหน้าขวาเท่านั้น (-x)
const CHG = M('1075,890 950,890 928,865 928,745 950,722 1075,722 1096,745 1096,865');

// ---------- หน้ารถ [x, y] · [z, y, 'z'] m ----------
const VISOR = M('0,898 310,896 448,890 416,802 0,796');
const LENS = M('442,894 565,914 725,944 1690,948z 1650,900z 1730,852z 765,848 640,834 520,818 414,802');
const DRL_LOW = M('426,810 520,824 645,840 758,854 1720,858z 1665,902z');
// ช่องดักลมมุมกันชนเฉียงทรงเรียวแหลมคมตาม grille.jpg & front.jpg
const VENT_F = M('650,728 758,528 710,506 636,632');
const LOWER_F = M('0,520 330,518 450,504 532,462 602,390 668,308 1825,305z 1765,205z 0,205');
const INTAKE_F = M('0,474 320,472 428,458 498,418 558,332 0,326');
const ARCH_TRIM_F = M('0,498 325,496 440,482 518,440 588,370 648,306');

// ---------- ท้ายรถ [x, y] · [z, y, 'z'] m ----------
const RFRAME = M('0,1535 420,1522 575,1475 638,1360 668,1212 380,1204 0,1200');
const RGLASS = M('0,1480 390,1468 518,1425 568,1338 588,1235 340,1228 0,1224');
// โคมไฟท้ายรมดำสูงเต็มขึ้นเล็กน้อยรับลายปมจีนหนา (rear.jpg)
const TAIL_BAR = M('0,1162 430,1160 676,1156 -1706,1144z -1688,1040z -1748,1022z 648,1026 420,1040 265,1096 0,1098');
const TAIL_RED_TOP = M('0,1144 420,1142 668,1136 -1712,1126z');
// กันชนล่างดำเต็มความกว้าง + แผ่นกันกระแทกเงินขอบมนเนียน (rear.jpg)
const LOW_R = M('0,692 275,692 315,692 595,690 682,668 748,600 -1965,545z -1830,395z -1720,215z 0,215');
const REV_R = roundRect(.338, .420, .526, .556, .009, 3);
const REFL_R = roundRect(.426, .678, .525, .556, .011, 3);
const SKID_R = M('0,446 490,444 590,432 642,395 678,310 698,225 0,220');
const BUMP_TRIM_L = M('285,680 568,676 666,650 738,572 -1935,500z');

// ---------- มองจากบน [x, z] m ----------
const SCREEN = M('0,300 320,306 530,335 615,405 660,615 710,825 765,1010 560,1072 0,1095');
const CLEAR = M('0,355 280,362 475,388 560,445 605,645 650,835 698,980 515,1035 0,1055');

// ---------- ล้อ 17 นิ้ว เทาเข้มกันเมทัล 5 ก้าน Y-blade ดุมดำเล็กเปิดหลุมน็อตชัด (m จาก wheel.jpg) ----------
const row = s => M(s).reduce((o, p, i, a) => i % 2 ? [...o, [a[i - 1], p]] : o, []);
const fat = (R, w = .020) => R.map(([p, q]) => [[p[0], p[1] + w], [q[0], q[1] - w]]);
const STEM = row('248,92 248,-90 355,108 355,-96 462,126 462,-104 552,136 552,-112');
const LEG_A = row('492,134 492,-12 635,248 635,82 785,350 785,172 958,356 958,158');
const LEG_B = row('456,34 456,-124 618,-48 618,-228 782,-136 782,-326 958,-242 958,-448');
const HI_A = row('522,102 522,48 652,216 652,148 800,312 800,240 946,316 946,232');
const HI_B = row('502,-28 502,-88 645,-112 645,-184 796,-196 796,-276 946,-304 946,-392');
const BRG = row('880,185 880,22 962,205 962,-12');
const S5 = (rows, k = 'iron', dx = .003, dp = .032, lod) => ({ n: 5, k, dx, dp, lod, rows });
const WHEEL = {
  hub: 'small', cap: 'gloss', hubR: .048, nuts: 5, nutAt: .31, pocket: [.054, .0165], dish: [.58, 1.48], barrel: 'rimD',
  plates: [
    { n: 5, half: PI / 5, r: [.94, 1.03], k: 'iron', dx: -.002 },
  ],
  strips: [
    S5(STEM), S5(LEG_A), S5(LEG_B), S5(BRG, 'iron', -.001, .026),
    S5(HI_A, 'rim', .006, .009, 1), S5(HI_B, 'rim', .006, .009, 1),
    S5(fat(STEM, .022), 'rimD', -.007, .035, 1),
    S5(fat(LEG_A, .022), 'rimD', -.007, .034, 1),
    S5(fat(LEG_B, .022), 'rimD', -.007, .034, 1),
  ],
};

// มือจับประตูแบบกึ่งเรียบในเบ้าสีตัวรถโค้งมน ไม่มีหลุมสี่เหลี่ยมดำแข็ง (handle.jpg)
function pocketHandle(bag, at, [z, y], lod) {
  const hi = !lod, l = .106, h = .028;
  // ขอบร่องรอบเบ้ามือจับ: บนตรง มุมซ้าย/ล่างโค้งมน มุมบนขวาปาดเฉียงตาม handle.jpg
  if (hi) {
    const rim = [
      [z - l + .018, y + h], [z + l - .040, y + h], [z + l - .014, y + h - .014],
      [z + l, y + .004], [z + l - .006, y - .014], [z + l - .026, y - .024],
      [z - l + .026, y - .024], [z - l + .004, y - .014], [z - l, y + .004], [z - l + .002, y + h - .014],
    ];
    bag.pipe('gap', spread([...rim, rim[0]], 30).slice(0, -1).map(([zz, yy]) => {
      const q = at(zz, yy); return q.p.map((v, i) => v + q.n[i] * .0032);
    }), .0014, 4, true);
    // เบ้าล่างสีตัวรถเว้านุ่ม + เงาบาง ๆ ใต้แถบจับเท่านั้น
    const cup = [[-l + .016, -.001], [-l + .034, -.008], [l - .034, -.008], [l - .014, -.001]].map(([dz, d]) =>
      [[-.021, .0025], [-.014, -.004], [-.002, -.006], [.004, -.001]].map(([dy, d2]) => {
        const q = at(z + dz, y + dy); return q.p.map((v, i) => v + q.n[i] * (d + d2 * .5));
      })
    );
    loft(bag, 'paint', cup, { c: at(z, y).p.map((v, i) => v - at(z, y).n[i] * .25) });
    bag.ribbon('trim', [-.084, -.040, .0, .040, .080].map(dz => {
      const q = at(z + dz, y - .002); return { p: q.p.map((v, i) => v + q.n[i] * .001), n: q.n };
    }), .0035, .002);
  }
  // แถบมือจับด้านบนสีตัวรถโค้งมนเรียบเนียน
  const bar = [[-l + .006, -.006], [-l + .022, .003], [l - .044, .003], [l - .018, -.0005], [l - .004, -.006]].map(([dz, d]) =>
    [[.002, -.005], [.007, .002], [h - .004, .002], [h + .001, -.005]].map(([dy, d2]) => {
      const q = at(z + dz, y + dy); return q.p.map((v, i) => v + q.n[i] * (d + d2));
    })
  );
  loft(bag, 'paint', bar, { cut: [1, 2], c: at(z, y).p.map((v, i) => v - at(z, y).n[i] * .25) });
  if (hi) { const q = at(z + .046, y + .015); bag.box('trim', q.p.map((v, i) => v + q.n[i] * .0025), [.0025, .006, .008], .001); }
}

// แถบเงิน/ขาวรูปตัวยูคู่แบบเบเวลหนารับชายล่างดำ (sill.jpg) — หันด้านหนาเข้าด้านในของตัวยู
function sillUBlock(bag, at, pts, n, hi) {
  const S = spread(pts, n), rows = [], zMid = (S[0][0] + S.at(-1)[0]) / 2;
  for (let i = 0; i < S.length; i++) {
    const a = S[max(0, i - 1)], b = S[min(S.length - 1, i + 1)], t = i / (S.length - 1);
    const dz = b[0] - a[0], dy = b[1] - a[1], L = hypot(dz, dy) || 1;
    // เดินจากหน้า (+z) ไปหลัง (-z): ขวาของทิศทางเดิน = เข้าหาจุดกึ่งกลางโค้งตัวยู (ลงล่างบนขอบบน)
    const nx = -dy / L, ny = dz / L, w = mix(.030, .018, t * t), out = hi ? .012 : .007;
    const pOut = at(S[i][0], S[i][1]), pIn = at(S[i][0] + nx * w, S[i][1] + ny * w);
    const edge = (q, d) => q.p.map((v, j) => v + q.n[j] * d);
    rows.push([edge(pOut, -.002), edge(pOut, out), edge(pIn, out), edge(pIn, -.002)]);
  }
  loft(bag, 'rimF', rows, { cut: [1, 2], c: [.15, .25, zMid] });
}

// ขีดเงินเฉียงทรงสี่เหลี่ยมด้านขนานเบเวลหนาบนซุ้มล้อ (wheel.jpg, r34.jpg)
function archSlash(bag, at, pts, n = 10) {
  const S = spread(pts, n), rows = [];
  for (let i = 0; i < S.length; i++) {
    const a = S[max(0, i - 1)], b = S[min(S.length - 1, i + 1)], t = i / (S.length - 1);
    const dz = b[0] - a[0], dy = b[1] - a[1], L = hypot(dz, dy) || 1;
    const nx = -dy / L, ny = dz / L, hw = .005 + .009 * sin(PI * t) ** .8;
    const p0 = at(S[i][0] - nx * hw, S[i][1] - ny * hw), p1 = at(S[i][0] + nx * hw, S[i][1] + ny * hw);
    const push = (q, d) => q.p.map((v, j) => v + q.n[j] * d);
    rows.push([push(p0, -.001), push(p0, .010), push(p1, .010), push(p1, -.001)]);
  }
  loft(bag, 'rimF', rows, { cut: [1, 2], c: [.4, .55, S[S.length >> 1][0]] });
}

function archClad(b, zc, yc, r0, r1, n, hi) {
  const rows = [], xc = .805;
  for (let i = 0; i <= n; i++) {
    const a = mix(-1.35, 1.35, i / n), ca = sin(a), sa = cos(a);
    rows.push([[r0, -.016], [r0 + .005, .012], [r1 - .005, .014], [r1, -.012]].map(([r, o]) => [xc + o, yc + sa * r, zc + ca * r]));
  }
  loft(b, 'trim', rows, { cut: [1, 2], c: [.6, yc, zc] });
  // ผนังซุ้มล้อสีดำสนิทปิดสปริง/โช้กสีเหลือง
  b.lathe('gap', [[r0 + .06, -.02], [r0 - .025, -.02]], hi ? 24 : 8, [.73, yc, zc], { d: [1, 0, 0] }, { arc: 2.7, from: PI / 2 - 1.35 });
}

function front({ b, U, Z, lod }) {
  const hi = !lod, { at, path } = tools('front', { U, Z });
  // แถบเงินขอบล่าง + ขอบบนบางของแผงกระจังหน้าดำเงาเต็มความกว้าง
  b.ribbon('rimF', path(M('0,803 310,805 422,809'), hi ? 18 : 6), .006, .004);
  if (hi) b.ribbon('chrome', path(M('0,886 300,886 435,882'), 16), .0025, .003);
  // ไฟหน้า: DRL แนวนอนยาวโค้งรับแผงหน้าดำ + โคมโปรเจกเตอร์สี่เหลี่ยมคู่และคิ้วโครเมียมคั่น (lamp.jpg)
  b.ribbon('drl', path(DRL_LOW, hi ? 28 : 8), .0075, hi ? -.005 : .002, { lift: hi ? -.02 : -.004, snug: true });
  if (hi) {
    // กรอบโปรเจกเตอร์สี่เหลี่ยม 2 ช่อง (ในแคบ นอกกว้าง) + แถบโครเมียมคั่นกลาง
    const projBox = (x0, x1, y0, y1, dySlope) => {
      const m = (x, y) => sink(at(x, y + (x - x0) * dySlope), .024);
      const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => m(x, y));
      const c = pts.reduce((a, q) => [a[0] + q.p[0] / 4, a[1] + q.p[1] / 4, a[2] + q.p[2] / 4], [0, 0, 0]);
      b.box('lampIn', c, [abs(x1 - x0) * .96, abs(y1 - y0) * .92, .016], .003);
      b.box('led', [c[0], c[1], c[2] + .005], [abs(x1 - x0) * .62, abs(y1 - y0) * .30, .005], .002);
      b.ribbon('chrome', [pts[0], pts[1]], .0025, .004, { lift: -.018, snug: true });
      b.ribbon('chrome', [pts[3], pts[2]], .0022, .004, { lift: -.018, snug: true });
    };
    projBox(.505, .598, .856, .886, .16);
    projBox(.626, .726, .876, .908, .17);
    b.ribbon('chrome', [sink(at(.612, .860), .016), sink(at(.614, .904), .016)], .0045, .005, { lift: -.018, snug: true });
    b.ribbon('chrome', path(M('468,894 590,916 718,936'), 14), .0028, -.006, { lift: -.020, snug: true });
    edge(b, 'gloss', at, LENS.slice(0, 3), .005, .003, { open: true });
  }
  // ช่องดักลมมุมกันชนเฉียงพร้อมครีบแนวนอน 4 ชั้นเห็นชัดแนบพอดีกรอบ (grille.jpg)
  if (hi) for (const y of [.548, .586, .624, .662]) {
    const tOut = (y - .528) / (.728 - .528), xOut = mix(.758, .650, tOut);
    const xIn = y < .632 ? mix(.710, .636, (y - .506) / (.632 - .506)) : mix(.636, .650, (y - .632) / (.728 - .632));
    b.ribbon('trim', [sink(at(xIn + .004, y), .006), sink(at(xOut - .004, y - .008), .006)], .007, .012, { lift: -.004, snug: true });
  }
  // ช่องลมล่างคางหมูโค้งเนียน: แถบเงินกรอบบน + ครีบแนวนอน 2 ชั้น + กล่องเรดาร์ ADAS กลาง + เซนเซอร์
  b.ribbon('rimF', path(ARCH_TRIM_F, hi ? 26 : 8), .0095, .006);
  for (const y of [.380, .426]) b.ribbon('plastic', path([[.08, y], [.49, y - .004]], hi ? 12 : 4).map(q => sink(q, .012)), .006, .006, { lift: -.03, snug: true });
  b.box('plastic', [0, .405, 2.135], [.085, .055, .035], .006);
  if (hi) dot(b, at(.680, .365));
  // แผ่นใต้ห้องเครื่องกันมองทะลุพื้น
  if (hi) b.box('plastic', [.32, .245, 1.55], [.64, .015, 1.1], .005);
}

function rear({ H, U, Z, lod, line }) {
  const hi = !lod, g = H.gate, b = H.body, { at, path } = tools('rear', { U, Z });
  // ไฟท้ายแถบเต็มความกว้าง: เส้นบนแดงสว่างหนา + ลายปมจีนเลข 8 หนา sculpted inside smoked housing (rear.jpg)
  g.ribbon('tailSeg', path(M('0,1142 420,1140 595,1136'), hi ? 18 : 6), .012, .006);
  b.ribbon('tailSeg', path(M('625,1136 -1708,1124z'), hi ? 10 : 4), .012, .006);
  if (hi) {
    // ริบบอนปมจีนหนาแบบเลข 8 สานตัวในโคมรมดำ แยกฝาท้าย/แก้มข้างชัดเจน
    g.ribbon('tailSeg', path(M('276,1084 316,1118 370,1126 426,1100 478,1068 532,1076 578,1112 598,1114'), 22), .016, .0065);
    g.ribbon('tailSeg', path(M('298,1100 364,1068 424,1096 476,1122 536,1114 592,1082'), 20), .015, .0065);
    b.ribbon('tailSeg', path(M('622,1080 674,1114 726,1108 -1732,1086z'), 12), .016, .0065);
    b.ribbon('tailSeg', path(M('622,1112 680,1082 -1726,1062z'), 10), .014, .0065);
    // ตัวหนังสือชื่อรุ่น plain ATTO 2 ด้านขวา (-x) อ่านซ้ายไปขวา และ EV ด้านซ้าย (+x) ไม่ใส่โลโก้ BYD
    const o = once(H, 'gate');
    letters(o, 'chrome', 'ATTO 2', (a, c) => word(at, 0, .812)(-.462 - a, c), { w: .015, h: .016, pitch: .021, r: .0028, up: .0045 });
    letters(o, 'chrome', 'EV', (a, c) => word(at, 0, .812)(.582 - a, c), { w: .014, h: .014, pitch: .019, r: .0025, up: .0045 });
    // ก้านปัดน้ำฝนหลัง
    const q = (x, y, k) => { const c = at(abs(x), y); return [c.p[0] * (sign(x) || 1), c.p[1] + c.n[1] * k, c.p[2] + c.n[2] * k]; };
    o.pipe('plastic', [q(-.02, 1.258, .02), q(.04, 1.27, .024), q(.22, 1.272, .02), q(.36, 1.26, .012)], .008, 6, false, .013);
    o.ball('plastic', q(-.01, 1.258, .01), [.032, .022, .022], 12, 8);
  }
  // สปอยเลอร์หลังคาเว้ากลาง + ไฟเบรกดวงที่สาม
  const TIP = [[0, 1.565, -1.725], [.22, 1.565, -1.725], [.42, 1.578, -1.750], [.54, 1.552, -1.705], [.60, 1.515, -1.648]];
  const N = hi ? 22 : 7, top = [], low = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = .60 * t, idx = min(TIP.length - 2, Math.floor(t * (TIP.length - 1))), u = t * (TIP.length - 1) - idx;
    const p = [0, 1, 2].map(j => mix(TIP[idx][j], TIP[idx + 1][j], u));
    const A = U.top(x, -1.56).p, d = .072 * (1 - t * .4);
    top.push([A, [x, mix(A[1], p[1], .5) + .008, mix(A[2], p[2], .5)], p, [x, p[1] - .015, p[2] + .005]]);
    low.push([[x, p[1] - .015, p[2] + .005], [x, p[1] - d, p[2] + .05], [x, p[1] - d - .008, p[2] + .12]]);
  }
  loft(g, 'paint', top, { cut: [2], c: [0, 1.4, -1.5] });
  loft(g, 'gloss', low, { c: [0, 1.75, -1.55] });
  if (hi) g.ribbon('tail', line(6, t => ({ p: [.14 * t, 1.535, -1.715], n: [0, -.4, -.9] })), .008, .003);
  // คิ้วเงินโค้งครอบขอบบนกันชนดำซ้าย-ขวา (กว้างเรียวสวยตาม rear.jpg & r34.jpg)
  b.ribbon('rimF', path(BUMP_TRIM_L, hi ? 24 : 6), t => mix(.0125, .0065, t), .007);
  // ครีบตั้งสี่เหลี่ยมคางหมู 4 ตัวบนแผ่นกันกระแทกเงินท้าย (rear.jpg)
  for (const x of [.052, .355]) {
    const secs = [[.308, .028, .006], [.336, .027, .034], [.402, .020, .030], [.428, .015, .002]];
    const rows = secs.map(([y, hw, dz]) => {
      const q = at(x, y);
      return [[-hw, -.004], [-hw * .68, dz], [hw * .68, dz], [hw, -.004]].map(([dx, d]) => [x + dx, y, q.p[2] - d]);
    });
    loft(b, 'rimF', rows, { cut: [1, 2], c: [x, .37, -1.7] });
  }
  if (hi) for (const [x, y] of [[.25, .49], [.62, .49]]) dot(b, at(x, y));
}

// กระจกมองข้างทรงมนกะทัดรัด + ไฟเลี้ยวตรงรอยต่อฝาสีตัวรถ/ฐานดำ (mirror.jpg)
const MIR = {
  ...mirrorBox({ x: [.840, 1.012], y: [1.132, 1.268], z: [.565, .735], foot: [.822, 1.124, .680], k: 'paint', split: 6 }),
  top: M('0,1252 140,1268 340,1270 590,1256 840,1228 1000,1200'),
  low: M('0,1148 150,1140 480,1142 840,1158 1000,1180'),
  foot: [[.75, 1.116, .705, .064, .020], [.83, 1.124, .685, .060, .020], [.91, 1.136, .660, .054, .018]],
};

function side({ H, U, S, lod, line }) {
  const hi = !lod, b = H.body, at = (z, y) => U.side(z, y);
  // กระจกมองข้างแบบสองสี + เส้นไฟเลี้ยวตรงแนวแบ่งฝาครอบ
  shellMirror(H.doorF, MIR, lod);
  if (hi) H.doorF.ribbon('frost', line(10, t => { const u = .32 + .64 * t; return { p: [.840 + .172 * u, mix(1.182, 1.196, u), .726 - .022 * u * u], n: [.32 * u, -.08, 1] }; }), .006, .0035);
  // มือจับประตูแบบกึ่งเรียบในเบ้าสีตัวรถโค้งมน (handle.jpg)
  pocketHandle(H.doorF, at, HD_F, lod);
  pocketHandle(H.doorR, at, HD_R, lod);
  // กาบดำซุ้มล้อหน้า-หลังโค้งเนียน 3 มิติ + ผนังซุ้มดำสนิท
  archClad(b, S.d.za, S.d.rw, .376, .450, hi ? 36 : 9, hi);
  archClad(b, -S.d.za, S.d.rw, .376, .450, hi ? 36 : 9, hi);
  // แถบเงิน/ขาวรูปตัวยูคู่แบบเบเวลหนาบนกาบดำชายล่าง (sill.jpg)
  sillUBlock(b, at, M('790,198 708,274 592,318 120,328 -166,326 -184,198'), hi ? 24 : 8, hi);
  sillUBlock(b, at, M('-268,198 -280,330 -555,340 -665,302 -782,198'), hi ? 20 : 8, hi);
  // ขีดเงินเฉียงทรงสี่เหลี่ยมด้านขนานเบเวลหนาบนซุ้มล้อ (wheel.jpg, r34.jpg)
  if (hi) {
    archSlash(b, at, M('985,585 1030,652 1085,706 1145,738'), 10);
    archSlash(b, at, M('-985,585 -1030,652 -1085,706 -1145,738'), 10);
  }
  // ราวหลังคาสีเทาเข้มแนบสนิทผิวหลังคาจริงจาก U.top ไม่มีช่องว่างลอย
  {
    const Zs = spread(M('320,0 -200,0 -760,0 -1160,0 -1480,0 -1620,0'), hi ? 24 : 7).map(([z]) => z);
    const R = Zs.map((z, i) => {
      const t = i / (Zs.length - 1), h = .006 + .012 * sin(PI * t) ** .55;
      const x = .555 - .022 * max(0, -z - .9), y = U.top(x, z).p[1];
      return [[x - .020, y - .014, z], [x - .013, y + h, z], [x + .013, y + h, z], [x + .020, y - .014, z]];
    });
    loft(b, 'trim', R, { cut: [1, 2], c: [.555, 1.4, -.5] });
  }
  // ครีบเสาอากาศสีตัวรถ
  if (hi) loft(b, 'paint', line(8, t => {
    const z = mix(-1.14, -1.31, t), y = U.top(0, z).p[1] - .004, h = .068 * t ** .65, w = .024 * sin(PI * (.15 + .6 * t));
    return [[w, y, z], [w * .45, y + h * .6, z - .004 * t], [0, y + h, z]];
  }), { c: [0, 1.55, -1.25] });
  // ช่องชาร์จ EV ด้านขวา (-x) แก้มหน้าหลังซุ้มล้อเท่านั้น
  if (hi) {
    const o = once(H, 'body');
    o.pipe('gap', spread([...CHG, CHG[0]], 28).slice(0, -1).map(([z, y]) => { const q = at(z, y); return [-q.p[0], q.p[1], q.p[2]]; }), .0016, 4, true);
  }
}

const SEAMS = [seam('side', M('1652,855 1595,785 1535,735')), seam('side', M('-1695,1035 -1635,965 -1580,885'))];

export default {
  wheel: WHEEL, caliper: 'iron', caliperOut: 1, disc: [.172, 'disc', 'iron', 1], plate: 'dark', privacy: true, cab: ['leather', 'trim'], lining: 'carpet', rows: 2, paint: [0xcfd6d1, .2],
  o: {
    rw: .345, wall: .116, tw: .215, fo: .925, cb: .34, wl: .68, hh: .055, wsAll: 1,
    yN: .90, yC: 1.12, bf: 1.11, br: 1.18, ty: 1.20, tail: 1.12, rq: .48, ry: .065, gc: .198, sky: 0, clad: 0, sill: 0,
    beam: [.22, .29, .1, .08, .28], // ยกคานข้างใต้ประตูขึ้นหลบในชายล่างดำ
    arch: .052, archP: 2.35, archY: [1.06, 1.07], flare: [.062, .005], snug: true, linerE: .12, linerY: .36, towerIn: .42,
    fl: .018, fw: .24, led: .075, tum: .34, barrel: .024, gt: .11, crease: .83, tilt: .42, sharp: .065, hollow: .006, under: .015,
    tf: .01, tr: .012, wbow: .26, bbow: .28, rg: .22, wr: .05, rn: .065, rr: .08, rs: .1, ku: .06, kuR: .08, crown: .024,
    zDoor: .82, zBp: -.23, zRd: -1.21, zCp: -9, doorY: .28, capT: .05, dloEnd: .42, hoodIn: .035,
    // gate.x ใช้ลำดับ [y, x] — เหนือ y=1.19 ใช้ wide + gate.z ด้านหน้ากรอบ RFRAME ให้กระจกหลังทั้งบานยกไปกับฝาท้าย
    gate: { x: M('515,612 720,632 1050,624 1165,612 1190,612'), y: .705, r: .048, wide: 1.19, z: M('500,-1880 1120,-1850 1250,-1735 1420,-1675 1520,-1625 1580,-1570'), hinge: -1.56 },
    ridge: [
      // สันเว้าชายประตูล่างพุ่งขึ้นไปด้านหลัง (sill.jpg, f34.jpg, r34.jpg)
      { at: M('900,510 550,535 150,562 -300,590 -740,565 -910,490'), low: M('900,360 0,395 -910,375'), z: [.88, .55, -.55, -.88], out: -.016, e: .005 },
      { at: M('900,510 550,535 150,562 -300,590 -740,565 -910,490'), z: [.84, .55, -.55, -.84], a: .008, up: .11, dn: .06, p: 1, cut: .004, x0: 0 },
      // โป่งไหล่หน้าเหนือซุ้มล้อ
      { at: M('1650,900 1350,945 960,962 600,958'), z: [1.62, 1.4, .85, .62], a: .012, up: .11, dn: .12, p: 1.8 },
      // สันสะโพกหลังเหนือซุ้มล้อไหลเข้าไฟท้าย
      { at: M('-700,1040 -1080,1085 -1420,1095 -1720,1070'), z: [-.72, -.98, -1.55, -1.72], a: .014, up: .12, dn: .12, p: 1.8 },
    ],
    crest: [
      // สันฝากระโปรงคู่ HOOD_CREST (lamp.jpg, front.jpg)
      { on: 'top', at: M('2080,435 1820,510 1480,575 1100,625'), u: [2.10, 1.95, 1.25, 1.05], a: .012, in: .16, out: .07, p: 1.4, cut: 1 },
    ],
    dent: [
      // หลุมป้ายทะเบียนหลังในกันชนล่างดำ (ไม่ใส่ dent หน้าข้างช่องลม กันผิวยับ)
      { on: 'rear', pts: M('-300,685 280,685 292,475 -300,475'), d: .048, r: .06 },
    ],
    P: {
      top: TOP, roof: ROOF, ws: WS, bs: BS, belt: BELT, nose: NOSE, rear: REAR,
      plan: PLAN, planLowF: { y: [.78, .62], pts: PLAN_LF },
      planR: PLAN_R, planLow: { y: [.74, .58], pts: PLAN_LR },
      hood: M('0,900 220,899 380,896 445,890 560,912 720,942 860,965'),
      hoodS: M('2150,840 1850,955 1550,1005 1250,1045 960,1100'),
      bot: M('2200,220 1850,210 1300,198 0,198 -1300,205 -1800,235 -2200,285'),
      fe: M('300,835 500,846 750,842 980,832 1120,805 1240,685 1380,535 1520,385 1620,275'),
      bp: M('300,-180 600,-180 900,-195 1130,-232 1350,-280 1550,-325'),
      rd: M('300,-1120 750,-1135 1000,-1185 1180,-1215 1320,-1150 1480,-1065 1560,-1005'),
    },
  },
  trim: { mir: true, handle: 'none', rails: 0, step: 0, fin: false, belt: false, spoiler: false, wiper: true, arch: 'trim' },
  face: { none: 1, intake: null, plateY: .645, fill: 'gap' },
  back: { none: 1, low: -1, plateY: .585, plateOn: 'body' },
  dressUp(k) { front(k); rear(k); side(k); },
  draw: [
    ...SEAMS,
    ...P0('top', ['glassF', CLEAR, 1], ['rubber', SCREEN, -1, 'wind']),
    ...P0('front',
      ['gloss', dense(VISOR, 2)],
      ['lamp', dense(LENS, 2)],
      ['intake', dense(VENT_F, 2), 1],
      ['intake', dense(INTAKE_F, 2), 1],
      ['trim', dense(LOWER_F, 2)],
    ),
    ...P0('rear',
      ['tailD', dense(TAIL_BAR, 2)],
      ['tailSeg', TAIL_RED_TOP, 1],
      ['glass', dense(RGLASS, 2), 1],
      ['piano', dense(RFRAME, 2), -1, 'rear'],
      ['frost', REV_R, 0],
      ['tail', REFL_R, 0],
      ['rimF', dense(SKID_R, 2), 1],
      ['trim', dense(LOW_R, 2)],
    ),
    ...P0('side',
      ['trim', ARCH_F], ['trim', ARCH_R], ['trim', SILL],
      ['glass', WIN_F, 1], ['glass', WIN_R, 1], ['glass', WIN_Q, 0],
      ['gloss', dense(DLO, 2), -1, 'dlo'],
    ),
  ],
};
