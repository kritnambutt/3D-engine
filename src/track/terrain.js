// ตัวช่วยเล็กๆ ของพื้นดิน: ค่าสุ่มที่ต่อเนื่องและการไล่ค่า   คณิตศาสตร์ล้วน ไม่พึ่ง three.js
const { min, max, sin, floor } = Math;
export const mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, v) => max(0, min(1, (v - a) / (b - a))), smooth = (a, b, v) => { const t = ramp(a, b, v); return t * t * (3 - 2 * t); };
export const hash = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s); }, noise = (x, z) => { const i = floor(x), j = floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
