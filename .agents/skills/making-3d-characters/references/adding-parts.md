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

Heads are measured in standard units: 0 is the chin, .275 is the top of the skull, u is the character's left, w is forward. `H.place(u, v, w)` gives the real point on that character's head, and `H.onFace(u, v, lift)` a point on the skin of the face.

## An anime hairstyle

Hair is laid in thick locks from the crown, like clay. A style returns a scalp cap (`dome`) and a list of locks (`blades`). `comb(H)` has the tools. It knows the head, so a lock never sinks into the skull.

```js
flip: { name: 'ปลายงอนแบบอนิเมะ', anime: 1, sway: { y: .1 }, make(H) {
  const { sweep, strand, cap, BANGS } = comb(H), L = [];
  // the lower row first, then the big locks over it: [angle at the crown, at the side, at the tip, height of the tip]
  for (const s of SIDES) for (const [a, b, c, end] of [[2.0, 2.3, 2.1, -.02], [2.6, 2.8, 2.6, -.026], [1.6, 1.95, 1.7, .004], [2.3, 2.5, 2.3, .012], [2.85, 3.0, 2.85, .006]])
    L.push(sweep(s * a, s * b, s * c, end, .074, { curl: -.5, full: .68, t: .014 }));
  return { dome: dome([.19, .15, .05], cap, WHORL, 1.95), soft: .62, blades: [...L, strand(2.2, 2.4, 2.1, 0, .011), ...BANGS()] };
} },
```

- Angles are in radians round the head: 0 is the front, positive is the character's left, π is the back. Heights are in head units.
- `sweep(crown, side, tip, end, width, options)` is one big lock. `slice([[height, angle], …], width, options)` sets every point yourself. `strand` is a thin lock that stands apart. `BANGS()` is the shared fringe, with the locks in front of the ears.
- Options: `curl` rolls the tip in (below 0 flips it out), `hook` turns the tip towards the front, `t` is the most it may be thick, `full` is where along the lock it is widest, and `up` lifts it off the lock below.
- Lay the lower row first. Vary the ends a little from lock to lock, and never use `Math.random`, or the hair changes on every build.
- `sway: { y: .1 }` makes everything below that height swing. The locks must end at least .08 lower. Hair shorter than that has no `sway`. Tied tails use `sway: { tails: [[chain, [4 points]]] }`, returned from `make`. Chains 0 to 4 go round the head: left, back left, back, back right, right.
- Hair that reaches the body: push each point out of the clothes with `clear(H, b, point)`.

## Then run

```sh
node tools/check-anime.mjs                      # about 25 seconds: heads, eyes, mouth, nose, hair, swinging, hats
node tools/character-thumbs.mjs hair            # thumbnails of that kind for the library page (needs `cd site && pnpm install` once)
node tools/check-characters.mjs praew tawan     # poses, clothes and emotions on the characters you name
pnpm run check:package                          # after changing a shader: tests the oldest and the newest Three.js
```

Look at the new part from the front, the side and the back, standing and running. Then describe it in `docs/characters.md` and in `site/src/content/docs/characters.md`, the English copy.
