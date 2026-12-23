// หน้าคลังแอสเซต: dist/index.html เปิดด้วยดับเบิลคลิกได้
import { bundle, page } from './bundle.mjs';
console.log('dist/index.html', (page(await bundle('src/gallery.js'), 'src/gallery.html', 'dist/index.html') / 1e6).toFixed(2), 'MB');
