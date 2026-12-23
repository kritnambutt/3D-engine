import * as THREE from 'three';
// ตัวช่วยต่อผิวสี่เหลี่ยมทีละแผ่น แล้วรวมเป็น mesh เดียวต่อวัสดุ
export class Mesher {
  constructor() { this.p = []; this.uv = []; this.c = []; this.k = null; }
  // สีประจำแผ่นถัดไป (คูณกับสีวัสดุ) ใช้รวมตึกหลายสีไว้ในผืนเดียว
  tint(c) { this.k = c && new THREE.Color(c).toArray(); return this; }
  tri(a, b, c) { this.p.push(...a, ...b, ...c); this.uv.push(0, 0, 1, 0, 1, 1); if (this.k) this.c.push(...this.k, ...this.k, ...this.k); }
  quad(a, b, c, d, uv) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); if (this.k) for (let i = 0; i < 6; i++) this.c.push(...this.k); const t = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.uv.push(...t[0], ...t[1], ...t[2], ...t[0], ...t[2], ...t[3]); }
  // กล่องจากฐาน 4 จุด (ทวนเข็มเมื่อมองจากบน) สูง y0→y1
  prism(pts, y0, y1) { const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); }
    if (n === 4) { const q = (y, r) => { const k = pts.map(p => [p[0], y, p[1]]); r ? this.quad(k[3], k[2], k[1], k[0]) : this.quad(k[0], k[1], k[2], k[3]); }; q(y1, false); q(y0, true); } }
  // คานระหว่างจุดสองจุด หน้าตัด w×h
  beam(a, b, w, h = w) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(); const up = Math.abs(d.y) > .95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = d.clone().cross(up).normalize().multiplyScalar(w / 2), u = s.clone().cross(d).normalize().multiplyScalar(h / 2); const c = (P, i, j) => P.clone().addScaledVector(s, i).addScaledVector(u, j).toArray();
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [m, n] = [q[i], q[(i + 1) % 4]]; this.quad(c(A, ...m), c(A, ...n), c(B, ...n), c(B, ...m)); }
    this.quad(c(A, -1, -1), c(A, -1, 1), c(A, 1, 1), c(A, 1, -1)); this.quad(c(B, -1, -1), c(B, 1, -1), c(B, 1, 1), c(B, -1, 1)); }
  mesh(mat, name) {
    if (mat.map) for (let i = 0; i < this.p.length; i += 9) { // ลาย 4 ม. ต่อแผ่นตามระนาบจริง ไม่ยืดตามขนาดผิว
      const p = this.p, e = j => [p[i + j] - p[i], p[i + j + 1] - p[i + 1], p[i + j + 2] - p[i + 2]], a = e(3), b = e(6); const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map(Math.abs); const [u, v] = n[1] >= n[0] && n[1] >= n[2] ? [0, 2] : n[0] > n[2] ? [2, 1] : [0, 1];
      for (let k = 0; k < 3; k++) { this.uv[i / 9 * 6 + k * 2] = p[i + k * 3 + u] / 4; this.uv[i / 9 * 6 + k * 2 + 1] = p[i + k * 3 + v] / 4; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); if (this.c.length === this.p.length) { g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); mat.vertexColors = true; } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; }
}
