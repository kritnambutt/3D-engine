---
title: Vehicles
description: Build a car, move its parts, drive it and save it.
---

A car is built from the inside out: the frame, engine and seats first, then the body panels on top. When something moves, the frame leads and the body follows. [Car parts](/car-parts/) takes a car apart with a slider and lists every piece.

![Sixteen of the 203 cars, with their ids and lengths](../../../../docs/images/parts-cars.webp)

Sixteen of the 203 cars, each with the id you call it by.

## Motorcycles

Open `dist/index.html#motorcycles` to inspect 15 bikes. In the viewer, use the parts menu to isolate one mesh, toggle the structure, skin and dressing layers, or separate and reassemble the parts. Saving a GLB includes every part in the selected paint scheme and a four-second `Explode` clip.

Import `BIKES` and `bikeParts` from `@kritnambutt/3d-engine-kit/vehicles/bikes.js`. Each record has engine output in kW and Nm, gearing, mass basis, fuel capacity, seat height, wheelbase, tyres and links to specifications and a visual reference. Reference photos can show different colours or trims. The KX450 has a separate rear-wheel dyno result in `rearWheelTest`. Unpublished engine outputs are null.

`bikeParts('zx10r', 0)` returns named bags in vehicle coordinates with axle pivots. Use level 1 for distance. Coordinates are metres, with +Y up, +Z forward and +X left. Tyre radii follow nominal sizing, with a 130 mm width approximation for MT90. Body surfaces and hardware in `style` are estimates. The bikes are display models.

The M 1000 RR, Fireblade, Panigale V4, YZF-R1 and Ninja H2R have their own sections and graphics in `motorcycles/race.bike.json`. The viewer links to additional photo angles via `views`. The `race-body.js` and ZX-10R builders use the same grid in `panel.js`, at 384 units per metre with half-widths in millimetres.

The ZX-10R uses a dedicated body in `motorcycles/zx-body.js`. Inspect `HeatShield` and `Silencer` separately. The two side graphics, tank, tail and lower graphics sit in the dressing layer. Custom lettering appears at close range. Both rims are 17 inches. Nominal tyre diameters are 599.8 mm at the front and 640.8 mm at the rear.

Run `pnpm run check:bikes` for geometry and assembly checks. Run `pnpm run export:bikes` to write all GLBs and `specs.json` under `export/motorcycles/`. Each root node includes the specification in `extras.vehicle`.

## Build a car

```js
import { MODELS } from '@kritnambutt/3d-engine-kit/vehicles/models.js';
import { buildRig } from '@kritnambutt/3d-engine-kit/vehicles/rig.js';

const car = buildRig(MODELS['toyota-hilux'], { c: 0xeef0ef, met: .1 });
scene.add(car.root);
```

`c` is the paint colour and `met` is how metallic it looks, from 0 to 1. `Object.keys(MODELS)` lists all 203 models.

## Move the parts

```js
car.pose({ steer: .3, doors: { doorFL: 1, gate: .5 } });
```

Values you leave out stay as they were.

| Value | Meaning |
|---|---|
| `steer` | Angle of the front wheels in radians. Plus is right |
| `wheel` | Angle of the steering wheel in radians. Leave it out and it follows `steer` |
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

To separate single parts, such as a seat, a headlight or the licence plate, use `createExplode`. [Car parts](/car-parts/#use-it-in-code) shows how, and how to put [stickers](/car-parts/#stickers) on any car.

## Drive it

Try it first on the [test drive](/drive/) page. `createDrive` simulates the engine or motor, gearbox, springs, brakes and tyres of that model. It moves the wheels and body, and you place the car.

```js
import { buildRig, createDrive } from '@kritnambutt/3d-engine-kit/vehicles/rig.js';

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
| `throttle` | From -1 to 1. Above 0 asks for D and drives off. Below 0 asks for R and reverses. It never brakes |
| `brake`, `handbrake` | From 0 to 1 |
| `steer` | From -1 (left) to 1 (right) |

`step` returns `x`, `z`, `yaw`, `v`, `speed`, `rpm`, `slide` (the slide angle in radians) and `wheels`, in the order FL, FR, RL, RR. `range` is where the gear lever is: `P`, `R` or `D`. `gear` is 0 in P, -1 in R, and 1 or more in D. A wheel's `use` is 1 when the tyre has no grip left to give. `bump` is the speed of the last hit against a rail, in metres per second. `step` returns the same object every time, so copy any value you want to keep.

- **Start again:** `drive.reset({ x, z, yaw, v })`. The car starts in P unless you give it a speed.
- **Driver's view:** `rig.C.eye` is where the driver's eyes are in that model, as `[x, y, z]` inside the body. Multiply it by `rig.body.matrixWorld` to place the camera. Use a `near` of about 0.04 and hide the body frame tubes with `rig.show({ cage: false })`.
- **Brake lamps:** set `BRAKE.value` from `@kritnambutt/3d-engine-kit/vehicles/look.js` between 0 and 1. One value covers the whole scene. `s.stopping` tells you when they should be lit: when the driver brakes, or when an electric motor slows the car hard.
- **Live gauge:** `createGauge()` from `vehicles/gauge.js` draws the speed, gear, revs and pedals on the car's own screen. Call `fit(rig)` when you change cars and `draw(s, gas, brake)` every frame.
- **Smoke and dust:** `createSmoke({ sun })` from `vehicles/smoke.js` makes them for all four wheels. Add its `mesh` to the scene, call `fit(rig.settings)` when you change cars and `step(s, dt, ground)` every frame. A wheel smokes when it slides or brakes hard, and throws up dust on grass. `burn(wheel, speed)` tells you how much, from 0 to 1.
- **Cameras:** `createCam(camera, options)` from `vehicles/camera.js` films the moving car from 12 positions, listed in `VIEWS`. Call `fit(rig)` when you change cars, `pick('under')` to choose a view, and `step(s, dt)` every frame. `hold`, `turn`, `zoom` and `home` are for the mouse or a finger. The options tell it where the ground and the rails are. `rush` widens the lens with speed, in degrees at 250 km/h, and is off unless you set it. `views` changes a view for your project only, such as `{ chase: { d: q => q.L + 1.6 } }` for a closer chase camera, or adds a new one, such as `{ near: { ...VIEWS.chase, rush: 8 } }`. A view of the kind `mount` is fixed to the car, with `at: (q, C) => [x, y, z]`. Add `cabin: true` if the camera sits inside the car, so that `inside` is true. A view of the kind `seat` starts at the driver's eye: `at` is an offset from it, or a function `(q, C) => [x, y, z]` that returns a point on the car, `down` tilts the view in radians, and `fov` and `tall` are the lens for wide and upright screens. `brow(rig)` returns `[y, z]` of the roof edge above the windscreen, which helps you place the view so the windscreen is tall enough. Call `track({ posts, length })` when you change tracks.
- **Driver aids:** `drive.aids.abs`, `drive.aids.tc` (traction control), `drive.aids.esc` (stability control) and `drive.aids.steer` (steering help) are on. Set one to `false` at any time. When the tail starts to step out, stability control cuts the throttle, brakes one front wheel and unwinds the steering. `s.esc` shows how hard it is working, from 0 to 1.
- **Gears:** the lever works like the one in a real car. It only moves between D and R when the car has stopped. Ask while the car is still rolling and nothing changes: the car doesn't brake, and `s.refused` holds the gear you asked for. Getting into gear takes 0.25 to 0.4 seconds, less in an EV. After 0.6 seconds at rest without the throttle, the car goes into P. P locks the wheels (`PARK`), so a parked car that gets hit slides a little and stops, and you can always leave P, even while the car is still sliding. The [Kia](https://ownersmanual.kia.com/full_webhelp/ON/2024/en_US/topics/t00323.html) and [Mazda](https://www.mazdausa.com/static/manuals/2019/mx5/contents/05290100.html) manuals tell drivers to stop completely first. A [Tesla](https://www.tesla.com/ownersmanual/modely/en_ca/GUID-E9B387D7-AFEF-4AAF-8685-4FE71E09287D.html) refuses to shift above 8 km/h and shows an alert.
- **Off the throttle:** `platform(m).power.coast` says what the car does. With `creep` (automatics and most EVs) it rolls on at about 5 km/h until you brake. With `hold` (Tesla) the motor slows it to a stop. With `roll` (manual gearbox) it rolls freely until it runs out of speed.
- **Steering:** send full `steer` straight away. `drive.aids.quick`, from 0 to 1, sets how fast the car answers, and you can change it at any time. At 60 km/h and the normal setting of 0.6, the car reaches half of the turn you asked for in 0.22 seconds. At 0 it is as slow as a person turning a real wheel, 0.53 seconds. At 1 it takes 0.13 seconds. The car straightens just as quickly when you let go. `s.turn` is how far the input has got, from -1 to 1, and `s.steer` is the angle of the front wheels.
- **Steering wheel:** hold the steering and the wheel keeps turning, about 1.2 turns per second, all the way to full lock. It does this at any speed. `s.wheel` is its angle in radians. It turns as far as the real car's does: `platform(m).vehicle.steeringTurns` is the number of turns from full left to full right, such as 2.2 for the Model 3 and 3.84 for the D-Max. `steering(platform(m))` from `physics.js` returns `ratio`, how many times further the steering wheel turns than the front wheels.
- **Turning hard:** with `steer` help on, the front wheels stop at the angle where the tyres grip best. Turning the wheel further eases the throttle and brakes the inside rear wheel instead, so the car turns as hard as its tyres allow, even with the throttle down. With the help off, the front wheels follow your hands, and too much angle makes the car slide wide.
- **Steering beats the throttle:** steer hard with the throttle down and the tyres turn the car first. The engine gets the grip that is left. This needs both `tc` and `steer` on.
- **Braking:** the brake always beats the throttle, and the pedal never locks the rear wheels, even with ABS off. A stopped car stays where it is, even on a hill, until you use the throttle. Reverse goes up to about 23 km/h, or 11 at full lock.
- **Drift:** only the handbrake starts one. Above 25 km/h, steer and pull the handbrake. The tail comes out to about 35 degrees, the front wheels countersteer for you, and the car curves the way its nose points. You can keep the throttle down while you pull: once the car has its angle, the handbrake is eased so that the engine can drive the wheels again. Release the handbrake and press the throttle to drive on at once. If you also let go of the steering, the car is straight in 0.6 seconds. Keep steering, and a rear-wheel drive car goes on sliding. `s.drifting` is true during a drift.
- **Automatic gears:** the gearbox remembers how hard you last pressed the throttle. It holds a low gear while you brake and through a bend, and it can skip several gears in one shift. After hard braking, every car pulls again within 0.6 seconds.
- **Turning around:** at about 45 km/h, lift off, steer, and hold the handbrake until the car stops, about 2.5 seconds. It ends up facing the other way. Faster than that it turns too far, and slower not far enough.
- **No spins in a drift game:** with `aids.drift` set, the physics slows the turn (`REIGN`) when the tail swings past the angle you asked for, or swings too fast. The front wheels alone can't catch that, because they only turn as far as full lock. Rear-wheel-drive cars spun without it, most of all on a wet road. Pass `scrub: true` to `createAssist` and a drift also slows down for the bend with help off.
- **Tyres for the surface:** `pf.tread` says how well the car's tyres suit the road, 1 if you leave it out. It multiplies the grip of all four wheels, so cars on the same road can wear different tyres. The road's own grip stays in `ground.grip`.
- **Where `steer` help goes beyond a real car:** in a drift, the car's path bends more than its tyres could manage, by about 40% of their grip. When the car hits a rail, its nose is turned along the road so that you can drive on without reversing. With the help off, both are plain physics.
- **More grip than a real car:** `game` is off until you ask for it. With it on, tyres brake with `HOLD` = 1.25 times their real grip and corner with `stick(tire)`, about 1.3 to 1.7 times. Tyres with less grip gain more, so a family car is nearly as easy to drive as a sports car, and it loses less speed when you hold the throttle down in a bend. Acceleration on a straight, drifts and body roll stay as in the real car. The test-drive page always has it on. Leave it off to compare a car with published figures.
- **Slowing for bends and keeping the lane:** `createAssist` from `track/assist.js` looks at the road ahead and changes the driver's input before it reaches the car. It needs `game`. The fourth argument of `step` sets how much it does:
  - `true`, the default, is full help. It slows down before a bend, even with the throttle held down, and steers so that the car stays in its lane. Holding a steering key towards the centre line on a straight changes lanes.
  - `false` is off. The throttle, brake, steering and handbrake it returns are always exactly what the driver asked for. The one thing left is for handbrake drifts: it tells the physics where the road is (`lo` to `hi`), so that the slide follows the bend.
  - With full help, the driver still steers freely in reverse and below about 10 km/h. Below about 7 km/h it no longer brakes or eases the throttle, so a car that stopped with its nose at the rail can drive away. On roads wider than 18 metres it only keeps the car off the edges.
- The *Steering help* button on the test-drive page only switches between these two. Grip and steering are the same in both.
- **No drift by accident:** steering and braking together keep the tail in line, even with ABS or stability control off. Pulled in a straight line, the handbrake only slows the car. With every aid off, a touch of the brake in a bend at about 200 km/h can still spin the car.
- **Same input, same result:** time moves in steps of 4 milliseconds, whatever the screen's frame rate.
- **Limits:** cars can't roll over, a car on its own can only hit the rails from `ground.wall` (for car against car, see below), brakes don't fade and tyres don't wear.

```js
import { createAssist } from '@kritnambutt/3d-engine-kit/track/assist.js';

const drive = createDrive(car, { game: true });
const assist = createAssist(course, car.settings);

// every frame; pass false instead of true to switch the help off
const s = drive.step(dt, assist.step(drive.state, input, dt, true), course.ground);
```

`assist.help.brake` and `assist.help.steer` show how much it is helping, from 0 to 1. Call `assist.reset()` when you place the car somewhere else. `course` can be the road of your own game, as long as it has `near`, `along`, `point`, `W`, `L` and `R` like the one from `createCourse()`.

To use the physics without Three.js, call `createSim(platform(MODELS[id]))` from `vehicles/physics.js` and `vehicles/chassis.js`.

### Many cars at once

```js
import { buildLight } from '@kritnambutt/3d-engine-kit/vehicles/light.js';
import { collide } from '@kritnambutt/3d-engine-kit/vehicles/impact.js';

const rival = buildLight(MODELS['honda-civic'], paint, { near: 22 });
scene.add(rival.root);

// every frame
for (const sim of sims) sim.step(dt, inputs.get(sim), course.ground);
collide(sims, (a, b, speed) => playThud(speed));
rival.look(distanceToCamera);
```

- **`buildLight`** draws a car in three calls instead of about 60. Its wheels turn and steer, and its brake lamps are its own: `rival.brake(1)`. It takes the same `pose` values as `buildRig`, but its doors don't open. Closer than `near` metres it uses the full shape, further away a simple one.
- **`createWorks(code)`** from the same file shapes the cars in workers, so the page doesn't freeze. `code` is the source of `vehicles/worker.js`; the engine's bundler gives it to you as `import code from 'worker:@kritnambutt/3d-engine-kit/vehicles/worker.js'`.
- **`wear(livery)`** puts numbers and stickers on either kind of car, see below.
- **`collide`** treats each car as a box. Cars that touch are pushed apart and swap momentum by weight, so a light car is thrown further than a heavy one.

### Numbers and stickers

`createLivery` paints on any model. Car bodies have no texture coordinates, so the artwork is projected onto the paint from five sides: left, right, top, front and rear. Glass, lamps and plastic stay clean, and text reads the right way round on both sides.

```js
import { createLivery } from '@kritnambutt/3d-engine-kit/vehicles/wrap.js';

const full = await works.mesh('honda-civic', 0); // or carMesh(id, 0, { split: true })
const livery = createLivery(full, MODELS['honda-civic'], { size: 1024 });
livery.bands({ dir: [1, 0, 0], from: [.1, .3], tint: 0xffffff }); // two stripes along the middle
const door = livery.find('side', { ratio: 1.2, max: .5, want: [0, .6] });
if (door) livery.put('side', door, (g, w, h) => { g.font = '40px sans-serif'; g.fillText('24', w / 2, h / 2); });
livery.strip('front', (g, w, h) => { g.fillStyle = '#c00'; g.fillRect(0, 0, w, h); });
rival.wear(livery.done()); // wear(null) takes it off, livery.dispose() frees it
```

- **`find`** looks for the largest flat, painted area of that shape near `want`, and reserves it. Sizes are in metres. On the side, the first number is the distance towards the front of the car and the second is the height. It returns `null` when nothing fits.
- **`put`** calls you with a canvas context whose unit is one centimetre. The side is drawn twice, once for each door.
- **`bands`** colours part of the body: `dir` is a direction as `[x, y, z]`, and everything between the two distances in `from` gets the tint. You can use two bands, with up to two ranges each.
- **`strip`** fills the band at the top of the front or rear window.
- The engine ships no sponsor or brand artwork. Draw your own.

### A track kit

Any model can wear a kit for paved tracks: it sits lower, and gets a front splitter, canards, side skirts, wheel arch flares, a diffuser and a rear wing. The parts are measured from the shape of each car, so there is nothing to model by hand.

```js
import { fitAero } from '@kritnambutt/3d-engine-kit/vehicles/aero.js';

const rig = buildRig(m, { c: 0xf2f2ef, met: .05, kit: 0xd3141c }, { aero: true }); // buildLight takes aero too
const sim = createSim(fitAero(rig.settings));
```

- **The wing** follows the body: hung from two swan necks on sports cars, on the boot of saloons, at the end of the roof on hatchbacks, SUVs and vans, and on the tailgate of pickups.
- **`kit`** in the paint is the accent colour, for the wing's end plates and the edges of the splitter and skirts.
- **`fitAero`** lowers the centre of mass, stiffens the springs and adds `vehicle.downforce`, front and rear, as lift coefficient times area in square metres. Grip then grows with speed: at 200 km/h most cars corner 10 to 20% harder, and at 60 km/h hardly at all. The racing line, the steering help and computer drivers all know about it. The values are estimates, not figures from the car makers.
- Leave the kit off for dirt and snow, where cars need their height.

After changing `aero.js` or adding a model, run `pnpm run check:aero`.

### A race gearbox

Give `createSim` a changed copy of `platform(m)` to tune a car. `gearbox.kind: 'race'` shifts up at `shiftUp`, takes 0.07 seconds, and drops one gear at a time while you brake, so the engine is already pulling when you leave the bend. `engine.revs` makes the revs rise and fall faster, and `select` shortens the time the gear lever takes. Cars without these fields behave as before.

### The test course

The test drive runs on a 2.3 km loop with 29 bends. Its files are in `src/track/`:

| File | What it does |
|---|---|
| `course.js` | The road, as plain maths without Three.js. `COURSE` has one row per section: turn in degrees, radius or length, height, width, shoulders and area. `createCourse()` returns `ground` for the physics, `near(x, z)` to find where you are on the road and `point(s, side)` for the position at distance `s`. For a road of your own, use `createCourse(plan, { start, ease, soft, curbs, taper })`: where cars start, how gradually bends tighten, how soft the hills are, the radius below which a bend gets kerbs, and the distance over which the road changes width. A shoulder can be a pair, `[width to the barrier, paved part]`. The paved part is level with the road and grips like it |
| `driver.js` | A computer driver with the same skill in every car. `lap(course, sim, pf)` gives the lap time, top speed, and the speed in the hairpin and the fast bend. With `{ keys: true }` it can only press or release, like a keyboard. `createWatch(course)` is the lap timer. `createPilot(course, platform(m), aids)` is Auto Pilot, a calm driver that keeps to the left lane: `drive.step(dt, pilot.step(drive.state, dt), course.ground)`. Call `pilot.reset()` when you place the car somewhere else |
| `assist.js` | Slows the player's car for bends and keeps it in its lane. Works with `aids.game` above. With `{ race: createLine(course) }` it is made for racing: the whole road is free to use, and the closer you drive to the line, the faster it lets you take a bend |
| `line.js` | The fastest line around the track. `createLine(course)` returns `n` (metres from the middle of the road, plus is left), `K` (curvature) and `A` (direction relative to the road). `paces(course, K, { side, slow, top, air })` gives the speed a car can hold at every point, with braking worked out. `air` is `press(vehicle)` for a car with downforce |
| `scenery.js` | `createScenery(course, { grass })` makes the hills, sea, road surface, rails, signs, trees and buildings. Call `update(x, z, yaw)` when the viewer moves |
| `circuit.js` | A race circuit around any road. `createCircuit(course, { line, boards, stands, bridges, pits, lake, trees, slots, lane, grass, nets, hills })` adds rubber on the racing line, dashed lane lines (`lane` is the width of one lane, so the road can be wider in places), real grass blades beside the road (`grass` is tufts per square metre), a catch fence on both sides all the way round (`nets: false` leaves it out), dense forest up to the fence (`trees: [['wall', from, to, [1, -1]]]`), gravel traps, tyre walls, grandstands with a crowd, a pit building, bridges and braking-distance boards. Positions are metres along the road. The pictures on the advertising boards come from your game: the engine ships no names or logos |
| `site.js` | The tools both sceneries are built from: ground, painted strips, rails, placing things so they don't overlap, and planting trees so branches stay off the road (`avenue` for a row, `wood` for scattered trees, `wall` for a forest you can't see through). Use it to build a new kind of track |

Change a row in `COURSE` and the road, rails, bend signs, trees and small map follow. The two sections with length 0 are worked out so that the ends meet. The lake, the port and the tall buildings stay where `scenery.js` puts them. Then run `pnpm run check:course`. The computer drives two laps in every car. With *Steering help* on, a driver who never lifts off the throttle and holds the steering key through each bend must be slowed gently and stay out of the other lane. One who doesn't look, and one who drifts through every big bend, must stay on the road. With it off, the car must get exactly what the driver pressed, and a computer that uses keys and brakes for itself must finish the lap without touching a rail. A tap on the steering key must keep the lane, and a longer press must change it. Auto Pilot must keep to its lane for a whole lap, and find its way back from awkward places. With the aid off, the check drifts every car into a rail in four ways: 4 seconds after the handbrake is released, the car must be doing over 25 km/h and facing the right way. A car parked against a rail must be able to reverse and drive off.

### Each car's numbers

Engine, gearbox, tyre and weight figures are in `vehicles/specs.js`. Thirty-seven models have published figures with their sources: GR Yaris, Hilux, D-Max, V-Cross, MU-X, Ranger Wildtrak, Ranger Super Duty, Everest, Bronco, Triton, Pajero, Pajero Sport, Xforce, Xpander Cross, Haval H6, ORA Good Cat, ORA 5 Plus, Tank 300, Tank 500, City, Step WGN, Jimny, Mazda2, Alphard, 911, 718 Cayman GT4, C-Class, RS6, G-Class, AMG GT, 917, Model 3, i5, IONIQ 5 N Line, Taycan, Cooper SE and Lumin. The rest are worked out from the car's type and size.

`platform(m).from` tells you which is which: `'s'` for published, `'e'` for an estimate. Steering wheel turns are in the `LOCK` table with a source for 77 models. Twenty-one of those come from a close variant, a rounded figure or sources that disagree, so they count as estimates. The other models use a typical value for their type. Springs, dampers and tyre grip are estimates for every car.

## Cars from the 1920s to 1940s

![The five period cars, with their ids and lengths](../../../../docs/images/parts-classics.webp)

`classics.js` has five generic shapes of the period. They are not real models and their sizes are estimates.

| Id | Shape |
| --- | --- |
| `car-sedan-1932` | Box sedan in two colours, wire wheels, upright radiator |
| `car-tourer-1928` | Open tourer with a fabric roof |
| `car-saloon-1938` | Large sedan with flowing fenders and a tall chrome grille |
| `car-coupe-1940` | Fastback coupe with headlights set into the fenders |
| `fire-engine-1935` | Fire engine with an open cab, ladders and hoses |

```js
import { classic } from '@kritnambutt/3d-engine-kit/vehicles/classics.js';
const car = classic('car-saloon-1938', { color: 1, on: 1 });     // color = index or [main, second]. on = headlights, 0 to 1. lod: 1 = light version for distant cars
car.userData.pose({ dist: 3.2, steer: .3, doors: { FL: 1 } });   // metres travelled (the wheels turn to match), steering in radians, doors 0 to 1
const [left, right] = car.userData.lamps;                        // where to place real lights. tails, seats and eye work the same way
```

- They are separate from the 203 models because the structure differs: a ladder frame, leaf springs, solid axles, and fenders and running boards as separate parts. `createDrive` cannot drive them yet. Use `pose` to stage and move them.
- The cabin is one closed surface with the doors and windows cut out of it, so no wheel or road shows from inside.
- `pnpm run check:classics` checks the closed cabin, the door openings, the size and the lamp positions in about half a minute.
- A near car has about 240,000 to 310,000 triangles. In a scene with many cars, use `lod: 1` for the distant ones.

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
