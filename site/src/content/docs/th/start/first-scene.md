---
title: ฉากแรก
description: วางต้นไม้ ตึก และรถบนหน้าจอ
---

หน้านี้พาสร้างไฟล์ HTML หนึ่งไฟล์ที่มีต้นมะม่วง ตึกแถว และรถ หมุนดูรอบๆ ได้

ถ้าใช้ Vite, Next.js หรือเฟรมเวิร์กอื่นอยู่แล้ว ให้[ติดตั้งคลัง](/th/start/install/) แล้วเอาโค้ดในข้อ 2 ไปใส่ในหน้าของตัวเอง ข้ามข้ออื่นได้เลย สำหรับ Next.js ให้รันใน `useEffect` ของ client component

## 1. เริ่มโปรเจกต์ใหม่

```sh
mkdir my-scene
cd my-scene
npm init -y
npm install @kritnambutt/3d-engine-kit three
npm install -D esbuild
```

[esbuild](https://esbuild.github.io/) ใช้รวมโปรเจกต์เป็นไฟล์เดียว ถ้าใช้ pnpm ให้เพิ่มด้วย `pnpm add -D --allow-build=esbuild esbuild` ไม่งั้น pnpm จะหยุดพร้อมข้อความ `Ignored build scripts: esbuild`

## 2. ฉาก

บันทึกเป็น `src/main.js`:

```js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { tree } from '@kritnambutt/3d-engine-kit/assets/trees.js';
import { building } from '@kritnambutt/3d-engine-kit/assets/buildings.js';
import { MODELS } from '@kritnambutt/3d-engine-kit/vehicles/models.js';
import { buildRig } from '@kritnambutt/3d-engine-kit/vehicles/rig.js';
import { PHOTOS } from '@kritnambutt/3d-engine-kit/look/photos.js';
import { images } from '@kritnambutt/3d-engine-kit/look/surface.js';

images(PHOTOS); // โหลดภาพผิววัสดุ

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc3cfd6);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8578, 2));
const sun = new THREE.DirectionalLight(0xffeccc, 3);
sun.position.set(8, 12, 10);
scene.add(sun);

const mango = tree('mango');
mango.position.set(-6, 0, -3);
scene.add(mango);
const shops = building('shophouse', [[0, 0], [16, 0], [16, 12], [0, 12]], { floors: 4, seed: 3 });
shops.position.set(-6, 0, -20);
scene.add(shops);

const car = buildRig(MODELS['toyota-hilux'], { c: 0xeef0ef, met: .1 });
car.pose({ steer: .3, doors: { doorFL: 1 } }); // เลี้ยวล้อ และเปิดประตูหน้าซ้าย
scene.add(car.root);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 500);
camera.position.set(7, 3, 9);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
```

## 3. หน้าเว็บ

บันทึกเป็น `src/index.html` โค้ดของเราจะเข้าไปแทนที่ `/*APP*/`

```html
<!doctype html>
<meta charset="utf-8">
<title>My scene</title>
<style>body { margin: 0; overflow: hidden }</style>
<body><script type="module">/*APP*/</script></body>
```

## 4. สร้างไฟล์

บันทึกเป็น `build.mjs`:

```js
import { bundle, page } from '@kritnambutt/3d-engine-kit/bundle';
page(await bundle('src/main.js'), 'src/index.html', 'dist/index.html');
```

```sh
node build.mjs
```

ดับเบิลคลิกเปิด `dist/index.html` แล้วลากเพื่อหมุนดู

## ทิศและหน่วย

ระยะเป็นเมตร มุมเป็นเรเดียน

| | x | y | z |
|---|---|---|---|
| สถานที่ ต้นไม้ ตึก ของประกอบฉาก | ตะวันออก | ขึ้น | ใต้ |
| รถ | ซ้ายของรถ | ขึ้น | หน้ารถ |

จุดวางของแต่ละชิ้นอยู่บนพื้นตรงกลางชิ้น ยกเว้นตึก ซึ่งวางตามพิกัดของผังที่ใส่

ต่อไป: ดู[แอสเซตทั้งหมด](/th/assets/) หรือ[ระบบรถ](/th/vehicles/)
