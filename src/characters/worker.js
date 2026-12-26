// ปั้นตัวละครนอกเธรดหลัก หน้าจอจึงไม่ค้างตอนเปิดตัวหรือเปลี่ยนชุด  เก็บสูตรร่างกายที่ใช้ล่าสุดไว้ เปลี่ยนของชิ้นเดียวจึงเร็ว
import { build, frame, bake, buffers } from './build.js'; import { characterGLB } from './glb.js';
const L = new Map(), frameOf = s => { const k = JSON.stringify([s.shape, s.face, s.nose]); let F = L.get(k); L.delete(k); L.set(k, F ||= frame(s)); if (L.size > 3) L.delete(L.keys().next().value); return F; };
export const run = ({ glb, spec, o }) => { const F = frameOf(spec); return glb ? characterGLB(spec, { ...o, F }) : bake(build(spec, { ...o, F }).parts); };
if (typeof window === 'undefined' && typeof postMessage === 'function') onmessage = e => { const { key, job } = e.data; try { const r = run(job); postMessage({ key, r }, job.glb ? [r.buffer] : buffers(r)); } catch (x) { postMessage({ key, err: String(x?.message || x) }); } };
