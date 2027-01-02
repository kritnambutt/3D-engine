---
title: Accuracy
description: What is measured, what is published and what is a guess.
---

## Car sizes

Length, width, height and wheelbase come from published figures for 182 models. The other 21 are estimates, marked `estimate` in `vehicles.json`.

## Car shapes

Shapes are modelled by hand to resemble each car. They are not the makers' CAD data and carry no logos.

- **Most cars** share a base shape for their type.
- **Eleven Toyota models** follow points measured from press photos and walk-around videos. At those points they are about 5–15 mm off on average, and 2–4 cm at the worst ones. The Fortuner and GR Yaris have no final check yet.
- **Seven Mercedes-Benz models** (GLC, electric GLC, CLA, GLE, C-Class, G-Class and AMG GT) follow points measured from press photos. Their outlines are about 7–12 mm off on average, and up to about 5 cm at the worst lower bumper corners. Two sizes cover one version only: the C-Class is the longer C 350 e, and the G-Class width includes the wheel flares.
- **Four Tesla models** use model-specific curves, wheel covers and lighting from real-car photos and published dimensions. These are provisional visual upgrades; calibrated outline/point errors are above the Toyota target for several models. Cybercab wheelbase and some body dimensions are estimated.
- **The Porsche 718 Cayman GT4** follows points measured from three studio images of one car. Its outlines are about 4 mm off those images on average, and 2 cm at the worst point. Its cabin follows one image of the interior, with the parts seen there placed to within about 2 cm. Neither has been checked against photos of a real car. The underside, the bays under the lids and the cabin parts outside that image (seat backs, clutch pedal, left air vent, mirror) are estimates.
- **The Porsche 911, Taycan, Macan and Cayenne Electric** follow points measured from six studio images of each car, and walk-around videos were used to check the details. Their outlines are about 5–12 mm off those images on average. The worst points, 4–9 cm, are mostly along dark lower edges that blend into the shadow in the images.
- **The Porsche 917 KH** follows points measured from photos of real cars. Its outlines are about 14–16 mm off five of them on average. A sixth photo, from behind, fits worse: about 6 cm. The cockpit floor and walls are estimates.
- **Seven Honda models** (CR-V, Civic, HR-V, City, e:N2, Avancier and Step WGN) follow points measured from four to nine of the maker's own pictures of each car. Their outlines are about 4–8 mm off those pictures on average. The worst points, 3–6 cm, are at the front corners, the bonnet edge and the tail spoiler. Spoilers and other added parts are left out of that comparison. The cars have not been checked against photos of a car on the road.
- **Three Isuzu models** (D-Max Hi-Lander, V-Cross and MU-X, 2027 Thai cars) follow points measured from seven angles of the maker's turntable pictures. Their outlines are about 8–9 mm off those pictures on average. The worst points are 7 cm at the pickups' rear bumper corner and 4 cm along the MU-X's windscreen pillar. The published MU-X height is 1,875 mm, but its pictures measure about 1,820 mm to the tip of the aerial, and the model follows the pictures. The cars have not been checked against photos of a car on the road.
- **Lamps, creases and small parts** are simplified.
- **Four Ford models** (Ranger Wildtrak, Ranger Super Duty, Everest Platinum and Bronco Basecamp): the Ranger and Everest follow points measured from eight angles of the maker's studio pictures. Their outlines are about 6 mm and 5 mm off those pictures on average, 6 cm and 3 cm at the worst point. The Bronco, the Chinese electric one, follows seven photos of a real car: 4–8 mm off on average, 5 cm at worst. The real car, sold in China, has left-hand drive; the model has right-hand drive. The Super Duty uses the Ranger's body with its own flares, steel bumpers, grille, stance and wheels. It was checked at 17 points only, about 1 cm off on average and 3 cm at worst.
- **Five Mitsubishi models** (Triton Athlete, Pajero Sport, Xforce, Xpander Cross and the new Pajero) follow points measured from three of the maker's studio pictures of each car. Their outlines are about 1–7 mm off those pictures on average, and 4 cm at the worst point. The pictures show only the side, the front corner and the rear corner, so curves of the nose and tail that don't show well from there are less exact. The cars have not been checked against photos of a car on the road.
- **Five GWM models** (Haval H6, ORA Good Cat, ORA 5 Plus, Tank 300 and Tank 500) follow points measured from five to eight photos of a real car each. Their outlines are about 5–11 mm off those photos on average, and 3–7 cm at the worst points, mostly the windscreen pillars and the corners of the bumpers. Most of the photos show cars sold in China, so trims and left-hand-drive cabins were changed to the Thai cars with pictures of those.
- **Cabins** are generic, except the 718 Cayman GT4's, which is measured from one image, the 911, Taycan, Macan, Cayenne Electric, 917 KH, Alphard, Honda, Isuzu, Ford, Mitsubishi and GWM cabins, which are matched by eye to pictures and videos, and the Tesla-specific seat layout, central display and Cybercab controls.
- **Motorcycles** use published wheelbase, tyre and seat dimensions for 15 models. Hardware and bodywork are approximations based on photographs.
- **Cars from the 1920s to 1940s** are generic shapes of the period, not real models. Their sizes are estimates.

## Physics

Thirty-seven models use published engine, gearbox, tyre and weight figures, with their sources in `vehicles/specs.js`. The other models are estimates based on type and size. Steering wheel turns are published for 56 models. Springs, dampers and tyre grip are estimates for every car.

How the simulated cars compare with published results:

| Test | Models | Average difference | Largest |
|---|---|---|---|
| 0–100 km/h | 18 | 5% | Hilux, 17% too quick |
| 100–0 km/h braking | 9 | 3% | AMG GT, 11% too long |

- **Braking is a fit, not a prediction.** Tyre grip was adjusted to match those 9 braking tests.
- **Top speed is capped** at the published figure. Without the cap, cars would go about 11% faster on average.
- **Cornering and drifting** have no published figures to compare with. They are checked for sensible behaviour only.

Use it for games and learning, not to judge a real car.
