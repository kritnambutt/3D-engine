// ช่องประตูของรถทุกรุ่นต้องโล่ง: ไม่มีโครงเก๋ง เฟรม หรือเครื่องขวางตรงที่คนก้าวเข้า   node tools/check-doors.mjs
import { MODELS } from '../src/vehicles/models.js'; import { chassis } from '../src/vehicles/chassis.js'; import { roofY } from '../src/vehicles/cabin.js';
// อยู่ลึกเข้ามาในช่องเกิน 11 ซม. จากขอบทุกด้าน (ชิดขอบถือว่าเป็นเสาหรือราวหลังคา)
const deep = (f, x, y, z) => { if (f(x, y, z) >= 0) return false; for (let i = 0; i < 16; i++) if (f(x, y + Math.sin(i / 16 * Math.PI * 2) * .11, z + Math.cos(i / 16 * Math.PI * 2) * .11) >= 0) return false; return true; };
let n = 0; const bad = []; for (const m of Object.values(MODELS)) { if (m.type === 'race') continue; n++; const { nodes, S, Z } = chassis(m), { d } = S;
  for (const k of ['BodyCage', 'Frame', 'Engine', 'Gearbox', 'ExhaustAndFuel', 'HighVoltage', 'Battery']) { const v = nodes[k]; if (!v?.bag) continue; let hit = 0; for (const g of Object.values(v.bag.m)) for (let i = 0; i < g.T.length; i += 3) { // กลางสามเหลี่ยมอยู่ในช่องประตู ลึกจากผิวไม่เกิน 45 ซม.
      const c = [0, 1, 2].map(a => (g.P[g.T[i] * 3 + a] + g.P[g.T[i + 1] * 3 + a] + g.P[g.T[i + 2] * 3 + a]) / 3 + v.p[a]), x = Math.abs(c[0]), [, y, z] = c; if (y < d.gc + .34 || x < d.hw - .42 || y > S.roof(z) - .16 || x < S.glassW(z, S.roof(z) - .06) && y > roofY(S, x, z) - .15) continue; const near = Math.abs(z - Z.zBp + (y - d.bf) * .06) < .09; if (near || !Z.doorR && z < Z.zBp + .25) continue; // รถสองประตู: หลังพนักพิงไม่ใช่ทางเข้า
      if ([Z.doorF, Z.doorR].some(f => f && deep(f, d.hw, y, z))) hit++; } if (hit) bad.push(`${m.id}: ${k} ${hit}`); } }
if (bad.length) { console.log(`มีชิ้นส่วนขวางช่องประตู ${bad.length} จุด\n` + bad.slice(0, 40).join('\n')); process.exit(1); } console.log(`ช่องประตูโล่งทั้ง ${n} รุ่น`);
