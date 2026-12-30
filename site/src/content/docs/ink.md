---
title: Drawn styles, fog and lens
description: Turn a scene into a drawing, then add fog, light beams, depth of field and motion blur.
---

`look/ink.js` turns a whole scene into a drawing. Models, materials and lights stay as they are: call `ink.render` where you would call `renderer.render`.

```js
import { createInk, INKS } from '@kritnambutt/3d-engine-kit/look/ink.js';

const ink = createInk(renderer, INKS.manga);
ink.render(scene, camera, seconds); // every frame; the time makes the lines wobble
ink.set({ ...INKS.anime });         // change the style or any setting at any time
```

| Style | Look |
|---|---|
| `manga` | Black ink on paper: hatching that sticks to surfaces, solid black shadows, white outlines in the dark |
| `dread` | Ink horror in colour: a muted palette, blue-green shadows, fog and light beams |
| `case` | Case file: hand-drawn lines in brown, dark brown shadows, old yellowed paper and a brushed border, for true-crime or period stories |
| `anime` | Two or three flat tones, thin outlines, soft glow, faces that are always lit, and a shade colour each for skin, hair and cloth |

- **Light does the shading.** One lamp and little ambient light gives the heavy blacks of horror manga. An evenly lit room comes out almost white. `black` and `white` set how dark or bright a surface must be to turn solid.
- **One colour in a black-and-white picture:** `keep: [.45, .62]` keeps only colours more vivid than that range. Add `hue: [0, .05]` to keep a single hue, such as red.
- **Lines:** `line` is outline width, `hatch` is shading strength, `boil` is how many times a second the lines wobble (0 for still), and `edge` gives the frame a brushed border.
- **Anime accents:** `focus: [x, y, strength]` draws speed lines towards a point, `invert: 1` or `2` makes a black-and-white impact frame, and `glow` softens bright areas.
- **Lit faces and shade colours (`anime` only):** `face: 1` keeps each face one bright sheet, with no nose or hair shadow across it. In a dark scene the whole face dims together. 0 turns it off. `shade: { skin, hair, cloth, dark, gear }` sets the colour of the shade on skin, hair, cloth, dark cloth and hard things. `null` uses one shade colour for the whole scene. A person standing in a building's shadow still has a bright face. Lines inside hair fade out when it is far away. This needs a version of the package newer than 0.6.0.
- **Per mesh:** `mesh.userData.ink = 'paper'` stays white even in shadow, such as a lit window. `'color'` keeps its real colour. `'ink'` is solid black. The lines on characters' faces already have it, from `rig.js`.
- **Your own models:** the engine's characters already mark their faces and shade groups. On other models, set `mesh.userData.shade = 'skin' | 'hair' | 'cloth' | 'gear'`, and `mesh.userData.face = 1` on a face mesh that looks towards +z. If the face and neck are one mesh, the top of `look/bright.js` shows what to do. `HAIR_RING`, in the same file, is the ring of light on hair.
- It draws the scene two to four times per frame, so it is slower than a normal render. Measure the frame rate in large scenes.

## Fog, light and lens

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

![One character in the three styles](../../../../docs/images/ink-styles.webp)

![Four faces in the anime style, before and after faces that are always lit](../../../../docs/images/characters-anime-light.webp)

![Depth of field under a bed, a torch through slats, running in fog, and stained-glass light](../../../../docs/images/ink-lens.webp)
