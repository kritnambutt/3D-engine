---
title: Buildings
description: Eight styles that fit any outline and any number of floors.
---

[Turn these around in the 3D library](/library/?part=shophouse)

![The eight styles, with the floors and height of each example](../../../../docs/images/parts-buildings.webp)

Give a building its outline in metres. Any shape works.

```js
import { building, town } from '@kritnambutt/3d-engine-kit/assets/buildings.js';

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
