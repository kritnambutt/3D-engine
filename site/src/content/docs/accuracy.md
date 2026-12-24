---
title: Accuracy
description: What is measured, what is published and what is a guess.
---

## Car sizes

Length, width, height and wheelbase come from published figures for 177 models. The other 25 are estimates, marked `estimate` in `vehicles.json`.

## Car shapes

Shapes are modelled by hand to resemble each car. They are not the makers' CAD data and carry no logos.

- **Most cars** share a base shape for their type.
- **Eleven Toyota models** follow points measured from press photos and walk-around videos. At those points they are about 5–15 mm off on average, and 2–4 cm at the worst ones. The Fortuner and GR Yaris have no final check yet.
- **Four Tesla models** use model-specific curves, wheel covers and lighting from real-car photos and published dimensions. These are provisional visual upgrades; calibrated outline/point errors are above the Toyota target for several models. Cybercab wheelbase and some body dimensions are estimated.
- **Lamps, creases and small parts** are simplified.
- **Cabins** are generic, except the Alphard's, which is matched by eye, and the Tesla-specific seat layout, central display and Cybercab controls.
- **Motorcycles** are generic shapes, not real models.

## Physics

Mass, springs, dampers, engine and gears are estimates by vehicle type. They are a starting point for a game, not data about a real car.
