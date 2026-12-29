---
title: Trees, buildings, props and surfaces
description: How to place each kind of asset in a scene.
---

Import by path. `3d-engine/assets/trees.js` is the file `src/assets/trees.js` in the repo. The names of all parts are in the lists `TREES`, `STYLES`, `PROPS`, `HOME`, `RADIOS`, `TOYS`, `RAIL`, `CAMP`, `NATURE` and `SKINS`, or in the [3D library](/library/).

## Trees

```js
import { tree, forest } from '3d-engine/assets/trees.js';

scene.add(tree('mango'));

// many at once: position, size (s) and turn (a)
scene.add(forest([
  { id: 'coconut', x: 0, y: 0, z: 0, s: 1, a: 0 },
  { id: 'banana', x: 6, y: 0, z: 2, s: .9, a: 1.2 },
]));
```

Use `forest` for more than a few trees. It draws them together, which is much faster.

For a viewer who moves fast, such as a driver, use `grove` with the same list. Trees near the viewer are drawn in full, trees far away use a lighter shape, and trees out of view are skipped. Call it again when the viewer has moved or turned:

```js
import { grove } from '3d-engine/assets/trees.js';

const woods = grove(list);
scene.add(woods);
woods.update(x, z, yaw); // yaw is the direction of view; null means all around
```

## Buildings

Give a building its outline in metres. Any shape works.

```js
import { building, town } from '3d-engine/assets/buildings.js';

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

## Props

```js
import { prop, scatter } from '3d-engine/assets/props.js';

scene.add(prop('bench'));

// many at once: a turns the prop, s scales it, c sets its colour,
// and up, the direction the ground faces, tilts it to match a slope
scene.add(scatter([
  { id: 'cone', x: 0, z: 0 },
  { id: 'cone', x: 1.5, z: 0 },
  { id: 'plastic-chair', x: 4, z: 1, a: .6, c: 0xa31418 },
]));
```

## Period rooms, radios and dolls

Seventeen pieces for homes and public offices from the 1920s to 1950s (`HOME`), eight radios from the 1930s to 1950s (`RADIOS`) and six dolls (`TOYS`).

```js
import { home } from '3d-engine/assets/home.js';
import { radio } from '3d-engine/assets/radios.js';
import { toy } from '3d-engine/assets/toys.js';

const lamp = home('lamp-table', { on: 1 });
const set = radio('radio-keys', { on: 1, tune: .4 });
scene.add(home('bed-iron', { color: 1 }), lamp, set, toy('doll-bear'));

lamp.userData.power(0);   // switch off; 0 and up sets the brightness
set.userData.tune(.7);    // move the dial needle, 0 to 1
```

- `color` picks a colour set, counting from 0. The sets are in `colors` on each entry.
- Lamps and dials glow but do not light the room. Add a light at `lamp.userData.lightAt`.
- The back of `shelf-wall`, `curtain-pair`, `clock-wall`, `door-double`, `window-sash` and `lamp-goose` is at z = 0, so they sit flush against a wall. The mattress of `bed-iron` is .46 m high and its head is on the −z side.
- The top of the rod on `lamp-hang` is at y = .95. Raise the lamp until that point meets the ceiling.
- Set `clock-wall` with `home('clock-wall', { time: [10, 25] })`, or later with `clock.userData.time(10, 25)`.
- The frosted glass on `door-double` has no lettering. `door.userData.panes` gives both panes as `[x, y, z, width, height]`, so you can place your own sign.

![A room set up with these pieces](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/assets-rooms.webp)

## Railway and 1930s camp

Track, a wooden boxcar and a steam switcher from the 1920s to 1940s (`RAIL`), and seven camp pieces (`CAMP`): fire barrel, campfire, torch, oil lantern, shack, rolled bedroll and open bedroll.

```js
import { rail, track } from '3d-engine/assets/rail.js';
import { camp } from '3d-engine/assets/camp.js';
import { flicker } from '3d-engine/look/fire.js';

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

![Train and camp by day, by night and in the case-file style](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/assets-rail.webp)

## Rocks, leaves and grass

Twenty-two pieces (`NATURE`): 7 rocks, 8 leaves and twigs, 7 grasses and ground plants.

```js
import { nature, strew, meadow } from '3d-engine/assets/nature.js';

scene.add(nature('rock-moss'));
scene.add(strew([{ id: 'fern', x: 2, z: 1, a: .6, s: .8 }, { id: 'leaves-pile', x: 0, z: 1 }]));
scene.add(meadow({
  x: [-9, 9], z: [-14, 2], n: 900,
  mix: { 'grass-tall': 5, 'grass-dry': 2 },
  y: groundHeight,   // (x, z) => height of the ground
  skip: onPath,      // (x, z) => true where nothing should grow
}));
```

- Without `color`, `meadow` picks colours at random. Use `color: 0` for a lawn, or the tiles show as a patchwork.
- Grass sways in the same wind as flags and trees.
- 1,500 tall clumps plus 1,500 lawn tiles is several million triangles. That suits close shots. For wide views, lower `n` or cover only what the camera sees.

![A meadow with rocks and fallen leaves](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/assets-nature.webp)

## Surfaces

A skin is a Three.js material whose pattern is sized in metres, so you can put it on any mesh without UVs.

```js
import { skin } from '3d-engine/assets/skins.js';
import { PHOTOS } from '3d-engine/look/photos.js';
import { images } from '3d-engine/look/surface.js';

images(PHOTOS); // once, before making skins

const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), skin('plaza', { color: 0x888888 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
```

## More files

| File | What it holds |
|---|---|
| `assets/booth.js`, `assets/ledwall.js` | Trade-show booths, stages, light rigs and screens |
| `assets/wind.js` | Movement for flags, banners and leaves |
| `assets/shape.js` | Modelling tools shared by the furniture, radios, dolls, railway, camp and nature files |
| `look/fire.js` | Flames, smoke and steam: `createFire({ r, h })`, `createPlume({ rise })` |
| `assets/export.js` | `toGLB(group)` saves a part as GLB |
| `look/` | Sun, shadows, sky, show lighting, floor reflections, and [drawn styles](#drawn-styles) |
| `struct.js`, `kit.js` | Buildings with floors and stairs you can walk on |
| `track/` | The [test course](/vehicles/#the-test-course): road, scenery and computer driver |

## Picture styles

`look/styles.js` changes how every model in a scene looks with one name, then lets you adjust cars, people, buildings, plants and everything else separately. The models themselves stay as they are.

```js
import { createStyle } from '3d-engine/look/styles.js';

const style = createStyle(renderer, 'case');                // real case dread manga anime
style.tune('car', { line: 1.6, color: 2, tone: 0 });        // cars only: thick lines, vivid, no brown
style.tune(['building', 'plant'], { color: 0, tone: .9 });  // buildings and plants almost all brown
style.render(scene, camera, seconds);                       // every frame, instead of renderer.render
```

![The same scene in four settings](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/styles.webp)

| Setting | Range | Effect |
|---|---|---|
| `line` | 0–2 | Outline width, as a multiplier; 1 follows the style |
| `hatch` | 0–2 | Strength of the hatching, as a multiplier |
| `color` | 0–2 | How vivid the colours are, as a multiplier (`manga` has no colour to adjust) |
| `tone` | 0–1 | Tint towards brown: 0 keeps the real colours, 1 is brown only. Change the tint with `style.set({ toneC: 0x86684a })` |

- **Kinds:** `car` (motorcycles included), `person`, `building`, `plant` and `thing`. The engine's builders already mark their kind. For your own models, set `group.userData.kind = 'car'`. Without it, a model counts as `thing`.
- **For film scenes:** add fog, blur or depth of field with `style.use('case', { fog: .03, dof: [4, 6] })` or `style.set({...})`. The next section lists every setting. Call `style.cut()` at every scene change.
- **Keeping your settings:** `style.tunes` holds everything you adjusted. Save it as JSON and pass it back with `createStyle(renderer, 'case', { tunes })`. `style.reset('car')` goes back to the defaults.
- The library page has a style button for trying all of this on any item. It remembers your settings for each kind in the browser, and leaves out fog and the brushed border so you can see the whole item.
- This is a drawing made on screen, so a saved GLB keeps its real colours. Separate settings per kind draw the scene one more time per frame.
- After adding a style or a builder, run `pnpm run check:styles`.

## Drawn styles

`look/ink.js` turns a whole scene into a drawing. Models, materials and lights stay as they are: call `ink.render` where you would call `renderer.render`.

```js
import { createInk, INKS } from '3d-engine/look/ink.js';

const ink = createInk(renderer, INKS.manga);
ink.render(scene, camera, seconds); // every frame; the time makes the lines wobble
ink.set({ ...INKS.anime });         // change the style or any setting at any time
```

| Style | Look |
|---|---|
| `manga` | Black ink on paper: hatching that sticks to surfaces, solid black shadows, white outlines in the dark |
| `dread` | Ink horror in colour: a muted palette, blue-green shadows, fog and light beams |
| `case` | Case file: hand-drawn lines in brown, dark brown shadows, old yellowed paper and a brushed border, for true-crime or period stories |
| `anime` | Two or three flat tones, thin outlines, soft glow |

- **Light does the shading.** One lamp and little ambient light gives the heavy blacks of horror manga. An evenly lit room comes out almost white. `black` and `white` set how dark or bright a surface must be to turn solid.
- **One colour in a black-and-white picture:** `keep: [.45, .62]` keeps only colours more vivid than that range. Add `hue: [0, .05]` to keep a single hue, such as red.
- **Lines:** `line` is outline width, `hatch` is shading strength, `boil` is how many times a second the lines wobble (0 for still), and `edge` gives the frame a brushed border.
- **Anime accents:** `focus: [x, y, strength]` draws speed lines towards a point, `invert: 1` or `2` makes a black-and-white impact frame, and `glow` softens bright areas.
- **Per mesh:** `mesh.userData.ink = 'paper'` stays white even in shadow, such as a lit window. `'color'` keeps its real colour. `'ink'` is solid black. The lines on characters' faces already have it, from `rig.js`.
- It draws the scene two to four times per frame, so it is slower than a normal render. Measure the frame rate in large scenes.

### Fog, light and lens

`look/lens.js` adds these to any style through `ink.set({...})`. A setting you leave out is off. `dread` already turns on fog, beams and glow.

| Setting | What it does |
|---|---|
| `fog: .05` | Fog thickness per metre. `fogTop: 3` thins it with height (0 for even fog), and `fogC` is its colour |
| `beam: 1` | Light beams in the fog from the 6 strongest spot and point lights. The first 3 spotlights are cut by the shadows of people and objects, and take their colour from `light.map`, such as stained glass. Turn one light down or off with `light.userData.beam = 0` |
| `dof: [distance, 9]` | Depth of field. The distance is in metres, or a `Vector3` to keep in focus. The second number is the largest blur radius, in pixels at 1080 lines |
| `blur: .6` | Motion blur from the camera, moving objects and characters' limbs. The number is how much of the frame the shutter is open. Call `ink.cut()` at every scene change |
| `mute: .5` | Takes colour out. `cool` tints the shadows and `high` tints the bright areas |
| `bend: .1` | Curved wide lens, like a security camera. `tape: .8` looks like video tape, and `hole: .9` is a round peephole |

For smooth motion, move things on every frame: call `c.step(1 / 24)` at 24 frames per second. Moving a character on every second frame looks like stop motion.

![One character in the three styles](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/ink-styles.webp)

![Depth of field under a bed, a torch through slats, running in fog, and stained-glass light](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/ink-lens.webp)

## Add a part

- **Tree or building style:** add one line to `TREES` or `STYLES`.
- **Prop:** add it to `PROPS`, shaped with the `Clay` tools `box`, `tube` and `quad`.
- **Surface:** the picture must have a licence that allows sharing it. Turn it into WebP with `tools/skins.py`, then add it to `SKINS`.

Run `pnpm run build` afterwards. The part appears in the library by itself.
