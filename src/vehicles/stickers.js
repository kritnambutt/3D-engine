// วาดลายสติกเกอร์และติดลงบนรถที่ขับหรือเปิดประตูได้
//   import { stick } from '@kritnambutt/3d-engine-kit/vehicles/stickers.js';
//   const kit = stick(rig);                                   ชุดตัวอย่าง เบอร์ 3
//   stick(rig, { ...RACE, number: '27', art: { BRAKES: (g, w, h) => g.drawImage(ภาพของคุณ, 0, 0, w, h) } });   kit.dispose() ลอกออก
import * as THREE from 'three';
import { livery, RACE } from './livery.js';
import { real } from '../look/surface.js';
export { RACE };
const word = (g, t, x, y, w, h, color, font = 'italic 800') => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${font} ${h}px Arial, sans-serif`; const k = Math.min(1, w / g.measureText(t).width); g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(t, 0, h * .04); g.restore(); };
const patch = (text, bg, ink) => (g, w, h) => { g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, h, h * .16); g.fill(); word(g, text, w / 2, h / 2, w * .84, h * .72, ink); };
// ลายแต่ละแบบ: (g, กว้าง, สูง, ชุด) วาดลงช่องของตัวเอง
export const ART = {
  number: (g, w, h, L) => { const c = L.colors; g.fillStyle = c.disc; g.beginPath(); g.arc(w / 2, h / 2, w * .49, 0, 7); g.fill(); g.strokeStyle = c.ink; g.lineWidth = w * .028; g.beginPath(); g.arc(w / 2, h / 2, w * .445, 0, 7); g.stroke(); word(g, L.number, w / 2, h / 2, w * .66, h * .68, c.ink, '900'); },
  band: (g, w, h, L) => { const c = L.colors; g.fillStyle = c.band; g.fillRect(0, h * .16, w, h * .84); g.fillStyle = c.disc; g.fillRect(0, 0, w, h * .1); },
  driver: (g, w, h, L) => patch(L.driver, L.colors.ink, L.colors.paper)(g, w, h),
  name: (g, w, h, L) => word(g, L.name, w / 2, h / 2, w * .98, h * .92, L.colors.paper),
  strip: (g, w, h, L) => { g.fillStyle = L.colors.band; g.fillRect(0, 0, w, h); word(g, L.name, w / 2, h / 2, w * .8, h * .66, L.colors.paper); },
  tow: (g, w, h, L) => { g.fillStyle = L.colors.hot; g.beginPath(); g.moveTo(0, h * .32); g.lineTo(w * .52, h * .32); g.lineTo(w * .52, 0); g.lineTo(w, h * .5); g.lineTo(w * .52, h); g.lineTo(w * .52, h * .68); g.lineTo(0, h * .68); g.fill(); word(g, 'TOW', w * .36, h * .5, w * .5, h * .28, '#fff', '800'); },
  cutoff: (g, w, h, L) => { g.fillStyle = L.colors.cool; g.beginPath(); g.moveTo(w * .5, h * .04); g.lineTo(w * .98, h * .94); g.lineTo(w * .02, h * .94); g.fill(); g.fillStyle = L.colors.hot; g.strokeStyle = '#fff'; g.lineWidth = w * .03; g.beginPath(); for (const [x, y] of [[.58, .3], [.36, .62], [.5, .62], [.4, .88], [.66, .54], [.52, .54]]) g.lineTo(w * x, h * y); g.closePath(); g.stroke(); g.fill(); },
  fuel: patch('FUEL', '#cf3f29', '#fff'), TYRES: patch('TYRES', '#12242d', '#ffd25e'), BRAKES: patch('BRAKES', '#cf3f29', '#fff'), OIL: patch('OIL', '#1f7a4d', '#fff'),
};
// แผ่นห่างกันแค่ 1 มม. กล้องไกลจะแยกไม่ออกว่าแผ่นไหนอยู่บน จึงไม่เขียนความลึก แล้ววาดตามลำดับชั้นแทน
export const LAYER = 4;
// รวมทุกลายเป็นภาพเดียว ทั้งคันจึงใช้วัสดุเดียว   cells[ลาย] = [ซ้าย, ล่าง, ขวา, บน] เป็นสัดส่วนของภาพ
export function sheet(list, L = RACE) { const W = 2048, art = { ...ART, ...L.art }, want = new Map(); for (const s of list) if (!want.has(s.art)) want.set(s.art, s.size); const cells = {}, rows = [...want].map(([a, [w, h]]) => { const k = Math.min(1100, 2040 / w); return [a, Math.round(w * k), Math.round(h * k)]; }).sort((a, b) => b[2] - a[2]); let x = 2, y = 2, tall = 0; for (const r of rows) { if (x + r[1] + 2 > W) { x = 2; y += tall + 4; tall = 0; } r.push(x, y); x += r[1] + 4; tall = Math.max(tall, r[2]); } const H = Math.max(64, y + tall + 2), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  for (const [a, w, h, X, Y] of rows) { g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); (art[a] || patch(a, L.colors.ink, L.colors.paper))(g, w, h, L); g.restore(); cells[a] = [X / W, 1 - (Y + h) / H, (X + w) / W, 1 - Y / H]; }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mat = real(new THREE.MeshPhysicalMaterial({ name: 'stickers', map, roughness: .42, metalness: 0, clearcoat: .6, clearcoatRoughness: .15, transparent: true, alphaTest: .3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }), null, { key: 'stickers' });
  return { mat, cells, dispose() { map.dispose(); mat.dispose(); } }; }
export function stickerGeometry(s, cell) { const g = new THREE.BufferGeometry(), U = new Float32Array(s.U.length); for (let i = 0; i < U.length; i += 2) { U[i] = cell[0] + (cell[2] - cell[0]) * s.U[i]; U[i + 1] = cell[1] + (cell[3] - cell[1]) * s.U[i + 1]; } g.setAttribute('position', new THREE.Float32BufferAttribute(s.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(s.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(Array.from(s.T)); return g; }
// rig จาก buildRig()   แต่ละแผ่นเป็นลูกของบานที่เกาะอยู่ เปิดประตูหรือยกผิวแล้วไปด้วยกัน
export function stick(rig, L = RACE) { const list = livery(rig.R, L), S = sheet(list, L), meshes = list.map(s => { const o = new THREE.Mesh(stickerGeometry(s, S.cells[s.art]), S.mat), p = rig.panels[s.panel === 'windscreen' ? 'body' : s.panel]; o.name = 'Sticker_' + s.id; o.receiveShadow = true; o.renderOrder = LAYER + s.layer; o.userData = { sticker: s.id, kind: s.kind }; if (p.h?.o) o.position.set(-p.h.o[0], -p.h.o[1], -p.h.o[2]); p.g.add(o); return o; }); return { list, meshes, mat: S.mat, dispose() { for (const o of meshes) { o.geometry.dispose(); o.removeFromParent(); } S.dispose(); } }; }
