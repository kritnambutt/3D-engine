// หน้าคลังแอสเซต dist/index.html และหน้าลองขับ dist/test-drive.html เปิดด้วยดับเบิลคลิกได้
import { bundle, page } from './bundle.mjs';
for (const [src, out] of [['gallery', 'index'], ['test-drive', 'test-drive']]) console.log(`dist/${out}.html`, (page(await bundle(`src/${src}.js`), `src/${src}.html`, `dist/${out}.html`) / 1e6).toFixed(2), 'MB');
