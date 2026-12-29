---
title: Rocks, leaves and grass
description: Twenty-two rocks, leaves, grasses and ground plants.
---

[Turn these around in the 3D library](/library/?part=rock-moss)

![A meadow with rocks and fallen leaves](../../../../docs/images/assets-nature.webp)

Twenty-two pieces (`NATURE`): 7 rocks, 8 leaves and twigs, 7 grasses and ground plants.

```js
import { nature, strew, meadow } from '@kritnambutt/3d-engine-kit/assets/nature.js';

scene.add(nature('rock-moss'));
scene.add(strew([{ id: 'fern', x: 2, z: 1, a: .6, s: .8 }, { id: 'leaves-pile', x: 0, z: 1 }]));
scene.add(meadow({
  x: [-9, 9], z: [-14, 2], n: 900,
  mix: { 'grass-tall': 5, 'grass-dry': 2 },
  y: groundHeight,   // (x, z) => height of the ground
  skip: onPath,      // (x, z) => true where nothing should grow
}));
```

- Without `color`, `meadow` picks colours at random. Use `color: 0` for a lawn, or the tiles show as a patchwork.
- Grass sways in the same wind as flags and trees.
- 1,500 tall clumps plus 1,500 lawn tiles is several million triangles. That suits close shots. For wide views, lower `n` or cover only what the camera sees.
