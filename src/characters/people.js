// ตัวละครสำเร็จรูป: สัดส่วน หน้าตา และของที่สวม เพิ่มตัวใหม่ได้ด้วยการเพิ่มหนึ่งรายการ (ออกแบบขึ้นเอง ไม่ใช่ตัวละครของใคร)
// shape ดู SHAPE ใน skeleton.js · face ดู FACE ใน head.js · ที่เหลือคือชื่อแบบใน face.js และ wear.js · colors ทับสีตั้งต้นของชิ้นนั้น
export const SKIN = [0xffdcc2, 0xf3c49f, 0xe0a67a, 0xb97a50, 0x7d4c31], HAIRC = [0x2a1c18, 0x5b3522, 0xa8632f, 0xe0b05c, 0x8b2f3a, 0x3a4a7a, 0xe58fa8, 0xd9d9de];
export const PEOPLE = {
  mint: { name: 'มิ้นต์', skin: 0xf3c49f, hair: 'bob', hairC: 0x5b3522, eyes: 'round', eyeC: 0x5f3a1e, brows: 'soft', mouth: 'line', top: 'hoodie', bottom: 'jogger', shoes: 'sneaker', hat: null, glasses: null },
  ton: { name: 'ต้น', shape: { h: 1.72, head: .28, leg: .5, sh: .33, hip: .16, arm: 1.04, hand: 1.14, foot: 1.16, waist: 1.12, hips: .92 }, face: { wide: .97, chin: 1.35, nose: 1.15 }, skin: 0xe0a67a, hair: 'short', hairC: 0x2a1c18, eyes: 'almond', eyeC: 0x3a2618, brows: 'bold', mouth: 'line', top: 'tee', bottom: 'pants', shoes: 'boot', hat: null, glasses: 'round' },
  khaopun: { name: 'ข้าวปั้น', shape: { h: 1.12, head: .3, leg: .4, sh: .23, hip: .145, arm: .92, hand: .92, foot: .95, fat: 1.12, waist: 1.25 }, face: { wide: 1.07, chin: .8, ear: 1.05, nose: .85 }, skin: 0xffdcc2, hair: 'bun', hairC: 0xa8632f, eyes: 'dot', eyeC: 0x2a1c18, brows: 'short', mouth: 'cat', top: 'dress', bottom: null, shoes: 'maryjane', hat: null, glasses: null },
};
