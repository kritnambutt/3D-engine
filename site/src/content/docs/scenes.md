---
title: City, rain, rally and driver
description: Real one-way roads through a city, rain at night, wet roads, tunnels, mountain roads, rally stages on mud, leaves and snow, and a driver who holds the wheel.
---

These parts make a drive through a real city on a rainy night, then through a tunnel and up a mountain road, or a rally stage in the woods. You can use each one on its own. `3D-racing-game` puts them all together in `src/city.js` and `src/world.js`.

Axes and units are the same as in [Vehicles](/vehicles/): metres, a positive offset is to the left of the road, and a positive steering-wheel angle is to the right.

## A real road that does not loop

`createRoute(points, width, { start, finish, zones, curbs, rise })` in `track/course.js` makes a road from real map points, with a start and a finish. The physics, racing line, steering help and computer driver all work on it the same way as on a loop. `slice(course, from, to)` cuts out one stretch, so you can build different scenery for each part. The heights still meet where the parts join. `rise(s)` adds height on top, such as a jump.

Prepare the map data first and keep it in your own project, not in this library. Use data you may redistribute, such as OpenStreetMap, and show the credit it asks for. Do not extract data from Google Maps.

## Scenery

| File | What it does |
|---|---|
| `track/street.js` | A city along a real road. `createStreet(course, city, { mood, signs, screens, gantry, crowd, cut })` builds the marked road, crossings, pavements, side streets, buildings from their real outlines, shop signs, giant screens, street lamps, raised expressways and railway bridges. `mood(zone)` sets how dense the neon is, which trees grow there and the colour of the lamps. |
| `track/tunnel.js` | A road tunnel. `createTunnel(course, { from, to })`. `t.cuts` opens the ground at each mouth, and `t.deep(s)` says how far inside you are, so you can fade the rain and sky light. |
| `track/mountain.js` | A Japanese-style mountain road. `createMountain(course, { soil, cuts, gates })`. Ground above the road gets a retaining wall, ground below it gets a guardrail, and tight bends get lamps, arrow signs and spectators. |
| `track/roadway.js` | Road surface that draws its own markings, sharp at any distance. It can be wet. |
| `track/crowd.js`, `track/stuff.js` | Spectators with umbrellas, and posts, beams and boxes merged into one mesh |
| `assets/facade.js` | Thousands of buildings from an outline and a height. The windows, rooms and shop fronts are made in the shader. |
| `assets/signs.js` | Japanese shop signs. They use general words only, with no real shop or brand names. You supply the fonts. |

- Every scene returns `root` to add to your scene, and `update(x, z, yaw)` to call when the viewer moves.
- The city, tunnel and mountain also return `lamps`, the lamp positions, to pass on to `nightmap.js`.

## Soft dirt roads and rally stages

```js
const plan = wander({ seed: 7, length: 5000 });                       // a road that makes itself up; the same seed gives the same road
const course = createRoute(plan.points, plan.wide, { start: 62, finish: plan.length - 230, rise: plan.rise });
createDirt(course, { kind: 'mud', boards: plan.boards });              // replaces course.ground with ground that sinks
const stage = createRally(course, { boards: plan.boards }); scene.add(stage.root);
// every frame, after the cars move
course.dirt.press('car name', sim.state); stage.flush(x, z);
debris.fling(sim.state, course.dirt.at('car name'), course.ground, dt); debris.step(dt);
```

| File | What it does |
|---|---|
| `track/wander.js` | A road made from a random number. It never crosses or brushes past itself, and has jumps (`jumps`) and washboards (`boards`) along the way. `mix` sets which kinds of bend it prefers. |
| `track/dirt.js` | Ground that every wheel presses into ruts, and the ruts stay. `kind` is `'mud'` for wet earth with puddles and deep water across the road (`fords`), or `'leaf'` for dry earth under leaves that the wheels sweep away, or `'snow'` for packed snow under fresh snow, with sheets of ice (`fords`) and snowbanks that a car can plough into. The car's `s.snow`, 0 to 1, says how hard it is pushing snow. The physics and the picture read the same table, so the wheels sit in the ruts you see. `dirt.clear()` removes every mark. `dirt.grow(tile, rows)` works out a tile ahead a few rows at a time and returns `true` when it is done. `dirtroad.js` calls it every frame, so no single frame has to build a whole tile. |
| `track/dirtroad.js` | The picture of that ground: deep ruts, pushed-up mud, cloudy water that reflects the sky, single leaves, fresh and packed snow, and clear ice. `under(slot, sim.state, pf)` adds the shade under a car. |
| `track/rally.js` | A forest stage: earth banks, dense trees, ferns, spectators behind tape, and start and finish arches. You choose the trees (`front`, `tall`, `bush`), the soil colour and how dry the grass is (`dry`, 0 to 1). `clocks: [metres]` puts red clock signs at the timing points, with a yellow warning sign 100 m before each. `snow: true`, together with `kind: 'snow'`, gives white ground, snowbanks that keep the marks of cars, and marker poles along the road. |
| `track/fork.js` | Forks in the road. Set `course.forks = findForks(course, { count, seed })` before `createDirt`. It finds places where the road goes the long way round and draws a second road that joins again further on. `gain` is how many seconds the fork saves; a negative number is a muddy trap. `aim` is how many seconds a shortcut should save, `spare` how many metres shorter it should be, and `coarse` how rough it may be; ask for less on snow, where ice makes the main road slower than the estimate. Each fork has its own `course`. |
| `track/wilds.js` | The ground beyond the road: meadows, cut banks and drops beside mountain roads, so a car can really leave the road. `createDirt` makes it for you as `course.dirt.wilds`. |
| `track/pacenotes.js` | Pace notes made from the line of any road: bends graded 1 (tightest) to 6, jumps, deep water, washboards, forks, and when to start speaking so there is time to brake. It has no voice or picture of its own. |
| `track/terrain.js` | Smooth noise and blending shared by the files above |
| `vehicles/rally.js` | A rally kit measured from the body of every model: raised ride, sump guard, mud flaps and extra lamps. Build with `buildRig(m, paint, { aero: 'rally' })` and drive with `createSim(fitRally(pf))`. |
| `vehicles/debris.js` | Clods of mud, water splashes and flying leaves, for all cars in one draw call. `blow(x, z)` sets the wind in m/s, and `put(...)` places one piece yourself, such as a leaf falling from a tree. `fling(..., { snow: true })` with `white(1)` throws powder and lumps of snow, and `lamp(headlight)` lights the pieces that fly through the beam. |

- For a long stage whose road changes along the way, give `acts` to `wander` and pass `plan.acts` on to `createDirt`. `climb` is how many metres it goes up or down, `rough` makes an old trail with deep ruts and leaning ground, `heavy` is thick mud, `cliff` is how often there is a drop beside the road, and `open` is how often there is a meadow. Ruts and grass exist only near the cars, so a stage can be tens of kilometres long.
- `course.dirt.lane` is ground with a wall at the road's edge. `course.dirt.open` has no wall, only trees to hit. Give either one to a car as its `ground`; each car can have its own.
- `course.calm` is the speed to stay under at each point of a rough trail, in m/s. The steering help and racing line follow it. `course.joins` means the road ends by joining another, not at a finish line.
- `course.near()` returns the same object every time to save memory. Copy its values before you call it again.
- `stage.folk` lists where every spectator stands. `stage.lit(true)` switches on the floodlights at the arches and spectator corners. Pass `stage.lamps` and `stage.floor()` on to `nightmap.js`.
- `course.bite` is the grip you can count on at each point of the road, where 1 is normal. It drops at deep water, washboards and just past a crest. The steering help, racing line and computer drivers slow down for it. A course without it works as before.
- `ground.probe(x, z, out)` describes the ground under one wheel: height, grip, drag and slope (`sx`, `sz`). Without it, the physics use the plain ground as before.
- When the suspension reaches the end of its travel, a rubber stop takes the hit and soaks it up instead of throwing the car back up. `state.thud` is how hard it landed in m/s, for sound and camera. `state.air` is how many seconds it has been off the ground.
- There are two new kinds of weather: `'drizzle'`, light rain in the woods, and `'windy'`, a warm afternoon with strong wind. A row in `WEATHER` can set `wind`, where 1 is normal, and the trees and grass follow it.
- Cars get dirty. `rig.soil(amount, bodyHeight)` colours the body from the bottom up. `drops.step(..., soil, muck, dry)` dirties the windscreen, and the wipers really clear it. With `dry` at 1 the dirt is pale dust instead of mud.
- `audio/ground-audio.js` holds the sound of the weather and the ground, and `createRaceAudio()` already includes it. It is all made from numbers, with no sound files: rain around you, rain on the roof (loud when the camera is in the car), tyres on a wet road, mud, stones under the floor, dry leaves, snow crunching under the tyres, ice, the body ploughing a snowbank (`push`), and the wipers. Pass values from 0 to 1 in `sound.update(state, { rain, wet, mud, stones, leaf, snow, ice, push, flood, wind, pelt, wiper })`. A value you leave out makes no sound, and neither does a wheel in the air. A sudden rise in `flood` plays one splash. To use it alone, call `createGroundGraph(ctx, output)` with `groundMix(state, ...)`.
- Landings are heard on their own from `state.thud`. Call `duck(0 to 1)` to make the cars quieter while someone speaks. For a camera that cars drive past, pass `pitch` so the note rises and falls. For slow motion, pass `slow`.

### Co-driver

```js
const calls = paceCalls(paceNotes(course));                           // notes that follow at once become one call, three at most
const reader = createReader(calls, { read: call => secondsToSayIt });
const call = reader.step(metresAlongRoad, speed, dt);                 // every frame: the call to say now, or null
reader.next(metresAlongRoad, 4, 6);                                   // the next four notes, for signs on screen; each goes 6 m into the bend
```

- A call starts early enough for the words, the reaction and the braking. The reader looks two calls ahead, so an easy call never hides a hard one.
- If the real voice ends sooner or later than you estimated, call `done()`, or `hold()` on every frame it is still speaking. Call `reset(metres)` when the car starts again or is put back on the road.
- A fork is a note of kind `'fork'`, with `dir` for the side it leaves on and `fork` for its details. Once the car has turned in, use `paceNotes(fork.course)`, which ends with `'merge'`.
- The signs and handwriting belong to your project, and so does a voice if you want one. See `3D-racing-game/src/notes.js` for an example.

After changing the suspension or tyres, run `pnpm run check:jump`. Every model crosses washboards and a crest at 60 to 100 km/h. The wheels must not sink into the ground, and the car must not bounce up again.

## Rain, night and wet roads

| File | What it does |
|---|---|
| `look/weather.js` | `createWeather({ renderer, scene, sky, sun })`, then `set('night-rain')` or `set('day')`. It changes the sky, sun, fog, ambient light, city lights and wet ground together. |
| `look/wet.js` | Wet ground: a darker, shinier surface with puddles, ripples and reflections. `real(mat, 'asphalt', { ...wetPatch() })`. The reflected picture comes from `mirror.js` and works on slopes. |
| `look/nightmap.js` | Hundreds of street lamps, signs and headlights drawn into one light map around the viewer. It costs the same however many lamps there are. |
| `look/rain.js` | Rain streaks that lean with the speed of the car, and splashes on the ground. `step(dt, camera, cameraVelocity)`. |
| `look/snowfall.js` | Falling snow. Flakes drift, stretch into streaks at speed, and light up in the headlight beam. `createSnowfall()`, then `set(amount, skyColour)`, then `step(dt, camera, cameraVelocity, headlight or null, 1.6 when the camera is inside a car)` every frame. |
| `look/snow.js` | A snow surface with grains that glint in the sun or the headlights. `snowSkin()` works on any ground with a colour at each point: white is snow, dark is bare rock. |
| `look/streetenv.js` | Reflections that slide along the car body as it moves. There is one for the city, one for tunnels and one for woods. |
| `look/film.js` | The final picture: glow, dark corners, colour grade, motion blur, soft focus far away, shade in corners, and light beams in mist |
| `look/warm.js` | Gets the graphics card ready before the curtain opens, so nothing stutters the first time a thing appears. `await build(renderer, scene, camera, target)` prepares the program of every material. Then `const back = expose(scene)`, draw one frame the way you will while playing, and call `back()` to put everything back. Call it after the lights, fog and shadows are set. |
| `look/comic.js` | Anime and manga pictures fast enough to play in, from a single drawing of the scene. `film.render(..., { finish: createComic(COMICS.anime) })`. Outlines come from depth. A material can say what it is with `real(..., { mark })`: .5 for leaves, .75 for cars and people. |
| `vehicles/headlamp.js` | One real headlight for the player's car, with shadows and the pattern of a rally lamp pod. It cuts through fog: the road stays evenly bright out to about 70 m, light spills up to the treetops, and its own beam barely shows in the mist (`haze`). `car` and `sign` keep other cars, signs and people from blowing out. `aim(body.matrixWorld, [height, forward], strength)`, or `flood(from, to, strength)` to light a parked car. `createShaft()` makes the beams of other cars visible in mist without extra work for the materials. |

Motion blur in `film.js` uses `render(scene, camera, { blur, movers, dt, grade })`:

- `blur` is how long the shutter stays open: 0 is off, and .5 looks like a film camera.
- `movers` lists up to 8 cars that move by themselves, as `{ of: object, box: [halfWidth, height, front, back] }`. A car that keeps pace with the camera stays sharp while the road blurs. `of` must be the object that moves with the real body, including the suspension.
- `grade` is `[saturation, contrast, warmth]`.
- `far` is `[strength, start, full]`: things beyond `start` metres get soft, and sharpen as you come closer.
- `ao` is the shade in corners, 0 to 1. `beams` is `{ lights, density }`, the lamps whose light shows in the mist.
- `finish` draws the last step in place of the realistic picture, such as `createComic()`.

For a night outside the city, use `weather.set('moonlight')` or `'mist-night'`. The result has `from` (where the moonlight comes from), `lamps` (cars need their headlights) and `haze` (how much the beams show). `rig.head(1)` switches on the lamps on a car.

For winter, use `weather.set('snow-day')`, soft sun on snow, or `'snow-night'`, a night of falling snow. The value `white` puts snow on trees, signs and roadside things by itself (`LIGHT.uSnow`). To let a new material catch snow, pass `snow: 'top'` to `real(...)`. The value `snow` says how hard it is snowing, for `createSnowfall`.

## Driver and cockpit

| File | What it does |
|---|---|
| `vehicles/driver.js` | A driver with a helmet, race suit and gloves. `createDriver(chassis(m), { suit, wheel })`: add `root` to `rig.body`, then call `step(wheelAngle, { ax, ay }, dt)`. The hands never leave the wheel, and the arms follow. `first(true)` is for the driver's own view. `wheel` is `'race'` or `'round'`. `still: true` makes one light, unmoving mesh for opponents. `suit.rally` gives a rally helmet with a peak and a microphone. `job: 'notes'` makes a co-driver in the other seat who holds a notebook: `page(draw)` draws the open pages on a canvas, `flip(draw)` turns to a new page, and `look(0..1)` raises the head to the road. |
| `vehicles/feel.js` | How the wheel fights the hands. `createWheelFeel(fullAngle)`, then `step(wantedAngle, sim.state, dt)` returns the angle to draw. It starts slowly and then speeds up, and resists more the further it turns and the faster the car goes. The hands ignore small back-and-forth moves of the front wheels (`slack`). It turns quicker when the tail slides, and kicks over kerbs. It changes the picture only, never the front wheels. |
| `vehicles/cockpit.js` | Race display, shift lights, switch panel and roll cage. `strip(geometry)` turns the cabin matt black. `aim(geometry, eye, position)` turns the door mirrors towards the driver, so they show the lights behind instead of dark ground. |
| `vehicles/rally-cabin.js` | A rally cabin: bare metal floor, two bucket seats, a long handbrake lever and gear lever beside the wheel, and the co-driver's trip meter. Use it through `createCockpit(C, { kind: 'rally', wheel: 'round' })` on a car built with `{ aero: 'rally' }`, which leaves out the normal console and seats. Then call `trip(totalKm, metresHere)`. |
| `vehicles/wipers.js` | Wipers that fit the real windscreen of every model. `createWipers(C)`, then `step(dt, rain)`, with rain from 0 to 1. `createDrops(W)` adds drops on the glass that the blades clear. To wipe snow or mud off by itself, call `W.step(dt, W.sense(dt, rain, hit))`, with `hit` from 0 to 1 for what is landing on the glass. The blades stop when the glass is clear. If the cabin looks too dark from inside, set `LIGHT.uCabin` to a red, green and blue light and a radius in metres. Build the car with `{ wipers: false }` so it does not get two sets. |
| `vehicles/marks.js` | Tyre marks from sliding wheels. `createMarks()`, then `step(carName, sim.state, ground)`. |
| `vehicles/spray.js` | Water thrown up behind the wheels on a wet road, for many cars in one draw call. `createSpray({ cars })`, then every frame `set(index, sim.state, pf, wetness, density)` for each car and `step(dt)`. |
| `vehicles/tape.js` | Remembers every car for a replay. `const tape = createTape(cars)`, then `tape.add(time, sims, cmds, lanes)` every frame after the cars have moved. `const deck = tape.play(sims)` and `deck.show(time)` give `deck.sims[i].state`, the same shape as `sim.state`, so your drawing code works unchanged. Jump to any moment. The real cars are never touched, and a car that was picked up and put down elsewhere does not slide across the picture. Eight cars for twenty minutes take about 26 MB. `tools/check-tape.mjs` tests it. |
| `vehicles/smoke.js` | The tyre smoke now has `light(sun)`, with sun from 0 to 1. At night the smoke turns dark and picks up the city lights. |
| `vehicles/grip.js`, `glove-mesh.js` | How the fingers close on the rim, and the finished hand. Make it again with `node tools/bake-glove.mjs`. |

After changing the driver or a steering wheel, or adding a model, run `pnpm run check:driver`. All models take about a minute and a half, and you can add model names to check only those. The hands must stay on the wheel, the arms must reach it, the helmet must clear the roof, the display must not hide the road, and the wipers must stay on the glass. On rally cars it also checks that the wheel, notebook and levers do not sink into the dashboard, and that the co-driver's helmet clears the roof.

In a car built with `aero`, the dashboard moves forward by itself as far as the race wheel, knees and notebook need (`race` and `bare` in `chassis`). Cars built without `aero` are exactly as before.

## Linked drifts

`aids.drift` in `physics.js` is the drift angle you want, in radians. The tail slides wider, and steering to the other side with the throttle down swings it straight into the next drift, with no need to pull the handbrake again. Leave it out and the physics stay exactly as they were.
