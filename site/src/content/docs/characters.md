---
title: Characters
description: Rigged characters with swappable outfits, faces and emotions, and motion from NVIDIA Kimodo.
---

Characters are built from the inside out, like the cars: bones first, then skin, then clothes. Poses are stored as joint angles, so one pose works on every character in every outfit. All of them are original designs, modelled in code. In the [3D library](/library/), the third tab has the ready-made characters and the fourth has every part, with buttons to show one kind at a time. From either one you can put your own character together.

## Quick start

```js
import { createCharacter } from '3d-engine/characters/rig.js';

const c = createCharacter('mint'); // a name from PEOPLE, or your own entry (see people.js)
scene.add(c.root);

c.play('walk');       // a pose from POSES
c.express('happy');   // an emotion from EMOTIONS
c.set({ top: 'tee', hair: 'short', hat: 'cap', colors: { top: 0x2f7d5b } }); // works while moving

c.step(dt);           // every frame, dt in seconds
```

`set` returns a promise that resolves when the new parts are ready, and it can change `shape` too. Pass the `make` of a `Maker` (see `maker.js`) to model in a worker: the page keeps running, and the old parts stay on screen until the new ones are ready.

Units are metres. x is the character's left, y is up, z is forward, and the origin is on the ground.

## Files

| File | What it holds |
|---|---|
| `people.js` | The ready-made characters, `PEOPLE`. A new character is one new entry |
| `skeleton.js` | Bones, proportions (`SHAPE`) and joint positions |
| `pose.js` | Poses (`POSES`), manners (`MANNERS`), hand shapes, IK, walking and running |
| `kimodo.js` | Reads motion from Kimodo |
| `body.js`, `head.js` | The body and head shapes, face shapes (`FACES`), noses (`NOSES`), and which bones each point follows |
| `face.js` | Eyes, eyebrows, mouths, wrinkles and emotions |
| `marks.js` | Manga-style marks: lines on the face, sweat drops, anger marks, hearts and steam |
| `hair.js`, `beard.js` | Hairstyles and facial hair |
| `sew.js` | Sewing patterns that the clothes share: shirt bodies, collars, trousers and skirts |
| `wear.js`, `outer.js` | Tops and bottoms, and the jackets worn over them |
| `gear.js`, `charm.js` | Shoes, hats and glasses, then jewellery, bags, tattoos and hand-held items |
| `mesh.js` | Turns shape formulas into meshes and cuts hems |
| `build.js` | Puts a whole character together, bound to its bones |
| `rig.js` | The character in Three.js |
| `glb.js` | GLB export |
| `maker.js`, `worker.js` | Modelling and GLB export in a worker. Without one, they run on the page |
| `parts.js` | Every kind and style of part in one list, read by the parts tab, the builder and the thumbnails |
| `studio.js` | The builder panel |
| `thumbs.webp`, `thumbs.json` | The thumbnails |

Everything except `rig.js` and `studio.js` is plain maths and runs in Node.

## Three layers

| Layer | Contents | Change it with |
|---|---|---|
| `structure` | 53 bones, plus 16 helper bones that turn by themselves (half-angle joints and skirts) | the character's `shape` |
| `skin` | Body, head, hands, eyes, eyebrows, mouth, cheeks, wrinkles | `skin eyes eyeC brows mouth lines face nose` |
| `dressing` | Hair, facial hair, and everything in `SLOTS` | `hair hairC beard outer top bottom shoes hat glasses earring necklace watch bracelet ring bag tattoo prop colors` |

- Clothes are grown from that character's own body shape, so they fit any proportions, and they follow the same bones as the body.
- Skin that is fully covered is removed, so it can't poke through. A hat presses the hair down under it.
- A jacket (`outer`) goes over any top. Its `cover` says where it hides the top, and that part of the top is removed. Watches and tattoos hide under long sleeves by themselves.
- Every skirt comes with shorts under it (`liner` in `sew.js`). Keep them. In a skirt, poses that spread or raise a leg switch to plain sitting or standing.

## Emotions

`EMOTIONS` has 29. Every style of eyes, eyebrows and mouth answers the same set, so swapping a part keeps its emotions.

- **13 everyday ones:** neutral, happy, laugh, sad, cry, angry, surprised, shy, scared, sleepy, think, wink and smug.
- **16 exaggerated ones, in manga style (`big`):** delight, burst, love, fluster, sulk, furious, sob, despair, shock, nervous, dizzy, deadpan, villain, haunted, uncanny and yuck.

An emotion's `marks` picks drawn lines and floating shapes from `MARKS` in `marks.js`, such as `{ hatch: 1, vein: 1.3 }`. The number is the strength. Every mark is a shape key, so it fades in and out and is saved in the GLB. Line colours follow the skin tone, in `tone()` in `build.js`. Dark skin gets lines lighter than the skin, and the checker measures that every line stands out on every colour in `SKIN`.

`c.control('lookLeft', 1)` drives single movements: blinks, four gaze directions, and the mouth shapes `aa ih ou ee oh`. They use the VRM names, ready for lip sync.

## Poses

| Field | Meaning |
|---|---|
| `r` | Joint angles in degrees, `[x, y, z]`, from the T-pose |
| `hands` | Left and right hand shape: `relax open flat fist point thumb peace grip`. With something in `prop`, the right hand grips by itself |
| `reach` | Where a wrist goes, relative to another bone and measured in upper-arm lengths, so palms meet on every body |
| `at(t)`, `dur` | A pose that moves in a loop |
| `legs`, `hip` | Sitting or leaning: where the feet go and how high the hips are, in leg lengths |
| `gait` | Walking or running. Feet are placed first and the knees follow, so they don't slide |

Feet are put on the ground for you. For sitting poses, `c.seat` is the seat height. A character's `manner` changes how it does the same pose: a grandfather stoops and takes shorter steps. The values are in `MANNERS`.

## Motion from Kimodo

[Kimodo](https://github.com/nv-tlabs/kimodo) by NVIDIA makes motion from a sentence. Our bones use the names of the SOMA skeleton that Kimodo exports, so its motion plays directly.

1. Make a file with a SOMA model: `kimodo_gen "A person waves hello" --duration 4 --output wave`
2. Try it: in the library, open a character, go to the last tab of the panel, pick the Kimodo button, and open the `.npz` file there.
3. Keep it: `node tools/kimodo.mjs wave.npz wave.json "Wave"`, then `c.play(openClip(data))` with the contents of `wave.json`.

- Kimodo needs an NVIDIA graphics card. Its docs give about 17 GB of memory, or under 3 GB with `TEXT_ENCODER_DEVICE=cpu`.
- Only the SOMA models work (77 or 30 joints). The SMPL-X model has a research-only licence, so leave it out.
- Kimodo only moves the bones. The skin weights and facial expressions come from this library.
- The clips in `clips/` are converted from the examples in the Kimodo repo (Apache-2.0). Each file names its source in `from`. Any clip you add must be free to share too.

## Add a style to the library

Add it to the table of its kind, such as `HAIR`, then run `pnpm run thumbs:characters` to draw its thumbnail. That takes about 3 minutes for everything, or name the kind: `node tools/character-thumbs.mjs hair`. It uses `sharp` from the `site` folder. If you forget, `check:characters` names the styles without a picture.

## Part sheets

`pnpm run sheets:characters` draws every style of every part, with its name and a count, into `export/characters/sheets/index.html`. It reads the same tables as the characters, so new parts appear when you run it again. It doesn't need a browser.

## Save as GLB

Use the save button in the library, or `pnpm run export:characters`. The file holds the skeleton, skin weights, expressions as shape keys, and every pose as an animation, and opens in Blender as it is. The helper bones are already recorded in every animation. If you animate by hand in Blender, turn each bone ending in `Half` by half of its joint's angle.

## Check

`pnpm run check:characters` takes two to three minutes on a 4-core computer. To test only some characters, name them: `node tools/check-characters.mjs mint leo`. It tests that bone weights are complete, surfaces have no holes, feet touch the ground, hands reach their target without sinking into the body, knees don't bend backwards, and inner layers stay under outer ones in every pose and clip, also with a jacket over different tops. It checks that trouser legs are separate below the crotch, that shirt hems don't hang between spread legs, and that bags don't sink into arms or legs. It also builds every style of every part and tests every emotion on each. Run it after adding a pose or an outfit.

## Not there yet

- Hair and cloth that swing with momentum. For now the legs push the skirt, and nothing else does.
- Toes, a separately moving tongue, and the inside of the mouth.
- Drivers in the cars and riders on the motorcycles.
