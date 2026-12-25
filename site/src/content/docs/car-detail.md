---
title: Car detail files
description: How a model is matched to the real car.
---

Most models share a base shape for their type. Eleven Toyota, seven Mercedes-Benz and four Tesla models go further: each has a file in `src/vehicles/detail/` with model-specific shape data. The Toyota and Mercedes-Benz files use points measured from photos or videos of the real car; the Tesla files are provisional photo-referenced approximations.

:::note
This page is a summary. The full reference, with every value and its normal range, is in Thai: [car detail reference](/th/car-detail/).
:::

## What the file contains

The file is named after the model id, is listed in `detail/index.js`, and overrides the model's line in `models.js`.

| Part | What it sets |
|---|---|
| `o` | The body shape: roof line, glass, shoulders, wheel arches, folds and dents |
| `draw` | Flat shapes on the body, such as lamps, grille, windows and trim |
| `dressUp` | Raised pieces, such as light strips, mirrors, handles and spoilers |
| `wheel` | The wheel design: spokes, plates and hub |
| `trim`, `face`, `back` | Ready-made parts to use, change or leave out |
| `exhaust`, `pipes` | `exhaust: 0` hides the ready-made tailpipes. Add `pipes: 1` or `2` so the driving figures still count them |

You model the left half (`x ≥ 0`), and it is mirrored to the right. Heights are from the ground, and `z = 0` is midway between the axles.

## Model-specific cabin and articulation

`o.centerScreenOnly` hides the extra driver display, `o.noSteeringWheel` removes passenger-facing driver controls while retaining road-wheel steering, and `o.captainMiddle` selects a six-seat 2+2+2 cabin for three-row vehicles. `o.fixedHood` disables bonnet articulation and `o.butterfly` sets the front door's inclined hinge (`at: [z, y]`, `axis: [x, y, z]`, `angle` in radians). All are opt-in; the existing generic car behavior is unchanged otherwise.

## How to work

1. Collect photos of one trim level: side, front, rear, and both three-quarter views. Keep them outside the repo, because they belong to other people.
2. Use `node tools/car-lab.mjs` to find the camera position in each photo and read points from it. Run it without anything else to see every command.
3. Get the body shape right before adding details.
4. Note where each value comes from: `p` for a maker's photo, `m` for measured from a real car, `e` for an estimate.
5. Compare the model with the photos, then run `pnpm run check`.

## Good files to start from

| Body type | Example |
|---|---|
| Van | `toyota-alphard.js` |
| SUV | `toyota-fortuner.js` |
| Sedan | `toyota-ativ.js` |
| Three-door hatchback | `toyota-gr.js` |
| Two-door coupé | `mb-gt.js` |
| Boxy off-roader | `mb-g.js` |
| MPV | `toyota-innova.js` |
| EV sedan | `tesla-3.js` |
| Six-seat crossover | `tesla-yl.js` |
| Driverless coupe | `tesla-cab.js` |
