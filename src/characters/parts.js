// ชิ้นส่วนตัวละครทุกชนิดในที่เดียว: หน้าคลัง หน้าประกอบตัว (studio.js) และรูปย่อ (tools/character-thumbs.mjs) อ่านจากรายการนี้
// key = ช่องในสเปกตัวละคร · list = แบบให้เลือก · colors = เลือกเป็นสี · free = ไม่ใส่ก็ได้ · dye = เปลี่ยนสีผ้าได้ · zoom = กล้องไปที่ไหนตอนเลือก
import { SLOTS } from './build.js'; import { SKIN, HAIRC, EYEC, BODIES } from './people.js'; import { HAIR } from './hair.js'; import { BEARDS } from './beard.js';
import { FACES, NOSES } from './head.js'; import { EYES, BROWS, MOUTHS, LINES, EMOTIONS } from './face.js'; import { POSES } from './pose.js';
export const DYE = [0xf4f1e8, 0xc9ccd0, 0x6b7078, 0x24262c, 0x2f3d57, 0x3f6a96, 0x2f7a78, 0x4f6b45, 0xd8b24a, 0xc8693a, 0xa93a35, 0x7a2e4a, 0xd79aa8, 0x6a4b8a, 0x8a6a4c, 0xd9c3a0];
export const GROUPS = { body: 'ผิวและร่าง', face: 'หน้าตา', hair: 'ผม', wear: 'เสื้อผ้า', charm: 'เครื่องประดับ', mood: 'สีหน้า', pose: 'ท่าทาง' };
const moods = f => Object.fromEntries(Object.entries(EMOTIONS).filter(([, d]) => f(d)));
export const ACTS = new Set(['mood', 'manga', 'pose']); // เลือกแล้วแสดงท่าหรือสีหน้า ไม่ได้เปลี่ยนสเปก
export const PARTS = [
  { key: 'skin', name: 'สีผิว', one: 'ผิว', group: 'body', zoom: 'head', colors: SKIN }, { key: 'shape', name: 'รูปร่าง', group: 'body', list: BODIES },
  { key: 'face', name: 'ทรงหน้า', group: 'face', zoom: 'head', list: FACES }, { key: 'eyes', name: 'ตา', group: 'face', zoom: 'head', list: EYES }, { key: 'eyeC', name: 'สีตา', one: 'สีตา', group: 'face', zoom: 'head', colors: EYEC }, { key: 'brows', name: 'คิ้ว', group: 'face', zoom: 'head', list: BROWS }, { key: 'nose', name: 'จมูก', group: 'face', zoom: 'head', list: NOSES }, { key: 'mouth', name: 'ปาก', group: 'face', zoom: 'head', list: MOUTHS }, { key: 'beard', name: 'หนวดเครา', group: 'face', zoom: 'head', list: BEARDS, free: 1 }, { key: 'lines', name: 'ริ้วรอย', group: 'face', zoom: 'head', list: LINES },
  { key: 'hair', name: 'ทรงผม', group: 'hair', zoom: 'head', list: HAIR }, { key: 'hairC', name: 'สีผม', one: 'สีผม', group: 'hair', zoom: 'head', colors: HAIRC },
  { key: 'top', name: 'เสื้อและชุด', group: 'wear', list: SLOTS.top, dye: 1 }, { key: 'outer', name: 'เสื้อนอก', group: 'wear', list: SLOTS.outer, free: 1, dye: 1 }, { key: 'bottom', name: 'กางเกงและกระโปรง', group: 'wear', list: SLOTS.bottom, dye: 1 }, { key: 'shoes', name: 'รองเท้า', group: 'wear', zoom: 'feet', list: SLOTS.shoes, dye: 1 },
  { key: 'hat', name: 'หมวก', group: 'charm', zoom: 'head', list: SLOTS.hat, free: 1, dye: 1 }, { key: 'glasses', name: 'แว่น', group: 'charm', zoom: 'head', list: SLOTS.glasses, free: 1 }, { key: 'earring', name: 'ต่างหู', group: 'charm', zoom: 'head', list: SLOTS.earring, free: 1 }, { key: 'necklace', name: 'สร้อยคอ', group: 'charm', zoom: 'head', list: SLOTS.necklace, free: 1 }, ...[['watch', 'นาฬิกา'], ['bracelet', 'กำไลข้อมือ'], ['ring', 'แหวน'], ['tattoo', 'รอยสัก'], ['bag', 'กระเป๋า'], ['prop', 'ของในมือ']].map(([key, name]) => ({ key, name, group: 'charm', list: SLOTS[key], free: 1 })),
  { key: 'mood', name: 'สีหน้าปกติ', group: 'mood', zoom: 'head', list: moods(d => !d.big) }, { key: 'manga', name: 'สีหน้าเวอร์', group: 'mood', zoom: 'head', list: moods(d => d.big) }, { key: 'pose', name: 'ท่า', group: 'pose', list: POSES } ];
// แบบทั้งหมดของชนิดหนึ่ง: [{ id, name, color }]   id ของสีคือตัวค่าสีเอง
export const options = p => p.colors ? p.colors.map((c, i) => ({ id: c, name: `${p.one} ${i + 1}`, color: c })) : Object.entries(p.list).map(([id, d]) => ({ id, name: d.name }));
// ชื่อรูปย่อของแบบหนึ่ง (ช่องสีใช้ลำดับ เพราะค่าสีเปลี่ยนได้)
export const thumbId = (p, id) => `${p.key}:${p.colors ? p.colors.indexOf(id) : id}`;
// เลือกแบบหนึ่งแล้วสเปกเปลี่ยนช่องไหนบ้าง: ชุดเต็มตัวแทนกางเกง และตัวละครมีเสื้อผ้าครบเสมอ
export function choose(spec, key, id) { const T = SLOTS.top; if (key === 'shape') return { shape: BODIES[id].shape }; if (key === 'top') return T[id].full ? { top: id, bottom: null } : { top: id, bottom: spec.bottom || 'straight' }; if (key === 'bottom') return T[spec.top]?.full ? { top: 'tee', bottom: id } : { bottom: id }; return { [key]: id ?? null }; }
// แบบที่ตัวละครใช้อยู่ตอนนี้
export const chosen = (spec, p) => p.key === 'shape' ? Object.keys(BODIES).find(k => JSON.stringify(BODIES[k].shape) === JSON.stringify(spec.shape || {})) : p.key === 'lines' ? spec.lines || 'none' : p.key === 'face' ? spec.face : p.key === 'nose' ? spec.nose || 'button' : spec[p.key] ?? null;
