# Adding parts to the 3D-engine repo

Read `docs/characters.md` first (in Thai), and `CLAUDE.md` for the rules of the repo. One style is one entry in a table. The library page, the builder and the checks find it by themselves.

| New | Table | File |
|---|---|---|
| Ready-made person | `PEOPLE` | `src/characters/people.js` |
| Anime hairstyle | `animeHair` | `src/characters/anime-hair.js` |
| Other hairstyle | `HAIR` | `src/characters/hair.js` |
| Head shape, nose | `FACES`, `NOSES` | `src/characters/head.js` |
| Eyes, eyebrows, mouth, emotion | `EYES`, `BROWS`, `MOUTHS`, `EMOTIONS` | `src/characters/face.js` |
| Clothes | `SLOTS` | `src/characters/wear.js`, `outer.js`, `frock.js`, `gear.js`, `hats.js`, `charm.js` |

Heads are measured in standard units: 0 is the chin, .275 is the top of the skull, u is the character's left, w is forward. The skull of an anime head is lower, .246, and its hair stands up to about .3: the hair makes the head big, not the skull. `H.place(u, v, w)` gives the real point on that character's head, and `H.onFace(u, v, lift)` a point on the skin of the face.

## An anime hairstyle

**Sheets first, then cut, then lay them in layers.** Hair is never one lump.

1. **Lay a sheet**: a wide curved panel that follows the head from the crown down.
2. **Cut it** from the hem up. Each cut end is its own closed piece, gets narrower, and runs out in a sharp point. Neighbours end at different heights and bend different ways. One or two flick out.
3. **Lay the next sheet on top**, shorter, over the joints of the ones below. Three layers: a dark inner one, the long ones, the short ones. Then a few single strands.

A style returns a scalp cap (`dome`) and the list of pieces (`blades`). `comb(H)` has the tools. It knows the head, so a sheet never sinks into the skull.

```js
flip: { name: 'ปลายงอนแบบอนิเมะ', anime: 1, sway: { y: .1 }, make(H) {
  const { panel, sides, strand, cap, fringe } = comb(H);
  return { dome: dome([.19, .15, .05], cap, WHORL, 1.95), soft: .62, blades: [
    // the dark inner layer
    panel([[.2, PI, 1], [.1, PI, .9], [-.02, PI, .9]], [[1, .8, .96, -.1, 4], [1.2, .82, 1.04, 0, 4], [1, .8, .95, .1, 4]], { lvl: .42, dusk: .34 }),
    // long sheets: the way down [height, angle, half width], then the cuts [width, cut from, end, turn, flick]
    panel([[PEAK, PI, .9], [.2, PI, .6], [.1, PI, .52], [0, PI, .5]], [[1, .68, .95, -.34, 12], [1.3, .76, 1.06, .2, 16], [1, .66, .97, .38, 14]], { lvl: .74 }),
    ...sides([[PEAK, 1.6, .7], [.2, 1.7, .46], [.1, 1.78, .42], [.03, 1.68, .4]], [[1, .66, .94, -.56, 8], [1.2, .72, 1.06, -.6, 8]], { lvl: .8 }),
    ...sides([[PEAK, 2.2, .8], [.2, 2.2, .6], [.1, 2.26, .5], [.01, 2.1, .46]], [[1, .66, .93, -.44, 14], [1.3, .74, 1.05, -.5, 10], [1, .68, .96, .3, 18]], { lvl: .78 }),
    // shorter sheets over the joints
    ...sides([[PEAK, 2, .7], [.2, 2.02, .42], [.06, 1.98, .33]], [[1, .62, .9, -.5, 14], [1.3, .68, 1.06, -.54, 10], [.7, .56, .78, .5, 20]], { lvl: .98, up: .003 }),
    ...sides([[PEAK, 2.7, .7], [.2, 2.7, .42], [.06, 2.66, .33]], [[1, .62, .9, -.5, 16], [1.3, .68, 1.06, .4, 12]], { lvl: .98, up: .003 }),
    strand(2.2, 2.4, 2.1, 0, .011, .014), ...fringe()] };
} },
```

- Angles are in radians round the head: 0 is the front, positive is the character's left, π is the back. Heights are in head units. `PEAK` is the middle of the crown, where all sheets meet.
- `panel(way, cuts, options)` is one sheet, `sides(...)` the same sheet on both sides. `strand` is a single thin strand. `fringe({ lock })` is the shared front: one wide cut sheet, two narrow ones over it, the sheets in front of the ears (down to the height `lock`) and three strands.
- A cut is `[width, cut, end, turn, flick, lift]`. `width` is its share of the sheet. `cut` is where the cut begins, from 0 at the root to 1 at the hem. `end` is where the tip ends, a little under or over 1. `turn` bends the tip sideways, 1 is half the sheet. `flick` lifts it off the head, in thousandths of a head unit, below 0 rolls it in.
- Options: `lvl` is the layer, from 0 on the scalp to 1 on the outline of the hair. `up` lifts it off the sheet below, `t` is the thickness, `dusk` darkens an inner layer, `ridge` is how early the grooves show above the cuts.
- Two to four cuts for a narrow sheet, five to seven for a fringe. Tips of one width and length look like a comb.
- Never use `Math.random`, or the hair changes on every build.
- `sway: { y: .1 }` makes everything below that height swing. The tips must end at least .08 lower. Hair shorter than that has no `sway`. Tied tails use `sway: { tails: [[chain, [4 points]]] }`, returned from `make`. Chains 0 to 4 go round the head: left, back left, back, back right, right.
- Hair that reaches the body: give `panel` its own surface with `surf: (angle, height, lvl, up) => point`, push each point out of the clothes with `clear(H, b, point)`, and add `slow: [8, 30]` so that it is worked out once on a coarse table. See `flow`. Tails lay their sheets round a middle line: see `twin`.
- **Look at it in clay with the triangles** from the front, the side, the back and above: `pnpm run match` draws that. Every tip its own piece? No skin between the sheets?

## Then run

```sh
node tools/check-anime.mjs                      # about 25 seconds: heads, eyes, mouth, nose, hair, swinging, hats
node tools/character-thumbs.mjs hair            # thumbnails of that kind for the library page (needs `cd site && pnpm install` once)
node tools/check-characters.mjs praew tawan     # poses, clothes and emotions on the characters you name
pnpm run check:package                          # after changing a shader: tests the oldest and the newest Three.js
```

Look at the new part from the front, the side and the back, standing and running. Then describe it in `docs/characters.md` and in `site/src/content/docs/characters.md`, the English copy.
