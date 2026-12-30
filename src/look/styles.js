// สไตล์ภาพของทั้งฉาก: เลือกชื่อเดียวแล้วโมเดลทุกชิ้นเปลี่ยนหน้าตาพร้อมกัน และปรับแยกได้ว่ารถ คน ตึก ต้นไม้ หรือของอื่นจะเป็นแบบไหน
// const s = createStyle(renderer, 'case'); s.tune('car', { color: 1.3 }); แล้วเรียก s.render(scene, camera, วินาที) แทน renderer.render
// s.tunes = ค่าที่ปรับไว้ทั้งหมด { สไตล์: { ชนิด: ค่า } } เก็บลงไฟล์แล้วส่งกลับมาได้ด้วย createStyle(renderer, 'case', { tunes })
import { createInk, INKS } from './ink.js';
// ชนิดของชิ้น: ตัวสร้างใน engine ติด userData.kind มาให้แล้ว ของที่ปั้นเองใส่เอง เช่น group.userData.kind = 'car'  ไม่ใส่ = thing
export const KINDS = { car: 'รถ', person: 'คน', building: 'ตึก', plant: 'ต้นไม้และหญ้า', thing: 'ของอื่นและพื้น' };
// ค่าที่ปรับได้ต่อชนิด [ชื่อ, ต่ำสุด, สูงสุด]   line hatch color เป็นตัวคูณ 1 = ตามสไตล์   tone 0 = สีจริง 1 = น้ำตาลล้วน
export const KNOBS = { line: ['เส้นขอบ', 0, 2], hatch: ['เส้นแรเงา', 0, 2], color: ['ความสดของสี', 0, 2], tone: ['โทนน้ำตาล', 0, 1] };
// kinds = ค่าตั้งต้นของแต่ละชนิดในสไตล์นั้น ช่องที่ไม่ใส่ใช้ค่าของสไตล์
export const LOOKS = {
  real: { name: 'สมจริง', sub: 'ผิวและแสงจริงของ engine', ink: null, kinds: {} },
  case: { name: 'แฟ้มคดี', sub: 'ลายเส้นวาดมือโทนน้ำตาล แบบเรื่องเล่าคดียุค 1930', ink: INKS.case, kinds: { car: { line: 1.1, color: 1.2, tone: .35 }, person: { hatch: .75, color: 1.1, tone: .35 }, plant: { line: .7, hatch: .8 } } },
  dread: { name: INKS.dread.name, sub: 'หมึกสยองแบบมีสี เงาอมน้ำเงินเขียว หมอก และลำแสง', ink: INKS.dread, kinds: {} },
  manga: { name: INKS.manga.name, sub: 'หมึกดำบนกระดาษ แรเงาด้วยเส้นขีด', ink: INKS.manga, kinds: {} },
  anime: { name: INKS.anime.name, sub: 'สีแบนสองถึงสามชั้น เส้นขอบบาง', ink: INKS.anime, kinds: {} }
};
const all = Object.keys(KINDS);
export function createStyle(renderer, name = 'case', { tunes = {} } = {}) { let ink = null, id = null, extra = {}; const mine = tunes;
  const values = kind => { const S = LOOKS[id]; return { line: 1, hatch: 1, color: 1, tone: S.ink?.tone || 0, ...S.kinds[kind], ...mine[id]?.[kind] }; };
  const apply = () => { const S = LOOKS[id]; if (!S.ink) return; ink ||= createInk(renderer); const used = Object.keys(S.kinds).length || Object.keys(mine[id] || {}).length; ink.set({ ...S.ink, ...extra, kinds: used ? Object.fromEntries(all.map(k => [k, values(k)])) : null }); ink.cut(); };
  const api = { get name() { return id; }, get ink() { return ink; }, values, tunes: mine,
    // เปลี่ยนสไตล์   more = ค่าเพิ่มของ ink.js เช่น { fog: 0, dof: [4, 6] } ใช้ต่อจนกว่าจะเปลี่ยนสไตล์
    use(n, more = {}) { if (!LOOKS[n]) throw Error('ไม่มีสไตล์ชื่อ ' + n); id = n; extra = more; apply(); return api; },
    // ปรับชนิดเดียวหรือหลายชนิด: tune('car', {...}) tune(['person', 'thing'], {...}) tune('all', {...})   จำแยกตามสไตล์
    tune(kind, v) { const m = mine[id] ||= {}; for (const k of kind === 'all' ? all : [kind].flat()) { if (!KINDS[k]) throw Error('ไม่มีชนิดชื่อ ' + k); m[k] = { ...m[k], ...v }; } apply(); return api; },
    reset(kind) { if (kind && mine[id]) delete mine[id][kind]; else delete mine[id]; apply(); return api; },
    set(more) { Object.assign(extra, more); if (LOOKS[id].ink) ink.set(more); return api; },
    cut() { ink?.cut(); }, dispose() { ink?.dispose(); ink = null; },
    render(scene, camera, time = 0) { if (LOOKS[id].ink) ink.render(scene, camera, time); else renderer.render(scene, camera); } };
  return api.use(name); }
