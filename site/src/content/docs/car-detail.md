---
title: Car detail files
description: How a model is matched to the real car.
---

Most models share a base shape for their type. Eleven Toyota, seven Mercedes-Benz and four Tesla models go further: each has a file in `src/vehicles/detail/` with model-specific shape data. The Toyota and Mercedes-Benz files use points measured from photos or videos of the real car; the Tesla files are provisional photo-referenced approximations. The Porsche 718 Cayman GT4 uses points measured from three studio images of one car and one image of its cabin. The 911, Taycan, Macan and Cayenne Electric use six studio images each, and the 917 KH uses photos of real cars. Seven Honda models (CR-V, Civic, HR-V, City, e:N2, Avancier and Step WGN) use four to nine of the maker's own pictures each. Three Isuzu models (D-Max, V-Cross and MU-X) use seven angles of the maker's turntable pictures. Four Ford models (Ranger Wildtrak, Ranger Super Duty, Everest Platinum and Bronco Basecamp) use eight studio pictures each, or seven photos of a real car for the Bronco. Five Mitsubishi models (Triton, Pajero Sport, Xforce, Xpander Cross and Pajero) use three studio pictures each. Five GWM models (Haval H6, ORA Good Cat, ORA 5 Plus, Tank 300 and Tank 500) use five to eight photos of real cars each.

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

The four Porsche road cars share one cabin in `porsche-cabin.js`: `cockpit: cockpit({ kind: 'taycan' | 'macan' | '911' | 'cayenne', yC, zD })`. Five Hondas do the same with `honda-cabin.js`: `cockpit({ kind: 'crv' | 'civic' | 'hrv' | 'city' | 'en2', yC, zD, up })`, where `up` lifts the rear bench clear of the frame, in metres. The three-row Hondas have cabins of their own (`honda-avancier-cabin.js`, `honda-stepwgn-cabin.js`) that reuse `seat`, `door`, `wheel`, `pillow`, `tilted` and `ring` from `honda-cabin.js`, and a new cabin for another brand can do so too. The three Isuzus do that in `isuzu-cabin.js`: `cockpit({ kind: 'dmax' | 'vcross' | 'mux', yC, zD, up })`. `seat` takes `tone` (bolster material, with `pale`), `head` (headrest material) `long` (stitching along the seat, `0` for none), `cap: 1` (the top of the backrest in the `tone` material too) and `wave` (the number of zigzag seams across the backrest, with `quilt`), `stripe` (the material of a stripe down the backrest) and `midTo` (how far up the backrest the centre material reaches, 0–1, default .675). `door` takes `{ skin, amb: 1, arm }`, the panel material, a light strip along it and the armrest material. The Rangers and the Everest share `ford-cabin.js`: `cockpit({ kind: 'wildtrak' | 'superduty' | 'everest', yC, zD })`. The Bronco has its own `ford-bronco-cabin.js`. All five Mitsubishis share `mitsu-cabin.js`: `cockpit({ kind: 'triton' | 'psport' | 'xforce' | 'xpander' | 'pajero', yC, zD, up })`. In its `KIND` table, `mono: 1` puts the gauge on one long display shared with the centre screen, and `grip` sets the material of the grab handle in front of the passenger. Parts that the Mitsubishi bodies share are in `mitsu-kit.js`. All five GWMs share `gwm-cabin.js`: `cockpit({ kind: 'h6' | 'cat' | 'ora5' | 't300' | 't500', yC, zD, up })`, with body parts in `gwm-kit.js`. `door` also takes `shell` (the material of the panel's frame instead of black plastic), `spk` (the speaker cover), `lip` (how far the top edge reaches towards the glass, default −.05) and `hug` (keep the panel this many metres off a door with a deep hollow). The dashboard in `isuzu-cabin.js` takes `wood`, the material of a wide trim board with a silver line under it. `o.midY` sets the top of the box under the dashboard (default 15 cm below the base of the windscreen), for when that box shows. Always set `o.lay` to match the cockpit, at least `zD`, `zs` and `z2` (`z3` too with three rows). Without it the steering wheel stays at the library's default place, which can be behind the dashboard. A race car can have a `cockpit` too, with two extra values: `at`, the centre of the steering wheel, and `zs`, the `z` of the driver's seat. See `porsche-917.js`. `o.lay.yF` and `o.lay.zF` set how high the raised rear floor is and where it starts. Move it back when its step cuts through the rear seats.

## Pickups

`o.bedY` is the top edge of the bed as `[z, y]` points, for a rail that isn't level. Without it the rail is at `o.br` all the way. `o.bedZ` is the `z` of the inner wall at the tailgate (default 7.5 cm in front of the tail). `o.bedX`, `o.bedLow` and `o.gate` set the width, lower edge and tailgate. Two models can share one body: `isuzu-vcross.js` takes the body of `isuzu-dmax.js` and adds its own parts, and `ford-ranger.js` and `ford-rangersd.js` both build on `ford-pickup.js`. When the published length or width includes steel bumpers or flares that you model as separate parts, give the size of the bare body in `o.L` and `o.W` (metres), and set `o.track` too. See `ford-rangersd.js`. In `wheel`, `lip` sets the material of the rim edge and of any spoke face that has none of its own.

## Low mid-engined cars

`mid: 1` puts a flat engine behind the seats and the fuel tank in front. `bucket: 1` gives seats with a built-in headrest, and `o.lay.y` sets the seat height when the car is too low for the usual formula. `o.beam` and `o.crash` move the side rails and the front crash beam when they would show below the doors or inside an air intake, and `o.towerF` lowers the front strut towers under a low bonnet. `paint: [colour, metallic]` sets the default colour in the library and on the test-drive page. `o.sub` sets the height of the subframe, for when it shows under the bumper, and `o.bows` the `z` of each roof beam (`[z, …]`), so a beam can sit between two panes of a real glass roof. Draw that glass twice, full size at `lod: 0` and 12–25 mm smaller all round at `lod: 1`. Otherwise the opening in the headliner can be wider than the glass at a distance, which looks like a hole. All are optional, and other cars stay as they were. See `porsche-718.js`.

## Soft shapes, spare wheels and frames

| Option | What it does |
|---|---|
| `o.swell` | Smooth round bumps with no crease: `[{ on: 'top' \| 'front' \| 'rear', at: [x, u], s: [width, length], a: height }]`. A negative `a` makes a hollow. Use it around round headlamps. |
| `o.lip` | How sharp the edge between bonnet and nose is in the middle of the car, compared with its corners (default .3, 1 = the same). |
| `o.softSide: 1` | Leaves out the mesh line along the shoulder, for cars without a crease there. Saves several thousand triangles. |
| `o.linerY` | Lowest `y` of the wheel housing towards the tail, for rear bumpers that sweep up. |
| `back.plateX` | Moves the rear plate sideways, for a tailgate with a spare wheel. The plate opens with the tailgate unless `back.plateOn` is `'body'`. |
| `trim.spareX`, `spareY`, `spareZ` | Centre of the spare wheel. |
| `ladder` | Gives the car a ladder frame. A number shortens the rear of the frame by that many metres. |

`o.wl` must be the real horizontal length of the windscreen. If it is too short, the driver's eye sits too low to see the road. Don't limit the windscreen polygons to `lod: 0`, or the headliner covers the glass, and draw them before the `paint` shapes on the side.

`mid: 2` puts the engine behind the rear axle, as in the 911. A `gate.hinge` written as `[y, z]` opens the engine lid on its own and leaves the rear window in place. `frunk` in `porsche-kit.js` lines the space under the front lid with a cover and a luggage tub. See `porsche-911.js`.

## Race car bodies

These options are for bodies that the usual car shape can't make. All are optional. See `porsche-917.js`.

| Option | What it does |
|---|---|
| `o.join` | How softly the cockpit melts into the body. The default is .16 |
| `o.pit` | Straight-walled pits cut from above, such as an engine bay or a channel along the tail: `{ pts, y, top, k, lo, side }` |
| `o.track` | Distance between the left and right wheel centres |
| `o.P.archF`, `o.P.archR`, `o.archX` | The real outline of the wheel arches as closed `[z, y]` loops, always given as a pair, and how far in the upper arch reaches |
| `o.doorX`, `o.doorIn` | A door that reaches into the roof starts at this `x`. The door is this deep from the side (default .16) |
| `o.gate.deep` | How far forward the rear lid reaches, for a tail that opens in one piece (default .4) |
| `o.topY` | The lowest height that `top` shapes in `draw` can cover |
| `o.crash` | Third value: the width of the rear bumper beam |
| `wheel.hex` | A six-sided centre-lock nut: `[radius, thickness, material, hole radius]` |
| `face.plate: false` | A car without number plates |

## How to work

1. Collect photos of one trim level: side, front, rear, and both three-quarter views. Keep them outside the repo, because they belong to other people.
2. Use `node tools/car-lab.mjs` to find the camera position in each photo and read points from it. Run it without anything else to see every command.
3. Get the body shape right before adding details.
4. Note where each value comes from: `p` for a maker's photo, `m` for measured from a real car, `e` for an estimate.
5. Compare the model with the photos, then run `pnpm run check`.

## Good files to start from

| Body type | Example |
|---|---|
| Van | `toyota-alphard.js`, `honda-stepwgn.js` (tall and boxy) |
| SUV | `toyota-fortuner.js`, `honda-avancier.js` (three rows), `isuzu-mux.js` and `ford-everest.js` (ladder frame), `ford-bronco.js` (boxy, spare wheel on the tailgate) |
| Pickup | `isuzu-dmax.js`, `isuzu-vcross.js` (same body, more parts), `ford-ranger.js`, `ford-rangersd.js` |
| Sedan | `toyota-ativ.js` |
| Three-door hatchback | `toyota-gr.js` |
| Two-door coupé | `mb-gt.js` |
| Mid-engined coupé | `porsche-718.js` |
| Rear-engined coupé | `porsche-911.js` |
| Electric SUV | `porsche-cayenne.js` |
| Race car | `porsche-917.js` |
| Boxy off-roader | `mb-g.js` |
| MPV | `toyota-innova.js` |
| EV sedan | `tesla-3.js` |
| Six-seat crossover | `tesla-yl.js` |
| Driverless coupe | `tesla-cab.js` |
