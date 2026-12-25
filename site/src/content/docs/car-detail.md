---
title: Car detail files
description: How a model is matched to the real car.
---

Most models share a base shape for their type. Eleven Toyota, seven Mercedes-Benz and four Tesla models go further: each has a file in `src/vehicles/detail/` with model-specific shape data. The Toyota and Mercedes-Benz files use points measured from photos or videos of the real car; the Tesla files are provisional photo-referenced approximations. The Porsche 718 Cayman GT4 uses points measured from three studio images of one car and one image of its cabin.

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

`cockpit: { cabin, wheel, door, dash }` (next to `o`, not inside it) replaces the generic dashboard, seats, steering wheel and door panels with ones modelled for that car, in a file of their own next to its detail file. `cabin(b, S, A)` uses car coordinates, `wheel(b)` is drawn in the plane of the rim with the driver towards −z, and `door(t, S, z0, z1)` is the inside of the left door, mirrored for the right one. `dash` is required and places the live gauge of the test drive, `{ kind, p, w, h, tilt }`: its kind from `gauge.js` (`round` for a single round dial), centre, width, height and tilt. `check-cabin` tests that the driver can read the speed and gear on it. The floor, bulkhead, wheel housings, rear shelf and headliner stay generic. Parts may come within 4 mm of the body skin instead of 35 mm, so a dashboard can reach the windscreen. Cars far away still use the generic cabin, so set `o.lay` to match: `o.lay.wheel` is the centre of the steering wheel (`[x, y, z]`) and `o.lay.tilt` its angle in radians. `lining`, also outside `o`, sets the headliner and pillar material (default `roof`). `tidy: 1`, outside `o` as well, ignores tiny cracks inside a panel (open edges under 6 cm in total) when its folded edge is made; use it when thin body-coloured lines float in the doorway of an open door. See `porsche-718-cabin.js`.

## Low mid-engined cars

`mid: 1` puts a flat engine behind the seats and the fuel tank in front. `bucket: 1` gives seats with a built-in headrest, and `o.lay.y` sets the seat height when the car is too low for the usual formula. `o.beam` and `o.crash` move the side rails and the front crash beam when they would show below the doors or inside an air intake, and `o.towerF` lowers the front strut towers under a low bonnet. `paint: [colour, metallic]` sets the default colour in the library and on the test-drive page. All are optional, and other cars stay as they were. See `porsche-718.js`.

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
| Mid-engined coupé | `porsche-718.js` |
| Boxy off-roader | `mb-g.js` |
| MPV | `toyota-innova.js` |
| EV sedan | `tesla-3.js` |
| Six-seat crossover | `tesla-yl.js` |
| Driverless coupe | `tesla-cab.js` |
