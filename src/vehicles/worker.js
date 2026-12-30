// ปั้นรถนอกเธรดหลัก หน้าจอจึงไม่กระตุกระหว่างเดิน
import { carMesh, bareMesh, buffers } from './core.js';
onmessage = e => { const { id, lod, bare, split, wipers, key } = e.data; try { const r = bare ? bareMesh(id, lod) : carMesh(id, lod, { split, wipers }); postMessage({ key, r }, buffers(r)); } catch (x) { postMessage({ key, err: String(x) }); } };
