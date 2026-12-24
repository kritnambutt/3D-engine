---
title: Vehicles
description: Build a car, move its parts, drive it and save it.
---

A car is built from the inside out: the frame, engine and seats first, then the body panels on top. When something moves, the frame leads and the body follows.

## Build a car

```js
import { MODELS } from '3d-engine/vehicles/models.js';
import { buildRig } from '3d-engine/vehicles/rig.js';

const car = buildRig(MODELS['toyota-hilux'], { c: 0xeef0ef, met: .1 });
scene.add(car.root);
```

`c` is the paint colour and `met` is how metallic it looks, from 0 to 1. `Object.keys(MODELS)` lists all 202 models.

## Move the parts

```js
car.pose({ steer: .3, doors: { doorFL: 1, gate: .5 } });
```

Values you leave out stay as they were.

| Value | Meaning |
|---|---|
| `steer` | Steering angle in radians. Plus is right |
| `doors` | From 0 (closed) to 1 (open). Names: `doorFL` `doorFR` `doorRL` `doorRR` `hood` `gate` |
| `up` | Height change of each wheel in metres, as `[FL, FR, RL, RR]` |
| `spin` | Rotation of each wheel in radians, in the same order |
| `roll`, `pitch` | Lean of the body in radians |
| `heave` | Body height change in metres |

F and R are front and rear, then L and R are the car's own left and right. A door name only works if the model has that door.

## Show and hide layers

```js
car.show({ skin: false }); // take the body off
```

The layers are `skin`, `cage`, `frame`, `drive`, `wheel` and `cabin`.

## Drive it

`createDrive` is a simple driving simulation with springs and dampers. It moves the wheels and body, and you place the car.

```js
import { buildRig, createDrive } from '3d-engine/vehicles/rig.js';

const drive = createDrive(car);

// every frame; dt is the time since the last one, in seconds
const s = drive.step(dt, { throttle: 1, brake: 0, steer: 0 });
car.root.position.set(s.x, 0, s.z);
car.root.rotation.y = s.yaw;
```

For uneven ground, pass a function `(x, z) => height` as the third value.

## Many cars at once

`buildRig` makes a fully detailed car. For a car park, use `Fleet` in `vehicles/fleet.js`. It shows detailed cars near the camera and light ones far away.

## Save as GLB

Use the save button in the [3D library](/library/), or run:

```sh
node tools/export-cars.mjs toyota-hilux   # or several ids, or: all
```

A file is about 6 MB, or about 10 MB for the Alphard. It contains:

- separate parts with their pivots in the right place, such as doors on their hinges
- materials by name, such as `paint`, `glass` and `rubber`
- 4 animations: `OpenDoors`, `Steer`, `Suspension` and `Drive`
- estimated physics values in `extras.physics`: mass, springs, dampers, engine and gears

## Rules every car follows

- With a door open, nothing blocks the way in.
- The cabin is closed. You never see the wheels, frame or road from inside, through the glass or past an open door.
- The windscreen is clear and the seats are visible through it.
- No brand logos.

`pnpm run check` tests the door openings and cabins of every model.

## Add a model

1. Add one line to `vehicles/models.js`. Mark each size's source: `'s'` for published figures, `'e'` for an estimate.
2. Run `pnpm run build` and look at the car in the library. Take the body off and check that nothing sticks out.
3. Run `pnpm run check`.

To match a real car more closely, give it a [car detail file](/car-detail/).
