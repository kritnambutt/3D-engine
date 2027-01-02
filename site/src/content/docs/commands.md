---
title: Commands
description: Build the library, check the cars and save parts as GLB.
---

These run inside a copy of the [3D-engine repo](https://github.com/kritnambutt/3D-engine). You don't need them to use the library in your own project.

```sh
git clone https://github.com/kritnambutt/3D-engine
cd 3D-engine
pnpm install
```

| Command | What it does |
|---|---|
| `pnpm run build` | Builds the 3D library, `dist/index.html`, the test drive, `dist/test-drive.html`, and the car parts page, `dist/car-parts.html`. Each is one file you can open directly |
| `pnpm run check` | Tests the picture styles, the railway and camp, then the door openings, cabin, driver's view and driving of every car, how cars come apart, then the test course and the characters. Takes about 12 minutes on a computer with 4 cores |
| `pnpm run check:drive` | Tests only the driving, in 30 to 60 seconds: 0–100, braking, cornering and drifting, next to published figures. Then the gears, the steering and driving on after a drift or hard braking |
| `pnpm run check:course` | Tests only the course, in under a minute: the computer drives two laps in every car without leaving the road or touching a rail. With *Steering help* on, a driver who never lifts off the gas must stay in the lane, and a careless one on the road. With it off, the car must get exactly what the driver presses. Auto Pilot must keep to its lane. Then it drifts every car into a rail to check that it can drive on |
| `pnpm run check:styles` | Tests only the picture styles: separate settings per kind of part, saving and restoring them |
| `pnpm run check:rail` | Tests only the train and camp, in about five seconds: sizes, a clear boxcar doorway, rods that never stretch, wheels that stay on the rail through curves, and repeatable fire |
| `pnpm run check:parts` | Tests only how cars come apart, in under a minute: the pieces of ten different cars must add up to the same car, every piece needs a name, all of them must return to their place, and stickers must lie on the surface. For every model, run `node tools/check-parts.mjs all`, which takes several minutes |
| `pnpm run check:driver` | Puts the driver and wipers in every car, in about a minute and a half: the hands must stay on the wheel, the arms must reach it, the helmet must clear the roof, the display must not hide the road, and the wipers must stay on the glass. |
| `pnpm run check:characters` | Tests only the characters, in about five minutes: skin, feet, hands and clothes in every pose and motion clip. To test only some, name them: `node tools/check-characters.mjs praew tawan` |
| `pnpm run check:anime` | Tests only the [anime parts](/characters/#anime-characters), in about 25 seconds: head shapes, eyeballs that stay in their sockets, lids that close, mouths that open, the nose, hair locks, hats over them, and hair that swings and comes to rest, also in GLB files |
| `pnpm run check:package` | Packs the library the way npm does, installs it in empty projects with the oldest and the newest supported Three.js, follows the [first scene](/start/first-scene/) page and the example in the agent skill, and opens both in a browser. Takes about a minute and needs [Playwright](https://playwright.dev/) |
| `pnpm run lint` | Runs ESLint on `src/` and `tools/` |
| `pnpm run format` | Rewrites files with Prettier. Existing sources stay as they are until a later format pass |
| `pnpm run lint` | Runs ESLint on `src/` and `tools/` |
| `pnpm run format` | Rewrites files with Prettier. Existing sources stay as they are until a later format pass |
| `pnpm run check:types` | Type-checks the grouped entry points |
| `pnpm run match <job.json> <folder>` | Measures a character against a [reference picture](/characters/#matching-a-reference-picture) with OpenCV |
| `pnpm run check:bikes` | Checks both detail levels, tyre contact, assembly and fleet rendering for all 15 bikes. |
| `pnpm run export:bikes` | Saves the 15 GLBs with named parts, an Explode animation and `specs.json` to `export/motorcycles/`. Pass IDs to export a subset. |
| `pnpm run export:cars` | Saves sample cars to `export/vehicles/` |
| `pnpm run export:characters` | Saves the characters to `export/characters/`, with skeleton, expressions and animations |
| `pnpm run export:assets` | Saves every other part to `export/assets/`. Run `pnpm run build` first |

## Save parts as GLB

For a single part, use the save button in the [3D library](/library/). Nothing needs to be installed.

To save many, use the export commands. Cars and other parts need [Playwright](https://playwright.dev/) with Chromium. Characters don't. For cars you can name the models you want:

```sh
node tools/export-cars.mjs toyota-hilux honda-civic
node tools/export-cars.mjs all
```

This also writes `vehicles.json`, with the size and physics values of all 203 cars.

## Work on this website

```sh
cd site
pnpm install
pnpm run dev
```

The Thai reference pages are made from `docs/*.md`, so change them there. A line such as `<!-- page: trees | description | part -->` in `docs/assets.md` starts a page of its own.

`pnpm run site:images`, run in the repo's main folder, renders the pictures on the front page and the overview of every group again. Run it after you add or change a part. To redo a few, name them: `pnpm run site:images hero night parts-props`. It needs Playwright.
