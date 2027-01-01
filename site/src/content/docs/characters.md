---
title: Characters
description: Rigged characters with swappable outfits, faces and emotions, and motion from NVIDIA Kimodo.
---

Characters are built from the inside out, like the cars: bones first, then skin, then clothes. Poses are stored as joint angles, so one pose works on every character in every outfit. All of them are original designs, modelled in code. In the [3D library](/library/), the third tab has the ready-made characters and the fourth has every part, with buttons to show one kind at a time. From either one you can put your own character together. To make a model that looks like a drawing of your own, [sculpt it in Blender](/sculpting/).

## Quick start

```js
import { createCharacter } from '@kritnambutt/3d-engine-kit/characters/rig.js';

const c = createCharacter('mint'); // a name from PEOPLE, or your own entry (see people.js)
scene.add(c.root);

c.play('walk');       // a pose from POSES
c.feel({ happy: .6, angry: .3 });        // several emotions at once, each 0..1
c.dial({ smile: .9, 'browUp.L': 1.2 });  // single face muscles (FACE_DIALS)
c.look(.5, 0);                           // look towards the character's left
c.say('Hello there!');                   // the mouth follows the words, on top of the emotion
c.walk(1.4, { sway: 1.3 });              // metres per second, from standing to running
c.body({ headTurn: 30, 'elbow.L': 60 }); // the body in degrees (BODY_DIALS)
c.hand('fist', .5, 'R');                 // halfway to a fist, right hand
c.set({ top: 'tee', hair: 'short', hat: 'cap', colors: { top: 0x2f7d5b } }); // works while moving
c.set({ shape: { h: 1.72, belly: .4 }, tune: { noseSize: .3, hairLong: .5 } }); // sizes and shapes, by degree
c.wind([7, 0, 0]);                       // wind in the hair, metres per second; null for still air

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
| `motion.js` | Controls for the body and hands (`BODY_DIALS`). They add to any pose, and the feet stay where they are |
| `talk.js` | Turns Thai or English lines, or live sound, into mouth shapes |
| `bond.js` | The links (`LINKS`): emotion to the body, eyes before the head, speech to the head and hands |
| `stage.js` | Scenes for several characters (`Stage`), written as plain data |
| `handles.js` | Points on the character that you can drag to change the controls |
| `kimodo.js` | Reads motion from Kimodo |
| `run.js` | A real person's run (one stride cycle from a Kimodo clip), fitted to leg length, speed and slope |
| `body.js`, `head.js` | The body and head shapes, face shapes (`FACES`), noses (`NOSES`), and which bones each point follows |
| `face.js` | Eye, eyebrow, mouth and wrinkle styles, how they are drawn, and the emotions |
| `dials.js` | Every control on the face (`FACE_DIALS`), and how emotions, manual changes, gaze and speech add up on the same muscles |
| `live-face.js` | Redraws the face from the controls on every frame |
| `flex.js` | Muscles under the skin: jaw, cheeks, brow, nose and lips. Skin and beard move together |
| `color.js` | Continuous colours for skin, hair and anything else |
| `marks.js` | Manga-style marks: lines on the face, sweat drops, anger marks, hearts and steam |
| `hair.js`, `beard.js` | Hairstyles and facial hair |
| `anime-hair.js`, `blades.js` | Anime hairstyles laid in sheets from the crown, and the code that cuts a sheet into pointed tips |
| `sway.js` | Swinging hair: ties hanging hair to chains of bones and works out how they move |
| `eyes.js`, `lips.js` | Sculpted anime eyes and mouths: sockets, eyeballs, lids and lashes, then lips, the inside of the mouth, teeth and a tongue |
| `head-mesh.js`, `face-grid.js`, `still-face.js` | The anime head as a grid of squares with openings for the eyes and mouth, the grid of skin that the muscles pull, and the same face for GLB files |
| `figure.js` | The anime body (`shape.anime`), shaped limb by limb |
| `muscle.js` | Each muscle, fat, muscle lines, and the ready-made builds (`BUILDS`) |
| `sew.js` | Sewing patterns that the clothes share: shirt bodies, collars, trousers and skirts |
| `wear.js`, `outer.js`, `frock.js` | Tops and bottoms, the jackets worn over them, and dresses woven as a mesh with pleats and frills |
| `gear.js`, `hats.js`, `charm.js` | Shoes, soft hats and glasses, then brimmed hats and netted hairpieces, then jewellery, bags, tattoos and hand-held items |
| `mesh.js` | Turns shape formulas into meshes and cuts hems |
| `build.js` | Puts a whole character together, bound to its bones |
| `rig.js` | The character in Three.js |
| `glb.js` | GLB export |
| `maker.js`, `worker.js` | Modelling and GLB export in a worker. Without one, they run on the page |
| `parts.js` | Every kind and style of part in one list, read by the parts tab, the builder and the thumbnails |
| `ranges.js` | The ranges of the body sliders (`BODY`) and the shape sliders (`TUNES`) |
| `studio.js`, `bars.js` | The panel for dressing a character and moving its face, and its sliders |
| `thumbs.webp`, `thumbs.json` | The thumbnails |

Everything except `rig.js`, `studio.js`, `bars.js`, `handles.js` and `stage.js` is plain maths and runs in Node.

## Three layers

| Layer | Contents | Change it with |
|---|---|---|
| `structure` | 53 bones, plus 31 helper bones that turn by themselves (16 for half-angle joints and skirts, 15 for hair) | the character's `shape` |
| `skin` | Body, head, hands, eyes, eyebrows, mouth, cheeks, wrinkles | `skin eyes eyeC brows mouth lines face nose` |
| `dressing` | Hair, facial hair, and everything in `SLOTS` | `hair hairC beard outer top bottom shoes hat glasses earring necklace watch bracelet ring bag tattoo prop colors` |

- Clothes are grown from that character's own body shape, so they fit any proportions, and they follow the same bones as the body.
- Skin that is fully covered is removed, so it can't poke through. A hat presses the hair down under it.
- A jacket (`outer`) goes over any top. Its `cover` says where it hides the top, and that part of the top is removed. Watches and tattoos hide under long sleeves by themselves.
- Every skirt comes with shorts under it (`liner` in `sew.js`). Keep them. In a skirt, poses that spread or raise a leg switch to plain sitting or standing.

## Sizes and shapes by degree

![Five steps on the sliders for chin and jaw, nose, hair length, height and build](../../../../docs/images/characters-shapes.webp)

The ready-made face shapes (oval, square, long, triangular, round, diamond, heart and more), noses, hairstyles and eyes are starting points. Continuous numbers take them from there.

- **`shape`** holds the body's real proportions (`SHAPE` in `skeleton.js`), such as `h` in metres, `leg`, `sh`, `fat`, `belly`, `head`, `hand`, `neck` (how thick) and `neckLen` (how long).
- **`tune`** adds to the chosen style, from −1 to 1, where 0 leaves the style as it is. It covers the face and nose (`HEAD_TUNE`), the hair (`HAIR_TUNE`), and the eyes, eyebrows and mouth (`FACE_TUNE`). The values stay when you change the style.
- **Live dragging:** `c.set(values, { rough: true })` stretches the bones at once and builds a rough mesh. The full mesh follows by itself about a quarter of a second after the last change, or when you call `c.settle()`.
- **Adding a slider:** add an entry to `HEAD_TUNE` or `HAIR_TUNE`, use the value in the formula, and add one row to `ranges.js`. The checks then try both of its ends.

## Muscle, fat and builds

![Eight builds, front and side: thin, no muscle, lean, dense, huge, paunch, chubby and heavy](../../../../docs/images/characters-builds.webp)

These live in `shape` too. Every value is a number from 0 to 1, and every one has a slider on the library page.

| Field | What it does |
|---|---|
| `man` | Torso shape, from 0 (female) to 1 (male: wide shoulders, narrow waist, a flat broad chest) |
| `muscle` | Muscle over the whole body |
| `arms`, `delts`, `pecs`, `abs`, `lats`, `legs` | Arms, shoulders, chest, abs, back and legs on their own. Leave one out and it follows `muscle` |
| `flab` | Fat: thickens everything and smooths out the muscle lines |
| `faceFat`, `jawline` | Fat on the face and how sharp the jaw is. Leave them out and they follow the body: thin people get hollow cheeks and a clear jaw, heavy people get full cheeks and a soft one. Set them to give a chubby body a slim face |
| `belly` | Only the belly, so the arms can stay thin |

```js
c.shape('lean');                      // thin plain lean dense huge paunch chubby heavy
c.shape({ muscle: .4, pecs: .9 });    // set some values, keep the rest
c.shape({ pecs: null });              // let the chest follow muscle again
c.shape({ flab: .6, faceFat: .1, jawline: .9 });  // chubby body, slim face
{ who: 'leo', shape: { arms: 1 } }    // as a cue in a scene
```

![Arms, shoulders, chest and abs at 0, 50 and 100](../../../../docs/images/characters-muscle.webp)

![Face fat and jawline at 0, 50 and 100, front and side](../../../../docs/images/characters-visage.webp)

- A build is only a set of values on the same sliders. The height stays the same. With a lot of fat, the shoulders sit a little closer to the head.
- A new shape means a new mesh, so it isn't meant to change on every frame. While dragging, pass `{ rough: true }` and finish with `c.settle()`.
- Every neck shows from the front and the side. `neckLen` makes it longer or shorter without changing the height, and `neck` sets how thick it is.
- The bare chest (`top: 'bare'`) works for adult men. Anyone else gets the close-fitting sports shirt.

## Talking

![Talking with a smile and with anger, hands, head turns, crouching and walking speeds, each in seven steps](../../../../docs/images/characters-moves.webp)

`c.say(text)` reads the spelling as syllables and estimates the timing. It returns `{ dur, done, stop }`.

- **With a sound file:** `c.say(text, { audio })` follows the time of the `<audio>` element that is playing. If you have times for each character, as ElevenLabs returns them, pass `timing: alignment` for the closest match.
- **Without a script:** call `const e = ear(analyser)` once and `c.mouth(e())` on every frame. The mouth is estimated from loudness and pitch range.
- **Spelling, not a dictionary:** a word that isn't read the way it is spelled can get a syllable wrong.
- Mouth shapes are in `MOUTH` in `talk.js`.

## Body, hands and walking

- **`body`** adds degrees to whatever pose is playing: head, torso, arms, wrists, each finger, crouching and weight shift. Controls with two sides take `.L` and `.R`. Hands go from −1 (open) to 1 (fist). When the hips move, the knees bend so that the feet stay in place.
- **`walk(speed)`** works out steps, arm swing and rhythm from the speed. A negative speed walks backwards. The multipliers in `GAIT_DIALS` change each part. The feet don't slide, because the rhythm always comes from the step length. Arms swing opposite to the legs: when the left foot steps forward, the left arm goes back. The hips turn with the leading leg and the shoulders turn against them. The checker measures this at every speed.
- **Who moves the character:** normally your game moves `c.root`. With `travel: true` the character walks by itself, and `turn` steers it in degrees per second.
- At running speed the body switches to a real person's run, taken from a Kimodo clip. The toe that carries the weight stays pinned to the ground, and there is a short moment in the air between steps.
- **Slopes:** `walk(2.7, { slope: -.5 })`. Positive goes uphill and negative goes downhill (.5 = half a metre for every metre). The feet follow the slope. The game keeps `c.root` at the height of the ground under the body, and calls `walk` again when the slope changes.
- `c.speeds` gives the natural walking and running speeds of that character.

## Parts that move together

- **Gaze:** `c.lookAt(character | [x, y, z] | Object3D)` keeps looking at it. The eyes arrive first, then the head, and the chest turns too when it is far to the side. `lookAt(null)` stops.
- **Emotion** reaches the head, shoulders, back, hands, breathing, blinking and walk. The values are in table `F` in `bond.js`.
- **Speech** makes the head nod, the eyebrows rise on a question, and the hands gesture.
- **How strong each link is:** `c.link({ body: 1, gesture: 0 })`. 0 turns a link off. See `LINKS`.
- **Reaching:** `c.reach('L', [x, y, z])` works out the shoulder and elbow angles, and returns how far the hand still is from the point.
- **Walking to a place:** `c.go([x, z], { speed, face })` turns, speeds up, slows down, stops and then faces the right way. It returns `{ done, busy, stop }`.
- **Saving:** `c.save()` returns every setting as JSON, and `c.load()` puts it back.

## Swinging hair

Hair that hangs (long, bob, wavy, locs, ponytail, twin tails and more) follows a moment later when the character walks, runs, turns or stops short, then settles back into its shape. When the head bows, the hair falls towards the ground. It works on every character and in every picture style. Calling `c.step(dt)` is all it needs. This needs a version of the package newer than 0.6.0.

- **Strength:** `c.link({ hair: .5 })`. 0 keeps the hair still.
- **Wind:** `c.wind([7, 0, 0])`, in metres per second along the world's axes. About 3 hardly shows, 7 is clear and 12 is strong. `c.wind(null)` is still air.
- Hair stays out of the neck, back and clothes. In a very fast turn it can dip into a shoulder or a thick jacket for a moment. Moving a character far in one frame doesn't whip the hair.
- Nothing is random. The same scene plays the same way every time, and looks nearly the same at any frame rate.
- **A new style:** put `sway: { y: .11 }` in the `HAIR` table. That is the height on the head where the hair starts to hang, from 0 at the chin to .275 at the top. Tied tails use `sway: { tails: [...] }`, as in `ponytail`.

## In games and in stories

![Two characters in one scene: one walks up and asks a question, the other answers angrily, then they make up](../../../../docs/images/characters-acting.webp)

A game can call `walk`, `go`, `lookAt`, `say` and `feel` at any moment. A story is a list of cues:

```js
import { Stage } from '@kritnambutt/3d-engine-kit/characters/stage.js';

const s = new Stage({ mint, leo });               // characters from createCharacter
s.play([
  { who: 'mint', walk: 'leo', feel: { happy: .6 }, lookAt: 'leo' },
  { who: 'leo', with: true, lookAt: 'mint' },      // together with the cue before it
  { who: 'mint', say: 'Shall we go out today?' },
  { who: 'leo', say: 'No!', feel: { angry: .8 }, only: true, wait: .4 },
]);

s.step(dt);                                       // every frame, instead of c.step for each one
```

- Cues follow each other. `at` pins a cue to a time, `with` starts it with the cue before, `delay` waits first, and `wait` pauses after it. The top of `stage.js` lists everything a cue can hold.
- For video, call `s.step(1 / 30)` once per frame. The same script gives the same pictures every time.
- If a name or a field is wrong, `play` says which cue it is in.
- **Dragging the character:** `grips(box, camera, c)` in `handles.js` adds the points. Call `show('face')` or `show('body')`, and `sync()` on every frame. The box has to cover the canvas exactly, and the `.grip` styles are in `src/gallery.html`.

## A face made of muscles

The face doesn't switch between finished expressions. It is redrawn on every frame from the small controls in `FACE_DIALS`, such as `browUp browTilt lid lidLow lookX smile open pucker lipUp cheek puff`. Controls with two sides also take `.L` and `.R`. Everything that happens on the face adds up on the same controls in `blendFace`, so a character can smile at 60%, be 30% angry, look aside and talk, all at once.

- **Levels:** an emotion is a starting value for many muscles. At low levels the brows and eyes move first, then the corners of the mouth. The mouth opens later, and the drawn marks come last (`CURVE`).
- **Muscles that follow each other:** a smile lifts the cheeks and narrows the eyes, looking down lowers the lids, an angry brow draws together, and an open mouth takes the chin and beard down with it.
- **Manual changes and emotions together:** `dial` sets a value on a calm face, and emotions add to it. `c.reads('smile.L')` returns what is really on the face.
- **Adding a control:** add one row to `LIST` in `dials.js` and use its value in `toDraw` or `toFlex`. Its slider appears on the library page by itself.

The size and shape of eyes, eyebrows and mouth are in the character's `tune` (−1..1, listed in `FACE_TUNE`), as in `c.set({ tune: { eyeSize: .5, browThick: -.3 } })`. Skin, hair, eye and cloth colours still change with `set`, and now show at once without rebuilding. The colour formulas are in `color.js`, for example `skinColor(.4, .2)`.

## Emotions

`EMOTIONS` has 29. Every style of eyes, eyebrows and mouth answers the same set, so swapping a part keeps its emotions.

- **13 everyday ones:** neutral, happy, laugh, sad, cry, angry, surprised, shy, scared, sleepy, think, wink and smug.
- **16 exaggerated ones, in manga style (`big`):** delight, burst, love, fluster, sulk, furious, sob, despair, shock, nervous, dizzy, deadpan, villain, haunted, uncanny and yuck.

An emotion's `marks` picks drawn lines and floating shapes from `MARKS` in `marks.js`, such as `{ hatch: 1, vein: 1.3 }`. The number is the strength. Every mark is a shape key, so it fades in and out and is saved in the GLB. Line colours follow the skin tone, in `tone()` in `build.js`. Dark skin gets lines lighter than the skin, and the checker measures that every line stands out on every colour in `SKIN`.

`c.control('lookLeft', 1)` drives single movements: blinks, four gaze directions, and the mouth shapes `aa ih ou ee oh`. They use the VRM names, ready for lip sync.

## Anime characters

Three are ready to use: `praew` (a bob), `tawan` (the young hero) and `mook` (twin tails). They look best in the `anime` picture style and work in all of them. The other characters keep the faces they had. This needs a version of the package newer than 0.6.0.

![Tawan, Praew and Mook, Mook's face up close, six of Praew's expressions, her head as a bare mesh from an angle and from the side, and her hair swinging as she turns round](../../../../docs/images/characters-anime.webp)

The same person in the same colours. The top row uses the parts the library had before, the bottom row the anime set:

![Praew from the front, at an angle and from the side: ordinary parts on top, the anime set below](../../../../docs/images/characters-anime-parts.webp)

To build your own, use these parts. They are all in the library and work with every outfit, hat and pair of glasses. They fit each other best as a full set.

| Part | Styles |
|---|---|
| Face, `face` | `anime`: flat front, slim chin. `animeCool`: sharper and longer, for young men |
| Eyes, `eyes` | `anime` and `animeCool`, both with real sockets and eyeballs |
| Eyebrows, mouth, nose | `brows: 'anime'`, `mouth: 'anime'`, `nose: 'tiny'`. The mouth really opens on the `anime` and `animeCool` heads, and is a drawn line on others. Eyebrows take the hair colour, and a darker tone of it when the hair is light. Set `browC` for another colour |
| Hair, `hair` | `layer` (bob), `flow` (long), `twin` (twin tails), `tousle` (short and messy). The hair is made of sheets in layers, every tip pointed and a piece of its own, and the `anime` style puts light on it |
| Body, `shape` | `{ anime: 1 }`: a narrow waist, slim limbs, real knees and calves. The muscle and fat sliders work on it too |
| Clothes | `top: 'frill'` (a dress with full sleeves), `top: 'pinafore'` (a pleated pinafore dress), both with `bottom: null`, and `shoes: 'doll'` |

```js
import { PEOPLE } from '@kritnambutt/3d-engine-kit/characters/people.js';

createCharacter({
  ...PEOPLE.mint, shape: { ...PEOPLE.mint.shape, anime: 1 },
  face: 'anime', eyes: 'anime', brows: 'anime', mouth: 'anime', nose: 'tiny', hair: 'layer',
});
```

- **A face that is always lit:** in the `anime` style, no nose or hair shadow crosses anyone's face, and the shade on skin, hair and cloth has its own colour for each. Change it with `face` and `shade` in `look/ink.js`.

### Hair in sheets, cut to points, laid in layers

Hair is never one lump. Every anime hairstyle is sculpted in this order:

1. **Lay a sheet first.** One wide curved panel follows the head from the crown down.
2. **Cut it from the hem up.** The sheet splits into several tips. Each is a closed piece of its own, gets narrower until it is sharp, and has its own length and bend.
3. **Lay the next sheet on top.** A dark inner layer, the long sheets, then shorter ones over the joints, and single thin strands at the end.

![Praew, Mook and Tawan: the finished hair, each sheet in its own colour, and the sheets pulled off the head to show the low skull inside](../../../../docs/images/characters-anime-hair.webp)

The top of the skull lies about a sixth of the head below the top of the hair. The hair makes the head big, not the skull.

Add a new style to `anime-hair.js` with the tools that `comb(H)` returns:

- **`panel(way, cuts, options)`** is one sheet. `way` is a list of `[height, angle round the head, half width in radians]` from the crown down.
- **`cuts`** has one entry for each tip: `[width, where the cut begins, where the tip ends, turn, flick]`.
- **`lvl`** is the layer: 0 lies on the scalp, 1 is the outline of the hair.
- **`sides`** lays the same sheet on both sides, `strand` is a single thin strand, and `fringe()` is the shared front.

A whole style to copy is in the `making-3d-characters` skill, in `references/adding-parts.md`.

### Sculpted eyes, nose and mouth

Nothing on an anime face is a picture. Every part is a mesh that moves on each frame.

- **Eyes:** the face sinks into a socket, with an eyeball inside, about 4 mm behind the skin. The iris is a flat plate that faces forward, so from the side it is only a narrow sliver at the front edge of the eye, and the rest is white. The lids are skin that slides over the ball, so blinking, squinting, opening wide and looking around all move the model.
- **Nose:** it has a bridge and a tip that stand out from the face, so the side view has a real outline.
- **Mouth:** closed, the upper edge meets the lower one. Open, they really part, and there is a mouth, teeth and a tongue behind them.

Emotions, blinking, speech and `c.dial` move all of it for you. Love, shock, dizzy, deadpan, burst and yuck use special eyes (hearts, popping eyes, spirals, dashes and tightly shut eyes) in place of the eyeballs.

Adjust them with `tune` (`eyeSize`, `eyeTall`, `eyeTilt`, `irisSize`, `lash`, `mouthSize`, `noseOut`), or add a style to `EYES` in `face.js`. Set `socket: 1`, then give its place (`cu`, `cv`), half its width and height (`hw`, `hh`), the size of the iris (`iris`), the thickness of the lashes (`lash`), the length of the outer corner (`wing`) and how far that corner tilts up (`up`). Heads are measured from the chin at 0 to the top of the skull at .275.

### Matching a reference picture

`pnpm run match` is a ruler for sculpting. It locks a camera to a picture, renders the character from that camera, and has OpenCV say where the model is too big or too small, as a percentage of the head's height. It only measures. You, or an agent, change the formulas one part at a time. It is in the repo and not in the npm package. It needs Playwright and `pip install opencv-python-headless numpy`.

```sh
pnpm run match job.json results/round1
```

```json
{ "who": "praew", "set": { "hair": "layer" },
  "views": [
    { "name": "front", "ref": "front.png", "marks": { "eyeOutL": [318, 262], "eyeOutR": [172, 262], "nose": [246, 318], "mouth": [246, 352], "chin": [246, 402] } },
    { "name": "side", "ref": "side.png", "marks": { "eyeOutL": [352, 260], "nose": [402, 316], "mouth": [390, 350], "chin": [370, 398], "earL": [236, 280] } },
    { "name": "check", "ref": "quarter.png", "marks": { "…": [0, 0] }, "hold": true }
  ],
  "seeds": { "back": [["front", 10, 10]], "hair": [["front", 240, 90]], "skin": [["front", 246, 380]], "white": [["front", 190, 258]] } }
```

- **`marks`:** at least four points per picture, in pixels. Use `eyeOut`, `eyeIn` and `ear` (with `L` for the character's left or `R`), `nose`, `mouth` and `chin`. The first round finds the camera and writes it into the job file. Later rounds keep it, so their scores can be compared.
- **`seeds`:** sample points for the colour of each part, `[picture, x, y]`. They separate the background, hair, skin and whites of the eyes. Give several for each part, in the light and in the shade.
- **`hold: true`:** a test picture. It is measured but must not guide any change. If it gets worse, the model is being fitted to the other pictures too closely.
- **The result:** `sheet.png` with every view in one picture, `score.json` with the numbers, and `rounds.json` with the history.
- **Depth as colours:** add `"net": "file.onnx"`, a network that reads depth from one picture, such as Depth Anything V2 Small, and `pip install onnxruntime`. You then get the depth of both sides, red for near and blue for far, and `worst.png` with the largest differences enlarged. These values are estimates, so trust the outline more.

Never move the camera or cut away a part that doesn't fit to raise the score. Use only pictures you have the right to use, and keep them out of the repo.

## Poses

| Field | Meaning |
|---|---|
| `r` | Joint angles in degrees, `[x, y, z]`, from the T-pose |
| `hands` | Left and right hand shape: `relax open flat fist point thumb peace grip pinch`. With something in `prop`, the right hand grips by itself |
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
- `clips/run.js` is one running step cut from `leap.json` and mirrored into a seamless loop. For another run or walk, make a new clip and use `node tools/kimodo-loop.mjs clip.json startFrame endFrame out.js`.
- The clips in `clips/` are converted from the examples in the Kimodo repo (Apache-2.0). Each file names its source in `from`. Any clip you add must be free to share too.

## Add a style to the library

Add it to the table of its kind, such as `HAIR`, then run `pnpm run thumbs:characters` to draw its thumbnail. That takes about 3 minutes for everything, or name the kind: `node tools/character-thumbs.mjs hair`. It uses `sharp` from the `site` folder. If you forget, `check:characters` names the styles without a picture.

## Part sheets

`pnpm run sheets:characters` draws every style of every part, with its name and a count, into `export/characters/sheets/index.html`. It reads the same tables as the characters, so new parts appear when you run it again. It doesn't need a browser.

## Save as GLB

Use the save button in the library, or `pnpm run export:characters`. The file holds the skeleton, skin weights, expressions as shape keys, and every pose as an animation, and opens in Blender as it is. The helper bones and the swinging hair are already recorded in every animation, and looping ones join up without a jump. If you animate by hand in Blender, turn each bone ending in `Half` by half of its joint's angle, and move the hair with the bones whose names start with `Hair` (5 chains of 3). Anime eyes and mouths in the file are the same model as on screen, and shape keys close the lids and open the mouth. Colours are the real ones, not the `anime` style.

## Check

`pnpm run check:characters` takes about five minutes on a 4-core computer. To test only some characters, name them: `node tools/check-characters.mjs mint leo`. It tests that bone weights are complete, surfaces have no holes, feet touch the ground, hands reach their target without sinking into the body, knees don't bend backwards, and inner layers stay under outer ones in every pose and clip, also with a jacket over different tops. It checks that trouser legs are separate below the crotch, that shirt hems don't hang between spread legs, and that bags don't sink into arms or legs. It also builds every style of every part and tests every emotion on each. Run it after adding a pose or an outfit.

It runs `pnpm run check:anime` first, which takes about 25 seconds and also works on its own. That one tests that anime heads have no holes, that the eyeballs sit in their sockets and never come through the lids, that the lids close fully, that the mouth opens and closes in every expression, that the tip of the nose stands out past the lips, that the face in a GLB matches the one on screen, that every hanging style swings and returns without stretching or sinking into the body, and that hats cover the hair.

## Not there yet

- Cloth that swings with momentum. For now the legs push the skirt, and nothing else does.
- Toes, and the inside of the mouth for mouths other than `anime`.
- Drivers in the cars and riders on the motorcycles.
