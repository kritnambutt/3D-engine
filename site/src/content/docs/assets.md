---
title: All parts
description: How parts are made, what each file holds and how to add your own.
---

Import by path. `@kritnambutt/3d-engine-kit/assets/trees.js` is the file `src/assets/trees.js` in the repo. The names of all parts are in the lists `TREES`, `STYLES`, `PROPS`, `HOME`, `RADIOS`, `TOYS`, `RAIL`, `CAMP`, `NATURE` and `SKINS`, or in the [3D library](/library/).

![Track, a steam locomotive and a camp by day, by night and in the case-file style](../../../../docs/images/assets-rail.webp)

## Three layers

Every part is built from the inside out, and each layer is a named group. You can hide or replace one without touching the others, in Three.js or in a saved GLB.

| Layer | In a building | In a tree | In a person |
|---|---|---|---|
| `structure` | Columns, beams, floors, stairs | Trunk, branches | Bones, pose |
| `skin` | Walls, windows, roof | Leaves, flowers | Body, face, expression |
| `dressing` | Railings, air conditioners, water tanks, signs | | Hair, clothes, hat |

Vehicles have layers of their own: see [Show and hide layers](/vehicles/#show-and-hide-layers).

## Files

| Part | File | Page |
|---|---|---|
| Vehicles | `vehicles/` | [Vehicles](/vehicles/) |
| Characters | `characters/` | [Characters](/characters/) |
| Trees | `assets/trees.js` | [Trees](/trees/) |
| Buildings | `assets/buildings.js` | [Buildings](/buildings/) |
| Street and indoor props | `assets/props.js` | [Props](/props/) |
| Period rooms, radios, dolls | `assets/home.js`, `assets/radios.js`, `assets/toys.js` | [Period rooms](/rooms/) |
| Railway and camp | `assets/rail.js`, `assets/camp.js` | [Railway and camp](/railway/) |
| Rocks, leaves, grass | `assets/nature.js` | [Nature](/nature/) |
| Grass carpet | `assets/turf.js` | [Nature](/nature/) |
| City, rally and circuit tracks, weather, driver | `track/`, `look/`, `vehicles/driver.js` | [City, rain, rally and driver](/scenes/) |
| Surfaces | `assets/skins.js` | [Surfaces](/surfaces/) |
| Picture styles | `look/styles.js`, `look/ink.js`, `look/lens.js` | [Picture styles](/styles/) |

## More files

| File | What it holds |
|---|---|
| `assets/booth.js`, `assets/ledwall.js` | Trade-show booths, stages, light rigs and screens |
| `assets/wind.js` | Movement for flags, banners and leaves |
| `assets/shape.js` | Modelling tools shared by the furniture, radios, dolls, railway, camp and nature files |
| `look/fire.js` | Flames, smoke and steam: `createFire({ r, h })`, `createPlume({ rise })` |
| `assets/export.js` | `toGLB(group)` saves a part as GLB |
| `look/` | Sun, shadows, sky, show lighting, floor reflections, and [drawn styles](/ink/) |
| `struct.js`, `kit.js` | Buildings with floors and stairs you can walk on |
| `track/` | The [test course](/vehicles/#the-test-course): road, scenery and computer driver |

## Add a part

- **Tree or building style:** add one line to `TREES` or `STYLES`.
- **Prop:** add it to `PROPS`, shaped with the `Clay` tools `box`, `tube` and `quad`.
- **Surface:** the picture must have a licence that allows sharing it. Turn it into WebP with `tools/skins.py`, then add it to `SKINS`.

Run `pnpm run build` afterwards. The part appears in the library by itself.
