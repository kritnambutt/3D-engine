---
title: Surfaces
description: Twenty-three materials sized in metres, with no UV work.
---

[Turn these around in the 3D library](/library/?part=rooftile)

![All 23 surfaces on spheres, with the width of one repeat](../../../../docs/images/parts-surfaces.webp)

A skin is a Three.js material whose pattern is sized in metres, so you can put it on any mesh without UVs.

```js
import { skin } from '@kritnambutt/3d-engine-kit/assets/skins.js';
import { PHOTOS } from '@kritnambutt/3d-engine-kit/look/photos.js';
import { images } from '@kritnambutt/3d-engine-kit/look/surface.js';

images(PHOTOS); // once, before making skins

const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), skin('plaza', { color: 0x888888 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
```

The name under each sphere is the id you pass to `skin`.
