---
title: Street and indoor props
description: Street furniture, lights, signs, indoor items and structural parts.
---

[Turn these around in the 3D library](/library/?part=food-stall)

![All 59 props with their ids and heights](../../../../docs/images/parts-props.webp)

```js
import { prop, scatter } from '@kritnambutt/3d-engine-kit/assets/props.js';

scene.add(prop('bench'));

// many at once: a turns the prop, s scales it, c sets its colour,
// and up, the direction the ground faces, tilts it to match a slope
scene.add(scatter([
  { id: 'cone', x: 0, z: 0 },
  { id: 'cone', x: 1.5, z: 0 },
  { id: 'plastic-chair', x: 4, z: 1, a: .6, c: 0xa31418 },
]));
```

The name under each prop is the id you call it by.

The cars in this set are light versions for backgrounds. For cars with doors that open and that you can drive, see [Vehicles](/vehicles/).
