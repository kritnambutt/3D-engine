// แยกชิ้นรถนอกเธรดหลัก ส่งชิ้นใต้ผิวไปก่อน (ไม่ถึงวินาที) แล้วตามด้วยผิวซึ่งปั้นนานกว่า
import { MODELS } from './models.js';
import { assembly, packed, buffersOf } from './assembly.js';
onmessage = e => { const { key, id, q } = e.data; try { for (const half of ['under', 'skin']) { const r = packed(assembly(MODELS[id], { under: half === 'under', skin: half === 'skin' }), q); postMessage({ key, half, r }, buffersOf(r)); } } catch (x) { postMessage({ key, err: String(x?.stack || x) }); } };
