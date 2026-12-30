# 3D Engine

The shared core for our 3D projects. It holds the 3D assets, surface textures, materials, vehicles, and lighting that every project uses, and it is built on [Three.js](https://threejs.org/).

Projects take their parts from here instead of keeping their own copies. Fix or add something once, and every map and game that uses it gets the change.

**Documentation and live 3D library: https://3d-engine.yoplayground.com**

Used by [3D-map](https://github.com/kritnambutt/3D-map). Games can use it the same way.

## What is inside

| Part | Contents | Where |
|---|---|---|
| Surfaces | Asphalt, concrete, wood, grass, tiles, water, and more, tiled in real metres, so no UV work is needed | `src/assets/skins.js`, images in `textures/` |
| Trees | 20 kinds of trees and shrubs common in Thailand, and 6 for dense forest | `src/assets/trees.js` |
| Buildings | 8 styles that fit any outline and number of floors | `src/assets/buildings.js` |
| Props | Street furniture, lamps, signs, interior items, and structural parts | `src/assets/props.js` |
| Period rooms | Bed, dresser, table, chair, lamp, rug, curtains and more from the 1920s to 1950s, 8 radios with working dials, and 6 dolls | `src/assets/home.js`, `src/assets/radios.js`, `src/assets/toys.js` |
| Nature | 22 rocks, leaves and grasses that sway in the wind, placed one by one or as a whole meadow | `src/assets/nature.js` |
| Grass carpet | Real grass blades over any ground, light enough for kilometres of roadside | `src/assets/turf.js` |
| Trade-show parts | Booths, stages, LED walls | `src/assets/booth.js`, `src/assets/ledwall.js` |
| Vehicles | 203 car models you can drive and 15 motorcycle models, built from the skeleton out | `src/vehicles/` |
| Characters | 14 rigged cartoon characters, from a small child to grandparents, in a range of skin tones. Build your own on the library page: swap faces, hair, facial hair, layered outfits, jewellery, tattoos and hand-held items. Body muscle and fat are sliders too, for the whole body or for arms, shoulders, chest, abs, back and legs, with eight builds to start from. The neck, face fat and jawline have their own sliders, and by default the face follows the build. The face is made of muscles you can set by degree: mix several emotions, gaze and speech at once, or drag single sliders. Characters talk from Thai or English text, walk at any speed, look at each other and act out scenes written as plain data. 29 emotions to start from, 16 of them exaggerated manga faces with drawn lines and sweat drops, 27 poses, a standing posture you can tune per person, and motion clips from [NVIDIA Kimodo](https://github.com/nv-tlabs/kimodo). A [Colab notebook](tools/kimodo-poses.ipynb) makes new motions from text | `src/characters/` |
| Driving sounds | Engine pulses, EV motor, tyres and wind, mixed for the camera position. A second mix for racing adds tyre squeal, brakes, gear shifts, crashes and the cars around you, plus rain, wet roads, puddles, mud, stones and dry leaves | `src/audio/` |
| Replay | Remembers how every car moved, then shows it again from any camera, at any speed, from any moment | `src/vehicles/tape.js` |
| Test course | A 2.3 km loop with 29 bends, its scenery, and a computer driver that times every car | `src/track/` |
| Track kit | Lowers any car and gives it a splitter, skirts, a diffuser and a rear wing that suits its body, with real downforce | `src/vehicles/aero.js` |
| Race circuit | Scenery for a race track of any shape: grandstands with a crowd, pits, tyre walls, gravel traps and bridges | `src/track/circuit.js` |
| Real city and mountain road | A one-way road from real map points, with a neon city, a tunnel and a mountain road along it | `src/track/street.js`, `tunnel.js`, `mountain.js` |
| Rally stages | Soft dirt roads that keep every wheel's ruts, on mud, fallen leaves or snow, with jumps, washboards, deep water, forks and drops beside the road. The road can make itself up from a number, for tens of kilometres | `src/track/dirt.js`, `wander.js`, `rally.js`, `src/vehicles/rally.js`, `debris.js` |
| Rain at night | Wet road with puddles and reflections, rain, city lights and motion blur | `src/look/weather.js`, `wet.js`, `nightmap.js`, `film.js` |
| Night in the woods | Moon and stars, one real headlight with shadows, beams in the mist, soft focus far away | `src/vehicles/headlamp.js`, `src/look/film.js` |
| Anime and manga | Cartoon pictures drawn in a single pass, fast enough for a race | `src/look/comic.js` |
| Race driver | A driver with helmet and gloves whose hands stay on the wheel, a race or rally cockpit and working wipers, for every model | `src/vehicles/driver.js`, `cockpit.js`, `rally-cabin.js`, `wipers.js` |
| Co-driver | Reads the bends, jumps and deep water of any road, and says when to call each one in time to brake. A second person holds the notebook and turns the pages | `src/track/pacenotes.js`, `src/vehicles/driver.js` |
| Wind | Movement for flags, banners, and leaves | `src/assets/wind.js` |
| Drawn styles | Turns any scene into black-and-white ink manga, ink horror in muted colour, or flat-colour anime, without changing models or materials. Adds fog, light beams, depth of field and motion blur | `src/look/ink.js`, `src/look/lens.js` |
| Light and sky | Sun, shadows, sky, baked light, show lighting, floor reflections | `src/look/` |
| Building kit | Walls, floors, stairs, and the walkable areas that go with them | `src/struct.js`, `src/kit.js`, `src/mesher.js` |
| Export | Save any part or car as GLB for Blender, Unity, Unreal, or Godot | `src/assets/export.js`, `src/vehicles/glb.js`, `src/characters/glb.js` |

![The 14 characters](docs/images/characters-people.webp)

![Building a character on the library page](docs/images/characters-builder.webp)

![Eight builds, front and side: thin, no muscle, lean, dense, huge, paunch, chubby and heavy](docs/images/characters-builds.webp)

![The 14 characters, head and shoulders, before and after the new neck and jaw](docs/images/characters-neck.webp)

![Five emotions at seven strengths](docs/images/characters-levels.webp)

![Standing, hands on hips and smiling, before and after](docs/images/characters-natural.webp)

![Two characters acting out a short scene](docs/images/characters-acting.webp)

![14 of the exaggerated faces](docs/images/characters-faces.webp)

Every part is made of layers, like a body: `structure` (bones), `skin` (surface), and `dressing` (accessories). Each layer can be hidden or replaced on its own.

## See everything

You need Node.js 20 or later and [pnpm](https://pnpm.io/installation). If you don't have pnpm, run `npm install -g pnpm` once.

```
pnpm install
pnpm run build
```

The pnpm version is pinned in `package.json`, and pnpm switches to it by itself.

Then double-click `dist/index.html`. The page shows every part. You can turn it, hide its layers, open a car, and save it as GLB. The page is in Thai.

## Driving sounds

New cars inherit a sound from their drivetrain, body, rev limit and power-to-weight ratio. Combustion engines use the model's `cyl` when available. To tune the sound alone, add e.g. `audio: { kind: 'sport', cylinders: 6 }` to the model options. Both fields are optional. Choose `car`, `truck` or `sport`. An electric drivetrain always selects the EV motor.

Use `createDriveAudio()` from `3d-engine/audio/drive-audio.js` once per player. Call `setCar(model, rig.settings)` when changing cars, `wake()` on a user gesture, then `update(state, throttle, inside, distance)` after placing the camera each frame. Pass the driving state, signed throttle, cabin flag and camera distance in metres. Call `pause()` on blur and `dispose()` on teardown. Run `node tools/check-drive-audio.mjs` to check the fleet.

For racing, use `createRaceAudio()` from `3d-engine/audio/race-audio.js`. Every car sounds like it has a race exhaust: more revs, a hard tone on the throttle, and pops when you lift off.

```js
const sound = createRaceAudio();
sound.setCar(model, pf);
sound.setRivals([{ model, pf }]);   // up to 7 or so
button.onclick = () => sound.wake();
// every frame, after placing the camera
sound.update(state, { throttle, brake, inside, distance, ear: { x, z, yaw, vx, vz }, others: [{ state, throttle, x, z, vx, vz }] });
sound.hit(speed, { near: 1, pan: 0 }); // a crash, speed in metres per second
```

Call `sound.duck(k)` to make the cars quieter while someone speaks: 0 is as loud as usual, 1 is silent. `createDriveAudio()` has it too.

`ear` is the camera and `others` the cars around you, in the same order as `setRivals`. They get louder, duller and higher or lower in pitch as they pass. All sounds are made from numbers in `race-mix.js`; there are no recordings.

## Use it in a project

Keep the two folders side by side:

```
hobby/
  3D-engine/
  3D-map/      or a game
```

Add the engine to the project's `package.json`, then run `pnpm install` in both folders:

```json
"dependencies": {
  "3d-engine": "link:../3D-engine",
  "three": "^0.180.0"
}
```

`link:` points at the folder itself, so a change in the engine shows up at the project's next build. Nothing has to be published. Do not use `file:`, because pnpm copies the folder and later changes are missed.

Import by path. `3d-engine/…` points at `src/…`:

```js
import * as THREE from 'three';
import { skin } from '3d-engine/assets/skins.js';
import { tree } from '3d-engine/assets/trees.js';
import { building } from '3d-engine/assets/buildings.js';
import { MODELS } from '3d-engine/vehicles/models.js';
import { buildRig } from '3d-engine/vehicles/rig.js';
import { PHOTOS } from '3d-engine/look/photos.js';
import { images } from '3d-engine/look/surface.js';

images(PHOTOS); // load the surface textures

const scene = new THREE.Scene();
scene.add(tree('mango'));
scene.add(building('shophouse', [[0, 0], [16, 0], [16, 12], [0, 12]], { floors: 4, seed: 3 }));

const car = buildRig(MODELS['toyota-hilux'], { c: 0xeef0ef, met: .1 });
car.pose({ steer: .3, doors: { doorFL: 1 } }); // turn the wheels, open the front left door
scene.add(car.root);
```

Build the project into one HTML file. The helper also makes sure that only one copy of Three.js ends up in the page:

```js
import { bundle, page } from '3d-engine/bundle';
page(await bundle('src/main.js'), 'src/index.html', 'dist/index.html'); // the HTML needs a /*APP*/ marker inside a <script>
```

Units are metres. For places and props, x is east, y is up, and z is south. For vehicles and characters, x is their left, y is up, and z is forward.

Outside JavaScript, use the GLB files instead of the code.

## Commands

| Command | What it does |
|---|---|
| `pnpm run build` | Builds the library page, `dist/index.html`, and the test drive page, `dist/test-drive.html` |
| `pnpm run check` | Checks every car: nothing blocks the door openings, and the cabin is closed. No wheel, shock absorber, frame, or gap may be visible from the seats, through the glass, or with the doors or tailgate open. From the driver's seat, the road ahead must be in view and the live speed and gear must be readable. Then runs `check:drive`, `check:course` and `check:characters`. Takes 1 to 5 minutes, depending on the computer |
| `pnpm run check:drive` | Drives every car without a browser: 0–100, braking, cornering, drifting, and handbrake turns, next to published figures. Then drives all 203 cars with key presses: none may slide unless the handbrake is pulled, or change between D and R while rolling. The steering wheel must reach full lock at any speed, and after a drift or hard braking the car must drive on. Tyres may smoke only in a drift or under hard braking. Takes 30 to 60 seconds |
| `pnpm run check:aero` | Fits the track kit to every car: no part may sink into the body or hang too low, the front tyres must clear it at full lock, and the splitter must not touch the road under full braking |
| `pnpm run check:driver` | Puts the driver and wipers in every car: the hands must stay on the wheel, the arms must reach it, the helmet must clear the roof, the display must not hide the road, and the wipers must stay on the glass |
| `pnpm run check:course` | Has the computer drive two laps of the test course in every car: none may leave the road or touch a rail. With steering help on, a driver who never lifts off the gas must stay in the lane, and with it off the car must get exactly what the driver presses. Auto Pilot must keep to its lane. Then drifts every car into a rail, and it must be able to drive on. Also checks that nothing sticks out over the road and that a car parked on a slope sits on the ground and doesn't roll away. Takes under a minute |
| `pnpm run check:characters` | Checks every character without a browser, in about four minutes: skin follows the bones without holes, feet touch the ground, and clothes stay over the body in every pose and motion clip. Also builds every hairstyle, face part and outfit, and tries jackets over different tops and every body build |
| `pnpm run check:bikes` | Checks both detail levels, tyre contact, assembly and fleet rendering for all 15 bikes. |
| `pnpm run export:bikes` | Saves the 15 GLBs with named parts, an Explode animation and `specs.json` to `export/motorcycles/`. Pass IDs to export a subset. |
| `pnpm run export:cars` | Saves sample cars to `export/vehicles/`. Add `all` for every model, or a model id. Also writes `vehicles.json` with the dimensions and physics values of all 203 cars |
| `pnpm run export:characters` | Saves the characters to `export/characters/`, with their skeleton, expressions and animations. Doesn't need a browser |
| `pnpm run thumbs:characters` | Redraws the small pictures of character parts on the library page. Run it after adding a style. Needs the packages in `site/` |
| `pnpm run sheets:characters` | Draws every character part with its name and a count into `export/characters/sheets/`. Doesn't need a browser |
| `pnpm run export:assets` | Saves every other part to `export/assets/`. Run `pnpm run build` first |
| `python tools/skins.py <folder>` | Turns texture zips from Meshy into `textures/*.webp` |

`export:cars` and `export:assets` need Playwright with Chromium. GLB files and `dist/` are not on GitHub because they can be rebuilt.

A car's GLB is a tree of parts with pivots in the right place, named materials, physics values, and 4 animations: OpenDoors, Steer, Suspension, and Drive.

## Documentation site

The site is in `site/` and is built with [Astro Starlight](https://starlight.astro.build/). To see it while you edit, run `pnpm install` here, then `cd site`, `pnpm install` and `pnpm run dev`. The Thai reference pages are made from `docs/*.md`, so edit them there.

Every push to `main` is deployed to the Raspberry Pi by GitHub Actions. See [deploy/README.md](deploy/README.md).

## What belongs here

- **Here**: anything a second project could use, such as a tree, a surface, a car, or a lighting effect.
- **In the project**: anything tied to one place or one game, such as a building's dimensions, a booth layout, or game rules.

The engine never imports from a project. How to add parts is described in `docs/assets.md`, `docs/vehicles.md`, `docs/scenes.md` and `docs/characters.md` (in Thai).

## Accuracy

- Car length, width, height, and wheelbase come from published figures for 182 models. The other 21 are estimates, marked `estimate` in `vehicles.json`.
- Body shapes are modelled by hand to resemble each car. They are not manufacturer CAD and carry no logos. Most cars share a base shape for their type. Eleven Toyota models (`src/vehicles/detail/`) follow points measured from press photos and walk-around videos: about 5–15 mm off on average at the measured points, 2–4 cm at the worst ones (the Fortuner and GR Yaris have no final check yet). Seven Mercedes-Benz models follow points measured from press photos: outlines about 7–12 mm off on average, up to about 5 cm at the worst lower bumper corners. Four Tesla models now have photo-referenced, model-specific exterior geometry, lighting and wheels; their accuracy is provisional and several photo comparisons exceed the Toyota tolerances. The Porsche 718 Cayman GT4 follows points measured from three studio images of one car: outlines about 4 mm off those images on average, 2 cm at worst. Its cabin (`src/vehicles/detail/porsche-718-cabin.js`) follows one image of the interior, with the parts seen there placed to within about 2 cm. Neither has been checked against photos of a real car, and its underside, bays and the cabin parts outside that image are estimates. Lamps, creases and small parts are simplified. The Alphard interior (`src/vehicles/lounge.js`) is matched by eye; other cabins are generic with Tesla-specific layout/control overrides. Motorcycles use published wheelbases, wheel and tyre sizes, and seat heights. Body panels, hardware and engine exteriors are visual approximations. Each model has links to its specifications and photo reference.
- Driving: 19 models use published engine, gearbox, tyre, and weight figures, with sources in `src/vehicles/specs.js`. The other models, and every car's springs, dampers, and tyre grip, are estimates. `platform(m).from` marks each value `s` (published) or `e` (estimate).

## Credits

- **Surface textures**: [Meshy free texture library](https://www.meshy.ai/textures), sourced from ambientCG and others, CC0 1.0
- **Vehicle structure and field names**: based on [Vehicle Fundamentals](https://vehicle-fundamentals.prototypeeverything.com/) (code under MIT-0). All geometry here is our own
- **Character motion clips** (`src/characters/clips/`) and bone names: converted from the examples of [Kimodo](https://github.com/nv-tlabs/kimodo), © 2026 NVIDIA, Apache-2.0. The characters are our own designs
- **Car dimensions**: Wikipedia articles of each model. Toyota Alphard: Toyota Thailand's published figures (the 1.95 m height includes the antenna). Mercedes-Benz GLE, C-Class and G-Class: figures published in Thailand for the versions sold there
