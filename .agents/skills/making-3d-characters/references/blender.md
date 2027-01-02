# Sculpting a character in Blender to match a design

For "make a 3D model of this character" with a design sheet, a turnaround or a single picture. You build it from tables of numbers with a script, measure it against the sheet, and **keep correcting by yourself until it is about 90% alike**. Read [cartoon-style.md](cartoon-style.md) first.

## Contents
Where it runs · 1 Read the sheet · 2 The grey sculpt: head and body in one piece · The eyes, the brows and the mouth · The skin, a picture of its own · 3 First build · Hair in locks · Clothes that come off · 4 The loop to 90% · The last few units: `fit.py` · What to change for what you see · 5 Show it in Blender · Show how it is built · 6 Report

## Where it runs

Set a folder for the work. In this repo use `export/characters/<name>-blender/`. Never add the sheet itself to git: it is somebody's art.

```sh
mkdir -p W && cp <skill>/scripts/*.py W/ && cp W/starter.py W/build.py      # W = the work folder
python3 -m venv W/.venv && W/.venv/bin/pip install opencv-python-headless numpy scipy pillow bpy
```

- `sheet.py` and `face_paint.py` need `cv2`. Blender's own Python doesn't have it, so run them with the venv. `fit.py` needs `bpy`, `cv2` and `scipy` together, so it runs only there. If `pip install bpy` finds nothing, the Python version is the wrong one: the page of `bpy` on PyPI names it.
- `toon_kit.py`, `parts.py` and `eyes.py` need only `bpy` and `numpy`. `body.py`, `head.py`, `skin.py`, `wear.py`, `swing.py` and `touch.py` need `scipy` too, so a build with a body does. They run **headless** in the venv (`pip install bpy` works only with the Python version that release was built for, see its page on PyPI), with `blender -b -P build.py`, or **inside the person's open Blender** through Blender MCP.
- Do the rounds headless when you can: one takes 10 to 20 seconds, a rich character 15 to build and 30 to draw. Shadows are worked out on all cores (`TOON_ONE=1` for one). Put the result into the open Blender after the first build, then every few rounds, so the person can watch it.
- `pip install bpy` is slow or finds nothing, but Blender is installed? Leave `bpy` out of the venv and make the venv with the Python version and the numpy version of that Blender. Then every command below that says `python` and needs Blender is `blender -b --factory-startup --python-exit-code 1 -P run.py -- build.py front face` (`run.py` says it all).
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

**Another face in every view** (a glance in front, a laugh in the 3/4 view)? Put a `pose.py` beside `build.py` with `def face(view):` that sets it, with `k.feel` or the shape keys. `fit.py` calls it before it draws that view. Build and hand over with the calm face.

**Only one picture?** Score that view, and design the rest in the same style. Say so in the report.

### The face from its largest picture

On a full-body sheet a head is about 100 pixels high. `face` in `score` enlarges that, and a blurred face is easy to match: one character scored 90 there and 78 against a large picture of the same head, with a nose like a beak, lash lines twice as heavy as drawn and an open gap behind the fringe. So when the design has a separate picture of the face or the hair, give it a second job and **judge the head by that one**:

```json
{ "name": "MinaHead", "work": "workh", "renders": "rendersh", "px": 6, "low": 494, "width": 170, "sheet": "/abs/path/head-sheet.png", "palette": {"...": "..."},
  "views": { "front": {"box": [33, 47, 479, 466], "az": 0, "mid": 264, "head": 54, "ground": 2179} } }
```

- It uses the units of the body. Pixels for one unit: `p` = (row of the chin - row of the top of the hair) / (the same distance in units on the body sheet). Then `ground` = `head` + 600 * `p`, a row far below the picture. `mid`: the column of the middle line in front, in a turned view a point you know from the body sheet, such as the tip of the nose.
- `low` is a height just under the chin. Nothing below it is cut or scored, so the neck and the collar don't count.
- Draw with `k.feel('open'); k.views('workh/frame.json', 'rendersh')`, then `python sheet.py score head.json rendersh "what I changed"`. Here 1 unit off still counts as in place, not 3.
- Read eye, mouth, nose and jaw from this picture too (`sheet.py grid head.json front -40 490 40 560`), never from a smile or a half closed eye on the body sheet.
- The hair on the two pictures may differ. The outline follows the body sheet, the face follows the large one.

## 2. The grey sculpt: head and body in one piece

**This comes before eyes, skin, hair and clothes.** `wear.figure(FIGURE, ...)` makes one closed mesh, the part `Skin`: skull, face, ears, neck, trunk, arms, hands with fingers, legs and feet share their points. The head is `FIGURE['head']` (`head.py`), the rest the other tables (`body.py`). Look at it in grey until it is right:

```sh
python build.py clay        # clay/: the whole body, the head close (0, 35 and 90 degrees), a hand and a bare foot close, each with and without its triangles
```

**The head** needs a few heights and the outline of the face from the front view. `head.cartoon` knows the rest: the proportions of a cartoon head from the side (cartoon-style.md, Head and face).

```python
EYE, LIPS = JOB['face']['eye'], {**JOB['face']['mouth'], 'nose': z under the nose}
HEAD = head.cartoon(EYE, LIPS, chin=500.6, crown=585, front=-41.4,     # heights, and the y of the forehead. crown: the top of the SKULL, about 1/6 of the head below the top of the hair
                    face=[(z, half width), ...],                       # 8 to 12 rows of the face in the front view, from the chin up to the eyes
                    wide=29.4, nose=1, muzzle=1,                       # half width of the skull (.37 of its height), how far nose and mouth stand out
                    ears=dict(y=3, z=527, size=16.5, out=1), form=dict(brow=1, hollow=1, ball=1, cheek=1, lips=1, chin=1))
```

- **Never read the crown off the sheet:** it only shows the hair. A skull that fills the hair looks like a long forehead with a thin cap. Put `crown` low and let the hair stand off it.
- The jaw gets its corner in the rows of `face` at the height of the mouth. Rows at the chin stand close together (1 to 3 units), or it is pointed.
- Compare with the side view of the sheet: nose, lips and chin within 2 units. Shorter or longer: `nose` and `muzzle`, .8 to 1.2. **The lip line must show from the side.**
- It returns plain tables, and any of them can be replaced: `rows` (z, half width, front y, back y, y of the widest place), `nose` (the middle line of the face from the side) and `muzzle` (the same line without the nose). For a head that isn't a cartoon, write them by hand.
- `form` says how strong each form is: `brow` the ridge that carries the eyebrow, `hollow` the dip the eye lies in and the deeper one beside the nose, `ball` the eyeball under the lids (leave it at 1), `cheek`, `lips`, `chin`. 1 is a soft young face. 1.5 in `brow` and `hollow` gives a stronger one, .5 a doll.
- The eye is an opening with a real socket behind it, the mouth a cut between two lips with a pocket behind it. Loops of faces run round each of them, so they open and close without creases.
- The neck ends inside the head: the last rows of `neck` go on behind the jaw to about the height of the ear hole. Under the chin both melt into each other.
- Every head made with `head.py` has the same points in the same order. So eyes, mouth and hair of one character fit another one.

**The body**, in the same way: the tables are the body without a chest (`torso`), the chest (`bust`, so a slider can change it), paths with radii for neck, arm and leg, the hand (`hand`), the foot (`foot`) and the nails (`nails`), and muscles and bones laid on with `add` (seat, knee, collar bone) or cut in with `cut` (the spine). Give legs and arms their real outline: a thigh that tapers to the knee, a calf, an ankle. A path may not run back on itself, so the leg ends where the foot begins. Measure a little inside the clothes of the sheet.

- Never put a body together from tubes stuck into each other, or set a head on a neck: shoulders, hips and throat look like a jointed doll, and clothes measured on it have no shape to follow. `body.py` melts the volumes of the tables into one surface and lays an even net of four-sided faces on it, with loops round the eyes, the mouth, each chest, the shoulder, the armpit, the hip and each finger.
- That is how sculptors block a figure out by hand too, and what to keep if you model one in an open Blender: start with one ring round the rib cage, mirrored. Keep the faces large and four-sided until the outline is right. **Pull the arm, the neck with the head, and the leg out of openings in the trunk** and never add them as separate pieces. For the face: a ring of faces round each eye, drawn on the front view and then set back in the side view. A strip down the middle line, laid on the profile: bridge, nose, lips, chin. Rings round the mouth. Then fill the cheek between them, the jaw, the forehead and the back of the skull, and pull the neck out of the head. Compare the front and the side by turns after every change. Subdivide, and only then smooth. Ears, collar bones and other small forms come last.
- **Turn the grey figure round before you go on.** Flat spots, a step at the throat, a hollow shoulder or a face that isn't one yet will show in colour and in the clothes later. It is a clay mannequin: one colour, smooth, no inner suit and no anatomical detail. For a character who is, or might be, a minor leave a plain base layer on and don't show the bare body.

### The arms and the shoulders

Arms that are too thin are the first thing people see: the whole figure looks starved. The sheet often hides the arm in a sleeve, so the arm gets guessed, and too thin.

- **The upper arm is about as thick as the neck** (a half width of 11 to 12 in a figure of 600 units). Above the elbow it is still 9/10 of that, the forearm below the elbow 4/5, above the wrist 3/5. It tapers in one soft line, without a waist in the middle and without a knob at the elbow.
- **The shoulder slopes.** From the neck the line falls gently, rounds over and runs on into the outside of the arm. A ball that stands out over a thin arm is a doll's joint: bring the second row of `arm` in and down, and let the widest row come after it, a little below.
- The waist and the rib cage go with it. Look at neck, arm, waist and thigh of the grey figure together, from the front, before you go on.
- **If the sleeve of the sheet is narrower than such an arm, move the arm to the middle of the sleeve first,** then let the sleeve out with `wear.lift(['Sleeves'])`. Don't thin the arm.

### The hands

They are part of the same mesh, and `body.py` models them the way a sculptor does:

1. **One finger first:** a slim tube that tapers to a round tip, with loops of faces before, on and after every joint, so it bends there and nowhere else.
2. Four of them side by side, each with its own length. The knuckles stand on an arc, the middle one in front and highest, the little finger further back, lower and bent more.
3. **The palm is the four fingers drawn back to the wrist.** Its lines run from the fingers to the wrist without a break, so the back of the hand is one smooth arch. A box with fingers stuck on it is what a wooden hand looks like.
4. **The webs lie a little beyond the knuckles,** and from the back the skin slopes down into them.
5. **The thumb grows out of an opening in the side of the palm,** near the wrist, off the plane of the palm and turned towards it, with a fold of skin to the index finger. It is the same tube, shorter and thicker, and ends near the first joint of the index finger.
6. **The palm has its pads** (อุ้งมือ): the ball of the thumb, full and egg-shaped from the wrist to the thumb, the longer and flatter edge of the hand on the other side, and a low roll below the fingers. Between them the palm is hollow. From the thumb side the ball stands out in front of the palm. A flat palm is a glove. The wrist is narrower than the hand and runs into the arm.

`wrist` and `knuckle` (of the middle finger) say where the hand is and where it points, `hand=dict(...)` changes the rest. Read them off the front view first: the line from the wrist to the fingertips, its length, and how far the thumb stands away from it. Then the side view: how wide the hand is, and how far thumb and little finger spread.

| `hand=` | Is |
|---|---|
| `size` | How large the hand is for its distance from wrist to knuckle. A hand is a little over twice that distance long. Palm too long for its fingers: a shorter distance and a larger `size` |
| `front=(x, y, z)` | Where the thumb side faces. `(-.25, -.97, 0)`: an arm that hangs, seen from its back in the side view. `(-.55, -.83, 0)`: turned in a little |
| `bend`, `curl=(index, middle, ring, little)` | Degrees at the knuckles, and at the joints after them. 12 and `(8, 10, 12, 15)` is a hand at rest, 0 and 0 a flat one |
| `thumb=(spread, towards the palm, length)` | 1 is normal. Small in the first: the thumb lies close to the index finger |
| `long`, `slim`, `wide`, `fan` | Length and thickness of the fingers, width of the palm, how far the fingers spread |
| `pads`, `wrist` | How full the pads of the palm are (1 normal, 1.3 clearly seen, .6 a slim hand), and how thick the wrist is |

Look at `clay/hand_*.png` from the back, the thumb side and the palm, with the triangles: a loop at each joint, no dent or tooth in the webs, tips that are round and not pointed. **Then close the hand:** in the run the fingers have to curl into the palm, with the thumb along the side of the index finger. They turn about the line across their own knuckles, which `swing.py` reads from the joints, so check it from the palm side for a hand you model yourself.

**Nails** are thin curved plates that lie in the skin of the finger tips, parts of their own (`Nails`, `Toenails`, made by `nails.py`). `wear.figure` always makes them, because a hand without nails looks like a glove. **Oval is the default**, in a tone of the skin:

```python
FIGURE['nails'] = dict(shape='almond', color=(196, 60, 84))      # oval (default), round, square, almond, point. long=, wide= change the size, toes=None leaves the toes out, False leaves all out
nails.build(wear.bare(FIGURE), 'square')                          # another shape on the finished character
```

A nail starts in the skin at the cuticle, is arched across like the finger, and only its end is free. Nails that lie in a closed shoe or a glove are hidden with the skin under them.

### The feet

**Make the bare foot first, flat on the ground, and the shoe after it** (`foot.py`), also for a character who never takes her boots off: the shoe gets its shape, and the ankle its joints, from the foot in it. The way a sculptor does it:

1. **The side view is one drawn line,** not a sum of balls and tubes: shin, crease of the ankle, instep, toes, under the ball, the arch, the heel, and up the heel cord into the calf.
2. **Standing, the foot is a wedge.** From the crease of the ankle the top falls in one hollow sweep to the toes: steep at first, then flatter and flatter. No hump after the crease, and nothing that is flat first and then drops. The same line runs on over the big toe: look from the inner side, where a step at the root of the toe shows first.
3. **The heel grows out of the calf.** The cord comes down narrow, slants back and widens into the heel, in one line. The heel is furthest back low down, a third of its height over the sole. It is not a ball stuck on under a notch. Seen from behind the cord is a ridge with a soft hollow on both sides, and the heel hangs under it like a drop.
4. The ankle bones: the inner one higher and further forward than the outer one, both soft.
5. The arch: hollow on the inner side only. The outer edge stands on the ground all along.
6. The ball, broad and slanted: it lies further back at the little toe, and the top of the foot falls off to that side.
7. **Toes are short and full, not fingers.** They come out of the foot late (the big one shows .14 of the length of the foot, the others .11), lie close together, are as high as they are wide, and end round. Their tips stand in a slanted row. Long thin toes with deep gaps make a hand out of the foot.
8. The shin comes straight down into the ankle, and the calf swells behind it, not in front.

Heel, outer edge, ball and toe tips stand on one level. Look at `clay/foot_*.png`: outside, inside, front, back and the sole.

**On tiptoe it must not look swollen or splayed.** That happens when the flat foot is only turned: the ankle folds, the instep bulges in front of the shin, the heel sticks out like a ball and the ball of the foot is squashed flat. Look at the bare foot from the side at 45° and 60° and check:

- The shin and the instep come closer to **one line**, at 60° they are one. Nothing stands out in front of it.
- The ankle is as thick as in the flat foot.
- The cord still runs into the heel in one line. Under the heel the sole curves into the arch.
- The **middle of the foot turns further than the heel**: 56° against 40° at 45°, 72° against 53° at 60°. That is what makes the arch deep.
- The toes lie flat, but **the ball does not**. Only its front touches the ground. Behind that the sole rises in a round curve, because the skin is stretched over the bones, and the foot is no wider there than when it stands flat.

Draw every pose in **one scale** (`apart.foot(h=...)`). A picture fitted to the foot makes a raised foot look thicker than it is, because it is shorter.

`foot.py` holds the line in three poses, `FRONT` and `SOLE`, and everything in between swings round the ball. `STEM` and `HEEL` say how wide the foot is at each place. If a picture of a foot is given, lay its outline over yours in the same poses and change those rows, **the standing foot too**, and then look at it from behind, from above and at the toes. A good outline alone doesn't show toes like fingers.

```python
FIGURE['foot'] = dict(ankle=(17.3, 2, 19), size=76)                            # flat, with room for the sole of a shoe
FIGURE['foot'] = dict(ankle=(14.6, -3.8, 43), size=73, lift=46, slim=.95)     # the same foot in a high heel
```

| `foot=` | Is |
|---|---|
| `ankle`, `size` | The joint of the ankle, in the middle of the leg, and the length of the foot: about .13 of her height. The joint is .205 of that length above the ground in a flat foot, .47 at `lift=37`, .50 at 45 and .52 at 60 |
| `lift` | Degrees the heel is up. The foot turns on its ball and **the toes stay flat on the ground**. 0 stands flat, 35 to 46 is a high heel, 45 and 60 are on tiptoe |
| `turn`, `wide`, `slim` | How far the toes point out, width of the ball and the toes, thickness of ankle and heel |
| `arch`, `toes`, `spread` | Height of the hollow, length of the toes, room between them |

- `B.tiptoe(60)` returns the points of the same body in another pose of the foot. `swing.py` uses it to make the joints bend like the sculpt ([rigging.md](rigging.md)).
- The last row of `leg` lies above the foot, half a foot length over the ankle joint at most, and about .10 of the length wide and .12 deep to each side. Lower rows are left out, because the foot brings its own ankle. The shin is led into that ankle by itself: its lowest rows move to the ankle's place and thickness, up to the middle of the calf, so there is no step.
- Don't thicken the ankle with `add`. Two volumes of the same size that lie in each other swell by a quarter of the melting distance, which is how a foot made of tubes gets its humps. The leg passes into the foot by a slow change from one to the other instead.
- Then the shoe: rings round the foot with 1 to 2 units of room, a sole of its own, and `wear.lift(['Shoes'])` where the foot still stands through it. Put the foot in the middle of the shoe: cut both through from the side and look, before you push the shoe out. Give `wear.cover` **every** part that closes the shoe, the sole too, or the toes stay visible from below.

### The eyes, the brows and the mouth

```python
B = wear.figure(FIGURE, SKIN, LINE, look=LOOK)
eyes.build(B.head, HEAD['eye'], move=B.move); mouth.build(B.head, HEAD['mouth'], move=B.move)
```

- `eyes.py` lays flat meshes into the socket: a white plate, the shadow of the lid, iris, pupil, two lights, a glow, then the lash line with its corner and the crease on the lid. The iris is bigger than what you see of it, and the lids cover the rest. It is one flat plate that looks straight ahead and never bends. The white follows the eyeball that `head.py` puts under the lids (`ball`), so from the side you see a sliver of iris in front and white behind it. Where a glance or a blink needs more room behind the lids, every layer goes back by the same amount, so their order never changes. The brows are parts of their own, `Brow_L` and `Brow_R`, and lie on the ridge.
- `mouth.py` makes the lip line, teeth, tongue and the dark inside, behind the cut.
- Half, closed, happy, angry, sad, surprised, the look to all sides and the mouths `smile laugh a o i frown grin gasp` are shape keys on the skin and the plates together. They mix, so a blink is a movement. Try them without bones: `k.feel('happy', mouth='laugh')`.
- Compare the eye with the enlarged face of the sheet and change its numbers (`iris_w`, `iris_tall`, `tilt`, `thick`, `tail`, `crease`, `brow`, `lash`) until it reads as the same person. `work/face.png` shows sheet and model side by side after each score. For a quick look before the first build, `python face_paint.py job.json` draws eyes and mouth from the same numbers (`face/preview.png`). Nothing of that drawing goes on the model.
- A new kind of eye, or a changed rim? Look at every expression in grey and close. A fold at a corner shows there first.

### The skin, a picture of its own

The sculpt has no colour. `skin.py` lays it out flat (head, trunk, arms, hands, legs, soles, the seams behind and inside where nobody looks) and paints a picture on it from a recipe, 2048 pixels wide:

```python
LOOK = dict(blush=(250, 200, 188), lips=.28, nose=.8)                                   # the skin this character is built with
import skin; skin.put(B, dict(base=(214, 168, 136), freckles=70, lips=.5))              # another skin on the same sculpt, in a second or two
skin.save('skin.png'); skin.guide(B, 'guide.png'); skin.load('skin.png')                # paint over it by hand, with the net as a guide, and take it back
```

- The recipe names base, lips, blush, eye shadow (`lids`), the warm tips (`nose`, `joints`, `ears`), nails, moles (`dots`), freckles and pictures on the skin (`marks`: a tattoo, a scar). It finds the places by the sculpt itself, so one recipe fits every face.
- **No light and no shade in the picture.** They stay in the material, or they would be counted twice and would not turn with her.
- One picture per character. Keep it beside the model: two characters can share a sculpt and differ by their skin.
- The materials `Skin`, `Leg` and `Face` take it with `picture=True` in `k.paint`. Without that the skin is one flat colour.

## 3. First build

`build.py` is a complete simple character. Replace its tables with the numbers from `sizes`, and its parts with the parts you listed. Everything is in units.

| Part | Tool in `toon_kit` | Numbers come from |
|---|---|---|
| Head and body, one mesh, **before anything else** | `wear.figure(FIGURE, skin, look=LOOK)` | step 2 |
| Eyes, brows, mouth | `eyes.build`, `mouth.build` | step 2 |
| Whatever lies close to the body: bodice, shirt, belt, collar, tights | `d = wear.Drape()`, then `d.rows()` and `d(angle, z, lift)` | the body. The sheet only says where its edges and seams run |
| Skirt, coat, anything that stands off | `shell(rows)` then `.rows()` | half width from the front, front and back y from the side |
| Panels, overlays, collars, sashes | `shell.panel(left, right, lift)` | `trace` of that colour |
| Folds at a hem | `.rows(..., wave=lambda a, u: ...)` | count the folds in the front view |
| An ornament that lies on hair | `resting`, then `outside([...], over)` so nothing of it sinks in | front view |
| Limbs, sleeves, socks read from two views | `rings(rows)`, rows `(z, left x, right x, front y, back y)` | `grid` |
| The edge of a petal, a panel, a collar | `parts.curve(points, corner)`: smooth, sharp only where you say | `unroll`, `grid`: 6 to 12 points |
| Trims, straps, piping, laces | `Mesh.tube(points, radius)` with points from the same shell, `h(angle, z, lift)` | `trace` or `pick` |
| Hair on the skull | `parts.panel(mesh, shell(SKULL), way, cuts, lift)`: a wide sheet, its hem cut into pointed tips | root at the crown, tips where the design sheet has them. Next section |
| A single lock or a stray strand | `scalp_clump(mesh, shell(SKULL), [(angle, z), ...], widths, n=strands)` | the same |
| Free locks, tails, buns | `clump(mesh, points, widths, normals, n=strands)`, `braid(...)` | front and side view together |
| Arms, legs, sleeves | `Mesh.tube(points, radii)` | front and side |
| Hands | on the body, see The hands. `hand(mesh, wrist, knuckles, curl=...)` makes a loose one, for a glove or a doll | front view |
| Shoes | rings of `ring(half, front, back, z, x=...)` | side view |

`parts.py` has the ones that come back in most designs: `hair_sheet` (one piece over the skull with a drawn lower edge: only for hair that is combed flat under a tail or a hat, or as the dark layer below the locks. As a fringe it looks like one piece with paint on it), `tail` and `tie`, `puff` sleeves, `pleats`, `frill`, `bow`, `shoe` with straps.

**Colours of a material.** The mesh has the lit colour. `shade=` and `deep=` multiply it in linear light, so don't type the shade you see: use `shade=k.ratio(lit, shade)` with the two tones from `sizes`. `at` says how much of the thing lies in shade: .45 to .65 for soft cloth, up to .85 when the sheet shows large shaded areas. Tails, buns and braids that hang get a `cloth` material in the colour of the hair: the band of light of `kind='hair'` belongs to the head only.

An open sheet of cloth needs `thick=.6` or more, or it has no outline. If the mouth on the sheet is open, build with that one: `k.feel('open', mouth='laugh')` before the pictures.

Colours are given as 0 to 255, and `begin()` and the materials must come first. Mirror by hand: loop over `q in (-1, 1)` and multiply x by `q`.

**Look past the edges.** A strip of dark cloth beside a petal, or a thin rim behind a panel, is a part of its own that continues underneath. Follow it round the body in the other views and build it. Two such pieces that were read as shade cost a skirt a whole round of the wrong fixes.

Build **every** part in the first round, roughly. A missing ribbon costs more likeness than a slightly wrong sleeve.

### Hair: sheets, cut to points, in layers

Hair is never one lump. Look at the hair of the design and count: which big pieces, what lies on what, where single strands stray. Then work like a modeller with paper: **lay a wide sheet, cut its hem into pointed tips, lay the next one on top.** One row of a table for each sheet, **the lowest layer first**:

```python
h = shell(SKULL, 2.15); m = Mesh('Hair_Fringe', 'Hair', HAIR, group='Hair')
#   the way down: (angle, height, half width in radians), from the crown to the hem
way = [(-.34, 599, .9), (-.32, 586, .6), (-.3, 565, .38), (-.32, 547, .3), (-.38, 537, .27)]
#   the cuts: (share of the width, where the cut begins, where the tip ends, turn, flick)
cuts = [(1, .6, .9, -.36, 1.), (1.5, .54, 1.04, -.28, .8)]
parts.panel(m, h, way, cuts, lift=2.6)
```

- Where a cut begins runs from 0 at the root to 1 at the hem: .55 to .75. Where a tip ends: .85 to 1.08, and no two neighbours alike. `turn` bends the tip sideways, 1 is half the sheet. `flick` is how far it stands off the head at the end, below 0 it rolls in.
- Two or three cuts for a sheet at the side or the back, five to seven for a fringe. Tips of one width and one length look like a comb.
- A short haircut is 15 to 20 sheets: a dark inner one behind each ear, the long ones with `lift` 1 to 1.5, then short ones with `lift` 3 over the joints. Three to five single strands last, with `scalp_clump(..., n=1)` or `n=2`.
- All sheets start at the same height at the crown, or the cap shows when the head nods.
- Look at it with `python apart.py Name.blend out locks hair`: every sheet in its own colour, then pulled off the head. One big patch of one colour is a lump: cut it or split it.
- `starter.py` has a whole haircut made this way.

**Locks of fine strands.** Where the design draws the strands inside a lock, or for a tail, one line for each lock:

```python
h = shell(SKULL, 2.15); m = Mesh('Hair_Fringe', 'Hair', HAIR, group='Hair')
#                path from the crown to the tip: (angle, height)                 half widths       lift    strands, for each cut of the lock
k.scalp_clump(m, h, [(-.60, 596), (-.76, 576), (-.94, 548), (-1.04, 526)], [3, 9, 9.5, 5], lift=1.6, n=[5, 6, 4], split=.68)     # 15 strands
k.scalp_clump(m, h, [(.14, 595), (.20, 576), (.24, 555), (.22, 541)], [1.2, 3, 3, 1.], lift=3.4, n=1)                          # one stray strand
m.make()
```

- `n` is the number of strands. A list cuts the lock into thick strands first and each of those into thin ones, as real hair falls. `split` is where the cut begins (0 the root, 1 the tip), `fan` how far the strands spread, `uneven` how different their lengths are, `curl` how much the ends turn.
- A front made of such locks needs 12 to 20 of them in three to five layers, most of 13 to 24 strands and three to six of one or two. A tail needs 20 or more.
- After the last change of shape, in `after()`: `k.stack(['Hair_Fringe'], ['Head', 'Hair_Cap', 'Hair_Back'])`. In the order you made them, it lifts every lock until it lies on the skin and on the locks below. Without it a push leaves locks sunk into each other, which shows as torn dark patches.
- One lock is a closed piece with a back, so it can be seen from below when it swings.

### Clothes that come off

`put` every part in its group: `Body`, `Eyes`, `Mouth`, `Hair`, `Ornaments`, `Outfit`, `Shoes` (the `group=` of a mesh). `wear.py` does the rest. `wear.show(['Body'])` takes everything off and leaves the grey sculpt, `wear.show(['Body', 'Eyes', 'Mouth', 'Hair'])` only the clothes.

- **Clothes take their shape from the body.** `d = wear.Drape()` is the finished body as cloth sees it, stretched over the hollows (`taut`). Build everything close to the body on `d(angle, z, lift)` with a lift of 1 to 3 units, trims and buttons too. Then a change in FIGURE or a slider changes the bodice with it. If the sheet wants a wider bodice, the body is too slim: change FIGURE, not the lift.
- Every body made with `figure` has the same points, and that is what lets clothes move from one to another. Sections of it have names, `Torso Neck Arms Hands Legs Feet Head Ears`: `wear.cover(clothes, ['Arms'])`, `k.section('Skin/Arms')`.
- After a push towards the sheet the skin may stand through a sleeve or a boot: `wear.lift(['Sleeves'])` and `wear.lift(['Boots'], deep=10)` in `after()` let the cloth out there. It leaves cloth that lies more than `deep` units inside the body, 4 unless you say so, because a sleeve has such places in the armpit. A boot has none, and a shin that stood 5 units through one showed as a pink spot. So look at the shoes from the front and the back after every change of a foot.
- In `after()`: `wear.note()` writes down on which body the clothes were made, `wear.cover([parts])` hides the skin that lies under cloth so that it can't come through. Call it before `k.rewash`, so the light of the sheet doesn't stain hidden skin. The skin is still there: `wear.uncover()`, or `wear.show([...])` without `Outfit`. Name for a limb only what is worn on it: `wear.cover(['Sleeves', 'Cuffs'], ['Arms'])` after the call for the rest. An arm that is also hidden under the chest of a dress shows a cut edge at the shoulder as soon as it lifts. `rows` is how far the skin goes on under the hem, 2 if you say nothing: less and the hem looks jagged when it slips, more and skin comes through. More only where you can look into an opening (the leg in a wide boot: 5), 0 for a foot in a shoe.
- `wear.save(folder, ['Outfit', 'Shoes', 'Hair'])` writes each group to a file. In the scene of another character `wear.take('Name-Outfit.blend')` puts it on: every point keeps its distance to the skin, so the dress stands out over a fuller chest and lies closer on a slim waist, trims stay on their cloth, and high heels put the feet on their toes. The two characters may differ in height. The skin under the new clothes is hidden again by itself (`wear.recover()`), and what the old ones covered comes back. Hair and ornaments are fitted to the skull in the same way, eyes and mouth to the rim of their openings, as deep behind the new face as they lay behind their own. Skins move too: `skin.put` or `skin.load`.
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
- **Write `groups.json`** (the head of `fit.py` shows it) for anything with limbs and layers: left and right arm, left and right leg, hair, tail, ornament, skirt, bow. Head, ears, neck and body are one skin and move as one, stiff piece with the eyes and the mouth, so leave them out of it. `over: ["Head"]` keeps the hair outside of the head, `layers` higher (10 for a belt) keeps trims on top of their cloth, `views: {"q": 0}` takes a view out for a part that the sheet poses differently there (legs, a turned head). Leaving a view out of the push is fine. Leaving it out of the score is not.
- **Look again, enlarged, at every seam**, in pictures of twice the size of the sheet (double `px` in a copy of `work/frame.json` and draw with that). The numbers rise even when a push goes wrong: skin through the fringe, a trim that sinks in dashes, a collar that waves, pen lines that lie across a view where the sheet has none. The table below has the cures.

### What to change for what you see

| You see | Change |
|---|---|
| Egg-shaped face | Widen the row of `HEAD` at mouth height, narrow the one below it |
| A smooth egg with eyes on it, no hollows in the grey picture | `form` of `HEAD`: `brow` and `hollow` up to 1.5. Still flat: the nose line has no dip at its root |
| A long forehead, or hair as thin as a bathing cap | `crown` of `head.cartoon` lower, and leave the hair (`SKULL`) where the sheet has it |
| From the side the face is flat, the mouth can't be seen | `muzzle` and `nose` up to 1.2, `w` of the mouth wider. No `muzzle` in hand-written tables: the lips have nothing to stand on |
| You look into an empty bowl under the hair | `parts.hair_inside(mesh, name, wear.bare(FIGURE).head).make()` in `after()`, behind `refit`. `name`: the part that was made with `hair_sheet` |
| A heavy or angry brow, a tired look | `brow` and `hollow` of `form` down to .6 |
| The head sits on the neck like a ball, or a fold under the chin | The `neck` ends too low or too thin: its last rows go on inside the head up to the ear hole, and its front y lies behind the chin |
| The crown or the chin is pointed | More rows there, 1 to 3 units apart, the half width growing like a circle |
| A crease at the corner of an eye or the mouth in one expression | Two edges cross there: `tilt`, `w` or `tail` of the eye a little smaller, then look again with `python build.py clay` and `k.feel(...)` |
| Empty air between fringe and forehead | Bring the front y in `SKULL` at the hairline nearer to the forehead, `lift` 1.5 to 3, a dark layer below |
| The eye is hidden from the side on the full side of the parting | The sweep hangs right in the front view but stands too far out. Read its lower edge in the side view, pull `SKULL` back there by up to 14 units, lower edge above the eye |
| The eyebrow is hidden from the side | The hair beside the parting must come back to the skin there (cartoon-style.md, Hair) |
| A flat ornament sinks into the hair or floats | `on = k.resting(['Hair_Fringe'], (x0, z0, x1, z1))`, then y = `on(x, z)`. After making it and again after `refit`: `k.outside(['Clip'], ['Hair_Fringe'])` |
| Skin through the hair after a push | `"over": ["Head"]` in the group of the hair |
| Torn dark patches where two locks lie on each other, in a close-up | `k.stack([...], [what lies below])` in `after()`, behind `refit`. The lowest layer must be made first |
| The cap or a sheet of hair cuts into the head | `k.apart(['Hair_Cap'], ['Head'], rise=True)` |
| The hair looks like one piece with paint on it | It is one. Sheets in layers with `parts.panel`, cuts that begin higher, tips of different lengths, a few strands that stray |
| The tips look blunt, or like one saw edge | Cuts begin too low or all tips end alike: cut from .55 to .7, ends from .85 to 1.08, neighbours with another `turn` |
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
| Gold trims, flowers or buttons turn grey after `fit.py` | Their names into `k.OWN_COLOUR`: they keep the colour you gave them |
| The band of light on the hair lies level, the sheet draws it as a bow | `k.begin(..., head=dict(tilt=12, fade=-.3))`: higher at the sides, still there at the back |
| Hair too dark or too light all over | The mesh colour, then `at` of its material |
| From the side the whole iris shows, or there is no white behind it | The lids lie on the slope of the face: `ball` of `form` back to 1, and the iris on the flat plate of `eyes.build`, not on the skin |
| The iris comes through the lid, or its edge has a step, in a glance or a blink | The plate lies too near to the lid, or two depths are mixed in one layer. Keep it flat and move all layers back together (`need` and `push` in `eyes.py`) |
| Eye not visible from the side | `x` of the eye further out, or a rounder front in `HEAD` |
| A gap between the lid and the white of the eye | `deep` of `eyes.build` lower |
| The skin looks dirty or has two shades on top of each other | Shade was painted into the skin picture. It belongs in the material |
| A picture of the skin painted by hand shows a line | It crosses the edge of an island in `skin.guide`: paint a little over the edge, or keep the line inside |
| Skin comes through a dress after `take` or `become` | The part is missing in `wear.cover`, or its cloth had no distance to the skin where it was made: .8 units or more |
| `the net has a hole`, `the net is in pieces`, or a knot of faces on the body | Two limbs overlap in the tables: thighs that cross the middle line (x smaller than the radius), a leg that goes on below the first row of the foot, an arm whose first two rows are not the inside and the joint of the shoulder |
| The bodice sinks into a hollow of the body, or stands off like a barrel | `taut` of `wear.Drape` up or down |
| The edge of an armhole is jagged | Cloth that only dives under the skin is cut by it in steps. Let it dive deeper there, cut the hole with `mesh.cut(flags)`, and lay one trim round the whole opening |
| Cloth looks flat, `tone` is low | `shade=k.ratio(...)`, `deep` and `at` of its material, more folds |
| The highlight on the hair is too hard | `shine=` a light tone of the hair, `shine_k` lower, `shine_w` wider |
| Teeth or tongue come through the lips | `z` and `w` of the mouth in `HEAD` and in `mouth.build` must be the same numbers |
| A step at the wrist | The last row of `arm` as wide as the wrist of the hand (about 5.5 units at `size=1`), and the line from there to `wrist` and `knuckle` without a sharp corner |
| Dirty patches on cloth or skin | `shadow=` of that mesh lower: fringe 0, skin .4, skirt .5 |
| Dark lines all over a part | `outline=` lower, or two layers closer than 1 unit: raise `lift` |
| Layers flicker or cut through | 1.2 units or more between them, all from the same `shell` |
| Arms like sticks, a ball on the shoulder | The arms and the shoulders, above: as thick as the neck, the second row of `arm` in and down |
| The palm is flat | `pads` up to 1.3, and look from the thumb side |
| Nails are buried, or stand off | The tip of that finger is narrower than its joint before: `slim` up. For one nail `long` and `wide` of `nails` |
| The toes stand higher than the ball of the foot, or sink in | `ankle` is too high or too low for `size` and `lift`: the sole belongs at 0, or at the top of the shoe's sole |
| The foot on tiptoe looks swollen, or folds at the ankle | Shin and instep are not one line, or the ankle joint lies behind the shin. Lay its outline over a picture of a foot in the same pose, see [The feet](#the-feet) |
| The standing foot looks like a hand | Toes too long and thin, gaps too deep, or a hump on the instep. A wedge with short, full toes, see [The feet](#the-feet) |
| The heel bulges, or the ball of the foot spreads flat on tiptoe | No heel cord: the back line has to run from the calf into the heel without a notch. And the sole leaves the ground right behind the toes, in a curve |
| The toes tear or fold where they leave the foot | The instep or a pad reaches past the webs. Its last row ends before the toes do |
| Skin comes through the toe of a shoe | The shoe is shorter or narrower than the foot in it: a wider ring there, not a smaller foot |
| Fingers like a fork | `curl` and `bend` larger, `fan` lower, check `front` |
| The hand in the front view points another way than on the sheet | The line from `wrist` to `knuckle`, then `bend`. Lay the outline of the grey hand over the sheet before you turn anything else |
| The thumb can't be seen from the side | `front` more towards y, the second number of `thumb` lower |
| Fingers bend backwards, or sideways | The axis must run across the knuckles of that hand. `swing.py` reads it from the joints: a hand of your own needs `joints` like those of `wear.figure` |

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
