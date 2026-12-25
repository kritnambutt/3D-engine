// หัว: สูตรผิวหน้า และตัวช่วยวางของบนหน้า (ตา คิ้ว ปาก วาดเป็นเส้นสองมิติแล้วแปะลงผิวหน้าด้วย onFace)
import { ball, cone, smin, smax, surface, cut, grad, union } from './mesh.js';
const { min, max, abs, hypot } = Math;
// face: ปรับทรงหน้า  wide แก้มกว้าง · chin คางยาว/แหลม · ear ขนาดหู · nose ขนาดจมูก
export const FACE = { wide: 1, chin: 1, ear: 1, nose: 1 };
export function head(b, face = {}) { const q = { ...FACE, ...face }, k = b.shape.head / .275, o = [0, b.neck, 0], w = q.wide, at = (x, y, z) => [x * k, o[1] + y * k, z * k]; // ศูนย์กลางหน้าอยู่ที่คาง  หน่วยของหัวมาตรฐานสูง .275
  const skull = ball(at(0, .154, -.006), [.121 * k * w ** .5, .121 * k, .126 * k]), jaw = ball(at(0, .083, .022), [.099 * k * w, .08 * k, .092 * k]), chin = ball(at(0, .026 - .008 * (q.chin - 1), .062), [.034 * k * w, .03 * k * q.chin, .036 * k]);
  const nose = ball(at(0, .086, .114), [.0115 * k * q.nose, .0085 * k * q.nose, .014 * k * q.nose]);
  const base = (x, y, z) => smin(smin(skull(x, y, z), jaw(x, y, z), .075 * k), chin(x, y, z), .07 * k);
  const ear = (x, y, z) => { x = abs(x); const e = q.ear, a = ball(at(.121 * w ** .5, .118, -.012), [.013 * k * e, .034 * k * e, .023 * k * e])(x, y, z), i = ball(at(.121 * w ** .5 + .0125, .12, -.006), [.008 * k * e, .021 * k * e, .012 * k * e])(x, y, z); return smax(a, -i, .008 * k); };
  const f = (x, y, z) => smin(smin(base(x, y, z), nose(x, y, z), .016 * k), ear(x, y, z), .01 * k), all = (x, y, z) => smin(b.skin(x, y, z), f(x, y, z), .03 * b.u);
  // จุดบนผิวหน้าจากพิกัดหน้า (u ซ้าย, v ขึ้น จากคาง หน่วยเมตรของหัวมาตรฐาน)  h = ลอยจากผิว
  function onFace(u, v, h = 0) { const x = u * k, y = o[1] + v * k; let z = .16 * k; for (let i = 0; i < 40; i++) { const d = base(x, y, z); if (d < 1e-5) break; z -= d * .9; if (z < 0) break; } const g = grad(base, x, y, z); return [[x + g[0] * h, y + g[1] * h, z + g[2] * h], g.slice(0, 3)]; }
  return { q, k, o, at, base, f, all, onFace, ear, skull, top: o[1] + .275 * k, box: [-.17 * k, o[1] - .05 * k, -.16 * k, .17 * k, o[1] + .3 * k, .17 * k] }; }
export function headMesh(b, H, s = .0075) { return b.bind(cut(surface(H.all, H.box, s), (x, y, z) => -b.collar(x, y, z)), 'head'); }
