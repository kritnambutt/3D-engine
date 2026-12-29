---
title: Railway and 1930s camp
description: Track, a boxcar, a steam switcher and a camp with moving flames.
sidebar:
  label: Railway and camp
---

[Turn these around in the 3D library](/library/?part=loco-switcher)

![Train and camp by day, by night and in the case-file style](../../../../docs/images/assets-rail.webp)

Track, a wooden boxcar and a steam switcher from the 1920s to 1940s (`RAIL`), and seven camp pieces (`CAMP`): fire barrel, campfire, torch, oil lantern, shack, rolled bedroll and open bedroll.

```js
import { rail, track } from '@kritnambutt/3d-engine-kit/assets/rail.js';
import { camp } from '@kritnambutt/3d-engine-kit/assets/camp.js';
import { flicker } from '@kritnambutt/3d-engine-kit/look/fire.js';

const way = track([[0, -40], [0, 10], [4, 30], [14, 50]]);   // points are [x, z] or [x, y, z]
const loco = rail('loco-switcher', { on: 1, steam: 1 });
const box = rail('boxcar', { door: [.9, 0] });
const barrel = camp('fire-barrel');
scene.add(way, loco, box, barrel);

// every frame: t in seconds, s in metres along the track
way.userData.put(loco, s);
way.userData.put(box, s - loco.userData.couple - box.userData.couple);
loco.userData.step(t);
barrel.userData.step(t);
light.intensity = 20 * flicker(t);   // a PointLight at barrel.userData.lightAt
```

- `put(vehicle, distance)` places a vehicle on the track, turns its trucks through curves, and rolls the wheels and rods to match the distance. To place one yourself, raise it by `TOP` (.485 m) and call `userData.roll(distance)`.
- You can walk into the boxcar. Its floor is at `userData.floorY`, 1.14 m above the rail. Slide a door with `userData.door(0 to 1, 1 or -1)`.
- On the locomotive, `power(0 to 1)` sets the headlight and firebox, `steam(0 to 1)` the steam, and `wind(x, z)` the way it drifts.
- The locomotive uses the 1918 USRA 0-6-0 figures from [Wikipedia](https://en.wikipedia.org/wiki/USRA_0-6-0) for length, width, height, driving wheels, wheelbase and cylinders. Everything else, and the whole boxcar, is an estimate. There are no railway names or logos.
- `track` takes `ballast` from 0 to 1 (0 lays the sleepers on bare ground) and `color` 0 to 2 (grey stone, cinders, brown stone). 100 m of track is about 850,000 triangles, so lower `ballast` for distant scenes.
- Call `step(t)` every frame on anything that burns. The same time always gives the same picture, so you can render a film frame by frame. Flames stay orange in the case-file, muted-ink and anime styles, and turn grey-white in manga.
- You can walk into `shack` through a .8 m doorway; put its light at `lightAt`. Hold `torch` at y = .2.
- Flames, smoke and steam are not saved in GLB files.
- After a change, run `pnpm run check:rail`. It takes about five seconds.
