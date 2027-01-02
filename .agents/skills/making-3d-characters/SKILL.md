---
name: making-3d-characters
description: Use when making, sculpting, dressing, rigging, animating, colouring or exporting a character, in Blender or with @kritnambutt/3d-engine-kit in the 3D-engine repo. Use it whenever someone gives a design sheet, turnaround or picture of a character and wants a 3D model of it, or says it doesn't look like the design. Covers the cartoon style (Japanese anime), sculpting in grey clay first, real eye hollows, one body from head to toes, hands, nails, feet, the skin as its own texture, measuring against the sheet and correcting until 90% alike, hair in real locks, clothes, shoes and hair that come off and fit another character, bones, swinging hair and cloth, idle, walk, run, expressions, cel shading, new faces, presets. Also Thai requests such as ปั้นตัวละคร, ปั้นโมเดล, สไตล์การ์ตูน, ตัวละครอนิเมะ, ปั้นตามแบบ, ยังไม่เหมือนแบบ, ปั้นใน Blender, โครงหน้า, โพรงตา, เบ้าตา, คิ้ว, มือ, อุ้งมือ, เล็บ, เท้า, แขน, ดินเทา, เท็กซ์เจอร์ผิว, ใส่กระดูก, ผมพลิ้ว, สีหน้า, ท่าเดิน, ท่าวิ่ง, เพิ่มทรงผม, ผมเป็นช่อ, เปลี่ยนชุด, ทะลุ.
---

# Making 3D characters

## Two ways: choose first

| The person wants | Way |
|---|---|
| A model that looks like **their design**: a sheet, a turnaround, a picture, "ปั้นตามแบบ", anything in Blender | **Sculpt it in Blender.** Next section |
| A character that lives in a page or a game made with this kit, put together from its parts | **The kit.** From "The kit" on |
| A new hairstyle, face or preset in the 3D-engine repo | The kit, then [references/adding-parts.md](references/adding-parts.md) |

If both could fit and there is a design to match, sculpt. The kit's parts are shared by all its people, so a kit character stops at "similar".

"สไตล์การ์ตูน" or "cartoon style" means the Japanese anime look, not the kit's plain cartoon head.

## Sculpting a design in Blender

Read [references/cartoon-style.md](references/cartoon-style.md) (how it must look) and [references/blender.md](references/blender.md) (how to do it) before the first line. The scripts do the heavy work, so don't write your own versions of them:

| Script | Does |
|---|---|
| `scripts/sheet.py` | Cuts the sheet into views at one scale, reads sizes and colours, says how far the sheet can be followed at all, **scores the model per view and says what to fix next** |
| `scripts/fit.py` | The last few units: pushes the finished shape towards all views at once, adds the missing pen lines and the soft light. Not a replacement for the tables |
| `scripts/toon_kit.py` | Hair in locks, cloth, painted materials, shadows, pictures. Runs in Blender |
| `scripts/head.py` | The head with the proportions of a cartoon head (`head.cartoon`): low skull, brow ridge, eye hollows with sockets, a nose and lips that stand out, chin, ears, and how lids and lips move |
| `scripts/body.py` | The bare body with that head as one mesh, from tables: no seams between head, neck, trunk, arms, hands, legs and feet. Hands with a loop at every joint, full pads in the palm and a thumb out of its side |
| `scripts/foot.py`, `scripts/nails.py` | The bare foot, flat or with its heel up, always with flat toes. Nails on fingers and toes: oval, round, square, almond or point |
| `scripts/eyes.py`, `scripts/mouth.py` | Eyes in flat layers inside the sockets, with the iris only at the front of the eye, brows, lip line, teeth and tongue, all expressions as shape keys |
| `scripts/skin.py` | The skin: lays the sculpt out flat and paints a picture on it, one per character. Save it, paint over it, load it |
| `scripts/face_paint.py` | A quick drawing of eyes and mouth from the numbers, to compare with the sheet before the first build |
| `scripts/wear.py` | Puts that body into the scene, lets clothes take their shape from it, takes clothes, shoes and hair off and fits them to another body |
| `scripts/parts.py` | **Hair sheets cut into pointed tips (`panel`)**, pony and twin tails, puffed sleeves, pleats, frills, bows, shoes |
| `scripts/starter.py` | A whole simple character. Copy it and change its tables |
| `scripts/swing.py` | Bones, swinging hair and cloth, idle, walk, run, smile, laugh, expressions; compares a gait with a reference clip |
| `scripts/hold.py` | A drawn pose as a movement: hands that hold a thing, a planted or pivoting foot, a seat, things and threads with their own bones, and how deep a hand sinks into what it holds |
| `scripts/touch.py` | Keeps hair, cloth and arms out of each other in motion, **and measures what still passes through and what jumps** |
| `scripts/run.py` | Runs all of these in the installed Blender when `pip install bpy` doesn't work |
| `scripts/apart.py` | Shows how it is built: grey clay with and without triangles, a hand and a foot close, every lock in its own colour, hair and eyes pulled apart |

0. No sheet yet, only an idea? [references/sheet-prompt.md](references/sheet-prompt.md) has a prompt for an image model that makes a sheet whose views agree with each other. That decides how far the likeness can go.
1. Look at the sheet, write `job.json`, run `sheet.py cut` and `sizes`, then read every part off `sheet.py grid` enlargements before you build. That saves more rounds than anything else.
2. **Sculpt in plain grey first: head, neck and body as one mesh.** Real hollows for the eyes under a brow ridge, a pointed nose, lips on a muzzle so the mouth shows from the side, chin. **The skull is low: the hair makes the head big** (`head.cartoon`). Look at it from the front, 35° and the side, with and without triangles (`python build.py clay`), until the grey face is a face without any eyes in it.
3. Set the numbers of the eyes and the mouth and compare them with the sheet on their own. **Then the skin, as a picture of its own** (`skin.LOOK`): the same sculpt can wear another one. Then the clothes, measured from that body (`wear.Drape`), **the hair sheet by sheet: a wide curved sheet from the crown, its hem cut into pointed tips, the next sheet on top** (`parts.panel`), each part in its group.
4. **Build, score, look, fix, again**, until `score` says GOAL MET (90 or more in every view, and for the face and the eyes on their own) **and** the look-by-eye list at the end of cartoon-style.md is all yes. Do this alone. A first version is a start, not a result, and nobody wants to be asked after each round. **If there is a larger picture of the face, score the head against that one too** (blender.md): on a full-body sheet the face is so small that a wrong one scores 90. When every part is in its place, run `fit.py all`, then look at every seam enlarged. blender.md says what to do when the number stops rising, and when stopping below 90 is right.
5. Put it into the person's open Blender through Blender MCP, in a scene of its own. Never touch their scenes.
6. Bones and movement, if they want it to move: [references/rigging.md](references/rigging.md). It is done when `touch.py` finds nothing that passes through and nothing that jumps, in every action.
7. Report the real numbers of the last score, what still differs, and what you made up because the sheet didn't show it.

What goes wrong most often: a tall skull with thin hair on it, a profile as flat as a real face, a face like an egg (the jaw needs its corner), a smooth face with holes for eyes (no brow, no hollows: look at it in grey), a head set on the neck like a ball, a body put together from tubes, arms as thin as sticks with a ball for a shoulder, a flat palm without pads, hands without nails, a foot like a block without toes, or like a hand with long thin ones (sculpt it bare and flat before the shoe), a hump on the instep, a heel like a ball with no cord above it, toes that leave the ground when the heel goes up, round irises, an iris that shows full from the side (only a sliver at the front edge, white behind it), lash spikes, empty air between fringe and forehead, hair that is one lump or one piece with lines painted on it, hair ends that are blunt or all alike, hair in stripes of many colours, flat cloth, stiff fork-like fingers, a thumb that lies in one plane with the other fingers, fingers that bend backwards when the hand closes, an eye or mouth that disappears from the side. Look for these in every round, the score doesn't see them.

## The kit

Kit characters are built from formulas. There are no model files. You pick parts by name, then drive one object, `c`.

The anime look has two halves, and it needs both:

1. **Parts** give the shape: an anime head, eyes, eyebrows, nose, mouth, hair and body, used as one set.
2. **The picture style** gives the colour: flat tones, outlines, a face that is always lit. It is `createStyle(renderer, 'anime')`, drawn with `style.render`.

`@kritnambutt/3d-engine-kit/<path>` is `src/<path>` in the 3D-engine repo.

### A whole scene

```js
import * as THREE from 'three';
import { createCharacter } from '@kritnambutt/3d-engine-kit/characters/rig.js';
import { PEOPLE } from '@kritnambutt/3d-engine-kit/characters/people.js';
import { createStyle } from '@kritnambutt/3d-engine-kit/look/styles.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);

// One strong light and a weak sky. The style turns the difference into flat tones.
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9d3e0);
scene.add(new THREE.HemisphereLight(0xe6eff5, 0x9a9284, 1.1));
const sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
sun.position.set(-3, 6, 5);
sun.castShadow = true;
scene.add(sun);

// Start from a ready-made person and change what should differ.
const c = createCharacter({
  ...PEOPLE.praew, name: 'Rin', hair: 'layer', hairC: 0xcfd3e6, eyeC: 0xc04a5a,
  top: 'hoodie', bottom: 'shorts', shoes: 'sneaker', colors: { top: 0x3a4a7a, bottom: 0x24262c },
});
scene.add(c.root);
c.play('wave');
c.feel({ happy: .8 });
c.wind([7, 0, 0]);

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 100);
camera.position.set(.5, 1.4, 2.4); // head to hips. Whole body: (.8, 1.1, 4.4), looking at y .85
camera.lookAt(0, 1.25, 0);

const style = createStyle(renderer, 'anime');
let last = 0;
renderer.setAnimationLoop(ms => {
  const t = ms / 1000;
  c.step(Math.min(t - last, .1)); // seconds, on every frame
  last = t;
  style.render(scene, camera, t); // in place of renderer.render
});
```

### Parts

| Field | Anime set | Notes |
|---|---|---|
| `face` | `anime`, `animeCool` | `animeCool` is sharper and longer, for young men |
| `eyes` | `anime`, `animeCool` | real sockets with eyeballs inside. The lids are skin that moves |
| `brows`, `mouth`, `nose` | `anime`, `anime`, `tiny` | the mouth opens on an anime head, and is only a line on others |
| `hair` | `layer`, `flow`, `twin`, `tousle` | bob, long, twin tails, short and messy |
| `shape` | `{ anime: 1 }` | the anime body. Add it to the `shape` of a person who isn't anime |
| clothes | `top: 'frill'`, `top: 'pinafore'`, `shoes: 'doll'` | two dresses, worn with `bottom: null`, and strap shoes |

Ready-made anime people: `praew`, `tawan`, `mook`. Every other part (clothes, hats, glasses, bags) works on anime heads too.

List every id of every part, with the current tables:

```sh
node --input-type=module -e "import { PARTS, options } from '@kritnambutt/3d-engine-kit/characters/parts.js'; for (const p of PARTS) if (p.list) console.log(p.key + ':', options(p).map(o => o.id).join(' '))"
```

Other fields: `skin`, `hairC` and `eyeC` are hex colours. Eyebrows take a tone of the hair, and `browC` replaces it. `colors` holds `top`, `top2`, `bottom`, `outer`, `shoes`, `hat` and so on, where `2` is the second colour of that piece. `shape` holds sizes such as `{ h: 1.62 }` in metres. `tune` nudges a style from −1 to 1, such as `{ eyeSize: .4, hairLong: .5 }`.

### Driving a character

| To | Call |
|---|---|
| Show one emotion | `c.express('sob')` |
| Mix emotions | `c.feel({ happy: .6, shy: .3 })` changes only the ones you name. `c.feel(null)` clears them |
| Move one face muscle | `c.dial({ smile: .9, 'browUp.L': 1 })` |
| Strike a pose | `c.play('wave')`. Set the emotion after it, because some poses bring their own |
| Walk or run | `c.walk(1.4)` in metres per second, `0` stops. `c.go([x, z])` walks to a place |
| Look at something | `c.lookAt(x)`, where `x` is an `Object3D`, a point `[x, y, z]` or another character. `null` stops |
| Talk | `c.say('Hello!')`, Thai or English |
| Change parts while it moves | `await c.set({ hair: 'twin', eyeC: 0x5c7f56 })` |
| Blow the hair | `c.wind([7, 0, 0])` in metres per second. 3 hardly shows, 7 is clear, 12 is strong. `null` for still air |
| Swing the hair less | `c.link({ hair: .5 })`, `0` keeps it still |
| Save and restore | `const saved = c.save()`, then `createCharacter(saved.who)` and `await c.load(saved)` |

Emotions: `happy laugh sad cry angry surprised shy scared sleepy think wink smug`. Stronger ones, drawn like manga: `delight burst love fluster sulk furious sob despair shock nervous dizzy deadpan villain haunted uncanny yuck`.

Hair that hangs swings by itself, in every picture style. Emotions, blinking, speech and `dial` move the lids, eyeballs and mouth by themselves.

### Changing the anime style

`style.set({ ... })` changes these for the whole picture:

- `face: 0` turns the always-lit face off. `1` is on.
- `shade: { ...INKS.anime.shade, skin: 0xe8b0a0 }` changes the colour of the shade. The groups are `skin`, `hair`, `cloth`, `dark` (dark cloth) and `gear` (hard things). `INKS` is in `look/ink.js`.

### More

- **How the sculpted kit face works, and a new eye style:** [references/face-parts.md](references/face-parts.md)
- **Moving a kit character towards a reference picture:** [references/matching-a-picture.md](references/matching-a-picture.md)
- **Anime shading on a model that isn't from this kit:** [references/own-models.md](references/own-models.md)
- **A new hairstyle, eye, face or preset in the 3D-engine repo:** [references/adding-parts.md](references/adding-parts.md)
- **Everything else** (body, muscles, scripts for several characters, GLB): the [Characters page](https://3d-engine.yoplayground.com/characters/), or `docs/characters.md` in the repo

### Look before you finish

Take a picture from the front, from the side and from about 35°, with a calm face and two strong emotions, and look at each one. Most mistakes with characters are visible and raise no error.

A browser without a GPU draws only a few frames a second. For each picture there, call `c.step(1 / 60)` 90 times and render once.

### Common mistakes with the kit

| Mistake | What happens | Do this |
|---|---|---|
| `c.update(dt)`, or milliseconds | An error, or hair and poses that jump | `c.step(dt)` in seconds, on every frame |
| `renderer.render` after `createStyle` | No outlines and no lit face | `style.render(scene, camera, seconds)` |
| Anime eyes on another head | Eyes too big and too low | Use the whole anime set |
| A see-through canvas over a page background | The drawn styles paint it black | Set `scene.background` to a colour or a texture |
| Bright, even light | No shade at all | One directional light near 3 and a hemisphere light near 1 |
| `mouth: 'anime'` on a cartoon head | The mouth is a flat line | Use the whole anime set |
| Looking for `c.eyeSheet` or an eye spritesheet | It doesn't exist | The eyes are part of the model. Change `EYES` or `tune` |
| A hood with long hair | The hair cuts through the hood | Shorter hair, or a top without a hood |
