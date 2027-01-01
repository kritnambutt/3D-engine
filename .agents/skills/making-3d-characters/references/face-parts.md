# The sculpted anime face

An anime face has no pictures on it. The head is a grid of squares with openings for the eyes and the mouth, and each opening is filled by a sculpted part that moves on every frame.

| Part | How it is made | File in `characters/` |
|---|---|---|
| Eyes | The skin sinks into a socket. An eyeball sits inside, about 4 mm behind the skin. The iris is a flat plate that faces forward: from the side only a narrow sliver shows at the front edge of the eye, white behind it. The lids are skin that slides over the ball, and the lashes grow from the edge of the lid | `eyes.js` |
| Mouth | Two edges that meet when it is closed and part when it opens, with lips, corners, a crease, the inside of the mouth, teeth and a tongue | `lips.js` |
| Nose, cheeks, jaw | Part of the head's own formula. The nose has a bridge and a tip that show in the side view | `head.js`, `head-mesh.js` |
| Skin that follows | Muscles pull the grid: jaw, cheeks, brow, nose, lips | `flex.js`, `face-grid.js` |

Emotions, blinking, speech, `c.dial` and `c.lookAt` move all of it. Nothing extra has to be called. Love, shock, dizzy, deadpan, burst and yuck show drawn eyes (hearts, spirals, dashes) in place of the eyeballs. GLB files hold the same face, with a shape key for every emotion, blink, gaze direction and mouth shape.

## Change it on one character

`tune` nudges a part from −1 to 1:

```js
await c.set({ tune: { eyeSize: .4, eyeTall: -.2, eyeTilt: .3, irisSize: .2, lash: .5, mouthSize: -.2, noseOut: .5 } });
```

## A new eye style

Add one entry to `EYES` in `characters/face.js`. Heads are measured from the chin at 0 to the top of the skull, .246 on an anime head. The hair on it reaches about .3.

```js
animeSharp: { name: 'อนิเมะหางชี้', socket: 1, cu: .046, cv: .099, hw: .0226, hh: .011, sq: 2.2, iris: [.012, .0138], lash: .006, wing: .011, up: .22, glow: .3 },
```

| Field | Meaning |
|---|---|
| `socket: 1` | sculpt it. Without this, the style is a flat cartoon eye |
| `cu`, `cv` | the middle of the eye: distance from the middle of the face, height from the chin |
| `hw`, `hh` | half the width and half the height of the opening |
| `iris` | half the width and half the height of the iris |
| `lash`, `wing` | the thickness of the lashes, and the length of the outer corner |
| `up` | how far the outer corner tilts up |
| `glow` | blush under the eye |

Then run `node tools/check-anime.mjs face`. It fails when an eyeball comes through a lid, a closed eye leaves a gap, a mouth doesn't open, or the nose doesn't stand out past the lips. Look at the face from the front, from 35° and from the side, with the eyes open, half shut and closed.
