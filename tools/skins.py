# แปลงชุดภาพผิวจาก Meshy (zip: color / normalgl / roughness) → textures/<ชื่อ>.webp และ <ชื่อ>.n.webp แล้วเขียน src/look/photos.js
#   python tools/skins.py <โฟลเดอร์ zip>   ต้องมี pillow numpy
import sys, zipfile, io, glob, os, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], 'textures'; os.makedirs(OUT, exist_ok=True)
BIG = {'aggregate', 'asphalt', 'concrete', 'lawn', 'turf', 'wood'}; SKIP = {'lawn2'}  # ผิวที่คนเดินเห็นใกล้ใช้ภาพใหญ่กว่า
KEEP = {'lawn': .55, 'wood': .5, 'blocks': .8, 'rooftile': .7}  # เก็บสีเดิมของภาพไว้เท่าไร ที่เหลือให้สีของวัสดุเป็นตัวกำหนด
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
names = []
for z in sorted(glob.glob(SRC + '/*.zip')):
    n = os.path.basename(z)[:-4]
    if n in SKIP: continue
    Z = zipfile.ZipFile(z); pick = lambda k: Image.open(io.BytesIO(Z.read(next(f for f in Z.namelist() if f.endswith(k + '.jpg')))))
    s = 1024 if n in BIG else 512; c = lin(np.asarray(pick('color').convert('RGB').resize((s, s), Image.LANCZOS), np.float32) / 255); nm = np.asarray(pick('normalgl').convert('RGB').resize((s, s), Image.LANCZOS), np.float32) / 255; r = np.asarray(pick('roughness').convert('L').resize((s, s), Image.LANCZOS), np.float32) / 255
    # ปรับให้ค่าเฉลี่ย = 0.5 เพื่อให้คูณกับสีวัสดุแล้วสีรวมไม่เพี้ยน
    m = c.mean((0, 1)); g = c.mean(2, keepdims=True); k = KEEP.get(n, .35); q = (c / m) * k + (g / g.mean()) * (1 - k); q = np.clip(q * .5, 0, 1)
    Image.fromarray((q * 255 + .5).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=60 if n in ('lawn', 'asphalt', 'turf', 'aggregate') else 74, method=6)
    nr = np.dstack([nm[..., 0], nm[..., 1], np.clip(.5 + (r - r.mean()) * 1.2, 0, 1)]); Image.fromarray((nr * 255 + .5).astype(np.uint8)).resize((s // 2 if s > 512 else s,) * 2, Image.LANCZOS).save(f'{OUT}/{n}.n.webp', quality=70, method=6); names.append(n); print(n, s, 'std', q.std().round(3), os.path.getsize(f'{OUT}/{n}.webp') // 1024, os.path.getsize(f'{OUT}/{n}.n.webp') // 1024, 'KB')
with open('src/look/photos.js', 'w') as f:
    f.write('// สร้างโดย tools/skins.py: ภาพผิวจาก Meshy (CC0) [สี, นูน+ความด้าน]\n' + ''.join(f"import {n}C from '../../textures/{n}.webp'; import {n}N from '../../textures/{n}.n.webp';\n" for n in names) + 'export const PHOTOS = { ' + ', '.join(f'{n}: [{n}C, {n}N]' for n in names) + ' };\n')
