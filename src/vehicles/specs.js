// เครื่อง เกียร์ ยาง ช่วงล่าง และน้ำหนักของแต่ละรุ่น   ทุกค่ามีที่มา: 's' = ตัวเลขที่เผยแพร่ 'e' = ประมาณ
// SPECS เก็บเฉพาะค่าที่อ่านเจอในแหล่งที่ลงไว้ใน src เท่านั้น  ช่องที่ไม่มีใน SPECS คำนวณจากชนิดรถด้านล่างและได้ 'e' เสมอ
const { min, max, round, PI, sqrt } = Math, G = 9.81;
// e = ค่าประมาณเฉพาะรุ่น (แหล่งบอกคร่าวๆ หรือเป็นของรุ่นใกล้เคียง) ได้เครื่องหมาย 'e'   t100 t50 stop = ผลที่ค่ายหรือสื่อวัดได้ ใช้เทียบผลจำลองเท่านั้น ไม่ได้ป้อนเข้าฟิสิกส์
// kg น้ำหนักรถเปล่า · front สัดส่วนน้ำหนักเพลาหน้า · turn วงเลี้ยว (ม.) · nmRpm ช่วงรอบแรงบิดสูงสุด · gears/rev/fd อัตราทด · area พื้นที่หน้าตัด (ตร.ม.)
const NR = 'https://newsroom.porsche.com/', BM = 'https://newsroom.bmwgroup.com/global/download/', AB = 'https://www.autobild.de/artikel/', MB9 = [5.354, 3.243, 2.252, 1.636, 1.211, 1, .865, .717, .601], STRUT = 'macpherson', WISH = 'double-wishbone', MULTI = 'multi-link', BEAM = 'twist-beam', COIL = 'coil-live-axle', IZ8 = [4.903, 3.12, 2.166, 1.597, 1.312, 1, .776, .651], FD10 = [4.696, 2.985, 2.146, 1.769, 1.52, 1.275, 1, .854, .689, .636], CE = 'https://www.carexpert.com.au/ford/', PT = 'https://paultan.org/', GW = 'https://www.gwm.co.th/content/dam/gwm/pages/', CG = 'https://www.carsguide.com.au/gwm/', R80 = 'https://www.therangerstation.com/ford-10r80-10-speed-automatic-transmission/';
export const SPECS = {
  // เกียร์ 5 6 และถอยใช้เฟืองท้าย 3.350 จึงแปลงให้อยู่บนเฟืองท้าย 3.941 เดียวกัน
  'toyota-gr': { of: 'GR Yaris 2024 ยุโรป เกียร์ธรรมดา 6 สปีด', kg: 1280, front: .6, tire: '225/40R18', tireKind: 'uhp', cd: .352, vmax: 230, turn: 10.6, kw: 206, kwRpm: 6500, nm: 390, nmRpm: [3250, 4600], red: 7200, box: 'manual', gears: [3.538, 2.238, 1.535, 1.162, .919, .767], rev: 3.257, fd: 3.941, susp: [STRUT, WISH], t100: 5.2, stop: 35, src: ['https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/240704-GR-Yaris-Tech-Specs.pdf', AB + 'toyota-gr-yaris-facelift-test-27843667.html'] },
  'toyota-hilux': { of: 'Travo 2.8 เกียร์อัตโนมัติ 4x4 ไทย (อัตราทดและความเร็วสูงสุดจากรุ่น 48V สหราชอาณาจักร)', tire: '265/60R18', vmax: 175, turn: 12.6, kw: 150, kwRpm: 3400, nm: 500, nmRpm: [1600, 2800], diesel: true, box: 'auto', gears: [3.6, 2.09, 1.488, 1, .687, .58], rev: 3.732, fd: 3.909, susp: [WISH, 'leaf-live-axle'], t100: 10.96, src: ['https://www.headlightmag.com/acceleration-fuel-consumption-toyota-hilux-travo-overland-plus-4trex/', 'https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/260531-Hilux-Tech-Spec.pdf'] },
  // กำลังและแรงบิดเป็นของมอเตอร์ขับล้อ ค่ายไม่ได้เผยแพร่ค่ารวมทั้งระบบ
  'honda-city': { of: 'e:HEV RS 2569 ไทย', kg: 1232, tire: '185/60R16', tireKind: 'eco', turn: 10, kw: 80, kwRpm: 6000, susp: [STRUT, BEAM], e: { nm: 253 }, src: ['https://www.honda.co.th/en/city/specification'] },
  'honda-stepwgn': { of: 'e:HEV SPADA ไทย', kg: 1835, tire: '205/60R16', turn: 10.8, kw: 135, kwRpm: 6000, susp: [STRUT, BEAM], e: { nm: 315 }, src: ['https://www.honda.co.th/en/stepwgnehev/specification'] },
  // เครื่อง RZ4F-TCX 2.2 ดีเซลเทอร์โบคู่ 204 แรงม้า ใช้ร่วมกันทั้งสามรุ่น อัตราทดเผยแพร่เฉพาะ Hi-Lander จึงเป็นค่าประมาณใน V-Cross กับ MU-X   น้ำหนักรถไม่มีเผยแพร่ในไทย ของ V-Cross ใช้ค่าจากรุ่นยุโรป 163 แรงม้า
  'isuzu-dmax': { of: 'Hi-Lander 2.2 Maxforce เทอร์โบคู่ 8AT ขับหลัง 2570 ไทย', tire: '265/60R18', turn: 12.2, kw: 150, kwRpm: 3600, nm: 500, nmRpm: [1600, 2600], diesel: true, box: 'auto', gears: IZ8, rev: 4.05, fd: 3.583, susp: [WISH, 'leaf-live-axle'], src: ['https://car250.com/isuzu-d-max-hi-lander-2-2-ddi-maxforce-bi-turbo.html'] },
  'isuzu-vcross': { of: 'V-Cross M 2.2 Maxforce เทอร์โบคู่ 8AT 4x4 2570 ไทย', tire: '265/60R18', turn: 12.2, kw: 150, kwRpm: 3600, nm: 500, nmRpm: [1600, 2600], diesel: true, box: 'auto', e: { kg: 2130, gears: IZ8, rev: 4.05, fd: 3.583, susp: [WISH, 'leaf-live-axle'] }, src: ['https://www.headlightmag.com/2026-11-26-picture-specs-isuzu-d-max-v-cross-m-2-2-bi-turbo-8at-4x4/', 'https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/isuzu/d-max/3generation-facelift-2/350997/'] },
  'isuzu-mux': { of: 'MU-X RS 2.2 Maxforce เทอร์โบคู่ 8AT 4x4 2570 ไทย', tire: '265/50R20', turn: 11.2, kw: 150, kwRpm: 3600, nm: 500, nmRpm: [1600, 2600], diesel: true, box: 'auto', e: { gears: IZ8, rev: 4.05, fd: 3.583, susp: [WISH, COIL] }, src: ['https://www.headlightmag.com/2026-11-29-picture-specs-isuzu-mu-x-rs-2-2-bi-turbo-8at-4x4/'] },
  // เกียร์ 10R80 ตัวเดียวกันทั้งสามรุ่น เฟืองท้ายไม่มีเผยแพร่   น้ำหนักกับวงเลี้ยวของ Everest และ Super Duty เป็นสเปกออสเตรเลียซึ่งใช้เครื่องตัวเดียวกัน
  'ford-ranger': { of: 'Wildtrak 2.0 เทอร์โบ 10AT 4x4 2570', kg: 2283, tire: '255/65R18', turn: 12.9, kw: 125, kwRpm: 3500, nm: 405, nmRpm: [1750, 2500], diesel: true, box: 'auto', gears: FD10, rev: 4.866, susp: [WISH, 'leaf-live-axle'], e: { fd: 3.73 }, src: [CE + 'ranger/2027-wildtrak-2l-utility-4x4-diesel-automatic-jowwk55w20260901', R80] },
  'ford-rangersd': { of: 'Super Duty 3.0 V6 10AT 4x4 กระบะสี่ประตู 2569', kg: 2803, tire: '275/70R18', turn: 13.6, kw: 154, kwRpm: 3250, nm: 600, nmRpm: [1750], diesel: true, box: 'auto', gears: FD10, rev: 4.866, susp: [WISH, 'leaf-live-axle'], e: { fd: 4.27 }, src: [CE + 'ranger/super-duty/powertrain-and-performance', CE + 'ranger/2026-super-duty-3l-utility-4x4-diesel-automatic-jsk5saaw20260901', R80] },
  'ford-everest': { of: 'Platinum 3.0 V6 10AT 4x4', kg: 2465, tire: '275/45R21', turn: 11.8, kw: 184, kwRpm: 3250, nm: 600, nmRpm: [1750], diesel: true, box: 'auto', gears: FD10, rev: 4.866, susp: [WISH, COIL], e: { fd: 3.73 }, src: [CE + 'everest/2026-platinum-3l-suv-4x4-diesel-automatic-jgfagafo20260703', R80] },
  'ford-bronco': { of: 'Basecamp ไฟฟ้าล้วน มอเตอร์คู่ 332 กิโลวัตต์ จีน 2569 ยาง AT', kg: 2630, tire: '255/70R18', cd: .348, vmax: 170, kw: 332, nm: 575, susp: [WISH, MULTI], t100: 5.3, src: ['https://www.xchuxing.com/car/parameter?sid=1540', 'https://www.xchuxing.com/article/162517'] },
  // Mitsubishi   Xforce กับ Xpander Cross ใช้มอเตอร์ขับล้อ 85 กิโลวัตต์ตัวเดียวกัน ค่ายไม่ได้เผยแพร่ค่ารวมทั้งระบบ   ดีเซล 4N16 ไม่มีอัตราทดเผยแพร่
  'mitsu-triton': { of: 'Double Cab Athlete 2.4 เทอร์โบคู่ 6AT 4WD ไทย', kg: 2140, tire: '265/60R18', turn: 12.4, kw: 150, kwRpm: 3500, nm: 470, nmRpm: [1500, 2750], diesel: true, box: 'auto', susp: [WISH, 'leaf-live-axle'], src: ['https://auto-data.net/en/mitsubishi-triton-vi-double-cab-gsr-2.4-204hp-4wd-automatic-51341', 'https://www.carexpert.com.au/mitsubishi/triton/2024-gsr-js8mfwf520241001'] },
  'mitsu-psport': { of: 'Elite Edition 2.4 6AT 4WD ไทย', tire: '265/60R18', turn: 11.2, kw: 135, kwRpm: 3500, nm: 430, nmRpm: [2250, 2500], diesel: true, box: 'auto', fd: 4.09, susp: [WISH, COIL], e: { kg: 2125 }, src: [PT + '2024/03/19/2024-mitsubishi-pajero-sport-suv-facelift-new-4n16-engine-with-184-ps-430-nm-6at-fr-rm182k-in-thailand', 'https://www.auto-data.net/en/mitsubishi-pajero-sport-iii-facelift-2024-gt-2.4-184hp-automatic-56045', 'https://www.carsguide.com.au/mitsubishi/pajero-sport/car-dimensions/2024'] },
  'mitsu-xforce': { of: 'HEV Ultimate X 1.6 ไฮบริด ขับหน้า ไทย', tire: '225/50R18', turn: 10.4, kw: 85, nm: 255, susp: [STRUT, BEAM], src: [PT + '2025/03/24/bangkok-2025-mitsubishi-xforce-hev-116-ps-255-nm-emotion-hybrid-powertrain-from-rm118k-in-thailand', 'https://www.zigwheels.co.th/en/new-cars/mitsubishi/xforce-hev/specifications'] },
  'mitsu-xpander': { of: 'Xpander Cross HEV 1.6 ไฮบริด ขับหน้า ไทย', tire: '205/55R17', turn: 10.4, kw: 85, nm: 255, susp: [STRUT, BEAM], src: [PT + '2024/02/01/mitsubishi-xpander-hybrid-xpander-cross-hybrid-debut-116-ps-255-nm-e-motor-seven-drive-modes/', 'https://www.zigwheels.co.th/en/new-cars/mitsubishi/xpander-cross-hev/specifications'] },
  'mitsu-pajero': { of: 'Super Exceed 2.4 เทอร์โบคู่ 8AT 4WD ไทย 2570', tire: '255/55R20', turn: 11.6, kw: 150, kwRpm: 3500, nm: 480, diesel: true, box: 'auto', susp: [WISH, COIL], src: ['https://www.mitsubishi-motors.co.th/en/cars/all-new-pajero/2027/design', PT + '2026/09/02/2027-mitsubishi-pajero-unveiled/'] },
  // GWM   กำลังรวมทั้งระบบไฮบริดมาจากสเปกมาเลเซียของรุ่นเดียวกัน วงเลี้ยวเป็นสเปกออสเตรเลีย   เกียร์ 9HAT ของ Tank ไม่มีอัตราทดเผยแพร่ ช่วงรอบคิดจากเครื่องกับมอเตอร์ที่แยกบอกไว้
  // Tank 300 ค่ายบอก 0-100 ใน 8.1 วิ แต่กำลังรวม 255 กิโลวัตต์คำนวณได้ราว 6 วิ จึงไม่ใช้เวลานั้นเทียบ   น้ำหนัก Tank 500 กับ ORA 5 Plus ประมาณจากรุ่นใกล้เคียงในจีนและออสเตรเลีย
  'gwm-h6': { of: 'Haval H6 HEV Pro 1.5 เทอร์โบ ขับหน้า ไทย', kg: 1720, tire: '225/55R19', vmax: 175, turn: 12, kw: 179, nm: 530, susp: [STRUT, MULTI], t100: 7.7, src: [GW + 'th/en/model/haval-h6-hev/GWM%20NEW%20Haval%20H6%20Specification.pdf', GW + 'my/en/models/haval-h6-hev/gwm-haval-h6-hev.pdf', CG + 'haval-h6/car-dimensions/2025'] },
  'gwm-cat': { of: 'ORA Good Cat ไทย (น้ำหนักจากรุ่น 401 กม. จีน)', kg: 1515, tire: '215/50R18', vmax: 152, kw: 105, nm: 210, susp: [STRUT, BEAM], src: ['https://www.zigwheels.co.th/en/new-cars/gwm/ora-good-cat/specifications', 'https://www.headlightmag.com/photo-ora-good-cat-thai-version/', 'https://www.autohome.com.cn/config/series/5823.html'] },
  'gwm-ora5': { of: 'ORA 5 Plus EV 58.3 กิโลวัตต์ชั่วโมง ไทย', tire: '225/60R18', kw: 150, nm: 260, susp: [STRUT, MULTI], t100: 7.5, e: { kg: 1650 }, src: ['https://www.gwm.co.th/en/models/ora-5-plus-ev', PT + 'bm/2026/11/10/gwm-ora-5-plus-tampil-pertama-kali-di-thailand/'] },
  'gwm-tank300': { of: 'Tank 300 HEV 2.0 เทอร์โบ 9HAT 4x4', kg: 2355, tire: '265/65R17', vmax: 180, turn: 12, kw: 255, nm: 648, box: 'auto', like: 'auto8', susp: [WISH, COIL], e: { kwRpm: 5750, nmRpm: [1700, 2800] }, src: [GW + 'th/en/model/tank-300-hev/GWM%20TANK%20300%20HEV%20Specification.pdf', GW + 'my/en/models/tank-300-hev/specification_hev.pdf', CG + 'tank-300/car-dimensions/2026'] },
  'gwm-tank500': { of: 'Tank 500 HEV Ultra 2.0 เทอร์โบ 9HAT 4x4 ไทย', tire: '265/50R20', turn: 11.2, kw: 255, nm: 648, box: 'auto', like: 'auto8', susp: [WISH, COIL], e: { kg: 2580, kwRpm: 5750, nmRpm: [1700, 2800] }, src: [GW + 'th/en/model/tank-500-hev/tank-500-en.pdf', CG + 'tank-500/car-dimensions/2026', 'https://www.carexpert.com.au/gwm/tank-500/2026-ultra-2l-suv-4x4-electric-jsgwssgm20260501'] },
  'suzuki-jimny': { of: 'JB74 1.5 เกียร์ธรรมดา 5 สปีด', kg: 1095, tire: '195/80R15', vmax: 145, turn: 9.8, kw: 75, kwRpm: 6000, nm: 130, nmRpm: [4000], diesel: false, na: true, box: 'manual', gears: [4.42, 2.3, 1.67, 1.19, 1], rev: 5.15, fd: 4.09, susp: [COIL, COIL], t100: 12.8, stop: 44.7, src: ['https://www.suzuki.co.nz/Specifications/Jimny', 'https://www.auto-motor-und-sport.de/test/suzuki-jimny-allgrip-gelaendewagen/'] },
  'mazda-2': { of: '1.5 Skyactiv-G 115 เกียร์ธรรมดา ยุโรป', kg: 1077, tire: '185/60R16', cd: .29, vmax: 200, turn: 9.8, kw: 85, kwRpm: 6000, nm: 148, nmRpm: [4000], na: true, box: 'manual', gears: [3.58, 1.9, 1.29, .97, .8, .65], rev: 3.45, fd: 4.39, susp: [STRUT, BEAM], t100: 8.7, stop: 38.6, src: ['https://www.tcs.ch/mam/Digital-Media/PDF/Auto-Test/TCS-Fahrzeugtest-Mazda-2-G-115-Revolution.pdf', 'https://www.auto-data.net/en/mazda-2-iii-dj-1.5-skyactiv-g-115hp-22025'] },
  // กำลังรวมทั้งระบบไฮบริด แรงบิดรวมไม่มีเผยแพร่
  'toyota-alphard': { of: '2.5 ไฮบริด ขับหน้า ญี่ปุ่น เกรด Z', kg: 2160, tire: '225/60R18', turn: 11.8, kw: 184, kwRpm: 6000, susp: [STRUT, WISH], e: { nm: 340 }, src: ['https://toyota.jp/pages/contents/alphard/004_p_001/pdf/alphard_spec_202606.pdf'] },
  'porsche-911': { of: 'Carrera 992.2 PDK (0-100 และ cd จาก 992.1)', kg: 1516, tire: ['235/40R19', '295/35R20'], tireKind: 'uhp', cd: .31, vmax: 294, turn: 11.2, kw: 289, kwRpm: 6500, nm: 449, nmRpm: [2000, 5000], red: 7500, box: 'dct', gears: [4.89, 3.17, 2.15, 1.56, 1.18, .94, .76, .61], rev: 3.99, fd: 3.12, susp: [STRUT, MULTI], t100: 4.2, e: { front: .38 }, src: [NR + 'dam/jcr:86fc9a9b-ece1-4cca-9930-39a78e89baf3/992.2%20911%20Carrera%20and%20Carrera%20Cabriolet%20Technical%20Specifications.pdf', NR + 'dam/jcr:683ce58d-5a57-4bd0-bf5f-b1bf5fe1931d/2020_911_Carrera_and_911_Carrera_Cabriolet_US_specifications.pdf', 'https://www.newsroom.porsche.com/en/2019/products/porsche-911-carrera-coupe-cabriolet-eighth-generation-18248.html'] },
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

// ---------- พวงมาลัยหมุนกี่รอบจากซ้ายสุดถึงขวาสุด: [รอบ, แหล่ง, 'e' = ตัวเลขของรุ่นย่อยหรือปีใกล้เคียง หรือปัดเป็นเลขกลม] ----------
const AC = 'https://assets.adac.de/image/upload/Autodatenbank/Autotest/', NZ = 'https://autotrader.co.nz/car-reviews/', TY = 'https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/', LX = 'https://media.lexus.co.uk/wp-content/uploads/sites/3/';
export const LOCK = {
  'audi-a5': [2.3, AC + 'AT6534-audi-a5-avant-20-tdi-mhev-plus-s-tronic/audi-a5-avant-20-tdi-mhev-plus-s-tronic.pdf', 'e'],
  'audi-rs5': [2.2, NZ + '2026-audi-rs-5-avant-review'],
  'audi-rs6': [2.25, 'https://www.auto-motor-und-sport.de/test/audi-rs-6-bmw-alpina-b5-amg-e-63-s-t/technische-daten/'],
  'audi-a6': [2.5, AC + 'at6483-audi-a6-avant-e-tron-performance/audi-a6-avant-e-tron-performance.pdf'],
  'audi-q7': [2.5, AC + 'AT6476-audi-q7-50-tdi-quattro-tiptronic-5-sitzer/audi-q7-50-tdi-quattro-tiptronic-5-sitzer.pdf', 'e'],
  'audi-sq5': [2.4, NZ + '2025-audi-sq5-review'],
  'audi-q6': [2.4, AC + 'at6477-audi-q6-e-tron-performance/audi-q6-e-tron-performance.pdf'],
  'bmw-i7': [2.5, 'https://www.auto-motor-und-sport.de/test/bmw-i7-xdrive60/technische-daten/'],
  'bmw-i5': [2.5, 'https://www.auto-motor-und-sport.de/test/bmw-i5-edrive40-vs-mercedes-eqe-350/technische-daten/'],
  'bmw-x5': [2.5, 'https://www.auto-motor-und-sport.de/test/bmw-x5-50e-im-einzeltest/technische-daten/'],
  'bmw-ix3': [2.9, AC + 'AT6663-bmw-ix3-40/bmw-ix3-40.pdf'],
  'mini-cooper': [2.2, NZ + '2025-mini-cooper-se-review', 'e'],
  'mini-aceman': [2.5, AC + 'at6508-mini-aceman-se-favoured-trim/mini-aceman-se-favoured-trim.pdf'],
  'mb-glc': [2.1, AC + 'at6461-mercedes-benz-glc-300-de-amg-line-premium-4matic-9g-tronic/mercedes-benz-glc-300-de-amg-line-premium-4matic-9g-tronic.pdf', 'e'],
  'mb-glc-ev': [2.4, AC + 'AT6628-mercedes-benz-glc-400-eq-avantgarde-4matic/mercedes-benz-glc-400-eq-avantgarde-4matic.pdf', 'e'],
  'mb-cla': [2.5, AC + 'AT6583-mercedes-benz-cla-coupe-350-eq-amg-line-4matic/mercedes-benz-cla-coupe-350-eq-amg-line-4matic.pdf'],
  'mb-gle': [2.75, 'https://www.auto-motor-und-sport.de/test/kosten-realverbrauch-mercedes-gle-450-4matic/technische-daten/', 'e'],
  'mb-c': [2.1, 'https://assets.adac.de/image/upload/v1647585330/ADAC-eV/KOR/Text/PDF/mercedes-benz-c-300-d-t-modell-avantgarde-9g-tronic_iol5zd.pdf', 'e'],
  'mb-g': [2.75, 'https://www.auto-motor-und-sport.de/test/mercedes-g-500/technische-daten/'],
  'mb-gt': [1.75, 'https://www.auto-motor-und-sport.de/test/mercedes-amg-gt-63-4matic/technische-daten/'],
  'porsche-911': [2.5, NZ + 'porsche-911-carrera-s', 'e'],
  'porsche-cayenne': [2.2, NZ + '2026-porsche-cayenne-electric-review', 'e'],
  'porsche-macan': [2.3, AC + 'at6520-porsche-macan/porsche-macan.pdf', 'e'],
  'volvo-xc60': [3.1, AC + 'at6562-volvo-xc60-plug-in-hybrid-t6-ultra-dark-awd-geartronic/volvo-xc60-plug-in-hybrid-t6-ultra-dark-awd-geartronic.pdf'],
  'volvo-xc90': [3, NZ + '2025-volvo-xc90-b5-ultra-bright-review', 'e'],
  'volvo-ex30': [2.7, AC + 'at6458-volvo-ex30-twin-motor-performance-ultra-awd/volvo-ex30-twin-motor-performance-ultra-awd.pdf'],
  'volvo-ex90': [3, AC + 'AT6506-volvo-ex90-single-motor-plus-6-7-sitzer/volvo-ex90-single-motor-plus-6-7-sitzer.pdf', 'e'],
  'lotus-eletre': [2.5, 'https://www.evo.co.uk/lotus/eletre/207515/lotus-eletre-2025-review-is-hethels-hyper-suv-a-cayenne-killer'],
  'lotus-emeya': [2.3, NZ + '2024-lotus-emeya-s-review'],
  'toyota-hilux': [3.2, TY + '260531-Hilux-Tech-Spec.pdf'],
  'toyota-bz4x': [2.81, TY + '260311-bZ4X-Tech-Specs.pdf'],
  'toyota-ccross': [2.65, 'https://toyotacanada.scene7.com/is/content/toyotacanada/2025%20Corolla%20Cross%20Product%20Informationpdf?bfc=off&%24%3Fcdh=attachment'],
  'toyota-gr': [2.36, TY + '240704-GR-Yaris-Tech-Specs.pdf'],
  'lexus-is': [2.8, LX + '2021/06/1612175114210129MISTechSpec.pdf', 'e'],
  'lexus-rx': [2.76, LX + 'pdf/241009-RX-Tech-Specs.pdf'],
  'lexus-nx': [2.35, LX + 'pdf/240809-NX-Tech-Specs.pdf'],
  'lexus-lm': [2.83, LX + 'pdf/240206-LM-Tech-Specs.pdf'],
  'lexus-lbx': [2.73, LX + 'pdf/250918-LBX-Tech-Spec.pdf'],
  'honda-hrv': [2.4, 'https://www.honda.co.uk/cars/new/hr-v0/compare.html'],
  'honda-crv': [2.4, 'https://www.hondainfocenter.com/2025/CR-V/Feature-Guide/Specifications'],
  'honda-civic': [2.3, 'https://hondanews.com/en-US/releases/release-c28e8d1efb94e520fef21ff3f800cb30-2025-honda-civic-sedan-specifications-features'],
  'nissan-kicks': [2.57, 'https://usa.nissannews.com/en-US/releases/2025-nissan-kicks-press-kit'],
  'mazda-2': [2.84, 'https://uk.mazda-press.com/api/assets/download/aba24219-e75e-4c3d-8270-c3d7f90a36de_Pdf?isDownload=false', 'e'],
  'mitsu-pajero': [3.2, 'https://www.chasingcars.com.au/reviews/large-suvs/mitsubishi-pajero-2027-review-australian-first-drive/'],
  'mitsu-triton': [3.3, 'https://www.4x4australia.com.au/reviews/2024-mitsubishi-triton-review-australia'],
  'isuzu-dmax': [3.84, 'https://www.isuzuute.com.au/-/media/d-max/documents/25-5my-isuzu-d-max-vehicle-specifications.pdf?rev=afeb92eea9554d8786f042068dec890a'],
  'isuzu-vcross': [3.84, 'https://www.isuzuute.com.au/-/media/d-max/documents/25-5my-isuzu-d-max-vehicle-specifications.pdf?rev=afeb92eea9554d8786f042068dec890a', 'e'],
  'isuzu-mux': [3.84, 'https://resource.digitaldealer.com.au/pdf/106488304567c6a3b85d17f719389775.pdf'],
  'suzuki-jimny': [4, 'https://bigjimny.com/forum/7-jimny-technical/63187-strange-steering', 'e'],
  'hyundai-staria': [3.41, 'https://resource.digitaldealer.com.au/pdf/45122616611358b85f1ce945276550.pdf'],
  'hyundai-ioniq5': [2.67, 'https://www.hyundai.com/content/dam/hyundai/au/en/models/ioniq5/docs/2026-IONIQ-5-Specification-Sheet.pdf'],
  'hyundai-santafe': [2.53, 'https://www.hyundai.news/newsroom/dam/eu/press-kits/20240807_press_kit_santa_fe/20240902-technical-data-santa-fe.pdf'],
  'kia-ev5': [2.52, 'https://www.kia.com/content/dam/kwcms/au/en/images/pdf/ev5/kia-ev5-brochure.pdf'],
  'kia-ev9': [2.93, 'https://www.kia.com/content/dam/kwcms/au/en/images/pdf/ev9/kia-ev9-brochure.pdf'],
  'kia-sorento': [2.53, 'https://www.kia.com/fj/showroom/sorento-hybrid/specification.html'],
  'kia-pv5': [3.3, 'https://www.kia.com/content/dam/kwcms/au/en/images/pdf/pv5/kia-pv5-brochure.pdf'],
  'ford-ranger': [3.25, 'https://www.auto-motor-und-sport.de/test/kosten-realverbrauch-ford-ranger-dc-3-0-ecoblue-e-4wd-wildtrak/technische-daten/'],
  'ford-everest': [3, NZ + '2023-ford-everest-platinum-review', 'e'],
  'ford-bronco': [3, 'https://www.auto-motor-und-sport.de/test/der-neue-ford-bronco-im-test/technische-daten/'],
  'tesla-3': [2.2, AC + 'AT6375_tesla-model-3/tesla-model-3.pdf'],
  'tesla-y': [2.4, AC + 'AT6613-tesla-model-y/tesla-model-y.pdf'],
  'tesla-yl': [2.1, NZ + 'electric-car-reviews/2026-tesla-model-y-l-premium-awd-review', 'e'],
  'byd-sl7': [2.6, AC + 'AT6560_byd-sealion-7-excellence-awd/byd-sealion-7-excellence-awd.pdf'],
  'byd-atto2': [3, AC + 'at6544-byd-atto-2-boost/byd-atto-2-boost.pdf'],
  'leap-b10': [2.75, 'https://www.auto-motor-und-sport.de/test/viel-elektroauto-fuer-wenig-geld-der-leapmotor-b10-im-test/technische-daten/'],
  'leap-c10': [2.75, 'https://www.auto-motor-und-sport.de/test/leapmotor-c10-ueberrascht-im-test/technische-daten/', 'e'],
  'mg-im5': [2.3, 'https://www.chasingcars.com.au/reviews/large-cars/mg-im5-performance-2025-review/'],
  'mg-im6': [2.2, NZ + '2026-im6-performance-awd-review'],
  'mg-4u': [2.9, AC + 'AT6659-mg-mg4-ev-urban-54-kwh-premium/mg-mg4-ev-urban-54-kwh-premium.pdf'],
  'mg-s5': [2.9, AC + 'AT6540-mg-mgs5-ev-long-range-luxury/mg-mgs5-ev-long-range-luxury.pdf'],
  'mg-cyberster': [2.75, NZ + '2024-mg-cyberster-review'],
  'gwm-cat': [2.5, 'https://www.auto-motor-und-sport.de/test/ora-funky-cat/technische-daten'],
  'smart-1': [2.7, AC + 'AT6485-smart-1-premium-22-kw-obc/smart-1-premium-22-kw-obc.pdf'],
  'smart-3': [2.7, AC + 'AT6486-smart-3-premium-22-kw-obc/smart-3-premium-22-kw-obc.pdf'],
  'smart-5': [2.8, AC + 'AT6572_smart-5-premium/smart-5-premium.pdf'],
  'xpeng-g6': [2.75, 'https://www.auto-motor-und-sport.de/test/xpeng-g6-long-range/technische-daten/', 'e'],
  'zeekr-7x': [2.7, 'https://www.chasingcars.com.au/reviews/midsize-suvs/zeekr-7x-performance-awd-2026-review/', 'e'],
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
// kwt กิโลวัตต์ต่อตัน (เครื่อง) · ekwt (ไฟฟ้า) · hz ความถี่สปริง หน้า/หลัง · damp สัดส่วนโช้ก · lean องศาที่ตัวถังเอียงต่อ 1 g · cd แรงต้านลม · lock รอบพวงมาลัยซ้ายสุดถึงขวาสุด (ค่ากลางของรุ่นชนิดเดียวกันที่มีตัวเลขใน LOCK)
const TYPE = {
  sedan: { tire: 'touring', kwt: 78, ekwt: 85, hz: [1.25, 1.4], damp: .3, lean: 4.2, cd: .27, lock: 2.5 },
  fast: { tire: 'sport', kwt: 85, ekwt: 100, hz: [1.45, 1.6], damp: .34, lean: 3.2, cd: .25, lock: 2.4 },
  hatch: { tire: 'touring', kwt: 72, ekwt: 80, hz: [1.35, 1.5], damp: .3, lean: 4, cd: .3, lock: 2.7 },
  suv: { tire: 'touring', kwt: 75, ekwt: 80, hz: [1.3, 1.45], damp: .3, lean: 4.8, cd: .32, lock: 2.7 },
  coupe: { tire: 'touring', kwt: 78, ekwt: 88, hz: [1.35, 1.5], damp: .31, lean: 4.4, cd: .29, lock: 2.6 },
  mpv: { tire: 'eco', kwt: 60, ekwt: 70, hz: [1.2, 1.3], damp: .28, lean: 5.4, cd: .31, lock: 2.9 },
  van: { tire: 'eco', kwt: 55, ekwt: 60, hz: [1.2, 1.45], damp: .28, lean: 5.4, cd: .33, lock: 3.3 },
  kei: { tire: 'eco', kwt: 45, ekwt: 28, hz: [1.5, 1.7], damp: .3, lean: 5, cd: .34, lock: 3.2 },
  box: { tire: 'touring', kwt: 80, ekwt: 85, hz: [1.25, 1.4], damp: .3, lean: 5.6, cd: .42, lock: 2.8 },
  pickup: { tire: 'all-terrain', kwt: 68, ekwt: 80, hz: [1.25, 1.75], damp: .27, lean: 5.6, cd: .42, lock: 3.3 },
  race: { tire: 'slick', kwt: 480, ekwt: 480, hz: [2.4, 2.6], damp: .45, lean: 1, cd: .4, lock: 2.2 },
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
  const S = SPECS[m.id] || {}, p = { ...S.e, ...S }, from = {}, L = LOCK[m.id] || [], get = (k, est) => { from[k] = S[k] == null ? 'e' : 's'; return p[k] ?? est; };
  const T = TYPE[m.type], pipes = m.pipes ?? m.exhaust, hot = pipes === 2, Y = m.type === 'race', kg = get('kg', mass), front = get('front', FRONT[drv]), driven = { front: !/^(rwd|evr)$/.test(drv), rear: !/^(fwd|evf)$/.test(drv) };
  const h = m.H * (Y ? .36 : ev ? .3 : ladder ? .38 : .36), group = p.tireKind || (hot ? 'uhp' : ladder ? 'all-terrain' : T.tire), size = [].concat(get('tire', [])), { peakAngle, ...rubber } = TIRES[group];
  // เพลาหลังเกาะข้างได้มากกว่าหน้าเล็กน้อยและตอบสนองที่มุมแคบกว่า เหมือนรถบ้านทุกคันที่ตั้งมาให้หน้าไถลก่อนท้าย
  const tire = i => ({ kind: group, size: size[i] || size[0], ...rubber, gripLat: +(rubber.gripLat * (i ? 1.08 : 1)).toFixed(3), peakAngle: +Math.tan(peakAngle * (i ? .8 : 1) * PI / 180).toFixed(4), ratedLoad: round(kg * G / 4) });
  // สปริงจากความถี่ เหล็กกันโคลงจากมุมที่ยอมให้เอียง: รถขับหน้าแบ่งความแข็งไปท้ายมากกว่า
  const stiff = hot ? 1.15 : 1, load = [front, 1 - front].map(q => kg * q / 2), k = load.map((q, i) => q * (2 * PI * T.hz[i] * stiff) ** 2), roll = kg * G * h / (T.lean / stiff * PI / 180), split = drv === 'fwd' || drv === 'evf' ? .53 : .58, bar = k.map((q, i) => max(0, (roll * (i ? 1 - split : split) - q * track * track / 2) / track ** 2)), damp = k.map((q, i) => 2 * T.damp * sqrt(q * load[i]));
  const axle = i => ({ springRate: round(k[i]), damperRate: round(damp[i]), antiRollRate: round(bar[i]), limitedSlip: p.lsd?.[i] ?? (Y && i ? .6 : i && (hot || ladder) ? .3 : 0), tire: tire(i), tireRadius: +((size.length && tireRadius(size[i] || size[0])) || rw).toFixed(4) });
  const area = p.area || m.W * m.H * .83, cd = get('cd', T.cd), top = get('vmax', null);
  const V = { mass: kg, centerOfMass: [0, +h.toFixed(3), +(m.WB * (front - .5)).toFixed(3)], turningCircle: +get('turn', m.WB * 3.9).toFixed(1), steeringTurns: L[0] ?? (ladder ? 3.4 : T.lock), dragArea: +(cd * area).toFixed(3), maxBrakeTorque: round(kg * 2.4), maxHandbrakeTorque: round(kg * 2.6) };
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
  from.spring = from.grip = 'e'; from.lock = L[0] && !L[2] ? 's' : 'e'; if (driven.front && driven.rear) from.share = S.share ? 's' : 'e';
  return { V, axles: [axle(0), axle(1)], share: p.share || null, susp: get('susp', null), power, from, claims: { t100: p.t100, t50: p.t50, stop: p.stop, vmax: p.vmax, of: p.of, src: p.src, lock: L[1] } };
}
