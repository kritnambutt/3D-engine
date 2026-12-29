---
title: Your first scene
description: Put a tree, a building and a car on screen.
---

This page makes one HTML file with a mango tree, a shophouse and a car you can look around.

If you already use Vite, Next.js or another framework, [install the library](/start/install/), put the code from step 2 in your own page and skip the rest. In Next.js, run it inside `useEffect` in a client component.

## 1. A new project

```sh
mkdir my-scene
cd my-scene
npm init -y
npm install @kritnambutt/3d-engine-kit three
npm install -D esbuild
```

[esbuild](https://esbuild.github.io/) packs your project into one file. With pnpm, add it with `pnpm add -D --allow-build=esbuild esbuild`, or pnpm stops with `Ignored build scripts: esbuild`.

## 2. The scene

Save this as `src/main.js`:

```js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { tree } from '@kritnambutt/3d-engine-kit/assets/trees.js';
import { building } from '@kritnambutt/3d-engine-kit/assets/buildings.js';
import { MODELS } from '@kritnambutt/3d-engine-kit/vehicles/models.js';
import { buildRig } from '@kritnambutt/3d-engine-kit/vehicles/rig.js';
import { PHOTOS } from '@kritnambutt/3d-engine-kit/look/photos.js';
import { images } from '@kritnambutt/3d-engine-kit/look/surface.js';

images(PHOTOS); // load the surface textures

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
car.pose({ steer: .3, doors: { doorFL: 1 } }); // turn the wheels, open the front left door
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

## 3. The page

Save this as `src/index.html`. Your code replaces `/*APP*/`.

```html
<!doctype html>
<meta charset="utf-8">
<title>My scene</title>
<style>body { margin: 0; overflow: hidden }</style>
<body><script type="module">/*APP*/</script></body>
```

## 4. Build it

Save this as `build.mjs`:

```js
import { bundle, page } from '@kritnambutt/3d-engine-kit/bundle';
page(await bundle('src/main.js'), 'src/index.html', 'dist/index.html');
```

```sh
node build.mjs
```

Open `dist/index.html` with a double-click. Drag to look around.

## Directions and units

Everything is in metres, and angles are in radians.

| | x | y | z |
|---|---|---|---|
| Places, trees, buildings, props | east | up | south |
| Vehicles | the car's left | up | forward |

A part sits on the ground at its middle. A building's outline is the exception: it starts at the points you give it.

Next: see every [asset](/assets/) or learn how to [move a car](/vehicles/#move-the-parts).
