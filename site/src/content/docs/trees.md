---
title: Trees
description: Twenty trees and shrubs common in Thailand, one at a time or as a whole wood.
---

[Turn these around in the 3D library](/library/?part=flame-tree)

![All 20 trees at true scale, next to a person about 1.7 m tall](../../../../docs/images/parts-trees.webp)

```js
import { tree, forest } from '@kritnambutt/3d-engine-kit/assets/trees.js';

scene.add(tree('mango'));

// many at once: position, size (s) and turn (a)
scene.add(forest([
  { id: 'coconut', x: 0, y: 0, z: 0, s: 1, a: 0 },
  { id: 'banana', x: 6, y: 0, z: 2, s: .9, a: 1.2 },
]));
```

The name under each tree is the id you call it by. Heights are measured from the model at `s: 1`.

Use `forest` for more than a few trees. It draws them together, which is much faster.

For a viewer who moves fast, such as a driver, use `grove` with the same list. Trees near the viewer are drawn in full, trees far away use a lighter shape, and trees out of view are skipped. Call it again when the viewer has moved or turned:

```js
import { grove } from '@kritnambutt/3d-engine-kit/assets/trees.js';

const woods = grove(list);
scene.add(woods);
woods.update(x, z, yaw); // yaw is the direction of view; null means all around
```

`woods.list` holds the same list you gave, for tools that need to know where every tree stands, such as an exporter to another engine.

For a forest you can't see through, plant `oak`, `beech`, `hornbeam`, `spruce`, `spruce-young` and `thicket` about 4 metres apart. Their crowns are solid inside and reach almost to the ground, and beyond 300 metres `grove` draws them with a third, even lighter shape. Give trees behind the first two rows `back: true`, and they always use the lighter shape. The lightest shape casts no shadow, and the sharp shadows around the car only use trees closer than 100 metres.
