# The eye sheet

The eyes for every expression are in one picture, split into cells. The head's shader draws the right cell onto the skin, so there is no extra mesh and the eyes bend with the face. Any eye style with `sheet: 1` in `EYES` uses it (`anime` and `animeCool`).

Nothing has to be called to change an expression. `frameOf` in `characters/eye-sheet.js` picks a cell for each eye from what the face is doing: emotions, blinking, `c.dial` and speech.

| Cell | Emotions |
|---|---|
| `open` | neutral, think |
| `smile` | happy, shy |
| `angry` | angry, furious |
| `sad` | sad |
| `wide` | surprised, scared, fluster, nervous, haunted, uncanny |
| `half` | sleepy |
| `glare` | smug, sulk, villain |
| `pity` | despair |
| `closed` | blinking |
| `joy` | laugh, delight, wink |
| `cry` | cry, sob |
| `squeeze` | burst, yuck |

Love, shock, dizzy and deadpan hide the sheet and use modelled marks (hearts, popping eyes, spirals, dashes).

## Swap in a drawn sheet

```js
// 1. A template in this character's colours and eye shape. It is a canvas.
c.eyeTemplate({ flat: true, w: 512 }).toBlob(blob => { /* save blob as eyes.png */ });

// 2. Paint over eyes.png in any program. Keep its size and its transparent background.

// 3. Use it. An address, a canvas, an <img> or an ImageBitmap. null goes back to the built-in sheet.
await c.eyeSheet('/eyes.png');
```

| | `flat: true` | `flat: false` |
|---|---|---|
| Cells | 4 × 3, one whole eye in each, in the order of the table above | 8 × 3, with lashes, whites, iris and highlights apart |
| Order | `FLAT` | `CELLS`: 8 open lids, their 8 whites (`open.white` …), 4 shut lids, `iris`, `light`, `gleam`, `nose` |
| The iris | stays in place | follows the gaze, and grows or shrinks with the emotion |
| Pick it when | someone draws by hand, or a generated picture gives whole eyes | the character looks around, or is seen close up |

Rules for the picture:

- Draw the character's **left** eye. Its outer corner is on the right side of the cell. The other eye is mirrored.
- Every cell is 8 wide by 7 high, such as 512 × 448 pixels. Both layouts keep that.
- Transparent background, straight alpha. Leave a few empty pixels at the edges of a cell.
- The kind of sheet is read from the picture's proportions. Say it yourself with `c.eyeSheet(image, { flat: true })`.
- A sheet with another layout: `{ cols, rows, cells: ['open', 'closed', …] }`. A missing cell shows `open`.

`c.save()` keeps the address of the picture, so pass an address if the character must come back later. Colours in your own sheet don't follow `eyeC`.

`c.eyeSheet` needs a browser. In Node and in GLB files the same eyes are drawn as modelled lines.

## Change the built-in drawing

`paintSheet` in `characters/eye-sheet.js` draws every cell with Canvas 2D. `LIDS` holds the shape of each expression, and `EYES` in `characters/face.js` holds the size and place of the eye on the head. Then run `pnpm run check:anime`. It fails if a cell is never used or if the eyes flicker between two cells. Whether a drawing is cut off at the edge of its cell is for you to see: look at `c.eyeTemplate({ flat: true })`.
