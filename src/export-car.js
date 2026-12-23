// ใช้โดย tools/export-cars.mjs: แปลงรถหนึ่งรุ่นเป็น GLB
import { PHOTOS } from './look/photos.js'; import { images } from './look/surface.js';
import { MODELS } from './vehicles/models.js'; import { buildRig } from './vehicles/rig.js'; import { carGLB } from './vehicles/glb.js';
images(PHOTOS); const b64 = r => { const b = new Uint8Array(r); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
window.exportCar = async (id, q) => { const g = buildRig(MODELS[id], q), r = await carGLB(g, q); g.dispose(); return b64(r); };
