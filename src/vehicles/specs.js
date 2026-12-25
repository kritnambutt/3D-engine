// เครื่อง เกียร์ ยาง ช่วงล่าง และน้ำหนักของแต่ละรุ่น   ทุกค่ามีที่มา: 's' = ตัวเลขที่เผยแพร่ 'e' = ประมาณ
// SPECS เก็บเฉพาะค่าที่อ่านเจอในแหล่งที่ลงไว้ใน src เท่านั้น  ช่องที่ไม่มีใน SPECS คำนวณจากชนิดรถด้านล่างและได้ 'e' เสมอ
const { min, max, round, PI, sqrt } = Math, G = 9.81;
// e = ค่าประมาณเฉพาะรุ่น (แหล่งบอกคร่าวๆ หรือเป็นของรุ่นใกล้เคียง) ได้เครื่องหมาย 'e'   t100 t50 stop = ผลที่ค่ายหรือสื่อวัดได้ ใช้เทียบผลจำลองเท่านั้น ไม่ได้ป้อนเข้าฟิสิกส์
// kg น้ำหนักรถเปล่า · front สัดส่วนน้ำหนักเพลาหน้า · turn วงเลี้ยว (ม.) · nmRpm ช่วงรอบแรงบิดสูงสุด · gears/rev/fd อัตราทด · area พื้นที่หน้าตัด (ตร.ม.)
const NR = 'https://newsroom.porsche.com/', BM = 'https://newsroom.bmwgroup.com/global/download/', AB = 'https://www.autobild.de/artikel/', MB9 = [5.354, 3.243, 2.252, 1.636, 1.211, 1, .865, .717, .601], STRUT = 'macpherson', WISH = 'double-wishbone', MULTI = 'multi-link', BEAM = 'twist-beam', COIL = 'coil-live-axle';
export const SPECS = {
  // เกียร์ 5 6 และถอยใช้เฟืองท้าย 3.350 จึงแปลงให้อยู่บนเฟืองท้าย 3.941 เดียวกัน
  'toyota-gr': { of: 'GR Yaris 2024 ยุโรป เกียร์ธรรมดา 6 สปีด', kg: 1280, front: .6, tire: '225/40R18', tireKind: 'uhp', cd: .352, vmax: 230, turn: 10.6, kw: 206, kwRpm: 6500, nm: 390, nmRpm: [3250, 4600], red: 7200, box: 'manual', gears: [3.538, 2.238, 1.535, 1.162, .919, .767], rev: 3.257, fd: 3.941, susp: [STRUT, WISH], t100: 5.2, stop: 35, src: ['https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/240704-GR-Yaris-Tech-Specs.pdf', AB + 'toyota-gr-yaris-facelift-test-27843667.html'] },
  'toyota-hilux': { of: 'Travo 2.8 เกียร์อัตโนมัติ 4x4 ไทย (อัตราทดและความเร็วสูงสุดจากรุ่น 48V สหราชอาณาจักร)', tire: '265/60R18', vmax: 175, turn: 12.6, kw: 150, kwRpm: 3400, nm: 500, nmRpm: [1600, 2800], diesel: true, box: 'auto', gears: [3.6, 2.09, 1.488, 1, .687, .58], rev: 3.732, fd: 3.909, susp: [WISH, 'leaf-live-axle'], t100: 10.96, src: ['https://www.headlightmag.com/acceleration-fuel-consumption-toyota-hilux-travo-overland-plus-4trex/', 'https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/260531-Hilux-Tech-Spec.pdf'] },
  'honda-city': { of: '1.0 เทอร์โบ CVT ไทย', kg: 1150, tire: '185/60R15', tireKind: 'eco', turn: 10, kw: 90, kwRpm: 5500, nm: 173, nmRpm: [2000, 4500], na: false, box: 'cvt', gears: [2.544, .402], rev: 2.726, fd: 4.992, susp: [STRUT, BEAM], t100: 10.44, src: ['https://www.honda.co.th/en/city/specification', 'https://www.headlightmag.com/preview-acce-fuel-honda-city-turbo-rs/', 'https://auto-data.net/en/honda-city-vii-1.0-turbo-122hp-cvt-38255'] },
  'suzuki-jimny': { of: 'JB74 1.5 เกียร์ธรรมดา 5 สปีด', kg: 1095, tire: '195/80R15', vmax: 145, turn: 9.8, kw: 75, kwRpm: 6000, nm: 130, nmRpm: [4000], diesel: false, na: true, box: 'manual', gears: [4.42, 2.3, 1.67, 1.19, 1], rev: 5.15, fd: 4.09, susp: [COIL, COIL], t100: 12.8, stop: 44.7, src: ['https://www.suzuki.co.nz/Specifications/Jimny', 'https://www.auto-motor-und-sport.de/test/suzuki-jimny-allgrip-gelaendewagen/'] },
  'mazda-2': { of: '1.5 Skyactiv-G 115 เกียร์ธรรมดา ยุโรป', kg: 1077, tire: '185/60R16', cd: .29, vmax: 200, turn: 9.8, kw: 85, kwRpm: 6000, nm: 148, nmRpm: [4000], na: true, box: 'manual', gears: [3.58, 1.9, 1.29, .97, .8, .65], rev: 3.45, fd: 4.39, susp: [STRUT, BEAM], t100: 8.7, stop: 38.6, src: ['https://www.tcs.ch/mam/Digital-Media/PDF/Auto-Test/TCS-Fahrzeugtest-Mazda-2-G-115-Revolution.pdf', 'https://www.auto-data.net/en/mazda-2-iii-dj-1.5-skyactiv-g-115hp-22025'] },
  // กำลังรวมทั้งระบบไฮบริด แรงบิดรวมไม่มีเผยแพร่
  'toyota-alphard': { of: '2.5 ไฮบริด ขับหน้า ญี่ปุ่น เกรด Z', kg: 2160, tire: '225/60R18', turn: 11.8, kw: 184, kwRpm: 6000, susp: [STRUT, WISH], e: { nm: 340 }, src: ['https://toyota.jp/pages/contents/alphard/004_p_001/pdf/alphard_spec_202606.pdf'] },
  'porsche-911': { of: 'Carrera 992.1 PDK', kg: 1521, tire: ['235/40R19', '295/35R20'], tireKind: 'uhp', cd: .31, vmax: 293, turn: 11.2, kw: 283, kwRpm: 6500, nm: 449, nmRpm: [1900, 5000], red: 7500, box: 'dct', gears: [4.89, 3.17, 2.15, 1.56, 1.18, .94, .76, .61], rev: 3.99, fd: 3.12, susp: [STRUT, MULTI], t100: 4.2, e: { front: .38 }, src: [NR + 'dam/jcr:683ce58d-5a57-4bd0-bf5f-b1bf5fe1931d/2020_911_Carrera_and_911_Carrera_Cabriolet_US_specifications.pdf', 'https://www.newsroom.porsche.com/en/2019/products/porsche-911-carrera-coupe-cabriolet-eighth-generation-18248.html'] },
  // เฟืองท้ายล็อกแบบกลไก ค่ายไม่บอกเปอร์เซ็นต์ จึงใช้ค่าตั้งต้นของรถท่อคู่
  'porsche-718': { of: '718 Cayman GT4 982 ปี 2020 เกียร์ธรรมดา (น้ำหนักจากสเปกอเมริกา)', kg: 1451, tire: ['245/35R20', '295/30R20'], tireKind: 'uhp', cd: .34, area: 2.03, vmax: 304, turn: 11.4, kw: 309, kwRpm: 7600, nm: 420, nmRpm: [5000, 6800], red: 8000, na: true, box: 'manual', gears: [3.31, 1.95, 1.41, 1.13, .95, .81], rev: 3, fd: 3.89, susp: [STRUT, STRUT], t100: 4.4, e: { front: .44 }, src: [NR + 'dam/jcr:a6e80e45-d9d7-4cb8-a43d-16a6da449e0b/2020_718_Cayman_GT4_and_718_Spyder_tech_specs.pdf.PDF', 'https://www.auto-data.net/en/porsche-718-cayman-982-gt4-4.0-420hp-41345'] },
  'mb-c': { of: 'C 300 W206 ขับหลัง (น้ำหนักจากปี 2024)', kg: 1720, tire: '225/50R17', tireKind: 'sport', cd: .24, vmax: 250, turn: 11.1, kw: 190, kwRpm: 5800, nm: 400, nmRpm: [2000, 3200], box: 'auto', gears: MB9, rev: 4.798, susp: [MULTI, MULTI], t100: 6, e: { fd: 3.07 }, src: ['https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/mercedes-benz/c-klasse/206/338877', 'https://www.auto-data.net/en/mercedes-benz-c-class-w206-c-300-258hp-eq-boost-9g-tronic-42346', 'https://en.wikipedia.org/wiki/Mercedes-Benz_9G-Tronic_transmission'] },
  'audi-rs6': { of: 'RS 6 Avant 441 kW ปี 2024', kg: 2100, tire: '275/35R21', tireKind: 'uhp', cd: .35, area: 2.41, vmax: 250, turn: 12.1, share: [.4, .6], kw: 441, kwRpm: 6250, nm: 800, nmRpm: [2050, 4500], box: 'auto', gears: [4.714, 3.143, 2.106, 1.667, 1.285, 1, .839, .667], rev: 3.317, fd: 3.204, susp: [MULTI, MULTI], t100: 3.6, e: { front: .55 }, src: ['https://uploads.audi.com/system/production/car_motorizations/1184/file_en/6124caef9007249169df603b05d8cb70b2982f3f/eTD-Audi-RS6-Avant-TFSI-441kW_240613.pdf', 'https://www.audi.com/en/the-audi-rs-6-avant-and-the-new-audi-rs-6-avant-performance-12345/transmission-12349'] },
  'mb-g': { of: 'G 500 W465 ปี 2024', kg: 2485, tire: '265/60R18', vmax: 210, turn: 13.6, share: [.4, .6], kw: 330, kwRpm: 6100, nm: 560, nmRpm: [1950, 5500], diesel: false, na: false, box: 'auto', gears: MB9, rev: 4.798, susp: [WISH, COIL], t100: 5.4, e: { fd: 3.45, cd: .5 }, src: ['https://media.mercedes-benz.ch/download/44dc776f-916d-4b06-872f-4f8da7d31bd5/240326-eng-pi-mercedes-benz-g-class-fl.pdf'] },
  'mb-gt': { of: 'AMG GT 63 4MATIC+ C192 ปี 2023', kg: 1970, tire: ['295/35R20', '305/35R20'], tireKind: 'uhp', vmax: 315, turn: 12.5, kw: 430, kwRpm: 6500, nm: 800, nmRpm: [2500, 5000], box: 'auto', gears: [5.35, 3.24, 2.25, 1.64, 1.21, 1, .87, .72, .6], rev: 4.8, susp: [WISH, WISH], t100: 3.2, stop: 30.5, e: { fd: 3.27, front: .54, cd: .35 }, src: ['https://autointernational.com.my/WebNews/Overseas/Year%202023/Sept%2023/Mercedes-AMG%20The%20all-new%20%20GT%20Coup%C3%A9%20%20-%205%20Sept%2023/All-new%20Mercedes-AMG%20GT%20Coup%C3%A9%20specification.pdf', AB + 'mercedes-amg-gt-63-4matic-2024-im-test-26317919.html'] },
  // อัตราทดคำนวณจากจำนวนฟันเฟืองชุดเลอม็องที่อ้างในเว็บบอร์ด จึงนับเป็นค่าประมาณ
  'porsche-917': { of: '917 K 4.5 ลิตร ปี 1970 (แหล่งรอง)', kg: 800, vmax: 320, kw: 426, kwRpm: 8400, nm: 510, nmRpm: [6800], susp: [WISH, WISH], e: { box: 'manual', gears: [1.933, 1.381, .958, .741], fd: 4.625 }, src: ['https://www.supercars.net/blog/1970%e2%86%921971-porsche-917-kurzheck/', 'https://supercarnostalgia.com/blog/porsche-917-70-k', 'https://forums.autosport.com/topic/34069-porsche-917-gear-ratios-and-other-specs/'] },
  'tesla-3': { of: 'Long Range RWD Highland ยุโรป (อัตราทดจากสเปกอเมริกา)', kg: 1822, front: .49, tire: '235/45R18', tireKind: 'eco', vmax: 201, turn: 11.7, kw: 235, nm: 450, gears: 9.03, susp: [WISH, MULTI], t100: 5.2, stop: 36.1, e: { cd: .22 }, src: ['https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/tesla/model-3/1generation-facelift/337100', AB + 'bmw-i4-edrive40-mercedes-cla-250-tesla-model-3-rwd-test-28487757.html', 'https://www.evspecifications.com/en/model/056c3da'] },
  'bmw-i5': { of: 'i5 eDrive40 ปี 2025', kg: 2205, front: .48, tire: '245/45R19', tireKind: 'eco', cd: .23, area: 2.49, vmax: 193, turn: 12.3, kw: 250, nm: 430, gears: 11.115, susp: [WISH, MULTI], t100: 6, stop: 35.1, src: [BM + '85fbbf8c-c3e9-4d4b-bead-7a3a43bbcb7b/20260723103708348-316.pdf', 'https://assets.adac.de/image/upload/Autodatenbank/Autotest/at6398-bmw-i5-edrive40/bmw-i5-edrive40.pdf', AB + 'bmw-i5-edrive40-mercedes-eqe-350-test-25141971.html'] },
  'hyundai-ioniq5': { of: 'N Line AWD 84 kWh ปี 2025', kg: 2165, front: .5, tire: '255/45R20', tireKind: 'sport', vmax: 185, turn: 12, kw: 239, nm: 605, kwAxle: [74, 165], nmAxle: [255, 350], gears: 10.65, red: 15000, susp: [STRUT, MULTI], t100: 5.3, stop: 35.6, src: ['https://www.hyundai.com/content/dam/hyundai/au/en/models/ioniq5/docs/2026-IONIQ-5-Specification-Sheet.pdf', 'https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/hyundai/ioniq-5/1generation-facelift/336718/', AB + 'hyundai-ioniq-5-awd-vw-id.4-gtx-e-suv-im-vergleichstest-27980447.html'] },
  // อัตราทดเป็นตัวเลขปัดที่ค่ายเล่าในบทความ มอเตอร์หลังมี 2 เกียร์   กำลังรวมจำกัดที่ 420 kW ตอนออกตัวเต็มกำลัง
  'porsche-taycan': { of: 'Taycan 4S แบตเตอรี่ 93.4 kWh รุ่นแรก', kg: 2220, front: .49, tire: ['225/55R19', '275/45R19'], tireKind: 'uhp', cd: .22, area: 2.33, vmax: 250, turn: 11.7, kw: 420, nm: 650, kwAxle: [175, 320], nmAxle: [300, 340], red: 16000, susp: [WISH, MULTI], t100: 4, stop: 33.6, e: { gears: [8, [15, 8]] }, src: [NR + 'en_AU/2021/products/technical-feature-the-porsche-taycan-23670.html', NR + 'en/2019/products/porsche-taycan-4s-electric-sports-car-entry-level-model-18901.html', NR + 'en/products/taycan/powertrain-18555.html', 'https://www.auto-data.net/en/porsche-taycan-y1a-4s-performance-plus-93.4-kwh-571hp-37877', AB + 'porsche-taycan-4s-dauertest-20546909.html'] },
  'mini-cooper': { of: 'Cooper SE J01 ปี 2023', kg: 1680, front: .57, tire: '225/40R18', tireKind: 'eco', cd: .28, vmax: 170, turn: 10.8, kw: 160, nm: 330, gears: 9.303, susp: [STRUT, MULTI], t100: 6.7, stop: 36.2, src: [BM + '5dfdf780-d2d2-406a-b630-1a634993fec3/20260723103815401-390.pdf', AB + 'alpine-a290-gts-mini-cooper-se-test-28284825.html'] },
  'changan-lumin': { of: 'Lumin L DC ไทย (กำลังจากสเปกจีน)', kg: 925, tire: '165/70R14', vmax: 101, turn: 9.2, kw: 35, nm: 83, susp: [STRUT, BEAM], t50: 6.2, src: ['https://www.zigwheels.co.th/en/new-cars/changan/lumin-l-dc/specifications', 'https://data.carnewschina.com/changan/changan-lumin/2025/params'] },
};

// ---------- ยาง (ค่าประมาณตามกลุ่มยาง  gripLong ปรับให้ระยะเบรก 100–0 เฉลี่ยใกล้ที่สื่อวัด 9 รุ่นใน SPECS)  gripLat/gripLong = แรงเกาะสูงสุดต่อน้ำหนัก  peakSlip/peakAngle = ลื่นเท่าไรจึงเกาะสูงสุด  slide = แรงที่เหลือตอนไถล  loadLoss = น้ำหนักเพิ่มเท่าตัวเกาะลดเท่าไร ----------
const TIRES = {
  eco: { gripLat: .95, gripLong: 1.15, peakSlip: .13, peakAngle: 10, slide: .74, loadLoss: .13, rollingResistance: .009 },
  touring: { gripLat: 1, gripLong: 1.16, peakSlip: .12, peakAngle: 9, slide: .74, loadLoss: .13, rollingResistance: .011 },
  sport: { gripLat: 1.08, gripLong: 1.19, peakSlip: .115, peakAngle: 8, slide: .75, loadLoss: .12, rollingResistance: .012 },
  uhp: { gripLat: 1.18, gripLong: 1.28, peakSlip: .11, peakAngle: 7.5, slide: .76, loadLoss: .11, rollingResistance: .012 },
  slick: { gripLat: 1.4, gripLong: 1.4, peakSlip: .11, peakAngle: 7, slide: .74, loadLoss: .1, rollingResistance: .014 },
  'all-terrain': { gripLat: .9, gripLong: .99, peakSlip: .15, peakAngle: 11, slide: .78, loadLoss: .13, rollingResistance: .014 },
};
export const TIRE_TH = { eco: 'ประหยัดพลังงาน', touring: 'ทัวริ่ง', sport: 'สปอร์ต', uhp: 'สมรรถนะสูง', slick: 'รถแข่ง', 'all-terrain': 'ทุกสภาพถนน' };
// ---------- ค่าตั้งต้นตามชนิดรถ (ประมาณ) ----------
// kwt กิโลวัตต์ต่อตัน (เครื่อง) · ekwt (ไฟฟ้า) · hz ความถี่สปริง หน้า/หลัง · damp สัดส่วนโช้ก · lean องศาที่ตัวถังเอียงต่อ 1 g · cd แรงต้านลม
const TYPE = {
  sedan: { tire: 'touring', kwt: 78, ekwt: 85, hz: [1.25, 1.4], damp: .3, lean: 4.2, cd: .27 },
  fast: { tire: 'sport', kwt: 85, ekwt: 100, hz: [1.45, 1.6], damp: .34, lean: 3.2, cd: .25 },
  hatch: { tire: 'touring', kwt: 72, ekwt: 80, hz: [1.35, 1.5], damp: .3, lean: 4, cd: .3 },
  suv: { tire: 'touring', kwt: 75, ekwt: 80, hz: [1.3, 1.45], damp: .3, lean: 4.8, cd: .32 },
  coupe: { tire: 'touring', kwt: 78, ekwt: 88, hz: [1.35, 1.5], damp: .31, lean: 4.4, cd: .29 },
  mpv: { tire: 'eco', kwt: 60, ekwt: 70, hz: [1.2, 1.3], damp: .28, lean: 5.4, cd: .31 },
  van: { tire: 'eco', kwt: 55, ekwt: 60, hz: [1.2, 1.45], damp: .28, lean: 5.4, cd: .33 },
  kei: { tire: 'eco', kwt: 45, ekwt: 28, hz: [1.5, 1.7], damp: .3, lean: 5, cd: .34 },
  box: { tire: 'touring', kwt: 80, ekwt: 85, hz: [1.25, 1.4], damp: .3, lean: 5.6, cd: .42 },
  pickup: { tire: 'all-terrain', kwt: 68, ekwt: 80, hz: [1.25, 1.75], damp: .27, lean: 5.6, cd: .42 },
  race: { tire: 'slick', kwt: 480, ekwt: 480, hz: [2.4, 2.6], damp: .45, lean: 1, cd: .4 },
};
const FRONT = { fwd: .61, awd: .55, rwd: .52, '4x4': .54, evf: .57, evr: .48, eva: .5 }; // น้ำหนักที่เพลาหน้า
const GEARS = {
  auto8: { box: 'auto', gears: [5, 3.2, 2.143, 1.72, 1.314, 1, .822, .64], rev: 3.46, fd: 3.08 },
  auto6: { box: 'auto', gears: [3.77, 2.09, 1.39, 1.03, .84, .69], rev: 3.4, fd: 4 },
  truck6: { box: 'auto', gears: [3.6, 2.09, 1.488, 1, .687, .58], rev: 3.73, fd: 3.73 },
  dct7: { box: 'dct', gears: [3.9, 2.43, 1.52, 1.04, .82, .68, .56], rev: 3.5, fd: 4.2 },
  cvt: { box: 'cvt', gears: [2.65, .4], rev: 2.6, fd: 5 },
  race5: { box: 'manual', gears: [2.2, 1.55, 1.2, .98, .83], rev: 2.4, fd: 4.3 },
};
// รัศมียางจากขนาดที่พิมพ์บนแก้ม เช่น 225/40R18   ยางแบนลงราว 3% เมื่อรับน้ำหนัก
export const tireRadius = t => { const [, w, a, r] = /^(\d+)\/(\d+)Z?R(\d+)/.exec(t.replace(/\s/g, '')) || []; return w ? (w * a / 1e5 + r * .0127) * .97 : null; };
// กราฟแรงบิดจากตัวเลขสองจุดที่ค่ายรถบอก: แรงบิดสูงสุดกับช่วงรอบ และกำลังสูงสุดกับรอบ
const torqueCurve = (nm, [a, b = a], kw, at, idle, red, low) => [[idle, low], [a, 1], [b, 1], [at, min(1, kw * 9549.3 / at / nm)], [red, min(1, kw * 9549.3 / at / nm) * .84]].filter((p, i, T) => !i || p[0] > T[i - 1][0]);

export function tune(m, { drv, ev, ladder, mass, track, travel, rw }) {
  const S = SPECS[m.id] || {}, p = { ...S.e, ...S }, from = {}, get = (k, est) => { from[k] = S[k] == null ? 'e' : 's'; return p[k] ?? est; };
  const T = TYPE[m.type], pipes = m.pipes ?? m.exhaust, hot = pipes === 2, Y = m.type === 'race', kg = get('kg', mass), front = get('front', FRONT[drv]), driven = { front: !/^(rwd|evr)$/.test(drv), rear: !/^(fwd|evf)$/.test(drv) };
  const h = m.H * (Y ? .36 : ev ? .3 : ladder ? .38 : .36), group = p.tireKind || (hot ? 'uhp' : ladder ? 'all-terrain' : T.tire), size = [].concat(get('tire', [])), { peakAngle, ...rubber } = TIRES[group];
  // เพลาหลังเกาะข้างได้มากกว่าหน้าเล็กน้อยและตอบสนองที่มุมแคบกว่า เหมือนรถบ้านทุกคันที่ตั้งมาให้หน้าไถลก่อนท้าย
  const tire = i => ({ kind: group, size: size[i] || size[0], ...rubber, gripLat: +(rubber.gripLat * (i ? 1.08 : 1)).toFixed(3), peakAngle: +Math.tan(peakAngle * (i ? .8 : 1) * PI / 180).toFixed(4), ratedLoad: round(kg * G / 4) });
  // สปริงจากความถี่ เหล็กกันโคลงจากมุมที่ยอมให้เอียง: รถขับหน้าแบ่งความแข็งไปท้ายมากกว่า
  const stiff = hot ? 1.15 : 1, load = [front, 1 - front].map(q => kg * q / 2), k = load.map((q, i) => q * (2 * PI * T.hz[i] * stiff) ** 2), roll = kg * G * h / (T.lean / stiff * PI / 180), split = drv === 'fwd' || drv === 'evf' ? .53 : .58, bar = k.map((q, i) => max(0, (roll * (i ? 1 - split : split) - q * track * track / 2) / track ** 2)), damp = k.map((q, i) => 2 * T.damp * sqrt(q * load[i]));
  const axle = i => ({ springRate: round(k[i]), damperRate: round(damp[i]), antiRollRate: round(bar[i]), limitedSlip: p.lsd?.[i] ?? (Y && i ? .6 : i && (hot || ladder) ? .3 : 0), tire: tire(i), tireRadius: +((size.length && tireRadius(size[i] || size[0])) || rw).toFixed(4) });
  const area = p.area || m.W * m.H * .83, cd = get('cd', T.cd), top = get('vmax', null);
  const V = { mass: kg, centerOfMass: [0, +h.toFixed(3), +(m.WB * (front - .5)).toFixed(3)], turningCircle: +get('turn', m.WB * 3.9).toFixed(1), dragArea: +(cd * area).toFixed(3), maxBrakeTorque: round(kg * 2.4), maxHandbrakeTorque: round(kg * 2.6) };
  let power; if (ev) {
    const kw = get('kw', round(kg / 1000 * T.ekwt * (drv === 'eva' ? 1.45 : 1))), nm = get('nm', round(kw * (drv === 'eva' ? 1.95 : 2))), both = drv === 'eva', part = p.split ?? (both ? .4 : driven.front ? 1 : 0), ratio = [].concat(get('gears', m.type === 'kei' ? 10.5 : 9.6)), sum = p.kwAxle ? p.kwAxle[0] + p.kwAxle[1] : kw;
    V.speedLimit = top || (m.type === 'kei' ? 100 : both ? 190 : 165);
    const motor = (axle, q, i) => { const g = [].concat(ratio[both ? i : 0] ?? ratio[0]), k = g.at(-1); return { axle, maxPower: round((p.kwAxle?.[i] ?? kw * q) * 1000 * min(1, kw / sum)), maxTorque: round(p.nmAxle?.[i] ?? nm * q), gearRatio: k, ...(g.length > 1 && { gearRatios: g }), maxRpm: p.red || max(16500, round(V.speedLimit / 3.6 / ((size.length && tireRadius(size[i] || size[0])) || rw) * k * 10.5)), inertia: .05, efficiency: .93, regen: .12 }; };
    power = { kw, nm, box: 'single', motors: [driven.front && motor('front', part, 0), driven.rear && motor('rear', 1 - part, 1)].filter(Boolean) };
  } else {
    const cyl = m.cyl || 4, kw = get('kw', round(max(kg / 1000 * T.kwt * (/awd/.test(drv) && !m.hev ? 1.3 : m.hev && drv === 'awd' ? 1.4 : 1) * (hot ? 1.9 : pipes ? 1.12 : 1), cyl > 4 && !Y ? cyl * 36 : 0))), diesel = p.diesel ?? (ladder && !m.hev), na = p.na ?? (kw < 95 || Y);
    const nm = get('nm', round(kw * (diesel ? 2.9 : Y ? 1.05 : na && !m.hev ? 1.35 : 1.8))), at = p.kwRpm || (diesel ? 3600 : Y ? 8000 : na ? 6000 : 5600), band = p.nmRpm || (diesel ? [1600, 2600] : Y ? [6000] : na ? [4200] : [1700, 4200]), red = p.red || round(at * (diesel ? 1.25 : Y ? 1.05 : 1.12)), idle = diesel ? 750 : Y ? 1200 : 800;
    from.gears = S.gears ? 's' : 'e'; from.fd = S.fd ? 's' : 'e'; const g = p.gears ? p : GEARS[p.like || (Y ? 'race5' : m.hev || m.type !== 'fast' && kw < 80 && !ladder ? 'cvt' : ladder ? 'truck6' : driven.front && !driven.rear ? 'dct7' : 'auto8')];
    V.speedLimit = top || (kw / kg > .16 ? 250 : ladder ? 180 : 0);
    power = { kw, nm, box: p.box || g.box, engine: { maxTorque: nm, maxPower: kw * 1000, torqueCurve: torqueCurve(nm, band, kw, at, idle, red, na ? .7 : .5).map(q => [q[0], +q[1].toFixed(3)]), idleRpm: idle, maxRpm: red, engineBrakeTorque: round(nm * (diesel ? .16 : .18)), inertia: +(Y ? .12 : .06 + nm * (diesel ? .0005 : .00025)).toFixed(3) },
      gearbox: { kind: p.box || g.box, ratios: g.gears, reverse: p.rev || g.rev || 3.4, finalDrive: p.fd || g.fd, shiftUp: round(min(red * .98, at * 1.07)), launchRpm: round(min(max(band[0], at * (na ? .5 : .4)), at * .6)), efficiency: driven.front && driven.rear ? .86 : (p.box || g.box) === 'cvt' ? .86 : .9 } };
  }
  from.spring = from.grip = 'e'; if (driven.front && driven.rear) from.share = S.share ? 's' : 'e';
  return { V, axles: [axle(0), axle(1)], share: p.share || null, susp: get('susp', null), power, from, claims: { t100: p.t100, t50: p.t50, stop: p.stop, vmax: p.vmax, of: p.of, src: p.src } };
}
