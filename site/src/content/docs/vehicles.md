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

Try it first on the [test drive](/drive/) page. `createDrive` simulates the engine or motor, gearbox, springs, brakes and tyres of that model. It moves the wheels and body, and you place the car.

```js
import { buildRig, createDrive } from '3d-engine/vehicles/rig.js';

const drive = createDrive(car);

// every frame; dt is the time since the last one, in seconds
const s = drive.step(dt, { throttle: 1, brake: 0, steer: 0 });
car.root.position.set(s.x, 0, s.z);
car.root.rotation.y = s.yaw;
```

For uneven ground, pass a function `ground = (x, z) => height` as the third value. You can place the car on a slope: it settles on the ground before the first step. The body carries the height and tilt, so leave `car.root` at y = 0. The function can carry two more:

- `ground.grip(x, z)`: how well the surface grips, from 0 to 1. Grass is about 0.55.
- `ground.wall(x, z, margin)`: a rail. Return `null`, or `[x, z, depth]`: the direction back to the road and how far the point is past the rail.

`src/track/course.js` has a working example of all three.

| Input | Meaning |
|---|---|
| `throttle` | From -1 to 1. Below 0 the car brakes, then reverses |
| `brake`, `handbrake` | From 0 to 1 |
| `steer` | From -1 (left) to 1 (right) |

`step` returns `x`, `z`, `yaw`, `v`, `speed`, `gear`, `rpm`, `slide` (the slide angle in radians) and `wheels`, in the order FL, FR, RL, RR. A wheel's `use` is 1 when the tyre has no grip left to give. `bump` is the speed of the last hit against a rail, in metres per second.

- **Start again:** `drive.reset({ x, z, yaw, v })`.
- **Driver's view:** `rig.C.eye` is where the driver's eyes are in that model, as `[x, y, z]` inside the body. Multiply it by `rig.body.matrixWorld` to place the camera. Use a `near` of about 0.04 and hide the body frame tubes with `rig.show({ cage: false })`.
- **Brake lamps:** set `BRAKE.value` from `3d-engine/vehicles/look.js` between 0 and 1. One value covers the whole scene.
- **Driver aids:** `drive.aids.abs`, `drive.aids.tc` (traction control), `drive.aids.esc` (stability control) and `drive.aids.steer` (steering help) are on. Set one to `false` at any time. When the tail starts to step out, stability control cuts the throttle, brakes one front wheel and unwinds the steering. `s.esc` shows how hard it is working, from 0 to 1.
- **Steering:** send full `steer` straight away. The wheel takes about 0.7 seconds to reach it and 0.35 seconds to come back. The faster the car goes, the less the front wheels turn. Keep holding and the driver winds on more. `s.turn` is how far the input has got, from -1 to 1, and `s.steer` is the angle of the front wheels.
- **Steering beats the throttle:** steer hard with the throttle down and the tyres turn the car first. The engine gets the grip that is left. This needs both `tc` and `steer` on.
- **Steering wheel:** it turns as far as the real car's does. `platform(m).vehicle.steeringTurns` is the number of turns from full left to full right, such as 2.2 for the Model 3 and 3.84 for the D-Max. `steering(platform(m))` from `physics.js` returns `ratio`, how many times further the steering wheel turns than the front wheels. Accelerating from 20 km/h, it reaches almost full lock. From 40 km/h it makes about one turn, and from 60 km/h about three quarters of a turn.
- **Braking:** the brake always beats the throttle, and the pedal never locks the rear wheels, even with ABS off. A stopped car stays where it is, even on a hill, until you use the throttle. Keep `throttle` below 0 for another 0.4 seconds to reverse, at up to about 23 km/h, or 10 at full lock.
- **Drift:** only the handbrake starts one. Above 25 km/h, hold the steering past half (about 0.4 seconds), pull the handbrake, then stay on the throttle. The front wheels countersteer for you. The steering key sets the slide angle, and letting go of it straightens the car so it can drive on. With the throttle down, the car releases the handbrake itself once the tail is out by 20 degrees, so a long pull doesn't spin it. You can also lift off while pulling and press the throttle again. Below 50 km/h without the throttle, holding the handbrake for more than 0.8 seconds spins the car around. For about 2.5 seconds after a drift, the throttle comes before the steering again. Touching a barrier slows the car but doesn't turn it around. Most rear-wheel drive cars hold a slide. The others straighten up after about a second. `s.drifting` is true during a drift.
- **No drift by accident:** steering and braking together keep the tail in line, even with ABS or stability control off. Pulled in a straight line, the handbrake only slows the car. With every aid off, a touch of the brake in a bend at about 200 km/h can still spin the car.
- **Same input, same result:** time moves in steps of 4 milliseconds, whatever the screen's frame rate.
- **Limits:** cars can't roll over, rails from `ground.wall` are the only thing they can hit, brakes don't fade and tyres don't wear.

To use the physics without Three.js, call `createSim(platform(MODELS[id]))` from `vehicles/physics.js` and `vehicles/chassis.js`.

### The test course

The test drive runs on a 2.3 km loop with 29 bends. Its three files are in `src/track/`:

| File | What it does |
|---|---|
| `course.js` | The road, as plain maths without Three.js. `COURSE` has one row per section: turn in degrees, radius or length, height, width, shoulders and area. `createCourse()` returns `ground` for the physics, `near(x, z)` to find where you are on the road and `point(s, side)` for the position at distance `s` |
| `driver.js` | A computer driver with the same skill in every car. `lap(course, sim, pf)` gives the lap time, top speed, and the speed in the hairpin and the fast bend. With `{ keys: true }` it can only press or release, like a keyboard. `createWatch(course)` is the lap timer |
| `scenery.js` | `createScenery(course)` makes the hills, sea, road surface, rails, signs, trees and buildings. Call `update(x, z, yaw)` when the viewer moves |

Change a row in `COURSE` and the road, rails, bend signs, trees and small map follow. The two sections with length 0 are worked out so that the ends meet. The lake, the port and the tall buildings stay where `scenery.js` puts them. Then run `pnpm run check:course`.

### Each car's numbers

Engine, gearbox, tyre and weight figures are in `vehicles/specs.js`. Eighteen models have published figures with their sources: GR Yaris, Hilux, City, Jimny, Mazda2, Alphard, 911, C-Class, RS6, G-Class, AMG GT, 917, Model 3, i5, IONIQ 5 N Line, Taycan, Cooper SE and Lumin. The rest are worked out from the car's type and size.

`platform(m).from` tells you which is which: `'s'` for published, `'e'` for an estimate. Steering wheel turns are in the `LOCK` table with a source for 77 models. Twenty-one of those come from a close variant, a rounded figure or sources that disagree, so they count as estimates. The other models use a typical value for their type. Springs, dampers and tyre grip are estimates for every car.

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
- physics values in `extras.physics`: mass, springs, dampers, engine and gears. `from` marks each one as published (`s`) or an estimate (`e`)

## Rules every car follows

- With a door open, nothing blocks the way in.
- The cabin is closed. You never see the wheels, frame or road from inside, through the glass or past an open door.
- The windscreen is clear and the seats are visible through it.
- No brand logos.

`pnpm run check` tests the door openings, the cabin and the driving of every model.

## Add a model

1. Add one line to `vehicles/models.js`. Mark each size's source: `'s'` for published figures, `'e'` for an estimate.
2. Run `pnpm run build` and look at the car in the library. Take the body off and check that nothing sticks out, then drive it.
3. Run `pnpm run check`.

To match a real car more closely, give it a [car detail file](/car-detail/).
