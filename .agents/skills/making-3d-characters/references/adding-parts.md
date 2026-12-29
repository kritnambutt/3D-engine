# Adding parts to the 3D-engine repo

Read `docs/characters.md` first (in Thai), and `CLAUDE.md` for the rules of the repo. One style is one entry in a table. The library page, the builder and the checks find it by themselves.

| New | Table | File |
|---|---|---|
| Ready-made person | `PEOPLE` | `src/characters/people.js` |
| Anime hairstyle | `animeHair` | `src/characters/anime-hair.js` |
| Other hairstyle | `HAIR` | `src/characters/hair.js` |
| Head shape, nose | `FACES`, `NOSES` | `src/characters/head.js` |
| Eyes, eyebrows, mouth, emotion | `EYES`, `BROWS`, `MOUTHS`, `EMOTIONS` | `src/characters/face.js` |
| Clothes | `SLOTS` | `src/characters/wear.js`, `outer.js`, `gear.js`, `hats.js`, `charm.js` |

Heads are measured in standard units: 0 is the chin, .275 is the top of the skull, u is the character's left, w is forward. `H.place(u, v, w)` gives the real point on that character's head, and `H.onFace(u, v, lift)` a point on the skin of the face.

## An anime hairstyle

A style returns a scalp cap and a list of locks (`blades`). Each lock is a line of points with a width.

```js
flip: { name: 'ปลายงอนแบบอนิเมะ', anime: 1, sway: { y: .12 }, make(H) {
  const L = fringe(); // the shared fringe
  for (const s of SIDES) L.push(lock(s, 1.1, .03, .036)); // side, angle from the front, where it ends, width
  L.push(...span(9, 1.8, 2 * PI - 1.8, (a, i) => back(a, .025 + .02 * rnd(i), .05, { flare: .012 })));
  return { f: scalp(capF, H, .006, [.214, .105, .05]), box: capBox(H), s: .0075, blades: L, soft: .72 };
} },
```

- Use `rnd(i)` and never `Math.random`, or the hair changes on every build.
- Vary length and direction a little from lock to lock, and put a second, shorter row under the first so no scalp shows.
- `sway: { y: .12 }` makes everything below that height swing. The locks must end at least .08 lower. Hair shorter than that has no `sway`. Tied tails use `sway: { tails: [[chain, [4 points]]] }`, returned from `make`. Chains 0 to 4 go round the head: left, back left, back, back right, right.
- Hair that reaches the body: push each point out of the clothes with `clear(H, b, point)`.

## Then run

```sh
node tools/check-anime.mjs                      # about 15 seconds: heads, eye sheet, hair, swinging, hats
node tools/character-thumbs.mjs hair            # thumbnails of that kind for the library page (needs `cd site && pnpm install` once)
node tools/check-characters.mjs praew tawan     # poses, clothes and emotions on the characters you name
pnpm run check:package                          # after changing a shader: tests the oldest and the newest Three.js
```

Look at the new part from the front, the side and the back, standing and running. Then describe it in `docs/characters.md` and in `site/src/content/docs/characters.md`, the English copy.
