// ของใช้ร่วมกันของทุกสถานที่: วัสดุ ลายผ้าใบ ที่นั่ง
import * as THREE from 'three';
import { Mesher } from './mesher.js';
import { skin } from './assets/skins.js';
export const RAD = Math.PI / 180, TAU = Math.PI * 2;
export const adiff = (a, b) => { const d = (((a - b) % TAU) + TAU) % TAU; return d > Math.PI ? d - TAU : d; };
export const P = (r, th, y) => [r * Math.cos(th), y, -r * Math.sin(th)];

export function canvasTex(w, h, draw, repeat = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// ชุดวัสดุ: kit({ชื่อ: [สี, ตัวเลือกวัสดุ, ผิวจากคลัง, ตัวเลือกผิว]}) คืน { M, m, add(root) } โดย m[ชื่อ] คือ Mesher
export function kit(defs) {
  const M = {}, m = {};
  for (const [n, [color, o = {}, sk, so]] of Object.entries(defs)) { M[n] = sk ? skin(sk, { color, ...so }, { name: n, ...o }) : new THREE.MeshStandardMaterial({ name: n, color, roughness: .9, side: THREE.DoubleSide, ...o }); m[n] = new Mesher(); }
  const add = root => { for (const n in m) if (m[n].p.length) { const x = m[n].mesh(M[n], n); if (M[n].transparent) x.castShadow = false; root.add(x); } };
  return { M, m, add };
}
export const plane = (tex, w, h, x, y, z, name, o = {}) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0x888888, roughness: .8, ...o })); q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); q.receiveShadow = true; q.name = name; return q; };
// ที่นั่ง: list = [{u, v, z, face, c}] แยกกลุ่มตาม key เพื่อให้กล้องตัดส่วนที่มองไม่เห็นออกได้
export function seatGroup(list, colors) {
  const g = new THREE.Group(); g.name = 'seats'; const geo = seatGeometry(), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .45, vertexColors: true, name: 'seat' });
  const by = new Map(); for (const s of list) (by.get(s.key) || by.set(s.key, []).get(s.key)).push(s);
  const o = new THREE.Object3D(), c = new THREE.Color(), cs = colors.map(x => new THREE.Color(x));
  for (const [k, L] of by) { const im = new THREE.InstancedMesh(geo, mat, L.length); im.name = k; L.forEach((q, i) => { o.position.set(q.u, q.z, -q.v); o.rotation.y = q.face; o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(cs[q.c]).multiplyScalar(.9 + ((i * 7919) % 97) / 97 * .16)); }); im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); }
  return g;
}
// เก้าอี้พับ: เบาะ + พนัก หันหน้าไปทาง +x
export function seatGeometry() { const m = new Mesher(); const box = (x0, x1, y0, y1, w, tilt = 0) => { const h = w / 2, a = [[x0, y0], [x1, y0], [x1 - tilt, y1], [x0 - tilt, y1]]; m.quad([a[3][0], a[3][1], h], [a[2][0], a[2][1], h], [a[2][0], a[2][1], -h], [a[3][0], a[3][1], -h]); m.quad([a[1][0], a[1][1], h], [a[1][0], a[1][1], -h], [a[2][0], a[2][1], -h], [a[2][0], a[2][1], h]); m.quad([a[0][0], a[0][1], -h], [a[0][0], a[0][1], h], [a[3][0], a[3][1], h], [a[3][0], a[3][1], -h]); for (const s of [1, -1]) { const q = a.map(p => [p[0], p[1], s * h]); s > 0 ? m.quad(q[0], q[1], q[2], q[3]) : m.quad(q[3], q[2], q[1], q[0]); } }; box(-.14, .24, .36, .43, .44); box(-.2, -.14, .3, .82, .44, .08); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); { const c = []; for (let i = 0; i < m.p.length; i += 3) { const y = m.p[i + 1], v = y > .5 ? 1 : y > .4 ? (m.p[i] < -.1 ? .55 : .95) : .35; c.push(v, v, v); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); } g.computeVertexNormals(); return g; }

