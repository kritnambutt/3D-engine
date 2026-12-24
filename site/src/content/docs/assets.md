---
title: Trees, buildings, props and surfaces
description: How to place each kind of asset in a scene.
---

Import by path. `3d-engine/assets/trees.js` is the file `src/assets/trees.js` in the repo. The names of all parts are in the lists `TREES`, `STYLES`, `PROPS` and `SKINS`, or in the [3D library](/library/).

## Trees

```js
import { tree, forest } from '3d-engine/assets/trees.js';

scene.add(tree('mango'));

// many at once: position, size (s) and turn (a)
scene.add(forest([
  { id: 'coconut', x: 0, y: 0, z: 0, s: 1, a: 0 },
  { id: 'banana', x: 6, y: 0, z: 2, s: .9, a: 1.2 },
]));
```

Use `forest` for more than a few trees. It draws them together, which is much faster.

For a viewer who moves fast, such as a driver, use `grove` with the same list. Trees near the viewer are drawn in full, trees far away use a lighter shape, and trees out of view are skipped. Call it again when the viewer has moved or turned:

```js
import { grove } from '3d-engine/assets/trees.js';

const woods = grove(list);
scene.add(woods);
woods.update(x, z, yaw); // yaw is the direction of view; null means all around
```

## Buildings

Give a building its outline in metres. Any shape works.

```js
import { building, town } from '3d-engine/assets/buildings.js';

scene.add(building('shophouse', [[0, 0], [16, 0], [16, 12], [0, 12]], { floors: 4, seed: 3 }));

scene.add(town([
  { style: 'office', p: [[0, 0], [30, 0], [30, 20], [0, 20]], floors: 12, seed: 1 },
  { style: 'house', p: [[40, 0], [50, 0], [50, 9], [40, 9]], floors: 2, seed: 2 },
]));
```

`seed` changes the small differences, such as the awnings. The same seed always gives the same building.

| Style | What it is |
|---|---|
| `shophouse` | Row of shophouses, 3 to 5 floors |
| `apartment` | Apartments with balconies |
| `condo` | High-rise condominium |
| `university` | Teaching building with horizontal sun fins |
| `office` | Office with glass walls |
| `hall` | Sports hall with a corrugated roof |
| `retail` | Large box store |
| `house` | Two-storey house with a tiled roof |

## Props

```js
import { prop, scatter } from '3d-engine/assets/props.js';

scene.add(prop('bench'));

// many at once: a turns the prop, s scales it, c sets its colour,
// and up, the direction the ground faces, tilts it to match a slope
scene.add(scatter([
  { id: 'cone', x: 0, z: 0 },
  { id: 'cone', x: 1.5, z: 0 },
  { id: 'plastic-chair', x: 4, z: 1, a: .6, c: 0xa31418 },
]));
```

## Surfaces

A skin is a Three.js material whose pattern is sized in metres, so you can put it on any mesh without UVs.

```js
import { skin } from '3d-engine/assets/skins.js';
import { PHOTOS } from '3d-engine/look/photos.js';
import { images } from '3d-engine/look/surface.js';

images(PHOTOS); // once, before making skins

const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), skin('plaza', { color: 0x888888 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
```

## More files

| File | What it holds |
|---|---|
| `assets/booth.js`, `assets/ledwall.js` | Trade-show booths, stages, light rigs and screens |
| `assets/wind.js` | Movement for flags, banners and leaves |
| `assets/export.js` | `toGLB(group)` saves a part as GLB |
| `look/` | Sun, shadows, sky, show lighting, floor reflections |
| `struct.js`, `kit.js` | Buildings with floors and stairs you can walk on |
| `track/` | The [test course](/vehicles/#the-test-course): road, scenery and computer driver |

## Add a part

- **Tree or building style:** add one line to `TREES` or `STYLES`.
- **Prop:** add it to `PROPS`, shaped with the `Clay` tools `box`, `tube` and `quad`.
- **Surface:** the picture must have a licence that allows sharing it. Turn it into WebP with `tools/skins.py`, then add it to `SKINS`.

Run `pnpm run build` afterwards. The part appears in the library by itself.
