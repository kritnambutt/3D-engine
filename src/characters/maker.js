// คิวปั้นตัวละครใน worker   const m = new Maker(); createCharacter('mint', { make: m.make })
//   import code from 'worker:@kritnambutt/3d-engine-kit/characters/worker.js'; useWorker(code);   ไม่เรียก หรือเครื่องเปิด worker ไม่ได้ = ปั้นในเธรดหลัก
import { run } from './worker.js';
let code = null; export const useWorker = c => { code = c; };
export class Maker { constructor() { this.wait = new Map(); this.n = 0; this.w = null; this.url = null; this.dead = false; if (code && typeof Worker !== 'undefined') try { const url = this.url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), w = this.w = new Worker(url); w.onmessage = ({ data: { key, r, err } }) => { const j = this.wait.get(key); this.wait.delete(key); if (j) err ? j.no(new Error(err)) : j.ok(r); }; w.onerror = e => { e.preventDefault?.(); this.halt(); for (const j of this.wait.values()) this.here(j); this.wait.clear(); }; } catch { this.halt(); } }
  halt() { this.w?.terminate(); this.w = null; if (this.url) URL.revokeObjectURL(this.url); this.url = null; }
  // ปล่อยให้หน้าจอวาดข้อความรอก่อน แล้วค่อยปั้นในเธรดหลัก
  here(j) { setTimeout(() => { if (this.dead) return j.no(Error('คิวปั้นถูกปิดแล้ว')); try { j.ok(run(j.job)); } catch (e) { j.no(e); } }, 30); }
  ask(job) { return new Promise((ok, no) => { if (this.dead) return no(Error('คิวปั้นถูกปิดแล้ว')); const j = { job, ok, no }, key = ++this.n; if (!this.w) return this.here(j); this.wait.set(key, j); this.w.postMessage({ key, job }); }); }
  make = (spec, o) => this.ask({ spec, o });
  glb = (spec, o) => this.ask({ glb: 1, spec, o });
  dispose() { this.dead = true; this.halt(); const err = Error('คิวปั้นถูกปิดแล้ว'); for (const j of this.wait.values()) j.no(err); this.wait.clear(); } }
