---
title: Sculpt a character in Blender
description: Give an agent a design sheet. It sculpts the character in Blender, measures it against every view and corrects itself.
---

The characters on the [Characters](/characters/) page are put together in code from ready-made parts. This page is for the other case: you have a design, such as a sheet with the front, the side and the back of a character, and you want a 3D model that looks like it. An agent does the sculpting with the scripts of a skill in this repo, and the result is a Blender file.

![The example character: standing, walking and running, and below six expressions from a smile to a laugh](../../../../docs/images/sculpt-character.webp)

Everyone on this page is the example character that comes with the skill, built from the tables in `starter.py`. She is not made from a design sheet.

## Ask for it

Open the 3D-engine folder in an agent that reads skills, such as Claude Code, Codex or Gemini CLI, and give it the sheet:

```text
Sculpt this character in Blender from the sheet in ~/designs/mina.png.
Keep going by yourself until it is about 90% alike in every view.
```

The skill is in [`.agents/skills/making-3d-characters`](https://github.com/kritnambutt/3D-engine/tree/main/.agents/skills/making-3d-characters). To use it in a project of your own, copy that folder as the [README](https://github.com/kritnambutt/3D-engine#work-with-claude-gpt-or-gemini) shows. The npm package has the Blender part from the first version after 0.7.0.

The agent can work without opening Blender, or build in the Blender you have open when it is connected with an MCP add-on. There it makes a scene of its own and leaves yours alone.

## Try the example character

No agent is needed for this. You need Python and about a minute, plus the time to download Blender. `bpy` is Blender as a Python module, and each release fits only one version of Python: for Blender 5.3 that is Python 3.13.

```sh
mkdir -p export/characters/mina-blender
cd export/characters/mina-blender
cp ../../../.agents/skills/making-3d-characters/scripts/*.py .
cp starter.py build.py
python3 -m venv .venv
.venv/bin/pip install opencv-python-headless numpy scipy bpy
```

Save this as `job.json` in the same folder. The numbers say where the eyes and the mouth are:

```json
{ "name": "Mina", "views": {},
  "face": {
    "eye": { "x": 16.2, "z": 531.7, "w": 15.5,
             "h": 11, "iris": [56, 150, 98] },
    "mouth": { "z": 512.5, "w": 11.4 } } }
```

Then build her:

```sh
# paints the mouth, with all its expressions
.venv/bin/python face_paint.py job.json
# Mina.blend, and pictures from four sides in renders/
.venv/bin/python build.py look
# Mina-rig.blend: bones, and six animations
.venv/bin/python build.py rig
```

On a 4-core computer the last two took 10 and 19 seconds. Every shape is a table of numbers in `build.py`. Change a number and build again.

Units are the same for every character: 0 is the ground and 600 is the top of the head.

## How it is measured

The agent doesn't judge its own work by eye alone. `sheet.py` cuts the sheet into views, puts model and sheet on the same scale and compares them:

| Command | What it does |
|---|---|
| `sheet.py cut job.json` | Cuts the sheet into views at one scale |
| `sheet.py limit job.json` | Says how well one body can follow all the views at once |
| `sheet.py sizes job.json` | Reads the widths and colours to type into the tables |
| `sheet.py score job.json renders` | Scores every view out of 100, and says what to fix next |
| `fit.py all job.json 2 "note"` | The last few units: pushes the finished shape towards all the views at once |

Half of the score is the outline, 30% is the right colour in the right place and 20% is the lines. The goal is 90 in every view, and also for the face and the eyes on their own. The camera, the cut and the colours stay fixed, so the score can only rise when the model gets closer.

**What to expect:** a sheet made from one 3D model can reach 92 or 93 in every view. A hand-painted sheet often contradicts itself, for example with a skirt that is wider from behind than from the front. The front is then followed first. One such sheet ended at 91 from the front, 87 from the back and the side, and 84 in the three-quarter view. The agent reports these numbers as they are.

## Hair in locks, eyes in layers

![Top: the finished head, the same head with every lock of hair in its own colour, the locks pulled off the head, and the triangles of the whole body. Bottom: the eye, the opening in the face behind it, and the flat plates of the eye pulled apart](../../../../docs/images/sculpt-built.webp)

- **Hair** is made of separate locks laid over each other. Some are one or two strands, others 20 to 30. The lowest layer comes first, and each new lock rests on the ones below it.
- **Eyes** are flat plates, one behind the other, in an opening cut into the face: the white, the iris, the pupil, the highlights, and the lashes on top. They close, smile, widen and look around.
- **The mouth** is a picture that follows the curve of the face.

To see how a character is built, draw its triangles:

```sh
# triangles, locks in colour, hair pulled off
.venv/bin/python apart.py Mina.blend out
# the layers of an eye
.venv/bin/python apart.py Mina.blend out eyes
# body, head, hair, outfit and shoes side by side
.venv/bin/python apart.py Mina.blend out groups
```

## Clothes, shoes and hair come off

![The parts side by side: the body in a plain undersuit, the head, the hair, the outfit and the shoes](../../../../docs/images/sculpt-parts.webp)

The body, head, eyes, hair, ornaments, outfit and shoes are groups of their own. Each can be saved to a file and put on another character. The clothes are refitted to the body that wears them: every point keeps its distance to the skin, so the same dress stands out over a fuller chest and lies closer on a slim waist.

![The same outfit on three bodies, from slim to full, each from the front and the side](../../../../docs/images/sculpt-fit.webp)

Save this as `other_body.py` next to `build.py` and run it:

```py
# the tables of this character
import build as b
k, wear = b.k, b.wear
k.use('Mina', 'Mina.blend')
# one .blend for each group
wear.save('wardrobe', ['Outfit', 'Shoes', 'Hair'])
# another body, and everything she wears is refitted to it
wear.become(b.FIGURE, bust=1.6, hips=1.1)
# the shadows again
k.bake()
# pictures from four sides
k.look('other')
```

The sliders are `bust`, `waist`, `hips`, `shoulders`, `arms`, `legs` and `tall`. In the file of another character, `wear.take('wardrobe/Mina-Outfit.blend')` puts the outfit on. Change clothes first and add the bones afterwards, because a skeleton belongs to one body.

## Movement

`build.py rig` adds bones and six animations: Idle, Walk, Run, Smile, Laugh and Emotes. The walk is nearly upright, and the run leans forward about 20 degrees. Hair, skirt and ribbons hang on springs and trail behind.

Nothing should pass through anything else, so the skirt makes room for the legs, the arms make room for the skirt, and the hair stays off the shoulders. `touch.py` measures it in every animation, together with sudden jumps of hair and cloth:

```sh
.venv/bin/python touch.py Mina-rig.blend Walk Run Idle
```

It lists every pair, such as hair in the body or arms in the skirt, with the share of frames where they touch and how deep. One unit is about 2.7 mm. For the example character it still names a few points: skin at the edge of the open neckline, and the sleeves in the armpits. Neither can be seen.

## Keep the design private

A design sheet is somebody's art. Work in `export/characters/<name>-blender/`. There git ignores the pictures, the `.blend` files and what `fit.py` measured from the sheet. It doesn't ignore `job.json` and `build.py`, so leave them out of a commit if the design has to stay secret.

## Not there yet

- These characters are separate Blender models. They don't appear in the [3D library](/library/), and `createCharacter` can't load them.
- The painted colours are Blender materials. They don't travel in a GLB until you bake them to textures.
- A shape that the sheet doesn't show is made up by the agent. It should tell you which ones.
