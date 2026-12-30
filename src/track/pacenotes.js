// โน้ตบอกทางของคนบอกทาง: อ่านโค้ง เนิน แอ่งน้ำ และลูกระนาดจากแนวถนนเอง ใช้กับถนนเส้นไหนก็ได้   คณิตศาสตร์ล้วน ไม่พึ่ง three.js
// const calls = paceCalls(paceNotes(course)), R = createReader(calls, { read: call => กี่วินาทีที่ใช้พูด });  ทุกเฟรม R.step(เมตรที่รถอยู่, ความเร็ว, dt) คืนคำบอกที่ต้องพูดเดี๋ยวนี้หรือ null
//   โน้ตหนึ่งข้อ: { s, end = เมตรที่เริ่มกับจบ, kind: 'bend' | 'jump' | 'crest' | 'boards' | 'ford' | 'ice' | 'finish', gap = จากจบข้อนี้ถึงข้อถัดไปกี่เมตร, v = ความเร็วที่ควรเข้า (ม./วินาที) }
//   โค้ง: dir = +1 ซ้าย −1 ขวา   grade = 1 แคบสุด ถึง 6 แทบไม่ต้องยก   hair = หักศอก   long = โค้งยาว   tight open = ปลายโค้งแคบลง กว้างออก   turn = กี่องศา   r = รัศมีช่วงแคบสุด
//   care = ต้องระวังกว่าปกติ: โค้งแคบหลังเนินกระโดด หรือช่วงเร็วจบด้วยโค้งแคบ
//   แอ่งน้ำ: dir = ฝั่งที่ตื้นกว่า ให้ชิดฝั่งนั้น   น้ำแข็ง (ถนนหิมะ): dir = ฝั่งที่มีหิมะให้ล้อเกาะมากกว่า   ทางแยก (kind 'fork' จาก course.forks): dir = ทางแยกออกข้างไหน  fork = ข้อมูลทางแยก (fork.js)   last = ชื่อข้อสุดท้าย: 'finish' หรือ 'merge' (ปลายทางแยกที่กลับเข้าทางหลัก)
const { min, max, abs, sqrt, round, floor, PI, sign } = Math;
// รัศมีแคบสุดของแต่ละเบอร์ (เมตร): 1 2 3 4 5   กว้างกว่านั้น = 6
export const GRADES = [21, 31, 45, 68, 108], WIDEST = 260, INTO = 26;
export function paceNotes(course, { jumps = course.jumps || [], boards = course.boards || [], fords = course.dirt?.fords || [], forks = course.forks || [], last = course.joins ? 'merge' : 'finish', grip = 7.2, from = course.line ?? 0, to = course.finish ?? course.length } = {}) { const { K, count: N, step: ds, open } = course, out = [];
  // ความโค้งเฉลี่ยทุก 8 เมตร รอยหยักเล็กๆ ของแนวถนนจึงไม่กลายเป็นโค้ง
  const h = max(1, round(4 / ds)), k = new Float64Array(N); { let t = 0; const at = i => open ? K[max(0, min(N - 1, i))] : K[(i + N) % N]; for (let i = -h; i <= h; i++) t += at(i); for (let i = 0; i < N; i++) { k[i] = t / (2 * h + 1); t += at(i + h + 1) - at(i - h); } }
  const runs = []; let a = -1; for (let i = 0; i <= N; i++) { const on = i < N && abs(k[i]) > 1 / WIDEST, d = on ? sign(k[i]) : 0; if (a >= 0 && (!on || d !== sign(k[a]))) { runs.push([a, i - 1, sign(k[a])]); a = -1; } if (on && a < 0) a = i; }
  // โค้งทางเดียวกันที่แทบติดกันอ่านเป็นโค้งเดียว
  const join = []; for (const r of runs) { const p = join.at(-1); if (p && p[2] === r[2] && (r[0] - p[1]) * ds < 14) p[1] = r[1]; else join.push([...r]); }
  for (const [a, b, dir] of join) { let turn = 0, peak = 0, one = 0, two = 0; const m = (a + b) / 2; for (let i = a; i <= b; i++) { const q = abs(k[i]); turn += k[i] * ds; if (q > peak) peak = q; if (i < m) one = max(one, q); else two = max(two, q); } turn = abs(turn) / PI * 180; const r = 1 / peak, len = (b - a) * ds; if (turn < 11) continue; const hair = turn > 125 && r < 26, grade = hair ? 1 : GRADES.findIndex(q => r < q) + 1 || 6;
    out.push({ kind: 'bend', s: a * ds, end: b * ds, dir, grade, hair, turn, r, long: !hair && len > max(62, r * 1.15) && turn > 48, tight: !hair && two > one * 1.32 && grade < 6, open: !hair && one > two * 1.32 && grade < 5 && turn > 40, v: sqrt(grip * r) }); }
  for (const [s, high, l] of jumps) out.push({ kind: high > .4 ? 'jump' : 'crest', s: s + l * .2, end: s + l, high, v: high > .4 ? 27 : 40 });
  for (const [s, e] of boards) out.push({ kind: 'boards', s, end: e, v: 30 });
  for (const [s, l, deep, side] of fords) out.push({ kind: course.dirt?.kind === 'snow' ? 'ice' : 'ford', s: s - l, end: s + l, deep, dir: -side, v: 21 });
  for (const f of forks) out.push({ kind: 'fork', s: f.from - 6, end: f.from + 20, dir: f.side, fork: f, v: 24 });
  if (open) out.push({ kind: last, s: to, end: to, v: 99 });
  const L = out.filter(n => n.s > from + 4 && n.s <= to).sort((a, b) => a.s - b.s); L.forEach((n, i) => { const q = L[i + 1]; n.gap = q ? max(0, q.s - n.end) : Infinity; if (n.kind !== 'bend') return; const p = L[i - 1], fast = p && p.kind === 'bend' && p.grade >= 5 || !p || p.gap > 110; n.care = n.grade <= 3 && L.some(j => j.kind === 'jump' && n.s > j.s && n.s - j.end < 95) || n.grade <= 2 && fast; }); return L; }
// จับข้อที่ต่อกันทันทีเป็นคำบอกเดียว ไม่เกิน most ข้อ   คืน [{ s, end, notes, gap }]
export function paceCalls(notes, { into = INTO, most = 3 } = {}) { const C = []; for (const n of notes) { const c = C.at(-1); if (c && c.notes.length < most && c.gap < into && n.kind !== 'finish' && n.kind !== 'merge') { c.notes.push(n); c.end = max(c.end, n.end); c.gap = n.gap; } else C.push({ s: n.s, end: n.end, gap: n.gap, notes: [n] }); } return C; }
// ปัดระยะเป็นเลขที่คนอ่านใช้: 30 40 50 60 80 100 120 150 200 300 ...
const SAY = [30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000]; export const paceGap = m => SAY.reduce((a, b) => abs(b - m) < abs(a - m) ? b : a);
// ควรเริ่มอ่านก่อนถึงกี่เมตร: เวลาพูดข้อแรก เวลาตั้งตัว และระยะเบรกจากความเร็วตอนนี้ลงมาถึงความเร็วเข้าโค้ง
export const paceLead = (v, note, { speak = 1, react = 1.5, brake = 3.8 } = {}) => max(32, min(360, v * (speak + react) + max(0, v * v - note.v ** 2) / (2 * brake) + 8));
// คนอ่าน: พูดทีละคำบอก ไม่พูดทับกัน เริ่มเร็วพอให้เบรกทันแม้ข้อที่ยากอยู่ท้ายคำบอก   read(call) = วินาทีที่ใช้พูดทั้งคำบอก   ถ้าเสียงจริงจบก่อนหรือหลัง เรียก done() หรือ hold() ทุกเฟรมที่ยังพูดอยู่   step(..., true) = พูดข้อถัดไปเลยไม่ต้องรอระยะ (ตอนรอไฟออกตัว)
// reset(เมตร) ตอนเริ่มใหม่หรือยกรถกลับขึ้นถนน   next(เมตร, กี่ข้อ, stay) = ข้อที่ยังไม่ผ่าน ไว้ขึ้นป้าย (stay = เข้าไปแล้วกี่เมตรจึงเอาป้ายออก ไม่ใส่ = จนจบโค้ง)   index = คำบอกถัดไปที่ยังไม่ได้พูด
export function createReader(calls, { read = c => c.notes.length * 1.1, react = 1.5 } = {}) { const notes = calls.flatMap(c => c.notes); let i = 0, busy = 0, seen = 0; const skip = (s, v) => { while (calls[i] && calls[i].notes.at(-1).s < s + v * .35) i++; };
  // ข้อที่ยากอาจอยู่ท้ายคำบอก หรืออยู่ในคำบอกถัดไปที่ติดกันจนพูดไม่ทัน ต้องเริ่มเร็วขึ้นเผื่อไว้
  const ahead = (j, v, deep) => { const c = calls[j], t = read(c), n = c.notes.length, own = max(...c.notes.map((q, k) => paceLead(v, q, { speak: t * (k + 1) / n, react }) - (q.s - c.s))), d = calls[j + 1]; return d && deep ? max(own, ahead(j + 1, v, deep - 1) + v * (t + .12) - (d.s - c.s)) : own; };
  return { calls, notes, get index() { return i; }, get busy() { return busy > 0; }, done() { busy = 0; }, hold() { busy = max(busy, .05); }, reset(s = -1e9) { i = busy = seen = 0; skip(s, 0); while (notes[seen] && notes[seen].end <= s) seen++; },
    step(s, v, dt, now = false) { busy = max(0, busy - dt); if (busy) return null; skip(s, v); const c = calls[i]; if (!c) return null; const t = read(c), lead = ahead(i, v, 2); if (!now && c.s - s > lead) return null; i++; busy = t + .12; return c; },
    next(s, n = 3, stay = 1e9) { while (notes[seen] && min(notes[seen].end, notes[seen].s + stay) <= s) seen++; return notes.slice(seen, seen + n); } }; }
