// ปั้นรถนอกเธรดหลัก หน้าจอจึงไม่กระตุกระหว่างเดิน
import { carMesh, bareMesh, buffers } from './core.js';
onmessage = e => { const { id, lod, bare, key } = e.data; try { const r = (bare ? bareMesh : carMesh)(id, lod); postMessage({ key, r }, buffers(r)); } catch (x) { postMessage({ key, err: String(x) }); } };
