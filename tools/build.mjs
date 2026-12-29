// หน้าคลังแอสเซต dist/index.html หน้าลองขับ dist/test-drive.html และหน้าแยกชิ้นส่วนรถ dist/car-parts.html เปิดด้วยดับเบิลคลิกได้
import { bundle, page } from './bundle.mjs';
for (const [src, out] of [['gallery', 'index'], ['test-drive', 'test-drive'], ['car-parts', 'car-parts']]) console.log(`dist/${out}.html`, (page(await bundle(`src/${src}.js`), `src/${src}.html`, `dist/${out}.html`) / 1e6).toFixed(2), 'MB');
