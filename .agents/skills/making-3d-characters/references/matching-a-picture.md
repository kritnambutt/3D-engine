# Matching a reference picture

This is the ruler for a character made of the kit's parts. To sculpt a design in Blender, use [blender.md](blender.md) instead.

Use the ruler in the 3D-engine repo (it is not in the npm package). It renders the character from the same camera as the picture and measures, with OpenCV, where each part is too big or too small. It never changes the model. You do, one part at a time.

```sh
pip install opencv-python-headless numpy
pnpm run match job.json results/round1
```

`docs/characters.md` and the [Characters page](https://3d-engine.yoplayground.com/characters/#matching-a-reference-picture) show a whole job file. In short:

1. **Lock the camera.** Give each picture at least four `marks` (`eyeOutL`, `eyeOutR`, `nose`, `mouth`, `chin` and so on, in pixels). The first run finds the camera and writes it into the job. It then prints how far each mark is off. Above about 3 %, check that mark, because L is the character's left.
2. **Name the parts.** Give `seeds`, sample points for the colour of the background, hair, skin and whites of the eyes, in the light and in the shade.
3. **Hold two pictures back** with `"hold": true`. They are measured, but you must not use them to decide a change.
4. **Fix one part per round**, in this order: outline of the hair, outline of the face, eyes, nose and mouth, then depth. Change the formula or the numbers of that part, and run again into a new folder.
5. **Look at `sheet.png` after every round.** It has all views in one picture, so one look is enough. `score.json` and `rounds.json` have the numbers.
6. **Stop** when the held-back pictures no longer get better, or after a number of rounds you set before you start.

| Number | Meaning |
|---|---|
| `iou` | how much the two shapes of a part cover each other. 1 is the same shape |
| `all.mean`, `face.mean` | the average distance between the two outlines, in % of the head's height |
| `sides` | the same by direction. Above 0, the model is too big there. Below 0, too small |

Rules:

- Keep the camera of the first round. A better score from a new camera or lens says nothing about the model.
- Don't leave out a part because it doesn't fit.
- A picture from an angle can't show how deep something is. For the nose, chin and forehead, use a side view.
- Use pictures you have the right to use, and keep them out of the repo. Match shapes and proportions, and give your own character its own hair colour, eyes and clothes.
