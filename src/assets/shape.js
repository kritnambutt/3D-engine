// ตัวช่วยปั้นของชิ้นเล็กที่ใช้ร่วมกัน (วิทยุ ของในห้อง ของเล่น ธรรมชาติ): โครงร่างสองมิติ แผ่นลบมุม งานกลึง ลายผิว และถุงเก็บชิ้นส่วนแยกชั้น
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { real } from '../look/surface.js';
import { canvasTex } from '../kit.js';
export const PI = Math.PI, HALF = PI / 2, TAU = PI * 2;
export const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// ---------- โครงร่าง (x กลาง, y ฐาน) ----------
// สี่เหลี่ยมมุมมน r = [บนซ้าย, บนขวา, ล่างขวา, ล่างซ้าย]
export const rr = (w, h, r = 0, x = 0, y = 0) => { const [a, b, c, d] = typeof r === 'number' ? [r, r, r, r] : r, s = new THREE.Shape(), L = x - w / 2, R = x + w / 2, T = y + h; s.moveTo(L + d, y); s.lineTo(R - c, y); if (c) s.absarc(R - c, y + c, c, -HALF, 0); s.lineTo(R, T - b); if (b) s.absarc(R - b, T - b, b, 0, HALF); s.lineTo(L + a, T); if (a) s.absarc(L + a, T - a, a, HALF, PI); s.lineTo(L, y + d); if (d) s.absarc(L + d, y + d, d, PI, PI + HALF); return s; };
// ซุ้มโค้ง: rise = ความสูงส่วนโค้ง เท่ากับครึ่งความกว้างได้ครึ่งวงกลม มากกว่านั้นได้ยอดแหลม
export const arch = (w, h, rise = w / 2, x = 0, y = 0) => { const s = new THREE.Shape(), k = w / 2, R = (k * k + rise * rise) / w, c = R - k, a = Math.atan2(rise, c), Y = y + h - rise; s.moveTo(x - k, y); s.lineTo(x + k, y); s.lineTo(x + k, Y); s.absarc(x + k - R, Y, R, 0, a); s.absarc(x - k + R, Y, R, PI - a, PI); s.lineTo(x - k, y); return s; };
export const disc = (r, x = 0, y = 0) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, PI * 2); return s; };
export const cut = (s, ...holes) => { s.holes.push(...holes); return s; };
// แผ่นหนา d หน้าหลังอยู่ที่ z = 0 หน้าหน้าอยู่ที่ d   ลบมุม b โดยขนาดนอกไม่เปลี่ยน
export const ex = (s, d, b = 0, n = 10) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: n }); return b ? g.translate(0, 0, b) : g; };
export const box = (w, h, d, b = 0) => b ? ex(rr(w, h, b, 0, -h / 2), d, b * .8).translate(0, 0, -d / 2) : new THREE.BoxGeometry(w, h, d);
// กลึงรอบแกน z: จุด [รัศมี, z]
export const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n).rotateX(HALF);
export const face = (s, w, h, x, y) => { const g = new THREE.ShapeGeometry(s, 14), p = g.attributes.position, u = g.attributes.uv; if (w) for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - x) / w + .5, (p.getY(i) - y) / h); return g; };

const vec = (...a) => new THREE.Vector3(...a);
// ไม้แผ่น: เสี้ยนวิ่งตามด้านยาว
export const plank = (w, h, d, b = .004) => w >= h && w >= d ? box(w, h, d, b) : h >= d ? box(h, w, d, b).rotateZ(HALF) : box(d, h, w, b).rotateY(HALF);
// งานกลึงแกนตั้ง: จุด [รัศมี, สูง]   สลับ uv ให้เสี้ยนวิ่งตามความสูง
export const turn = (pts, n = 20) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getY(i), u.getX(i) * .15); return g; };
export const pipe = (pts, r, n = 24, m = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => vec(...p)), closed), n, r, m, closed);
export const rod = (a, b, r, r2 = r, n = 10) => { const A = vec(...a), B = vec(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r2, r, L, n), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * L, u.getX(i) * .1); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), B.clone().sub(A).normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()); };
export const ball = (r, n = 14) => new THREE.SphereGeometry(r, n, n * .7 | 0);
// เบาะนุ่ม: กล่องลบมุมโป่งกลาง   uv เป็นเมตรตามระนาบ xz
export const pad = (w, h, d, r, puff = 0, pinch = 0) => { const g = new THREE.BoxGeometry(w, h, d, 22, 6, 22), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const v = vec().fromBufferAttribute(p, i), c = vec(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))), e = v.clone().sub(c); if (e.lengthSq() > 1e-9) v.copy(c).add(e.normalize().multiplyScalar(r)); const X = 2 * v.x / w, Z = 2 * v.z / d, f = Math.max(0, 1 - X * X) * Math.max(0, 1 - Z * Z); v.y += Math.sign(v.y) * puff * f ** .6; if (pinch) { v.y *= 1 - .72 * Math.max(Math.abs(X), Math.abs(Z)) ** 6; const k = 1 - pinch * (1 - (Math.abs(X) * Math.abs(Z)) ** .5) * Math.max(Math.abs(X), Math.abs(Z)) ** 4; v.x *= k; v.z *= k; } p.setXYZ(i, v.x, v.y, v.z); u.setXY(i, v.x + v.y, v.z + v.y); } g.computeVertexNormals(); return g; };
// ผืนผ้า: f(u, v) คืนจุด   uv(u, v) คืนพิกัดลายเป็นเมตร
export const sheet = (nu, nv, f, uv) => { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(...uv(i / nu, j / nv)); if (i && j) { const a = j * (nu + 1) + i, b = a - nu - 1; I.push(b - 1, a - 1, b, b, a - 1, a); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };

// ---------- ลาย (วาดด้วยโค้ดทั้งหมด) ----------
export const relief = (t, k) => { if (!t) return null; const s = t.image, w = s.width, h = s.height, a = s.getContext('2d').getImageData(0, 0, w, h).data, H = (x, y) => a[(((y + h) % h) * w + (x + w) % w) * 4 + 1] / 255; const n = canvasTex(w, h, g => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (H(x - 1, y) - H(x + 1, y)) * k, Y = (H(x, y + 1) - H(x, y - 1)) * k, l = 127 / Math.hypot(X, Y, 1), i = (y * w + x) * 4; d.data[i] = 128 + X * l; d.data[i + 1] = 128 + Y * l; d.data[i + 2] = 128 + l; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, true); n.colorSpace = THREE.NoColorSpace; return n; };
export const size = (t, w, h = w, mirror) => { if (t) { t.repeat.set(1 / w, 1 / h); if (mirror) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; } return t; };

// ---------- ลายกับวัสดุที่ใช้ร่วมกัน ----------
const memo = {}; export const once = (k, f) => memo[k] ??= f();
// ไม้: เสี้ยนวิ่งตามแกน u กลับด้านซ้ำแบบแผ่นไม้ประกบคู่
const woodMap = () => size(canvasTex(1024, 512, (g, w, h) => { const R = rng(7); g.fillStyle = '#c9c2ba'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const y = R() * h, a = 3 + R() * 9, f = .5 + R(), p = R() * 6, dark = R() < .62; g.strokeStyle = dark ? `rgba(62,34,18,${.05 + R() * .16})` : `rgba(255,244,226,${.05 + R() * .14})`; g.lineWidth = .8 + R() * R() * 7; g.beginPath(); for (let x = -8; x <= w + 8; x += 24) g.lineTo(x, y + Math.sin(x / w * PI * f + p) * a + Math.sin(x / w * PI * 5 * f + p * 2) * 1.4); g.stroke(); }
  g.fillStyle = 'rgba(48,24,12,.3)'; for (let i = 0; i < 1500; i++) g.fillRect(R() * w, R() * h, 5 + R() * 22, 1); }, true), .42, .21, true);
export const woodTex = () => once('wood', woodMap);
export const std = (name, o) => real(new THREE.MeshStandardMaterial({ name, side: THREE.DoubleSide, ...o }), null), shade = (c, k) => new THREE.Color(c).multiplyScalar(k);

// ---------- ถุงเก็บชิ้นส่วน ----------
// put(ชั้น, วัสดุ, รูปทรง, x, y, z, rx, ry, rz) รวมชิ้นที่ชั้นและวัสดุเดียวกันเป็น mesh เดียว   in(x, y, z, rx, ry, rz, ฟังก์ชัน) ปั้นในกรอบที่เอียงหรือเลื่อนไป
const mat4 = (x, y, z, rx, ry, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
export class Bag { constructor() { this.L = { structure: {}, skin: {}, dressing: {} }; this.M = null; }
  put(layer, mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { g = toCreasedNormals(g, .62); g.applyMatrix4(mat4(x, y, z, rx, ry, rz)); if (this.M) g.applyMatrix4(this.M); for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); (this.L[layer][mat] ||= []).push(g); return this; }
  in(x, y, z, rx, ry, rz, f) { const o = this.M; this.M = (o ? o.clone() : new THREE.Matrix4()).multiply(mat4(x, y, z, rx, ry, rz)); f(this); this.M = o; return this; }
  layers() { const o = {}; for (const l in this.L) { o[l] = {}; for (const m in this.L[l]) o[l][m] = mergeGeometries(this.L[l][m]); } return o; } }
// ประกอบเป็นกลุ่มสามชั้น: matOf(ชื่อวัสดุ) คืนวัสดุ
export function assemble(id, layers, matOf) { const g = new THREE.Group(); g.name = id; for (const l in layers) { const q = new THREE.Group(); q.name = l; g.add(q); for (const k in layers[l]) { const m = new THREE.Mesh(layers[l][k], matOf(k)); m.name = k; m.castShadow = m.receiveShadow = !m.material.transparent; if (m.material.transparent) m.renderOrder = 2; q.add(m); } } return g; }
