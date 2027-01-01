# Sculpting a character in Blender to match a design

For "make a 3D model of this character" with a design sheet, a turnaround or a single picture. You build it from tables of numbers with a script, measure it against the sheet, and **keep correcting by yourself until it is about 90% alike**. Read [cartoon-style.md](cartoon-style.md) first.

## Contents
Where it runs · 1 Read the sheet · 2 The eyes and the mouth · 3 First build · Hair in locks · A body, and clothes that come off · 4 The loop to 90% · The last few units: `fit.py` · What to change for what you see · 5 Show it in Blender · Show how it is built · 6 Report

## Where it runs

Set a folder for the work. In this repo use `export/characters/<name>-blender/`. Never add the sheet itself to git: it is somebody's art.

```sh
mkdir -p W && cp <skill>/scripts/*.py W/ && cp W/starter.py W/build.py      # W = the work folder
python3 -m venv W/.venv && W/.venv/bin/pip install opencv-python-headless numpy scipy bpy
```

- `sheet.py` and `face_paint.py` need `cv2`. Blender's own Python doesn't have it, so run them with the venv. `fit.py` needs `bpy`, `cv2` and `scipy` together, so it runs only there. If `pip install bpy` finds nothing, the Python version is the wrong one: the page of `bpy` on PyPI names it.
- `toon_kit.py`, `parts.py` and `eyes.py` need only `bpy` and `numpy`. `body.py`, `wear.py`, `swing.py` and `touch.py` need `scipy` too, so a build with a body does. They run **headless** in the venv (`pip install bpy` works only with the Python version that release was built for, see its page on PyPI), with `blender -b -P build.py`, or **inside the person's open Blender** through Blender MCP.
- Do the rounds headless when you can: one takes 10 to 20 seconds, a rich character 15 to build and 30 to draw. Shadows are worked out on all cores (`TOON_ONE=1` for one). Put the result into the open Blender after the first build, then every few rounds, so the person can watch it.
- No headless Blender? Run `build.py` through Blender MCP for every round. It writes the same `renders/`.
- Add `.venv`, `work`, `renders`, `*.npz` and `ink.json` to an ignore file, or remove them at the end. The last two are measured from the sheet, so they stay as private as the sheet.

## 1. Read the sheet

Look at the sheet yourself first. Write down: how many views, what each part is, its colour, what is in front of what, and what the sheet doesn't show. Then write `job.json`:

```json
{ "name": "Mina", "sheet": "/abs/path/sheet.png", "height": 1.6,
  "views": { "front": {"box": [20, 5, 420, 625], "az": 0},
             "q":     {"box": [440, 630, 840, 1254], "az": -35},
             "side":  {"box": [850, 5, 1240, 625], "az": 90},
             "back":  {"box": [430, 5, 830, 625], "az": 180} },
  "face": { "box": [-34, 498, 34, 560],
            "eye": {"x": 16.2, "z": 531.7, "w": 15.5, "h": 11, "iris": [56, 150, 98]},
            "mouth": {"z": 512.5, "w": 11.4} } }
```

- `box` is in pixels of the sheet and holds one figure. `az` is where the camera stands: `0` front, `90` when the face points to the **left** of the picture, `-90` when it points right, `-35` for a 3/4 view that looks to the right, `35` to the left, `180` back.
- Units: `0` is the ground, `600` the top of the head, x is right in the picture. A hat or raised hair hides the top of the head: add `"head": <pixel row of the top of the hair>` to the view. Also possible: `"ground"`, `"mid"` (pixel row, pixel column), `"image"` (a file for this view only).
- Leave `face` out until you have seen the first cut, then read its numbers from `work/cut.png` and an enlarged crop. `z` of the eye is the middle of the opening.

```sh
python sheet.py cut job.json      # then open work/cut.png: middle line, soles on 0, head on 600, nothing darkened
python sheet.py limit job.json    # how far one body can follow all the outlines at once: know the ceiling before you start
python sheet.py sizes job.json    # colours with their light and shade tone, left and right edge at every height
```

`cut` also says how well the sheet agrees with itself: the front with the mirrored back, one side with the other. Below 90 those views can't all reach 90. If the person can still have the sheet made again, do that first: [sheet-prompt.md](sheet-prompt.md).

**Check the middle of every turned view.** `cut` takes it from the legs. If she stands with her weight on one leg or her feet apart, that is wrong by 5 to 15 units and everything in that view is then too. Take a point you know from the front (X) and the side (Y, + is the back), such as the middle of the waist: in a view with angle az it belongs at `X * cos(az) + Y * sin(az)`. If it isn't there, set `"mid"`.

**Then enlarge.** This decides how good the first build is, so take the time:

```sh
python sheet.py grid job.json front -60 440 60 610     # x0 z0 x1 z1 -> work/grid_front.png, a grid in units, later with your render beside it
```

Go over head, chest, waist, skirt, hands, legs and shoes in the front and the side view, and write the numbers of each part down. With tables read this way a first build reached 92 on a clean sheet. With guesses it starts at 50 and needs many rounds.

A skirt, cape or sleeve with drawings on it (petals, panels, moons, stars) is read best when it is peeled off:

```sh
python sheet.py unroll job.json build.py SKIRT      # needs the table SKIRT in build.py -> work/unroll.png
```

One strip per view: angle to the side (0 front, + the character's left, 180 back), height up. Copy the edges of the petals as `(angle, z)` from it. It also shows at once when two views put the same petal in different places.

Give the colours names, and don't touch the cut, the scale or the palette after round 1: `"palette": {"skin": [252, 226, 213], "hair": [...], ...}`. One name per colour, light tone. If shaded white or shaded skin is closer to another colour of the palette, give the shade its own name (`white_shade`). `pick` reads the colour at a point of the sheet and of your last render, `trace` prints the outline of one colour in units, which is how you get the edge of a panel or a trim exactly.

**When the views disagree, the front is right.** Drawn sheets always disagree somewhere (a sleeve here, another foot pose there). `cut` prints how well opposite views agree with each other ("The sheet against itself"), `score` repeats front and back. No model can beat that number in both, so read it before you decide how far a view can go. Putting a panel half way between two views that disagree was tried: the front lost more than the sides won.

**The head leans or she stands crooked?** Build everything upright and use `k.roll([...parts], degrees, dx)` for the head, and separate left and right tables for limbs. Drawing her straight when the sheet isn't costs points in every view.

**Only one picture?** Score that view, and design the rest in the same style. Say so in the report.

## 2. The eyes and the mouth

**Eyes: `eyes.py`, flat layers behind a real opening in the face.** `starter.py` shows the three lines:

```python
E = JOB['face']['eye']                                      # x, z, w, h, iris (one colour, or three from top to bottom), and what you want to change
f = k.Face(HEAD, NOSE, brow=549); f.build(SKIN, ..., eyes=eyes.Eye(E)); eyes.build(f, E, group='Eyes')
```

Each eye is 11 loose pieces: a white plate, the shadow of the lid, iris, pupil, two lights, a glow, the lash line with its corner, the crease, the brow. The iris is bigger than what you see of it, and the lids cover the rest. Half, closed, happy, angry, sad, surprised and the look to all sides are shape keys on the skin and the plates together, so they mix, and a blink is a movement. Compare the eye with the enlarged face of the sheet and change the numbers in `E` (`iris_w`, `iris_tall`, `tilt`, `thick`, `tail`, `crease`, `brow`, `lash`) until it reads as the same person.

**Mouth:** `python face_paint.py job.json` paints it with all expressions, a picture that lies on the curve of the face. Open `face/preview.png`. (Its eyes are drawn with the same numbers. They serve as a quick preview of an eye, nothing uses them on the model.)

`face.png` in `work/` shows sheet and model side by side after each score.

## 3. First build

`build.py` is a complete simple character. Replace its tables with the numbers from `sizes`, and its parts with the parts you listed. Everything is in units.

| Part | Tool in `toon_kit` | Numbers come from |
|---|---|---|
| Head | `Face(HEAD, NOSE, brow)` | front view for half widths, side view for front, back and nose line |
| Eyes | `eyes.Eye(E)`, `eyes.build(face, E)` | step 2 |
| Mouth | `sheets(folder)`, `face.patch(...)` | step 2 |
| The bare body, one mesh, **before any clothes** | `wear.figure(FIGURE, skin)` | front and side view, minus the thickness of the cloth |
| Whatever lies close to the body: bodice, shirt, belt, collar, tights | `d = wear.Drape()`, then `d.rows()` and `d(angle, z, lift)` | the body. The sheet only says where its edges and seams run |
| Skirt, coat, anything that stands off | `shell(rows)` then `.rows()` | half width from the front, front and back y from the side |
| Panels, overlays, collars, sashes | `shell.panel(left, right, lift)` | `trace` of that colour |
| Folds at a hem | `.rows(..., wave=lambda a, u: ...)` | count the folds in the front view |
| An ornament that lies on hair | `resting`, then `outside([...], over)` so nothing of it sinks in | front view |
| Limbs, sleeves, socks read from two views | `rings(rows)`, rows `(z, left x, right x, front y, back y)` | `grid` |
| The edge of a petal, a panel, a collar | `parts.curve(points, corner)`: smooth, sharp only where you say | `unroll`, `grid`: 6 to 12 points |
| Trims, straps, piping, laces | `Mesh.tube(points, radius)` with points from the same shell, `h(angle, z, lift)` | `trace` or `pick` |
| Hair on the skull | `scalp_clump(mesh, shell(SKULL), [(angle, z), ...], widths, n=strands)` | root at the crown, tip where the sheet has it. Next section |
| Free locks, tails, buns | `clump(mesh, points, widths, normals, n=strands)`, `braid(...)` | front and side view together |
| Arms, legs, sleeves | `Mesh.tube(points, radii)` | front and side |
| Hands | `hand(mesh, wrist, knuckles, curl=...)` | front view |
| Shoes | rings of `ring(half, front, back, z, x=...)` | side view |

`parts.py` has the ones that come back in most designs: `hair_sheet` (one piece over the skull with a drawn lower edge: only for hair that is combed flat under a tail or a hat, or as the dark layer below the locks. As a fringe it looks like one piece with paint on it), `tail` and `tie`, `puff` sleeves, `pleats`, `frill`, `bow`, `shoe` with straps.

**Colours of a material.** The mesh has the lit colour. `shade=` and `deep=` multiply it in linear light, so don't type the shade you see: use `shade=k.ratio(lit, shade)` with the two tones from `sizes`. `at` says how much of the thing lies in shade: .45 to .65 for soft cloth, up to .85 when the sheet shows large shaded areas. Tails, buns and braids that hang get a `cloth` material in the colour of the hair: the band of light of `kind='hair'` belongs to the head only.

An open sheet of cloth needs `thick=.6` or more, or it has no outline. If the mouth on the sheet is open, set `['expr']` of `Mouth` to the picture that fits.

Colours are given as 0 to 255, and `begin()` and the materials must come first. Mirror by hand: loop over `q in (-1, 1)` and multiply x by `q`.

**Look past the edges.** A strip of dark cloth beside a petal, or a thin rim behind a panel, is a part of its own that continues underneath. Follow it round the body in the other views and build it. Two such pieces that were read as shade cost a skirt a whole round of the wrong fixes.

Build **every** part in the first round, roughly. A missing ribbon costs more likeness than a slightly wrong sleeve.

### Hair in locks

Look at the hair of the sheet and count: which big locks, what lies on what, where single strands stray. Then one line of a table for each lock, **the lowest layer first**:

```python
h = shell(SKULL, 2.15); m = Mesh('Hair_Fringe', 'Hair', HAIR, group='Hair')
#                path from the crown to the tip: (angle, height)                 half widths       lift    strands, for each cut of the lock
k.scalp_clump(m, h, [(-.60, 596), (-.76, 576), (-.94, 548), (-1.04, 526)], [3, 9, 9.5, 5], lift=1.6, n=[5, 6, 4], split=.68)     # 15 strands
k.scalp_clump(m, h, [(.14, 595), (.20, 576), (.24, 555), (.22, 541)], [1.2, 3, 3, 1.], lift=3.4, n=1)                          # one stray strand
m.make()
```

- `n` is the number of strands. A list cuts the lock into thick strands first and each of those into thin ones, as real hair falls. `split` is where the cut begins (0 the root, 1 the tip), `fan` how far the strands spread, `uneven` how different their lengths are, `curl` how much the ends turn.
- A front needs 12 to 20 locks in three to five layers, most of 13 to 24 strands and three to six of one or two. A tail needs 20 or more.
- After the last change of shape, in `after()`: `k.stack(['Hair_Fringe'], ['Head', 'Hair_Cap', 'Hair_Back'])`. In the order you made them, it lifts every lock until it lies on the skin and on the locks below. Without it a push leaves locks sunk into each other, which shows as torn dark patches.
- One lock is a closed piece with a back, so it can be seen from below when it swings.

### A body, and clothes that come off

`put` every part in its group: `Body`, `Head`, `Eyes`, `Hair`, `Ornaments`, `Outfit`, `Shoes` (the `group=` of a mesh). `wear.py` does the rest:

- **The body comes first, and it is one piece.** `wear.figure(FIGURE, skin)` makes one closed mesh, the part `Skin`: neck, trunk, arms, hands with fingers, legs and feet share their points. Never put a body together from tubes stuck into each other: the shoulders and hips look like a jointed doll, and clothes measured on it have no shape to follow. `body.py` melts the volumes of the tables into one surface and lays an even net of four-sided faces on it, with loops round each chest, the shoulder, the armpit, the hip and each finger.
- That is how sculptors block a body out by hand too, and what to keep if you model one in an open Blender: start with one ring round the rib cage, mirrored. Keep the faces large and four-sided until the outline is right. **Pull the arm, the neck and the leg out of openings in the trunk** and never add them as separate pieces. Compare the front and the side by turns after every change. Subdivide, and only then smooth. Collar bones and other small forms come last.
- The tables are the body without a chest (`torso`), the chest (`bust`, so a slider can change it), paths with radii for neck, arm, leg and foot, and muscles and bones laid on with `add` (seat, knee, heel, collar bone) or cut in with `cut` (the spine). Give legs and arms their real outline: a thigh that tapers to the knee, a calf, an ankle. A path may not run back on itself, so the leg ends where the foot begins.
- **Look at it bare before you dress it:** `wear.show(['Body'])` takes everything off and turns the body into a clay mannequin, one colour, smooth, no inner suit and no anatomical detail. Turn it round. Flat spots, a step at the neck or a hollow shoulder will show in the clothes later. For a character who is, or might be, a minor leave a plain base layer on and don't show the bare body.
- **Clothes take their shape from it.** `d = wear.Drape()` is the finished body as cloth sees it, stretched over the hollows (`taut`). Build everything close to the body on `d(angle, z, lift)` with a lift of 1 to 3 units, trims and buttons too. Then a change in FIGURE or a slider changes the bodice with it. If the sheet wants a wider bodice, the body is too slim: change FIGURE, not the lift.
- Every body made with `figure` has the same points, and that is what lets clothes move from one to another. Sections of it have names, `Torso Neck Arms Hands Legs Feet`: `wear.cover(clothes, ['Arms'])`, `k.section('Skin/Arms')`.
- After a push towards the sheet the skin may stand through a sleeve or a boot: `wear.lift(['Sleeves', 'Boots'])` in `after()` lets the cloth out there.
- In `after()`: `wear.note()` writes down on which body the clothes were made, `wear.cover([parts])` hides the skin that lies under cloth so that it can't come through. Call it before `k.rewash`, so the light of the sheet doesn't stain hidden skin. The skin is still there: `wear.uncover()`, or `wear.show([...])` without `Outfit`. Name for a limb only what is worn on it: `wear.cover(['Sleeves', 'Cuffs'], ['Arms'])` after the call for the rest. An arm that is also hidden under the chest of a dress shows a cut edge at the shoulder as soon as it lifts. `rows` is how far the skin goes on under the hem, 2 if you say nothing: less and the hem looks jagged when it slips, more and skin comes through. More only where you can look into an opening (the leg in a wide boot: 5), 0 for a foot in a shoe.
- `wear.save(folder, ['Outfit', 'Shoes', 'Hair'])` writes each group to a file. In the scene of another character `wear.take('Name-Outfit.blend')` puts it on: every point keeps its distance to the skin, so the dress stands out over a fuller chest and lies closer on a slim waist, trims stay on their cloth, and high heels put the feet on their toes. The two characters may differ in height. The skin under the new clothes is hidden again by itself (`wear.recover()`), and what the old ones covered comes back. Hair, ornaments and eyes are fitted to the head in the same way.
- `wear.become(FIGURE, bust=1.6, hips=1.1)` changes the body in the scene and refits all it wears. Sliders: `bust waist hips shoulders arms legs tall`.
- Then shadows again (`k.bake()`), a look from the front and the side, and new bones: a rig belongs to one body.

## 4. The loop to 90%

```sh
python build.py && python sheet.py score job.json renders "what I changed"
```

1. **Look.** Open `work/compare.png` (sheet, model, lines: red is missing, blue is too much) and `work/face.png`. Every round. Enlarge a doubtful place with `grid`. The numbers don't know what a good hand is.
2. **Read "Fix next".** It names the view, the height, the side, how many units too wide or narrow, and which colour is where another should be.
3. **Where do the points go?** `python sheet.py loss job.json renders` prints how many points each view loses at each height by outline, colour and lines, and writes `work/masks.png`. Work on the largest number, not on what is easiest to see.
4. **Is it shape or light?** `python sheet.py heat job.json renders` writes `work/heat.png`: blue where the model is lighter than the sheet, red where it is darker, green where the colour is another one. A whole view in blue is the light tone of the material, a blue or red patch with a sharp edge is a part in the wrong place.
5. **Fix the three to six biggest things** in the tables, not one, then build and score again. `python build.py front face` draws only those views while you work on them. For a rich character build once with `python build.py none`, then draw in three processes: `python fit.py draw job.json Name.blend renders front face &` and so on.
6. When every part is there and in its place, let `fit.py` do the last few units (next section).
7. A round that loses more than a point: undo it.

**Go on until both are true:**

- `score` prints GOAL MET: match and outline 90 or more in every view, the close-up of the face and the eyes with the mouth 90 or more on their own, light and shade (`tone`) 70 or more.
- The look-by-eye list in cartoon-style.md is all yes, with `python build.py look` open: angles that the sheet doesn't show, and grey clay. In a test the numbers were met while the skin cut through the mouth and the wrists had steps. Good numbers are where the work by eye starts.

 The person asked for a character that looks like the design. They did not ask to supervise, so don't stop after a first version, don't ask "shall I continue?" between rounds, and don't hand over a list of known faults that you could fix. Expect 7 to 25 rounds.

What to expect: a sheet that comes from one 3D model or was drawn with great care can reach 92 or 93 everywhere. A painted sheet with a lavish dress ended at 91 front, 89 back, 84 side and 76 in the 3/4 view, because its views don't agree. Another, with a ponytail and a skirt of petals, stopped by hand after 17 rounds at 89 front, 84 back, 82 to 83 sides, 80 in the 3/4 view, face 89. With `fit.py` and a second look at the skirt it reached 91 front, 87 back, 87 and 86 sides, 84 in the 3/4 view, face 91, eyes 92, and three more rounds added nothing. What is left there is the sheet: petals drawn 20 to 30 degrees further back in the side view, arms 12 units lower, a ponytail that hangs 50 units further out in front than from behind, and legs in another pose in the 3/4 view. `match` is half outline, 30% colour in the right place, 20% lines.

**STALLED** means small nudges have run out. Change the method, once per stall:
1. Not used `fit.py` yet? Now.
2. Missing details: list what is on the sheet and not on the model, view by view, and build it.
3. `trace` the outline of the worst part and build it from those points in place of a formula.
4. A turned or side view is low while the front is good: it is depth. Fix the front and back columns of the tables, and where each piece sits round the body.
5. The sheet contradicts itself there: keep the front, note it.

Stop below 90 only when two changes of method in a row gave under half a point, or when what is left is a contradiction in the sheet. Then report the true numbers. Never move the camera, change the cut or the palette, hide a part or repaint the sheet to gain points: the number would rise and the character would not.

### The last few units: `fit.py`

Moving tables by hand stops a few units short, because one number moves in five views. `fit.py` finds every visible point of the model in the sheet, in all views at once, and solves one soft push that suits them together.

```sh
python fit.py all job.json 2 "what I changed"       # plain build, 2 pushes, pen lines, light, full build, score. 5 to 7 minutes for a rich character on 4 cores. Don't edit build.py while it runs
```

| Step | Does | Writes |
|---|---|---|
| `push` | Moves the shape on a soft lattice, one per group of parts: towards the matching place inside the figure, and the outline onto the outline | `push.npz` |
| `ink` | Finds the pen lines of the straight views that the model lacks, and leaves out those that another view sees and doesn't have. `toon_kit.ink` draws strokes of its own along them on the surface that faces that view | `ink.json` |
| `tint` | The slow change of light over each part, as a factor on the vertex colours. Eyes and skin under cloth keep their own. Two passes: the second brought 1 more in `tone` | `tint.npz` |

`after()` in `build.py` repeats all three, so the tables stay the source: change them, then run `all` again. `RAW=1 python build.py` builds without them. No pixel of the sheet is copied onto the model, and the camera, cut and palette are not touched.

- **First the tables, then the push.** It looks 11 units far. A part that is missing, or 25 units away, stays wrong. Judge your own fixes on the plain build.
- **Two pushes.** The third brought 0.1.
- **What it can do.** Tested on a sheet drawn from one known model, starting from wrong tables: 90 front, 90 in the 3/4 view, 93 side, 88 back before, 98, 98, 99 and 98 after two pushes. So when a view stays low after `fit.py`, a part is missing or far off, or the views of the sheet don't agree. More pushes are not the answer.
- **Write `groups.json`** (the head of `fit.py` shows it) for anything with limbs and layers: left and right arm, left and right leg, head, hair, tail, ornament, torso, skirt, bow. `over: ["Head"]` keeps the hair outside of the head, `layers` higher (10 for a belt) keeps trims on top of their cloth, `views: {"q": 0}` takes a view out for a part that the sheet poses differently there (legs, a turned head). Leaving a view out of the push is fine. Leaving it out of the score is not.
- **Look again, enlarged, at every seam**, in pictures of twice the size of the sheet (double `px` in a copy of `work/frame.json` and draw with that). The numbers rise even when a push goes wrong: skin through the fringe, a trim that sinks in dashes, a collar that waves, pen lines that lie across a view where the sheet has none. The table below has the cures.

### What to change for what you see

| You see | Change |
|---|---|
| Egg-shaped face | Widen the row of `HEAD` at mouth height, narrow the one below it |
| Fringe stands off the forehead | Bring the front y in `SKULL` below z 560 nearer to the front y of `HEAD`, `lift` 1.5 to 3 |
| The eye is hidden from the side on the full side of the parting | The sweep hangs right in the front view but stands too far out. Read its lower edge in the side view, pull `SKULL` back there by up to 14 units, lower edge above the eye |
| The eyebrow is hidden from the side | The hair beside the parting must come back to the skin there (cartoon-style.md, Hair) |
| A flat ornament sinks into the hair or floats | `on = k.resting(['Hair_Fringe'], (x0, z0, x1, z1))`, then y = `on(x, z)`. After making it and again after `refit`: `k.outside(['Clip'], ['Hair_Fringe'])` |
| Skin through the hair after a push | `"over": ["Head"]` in the group of the hair |
| Torn dark patches where two locks lie on each other, in a close-up | `k.stack([...], [what lies below])` in `after()`, behind `refit`. The lowest layer must be made first |
| The cap or a sheet of hair cuts into the head | `k.apart(['Hair_Cap'], ['Head'], rise=True)` |
| The hair looks like one piece with paint on it | It is one. Locks: `scalp_clump`, more layers, `split` lower, `fan` higher, a few strands that stray |
| The hair looks like a comb or like noodles | All locks have the same width and length: big ones of 15 to 24 strands, few small ones, `uneven` .35 or more |
| A gold trim breaks into dashes after a push | `layers` of that group higher, or more `lift` on the trim |
| Scratches on plain cloth | Pen lines from another view: take the part out of `INK`, or raise `least` in `fit.py ink` |
| A calf or a sleeve bulges to a corner after a push | Two views pose the part differently and pull at it from both sides: `"views": {"q": 0}` in its group |
| The edge of a petal looks like a polygon | `parts.curve` |
| A lock has no drawing in it | More thin strands in `n`, `dark` (the tone in the gaps) up to .25. No pen lines on hair: leave it out of `INK` |
| Gold trims look pasted on | `outline=.9` on the trims, a dark line on both sides |
| A piece is black or its light is reversed | `flip=True` on that `grid` (the outside is found by itself, a small open piece can fool it) |
| Skin or a hole between locks | Wider locks, or the cap under them |
| Hair looks striped | Same colour for all locks, lower `groove`, no colour per lock |
| Hair too dark or too light all over | The mesh colour, then `at` of its material |
| Eye not visible from the side | `x` of the eye further out, or a rounder front in `HEAD` |
| A gap between the lid and the white of the eye | `deep` of `eyes.build` lower, `nz` of `Face.build` 100 or more |
| Skin comes through a dress after `take` or `become` | The part is missing in `wear.cover`, or its cloth had no distance to the skin where it was made: .8 units or more |
| `the net has a hole`, `the net is in pieces`, or a knot of faces on the body | Two limbs overlap in the tables: thighs that cross the middle line (x smaller than the radius), a leg that goes on below the first row of the foot, an arm whose first two rows are not the inside and the joint of the shoulder |
| The bodice sinks into a hollow of the body, or stands off like a barrel | `taut` of `wear.Drape` up or down |
| The edge of an armhole is jagged | Cloth that only dives under the skin is cut by it in steps. Let it dive deeper there, cut the hole with `mesh.cut(flags)`, and lay one trim round the whole opening |
| Cloth looks flat, `tone` is low | `shade=k.ratio(...)`, `deep` and `at` of its material, more folds |
| The highlight on the hair is too hard | `shine=` a light tone of the hair, `shine_k` lower, `shine_w` wider |
| Skin cuts through the mouth | `gap` of its patch .6 to .8, `HEAD` front and `NOSE` equal at the lips |
| A step at the wrist | `radius` and `size` of the hand, end of the arm the same width |
| Dirty patches on cloth or skin | `shadow=` of that mesh lower: fringe 0, skin .4, skirt .5 |
| Dark lines all over a part | `outline=` lower, or two layers closer than 1 unit: raise `lift` |
| Layers flicker or cut through | 1.2 units or more between them, all from the same `shell` |
| Fingers like a fork | `curl` larger, knuckles closer to the wrist, check the front direction |

## 5. Show it in Blender

Blender must be open with the MCP add-on connected. Check with the status tool, and take one look at the scene list.

```python
p = '/abs/W/build.py'; exec(open(p).read(), {'__file__': p, '__name__': '__main__', 'RIG': False})
```

- `begin(name)` makes **a scene of its own** and only ever replaces what this kit made under that name. Never delete, reset or save over the person's scenes: that file is theirs. Nothing is saved in an open Blender unless they ask.
- A call that takes much longer than a minute times out. Build in one call, look in the next.
- Shadows are part of the mesh, so material preview, rendered view and every angle look the same. Look with the tool that takes a picture of the viewport, from the front, 35°, the side and the back.
- A file made headless: `bpy.ops.wm.append` or `bpy.data.libraries.load` its scene. Don't open it over their session.

A clay version is a good test of the shape: copy the scene, give everything one grey material, look again. Faults that colour hides show at once.

### Show how it is built

People who care about modelling ask for the triangles, not for a picture. `apart.py` draws them from a saved character:

```sh
python apart.py Name.blend out            # wire: every triangle, front, side, back · locks: one colour for each loose lock · hair: the locks pulled off the head
python apart.py Name.blend out eyes       # the plates of an eye pulled apart, and the opening in the face
python apart.py Name.blend out groups     # body, head, hair, outfit and shoes side by side
```

It is also your own check: a "lock" that shares its colour with its neighbour is one piece with it.

Bones, movement and expressions come **after** the shape: [rigging.md](rigging.md).

## 6. Report

Short: the table of the last score, how many rounds, what still differs and why, where the files are. Attach the comparison picture. Say what you invented because the sheet didn't show it. "About 90%" is only true if `score` said so.
