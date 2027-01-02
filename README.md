# 3D Engine

Ready-made cars, people, trees, buildings, trains, furniture, surfaces and lighting for [Three.js](https://threejs.org/), all in real metres.

```sh
npm install @kritnambutt/3d-engine-kit three
```

It is also the shared core for our own 3D projects. Projects take their parts from here instead of keeping their own copies. Fix or add something once, and every map and game that uses it gets the change.

**Documentation and live 3D library: https://3d-engine.yoplayground.com**

Used by [3D-map](https://github.com/kritnambutt/3D-map). Games can use it the same way.

## What is inside

| Part | Contents | Where |
|---|---|---|
| Surfaces | Asphalt, concrete, wood, grass, tiles, water, and more, tiled in real metres, so no UV work is needed | `src/assets/skins.js`, images in `textures/` |
| Trees | 20 kinds of trees and shrubs common in Thailand, and 6 for dense forest | `src/assets/trees.js` |
| Buildings | 8 styles that fit any outline and number of floors | `src/assets/buildings.js` |
| Props | Street furniture, lamps, signs, interior items, and structural parts | `src/assets/props.js` |
| Period rooms | Bed, dresser, table, chair, lamp, rug, curtains, office bench, wall clock, radiator, double door and more from the 1920s to 1950s, 8 radios with working dials, and 6 dolls | `src/assets/home.js`, `src/assets/radios.js`, `src/assets/toys.js` |
| Railway and camp | Track that follows any path, a wooden boxcar you can walk into, a steam switcher with moving rods, and a 1930s camp with a fire barrel, campfire, torch, lantern, shack and bedrolls. Flames, smoke and steam are animated | `src/assets/rail.js`, `src/assets/camp.js`, `src/look/fire.js` |
| Nature | 22 rocks, leaves and grasses that sway in the wind, placed one by one or as a whole meadow | `src/assets/nature.js` |
| Grass carpet | Real grass blades over any ground, light enough for kilometres of roadside | `src/assets/turf.js` |
| Trade-show parts | Booths, stages, LED walls | `src/assets/booth.js`, `src/assets/ledwall.js` |
| Vehicles | 203 car models you can drive, 15 motorcycle models and 5 cars from the 1920s to 1940s, built from the skeleton out. Any of the 203 cars comes apart into named pieces in the order it was put together, and any of them can wear race numbers and stickers | `src/vehicles/`, `src/vehicles/explode.js`, `src/vehicles/stickers.js` |
| Characters | 17 rigged characters: 14 cartoon ones, from a small child to grandparents, in a range of skin tones, and 3 in an anime style. Build your own on the library page: swap faces, hair, facial hair, layered outfits, jewellery, tattoos and hand-held items. Body muscle and fat are sliders too, for the whole body or for arms, shoulders, chest, abs, back and legs, with eight builds to start from. The neck, face fat and jawline have their own sliders, and by default the face follows the build. The face is made of muscles you can set by degree: mix several emotions, gaze and speech at once, or drag single sliders. Characters talk from Thai or English text, walk at any speed, look at each other and act out scenes written as plain data. 29 emotions to start from, 16 of them exaggerated manga faces with drawn lines and sweat drops, 27 poses, a standing posture you can tune per person, and motion clips from [NVIDIA Kimodo](https://github.com/nv-tlabs/kimodo). A [Colab notebook](tools/kimodo-poses.ipynb) makes new motions from text. Long hair swings as they move and in the wind. Anime faces are modelled too: eyeballs in real sockets, lids that close over them, and a mouth that opens | `src/characters/` |
| Sculpting in Blender | Scripts an agent uses to turn a design sheet into a Blender character: they measure the model against every view, sculpt head, neck and body in grey clay as one mesh with real eye hollows, give the arms and shoulders a full, sloping shape, model the hands from the fingers back to the wrist, with palm pads and nails, model bare feet whose toes stay flat on tiptoe, paint the skin on as a picture of its own, measure the clothes from that body, lay the hair in sheets cut to points, layer upon layer, fit the same outfit to different bodies, and add bones, walking, running and expressions. [From the prompt to the sheet to the model](https://3d-engine.yoplayground.com/sculpting/), with a character to take apart layer by layer | `.agents/skills/making-3d-characters/scripts/` |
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
| Drawn styles | Turns any scene into a brown hand-drawn case file, black-and-white ink manga, ink horror in muted colour, or flat-colour anime, without changing models or materials. Line, hatching, colour and brown tone can differ for cars, people, buildings and plants. Adds fog, light beams, depth of field and motion blur | `src/look/styles.js`, `src/look/ink.js`, `src/look/lens.js` |
| Light and sky | Sun, shadows, sky, baked light, show lighting, floor reflections | `src/look/` |
| Building kit | Walls, floors, stairs, and the walkable areas that go with them | `src/struct.js`, `src/kit.js`, `src/mesher.js` |
| Export | Save any part or car as GLB for Blender, Unity, Unreal, or Godot | `src/assets/export.js`, `src/vehicles/glb.js`, `src/characters/glb.js` |

![Three scenes in the five picture styles: real, case, dread, manga and anime](docs/images/styles-compare.webp)

![A pickup taken apart into its pieces: wheels, frame, cabin, body and roof](docs/images/car-parts.webp)

![One set of race stickers on a pickup, a race car and a small car](docs/images/car-stickers.webp)

![Anime characters: whole body, a face with different expressions, a head as a bare mesh, and hair swinging in a turn](docs/images/characters-anime.webp)

![Luna, sculpted in Blender by an agent from a design sheet: five views of the sheet, and below them the same views of the model](docs/images/luna-compare.webp)

![Luna standing, seen from the back, walking, running, and with six expressions](docs/images/luna.webp)

![Luna's face: sculpted in grey clay with eye hollows, its net of four-sided faces, then the same face with its skin, its eyes and two other skins](docs/images/luna-face.webp)

![Luna taken apart: body with head, eyes, hair, outfit and boots, then the layers of the hair, the outfit and one eye](docs/images/luna-apart.webp)

![The 14 cartoon characters](docs/images/characters-people.webp)

![Building a character on the library page](docs/images/characters-builder.webp)

![Eight builds, front and side: thin, no muscle, lean, dense, huge, paunch, chubby and heavy](docs/images/characters-builds.webp)

![The 14 cartoon characters, head and shoulders, before and after the new neck and jaw](docs/images/characters-neck.webp)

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

Use `createDriveAudio()` from `@kritnambutt/3d-engine-kit/audio/drive-audio.js` once per player. Call `setCar(model, rig.settings)` when changing cars, `wake()` on a user gesture, then `update(state, throttle, inside, distance)` after placing the camera each frame. Pass the driving state, signed throttle, cabin flag and camera distance in metres. Call `pause()` on blur and `dispose()` on teardown. Run `node tools/check-drive-audio.mjs` to check the fleet.

For racing, use `createRaceAudio()` from `@kritnambutt/3d-engine-kit/audio/race-audio.js`. Every car sounds like it has a race exhaust: more revs, a hard tone on the throttle, and pops when you lift off.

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

```sh
npm install @kritnambutt/3d-engine-kit three
```

This gets the newest version. You need Node.js 20 or later and Three.js 0.180 or later. `pnpm add`, `yarn add` and `bun add` work the same way. The [Install page](https://3d-engine.yoplayground.com/start/install/) covers Vite, Next.js, webpack and TypeScript.

Import by path. `@kritnambutt/3d-engine-kit/…` points at `src/…`. The grouped entries `@kritnambutt/3d-engine-kit/core`, `/assets`, `/characters`, `/vehicles`, `/look`, `/audio` and `/track` re-export the usual builders and carry TypeScript types. The old file paths still work.

```js
import * as THREE from 'three';
import { skin } from '@kritnambutt/3d-engine-kit/assets/skins.js';
import { tree } from '@kritnambutt/3d-engine-kit/assets/trees.js';
import { building } from '@kritnambutt/3d-engine-kit/assets/buildings.js';
import { MODELS } from '@kritnambutt/3d-engine-kit/vehicles/models.js';
import { buildRig } from '@kritnambutt/3d-engine-kit/vehicles/rig.js';
import { PHOTOS } from '@kritnambutt/3d-engine-kit/look/photos.js';
import { images } from '@kritnambutt/3d-engine-kit/look/surface.js';

images(PHOTOS); // load the surface textures

const scene = new THREE.Scene();
scene.add(tree('mango'));
scene.add(building('shophouse', [[0, 0], [16, 0], [16, 12], [0, 12]], { floors: 4, seed: 3 }));

const car = buildRig(MODELS['toyota-hilux'], { c: 0xeef0ef, met: .1 });
car.pose({ steer: .3, doors: { doorFL: 1 } }); // turn the wheels, open the front left door
scene.add(car.root);
```

Build the project into one HTML file. The helper needs esbuild (`npm install -D esbuild`). It also makes sure that only one copy of Three.js ends up in the page:

```js
import { bundle, page } from '@kritnambutt/3d-engine-kit/bundle';
page(await bundle('src/main.js'), 'src/index.html', 'dist/index.html'); // the HTML needs a /*APP*/ marker inside a <script>
```

Units are metres. For places and props, x is east, y is up, and z is south. For vehicles and characters, x is their left, y is up, and z is forward.

Outside JavaScript, use the GLB files instead of the code.

### Work with Claude, GPT or Gemini

The repo has an agent skill, a guide that coding agents load by themselves when you ask for a character: [.agents/skills/making-3d-characters](.agents/skills/making-3d-characters/SKILL.md). Codex, Gemini CLI and Google Antigravity read that folder. Claude Code reads `.claude/skills/`, which links to it. In this repo there is nothing to set up.

The skill covers two ways to make a character:

- **Put one together in code** from the parts of this library, for Three.js.
- **Sculpt one in Blender** from a design sheet. The agent measures its model against every view and corrects it, with 90 out of 100 as the goal. It starts in plain grey clay: head, neck and body in one piece, with the proportions of a cartoon head: a low skull under thick hair, a brow ridge, real eye hollows, and a nose and lips that stand out from the side. The hands are made from the fingers, whose lines run back to the wrist as the palm, and they close into the palm when she runs. They have palm pads and real nails, oval unless you ask for round, square, almond or point. The bare feet are sculpted flat, with heel, arch and toes, and the toes stay on the ground when the heel lifts. Shoes are built round them afterwards. The skin is a picture painted on afterwards, so one sculpt can wear several, and the clothes take their shape from the body. Hair starts as wide sheets that are cut into pointed tips and laid in layers, never as one lump. Eyes are thin layers in the sockets. Clothes, shoes and hair come off and fit other characters. Ask for it like this: "Sculpt this character in Blender from the sheet in ~/designs/mina.png. Keep going by yourself until it is about 90% alike in every view." The [sculpting page](https://3d-engine.yoplayground.com/sculpting/) shows Luna: the sheet she was made from, the scores she reached, and every part of her to take apart. No sheet yet? [This prompt](.agents/skills/making-3d-characters/references/sheet-prompt.md) makes an image model draw one whose views agree with each other.

The npm package has the skill since 0.7.0, and the Blender part from the first version after that. To use it in your own project, copy it once:

```sh
mkdir -p .agents/skills .claude/skills
cp -R node_modules/@kritnambutt/3d-engine-kit/.agents/skills/making-3d-characters .agents/skills/
ln -s ../../.agents/skills/making-3d-characters .claude/skills/
```

### Change the engine and a project together

Keep the two folders side by side and run `pnpm install` in both:

```
hobby/
  3D-engine/
  3D-map/      or a game
```

Then run `pnpm link ../3D-engine` in the project. It now uses the folder itself, so a change in the engine shows up at the project's next build. Nothing has to be published. `pnpm unlink @kritnambutt/3d-engine-kit` goes back to the installed version.

Up to version 0.5 the package was called `3d-engine` and came from GitHub. To move a project to a newer version, install `@kritnambutt/3d-engine-kit` and change `3d-engine/…` to `@kritnambutt/3d-engine-kit/…` in its imports.

## Commands

| Command | What it does |
|---|---|
| `pnpm run build` | Builds the library page, `dist/index.html`, the test drive page, `dist/test-drive.html`, and the car parts page, `dist/car-parts.html` |
| `pnpm run check` | Checks every car: nothing blocks the door openings, and the cabin is closed. No wheel, shock absorber, frame, or gap may be visible from the seats, through the glass, or with the doors or tailgate open. From the driver's seat, the road ahead must be in view and the live speed and gear must be readable. Then runs `check:parts`, `check:drive`, `check:course` and `check:characters`. Takes about 12 minutes on a computer with 4 cores |
| `pnpm run check:rail` | Checks the train and camp: sizes, clear boxcar doorway, rods that never stretch, wheels that stay on the rail through curves, and repeatable fire |
| `pnpm run check:styles` | Checks the picture styles: every setting is in range, each builder marks its kind, and adjusting one kind leaves the others alone |
| `pnpm run check:parts` | Takes ten different cars apart: the pieces must add up to exactly the same car, every piece needs a name in Thai and English, all of them must return to their place, and stickers must lie on the surface. Takes under a minute. `node tools/check-parts.mjs all` does all 203 cars in several minutes |
| `pnpm run check:drive` | Drives every car without a browser: 0–100, braking, cornering, drifting, and handbrake turns, next to published figures. Then drives all 203 cars with key presses: none may slide unless the handbrake is pulled, or change between D and R while rolling. The steering wheel must reach full lock at any speed, and after a drift or hard braking the car must drive on. Tyres may smoke only in a drift or under hard braking. Takes 30 to 60 seconds |
| `pnpm run check:aero` | Fits the track kit to every car: no part may sink into the body or hang too low, the front tyres must clear it at full lock, and the splitter must not touch the road under full braking |
| `pnpm run check:driver` | Puts the driver and wipers in every car: the hands must stay on the wheel, the arms must reach it, the helmet must clear the roof, the display must not hide the road, and the wipers must stay on the glass |
| `pnpm run check:course` | Has the computer drive two laps of the test course in every car: none may leave the road or touch a rail. With steering help on, a driver who never lifts off the gas must stay in the lane, and with it off the car must get exactly what the driver presses. Auto Pilot must keep to its lane. Then drifts every car into a rail, and it must be able to drive on. Also checks that nothing sticks out over the road and that a car parked on a slope sits on the ground and doesn't roll away. Takes under a minute |
| `pnpm run check:characters` | Checks every character without a browser, in about five minutes: skin follows the bones without holes, feet touch the ground, and clothes stay over the body in every pose and motion clip. Also builds every hairstyle, face part and outfit, and tries jackets over different tops and every body build. Runs `check:anime` first. To check only some characters, name them: `node tools/check-characters.mjs praew` |
| `pnpm run check:anime` | Checks the anime parts in about 25 seconds: the shape of the heads, eyeballs that stay in their sockets, lids that close, mouths that open, the nose, hair locks, hats over them, and hair that swings, comes to rest and never jumps, also in GLB files |
| `pnpm run match <job.json> <folder>` | Compares a character with a reference picture: locks a camera to it, renders the character and measures the outline of each part with OpenCV. How to write the job is on the [Characters page](https://3d-engine.yoplayground.com/characters/#matching-a-reference-picture). Needs Playwright and `pip install opencv-python-headless numpy` |
| `pnpm run check:bikes` | Checks both detail levels, tyre contact, assembly and fleet rendering for all 15 bikes. |
| `pnpm run export:bikes` | Saves the 15 GLBs with named parts, an Explode animation and `specs.json` to `export/motorcycles/`. Pass IDs to export a subset. |
| `pnpm run export:cars` | Saves sample cars to `export/vehicles/`. Add `all` for every model, or a model id. Also writes `vehicles.json` with the dimensions and physics values of all 203 cars |
| `pnpm run export:characters` | Saves the characters to `export/characters/`, with their skeleton, expressions and animations. Doesn't need a browser |
| `pnpm run thumbs:characters` | Redraws the small pictures of character parts on the library page. Run it after adding a style. Needs the packages in `site/` |
| `pnpm run sheets:characters` | Draws every character part with its name and a count into `export/characters/sheets/`. Doesn't need a browser |
| `pnpm run export:assets` | Saves every other part to `export/assets/`. Run `pnpm run build` first |
| `pnpm run site:images` | Renders the pictures of the documentation site from the parts themselves. Add names to render only some, such as `tile-trees` or `look-street-case`. Needs Playwright and the packages in `site/` |
| `pnpm run check:package` | Packs the library the way npm does and installs it in empty projects, with the oldest and the newest supported Three.js. In each one it follows the steps of the first scene page, then the example in the agent skill, and opens both in a browser. Takes about a minute. Needs Playwright |
| `pnpm run lint` | Runs ESLint on `src/` and `tools/` |
| `pnpm run format` | Rewrites files with Prettier. Existing sources are not reformatted yet, so a later pass can land on its own |
| `pnpm run check:types` | Type-checks the new grouped entry points |
| `python tools/skins.py <folder>` | Turns texture zips from Meshy into `textures/*.webp` |

`export:cars` and `export:assets` need Playwright with Chromium. GLB files and `dist/` are not on GitHub because they can be rebuilt.

A car's GLB is a tree of parts with pivots in the right place, named materials, physics values, and 4 animations: OpenDoors, Steer, Suspension, and Drive.

## Documentation site

The site is in `site/` and is built with [Astro Starlight](https://starlight.astro.build/). To see it while you edit, run `pnpm install` here, then `cd site`, `pnpm install` and `pnpm run dev`. The Thai reference pages are made from `docs/*.md`, so edit them there.

Every push to `main` is deployed to the Raspberry Pi by GitHub Actions. See [deploy/README.md](deploy/README.md).

## Release a version

The library is on npm as [@kritnambutt/3d-engine-kit](https://www.npmjs.com/package/@kritnambutt/3d-engine-kit). To release a new version:

1. Merge everything the version needs into `main`.
2. Open [Publish to npm](https://github.com/kritnambutt/3D-engine/actions/workflows/publish.yml), choose **Run workflow** and type the new version, for example `0.7.1`. Without the approval box ticked, it only shows the plan.
3. Run it again with the box ticked. A published version can never be changed.

GitHub Actions checks the library, publishes it, then writes the version to `package.json` on `main` and adds the tag. You don't edit either by hand. There is no password or token to keep: npm trusts [publish.yml](.github/workflows/publish.yml) in this repo by its file name, so don't rename it.

## What belongs here

- **Here**: anything a second project could use, such as a tree, a surface, a car, or a lighting effect.
- **In the project**: anything tied to one place or one game, such as a building's dimensions, a booth layout, or game rules.

The engine never imports from a project. How to add parts is described in `docs/assets.md`, `docs/vehicles.md`, `docs/scenes.md`, `docs/car-parts.md`, `docs/characters.md` and `docs/sculpting.md` (in Thai).

## Accuracy

- Car length, width, height, and wheelbase come from published figures for 182 models. The other 21 are estimates, marked `estimate` in `vehicles.json`.
- Body shapes are modelled by hand to resemble each car. They are not manufacturer CAD and carry no logos. Most cars share a base shape for their type. Eleven Toyota models (`src/vehicles/detail/`) follow points measured from press photos and walk-around videos: about 5–15 mm off on average at the measured points, 2–4 cm at the worst ones (the Fortuner and GR Yaris have no final check yet). Seven Mercedes-Benz models follow points measured from press photos: outlines about 7–12 mm off on average, up to about 5 cm at the worst lower bumper corners. Four Tesla models now have photo-referenced, model-specific exterior geometry, lighting and wheels; their accuracy is provisional and several photo comparisons exceed the Toyota tolerances. The Porsche 718 Cayman GT4 follows points measured from three studio images of one car: outlines about 4 mm off those images on average, 2 cm at worst. Its cabin (`src/vehicles/detail/porsche-718-cabin.js`) follows one image of the interior, with the parts seen there placed to within about 2 cm. Neither has been checked against photos of a real car, and its underside, bays and the cabin parts outside that image are estimates. The Porsche 911, Taycan, Macan and Cayenne Electric follow points measured from six studio images of each car, with outlines about 5–12 mm off on average and 4–9 cm at the worst lower edges. They share one cabin (`src/vehicles/detail/porsche-cabin.js`) matched by eye to pictures and videos. The Porsche 917 KH follows points measured from photos of real cars, with outlines about 14–16 mm off five of them on average and about 6 cm off a sixth, taken from behind. Seven Honda models (CR-V, Civic, HR-V, City, e:N2, Avancier and Step WGN) follow points measured from four to nine of the maker's own pictures of each car, with outlines about 4–8 mm off on average and 3–6 cm at the worst points; their cabins are matched by eye. Three Isuzu models (D-Max, V-Cross and MU-X) follow points measured from seven angles of the maker's turntable pictures, with outlines about 8–9 mm off on average and 4–7 cm at the worst points; they share one cabin matched by eye. Four Ford models (Ranger Wildtrak, Ranger Super Duty, Everest Platinum and Bronco Basecamp) follow points measured from studio pictures or photos of real cars, with outlines of three of them about 4–7 mm off on average and 3–6 cm at the worst points; the Super Duty has point checks only, about 1 cm off on average. Five Mitsubishi models (Triton, Pajero Sport, Xforce, Xpander Cross and Pajero) follow points measured from three of the maker's studio pictures of each car, with outlines about 1–7 mm off on average and 4 cm at the worst point; they share one cabin file matched by eye. Five GWM models (Haval H6, ORA Good Cat, ORA 5 Plus, Tank 300 and Tank 500) follow points measured from five to eight photos of real cars, with outlines about 5–11 mm off on average and 3–7 cm at the worst points; they share one cabin file matched by eye. Lamps, creases and small parts are simplified. The Alphard interior (`src/vehicles/lounge.js`) is matched by eye; other cabins are generic with Tesla-specific layout/control overrides. The motorcycles use published wheelbases, seat heights and tyre sizes. Bodywork and hardware are estimated from reference photos.
- Driving: 37 models use published engine, gearbox, tyre, and weight figures, with sources in `src/vehicles/specs.js`. The other models, and every car's springs, dampers, and tyre grip, are estimates. `platform(m).from` marks each value `s` (published) or `e` (estimate).

## Credits

- **Surface textures**: [Meshy free texture library](https://www.meshy.ai/textures), sourced from ambientCG and others, CC0 1.0
- **Vehicle structure and field names**: based on [Vehicle Fundamentals](https://vehicle-fundamentals.prototypeeverything.com/) (code under MIT-0). All geometry here is our own
- **Character motion clips** (`src/characters/clips/`) and bone names: converted from the examples of [Kimodo](https://github.com/nv-tlabs/kimodo), © 2026 NVIDIA, Apache-2.0. The characters are our own designs
- **Always-lit face and swinging hair**: worked out after reading [anime-pilot](https://github.com/andrewtdiz/anime-pilot) by Andrew DiZenzo, MIT. The code, the numbers and the drawings here are our own.
- **Car dimensions**: Wikipedia articles of each model. Toyota Alphard: Toyota Thailand's published figures (the 1.95 m height includes the antenna). Mercedes-Benz GLE, C-Class and G-Class: figures published in Thailand for the versions sold there

## Licence

[MIT](LICENSE): use it, change it, and sell what you make with it. Keep the licence text with the code. The motion clips in `src/characters/clips/` are under Apache-2.0, and the surface pictures and sound recordings are CC0.

Car and brand names belong to their owners. This project is not connected to any car maker.
