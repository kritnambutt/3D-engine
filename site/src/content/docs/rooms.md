---
title: Period rooms, radios and dolls
description: Furniture for homes and public offices from the 1920s to 1950s, eight radios and six dolls.
sidebar:
  label: Period rooms
---

[Turn these around in the 3D library](/library/?part=radio-cathedral)

![A room set up with these pieces](../../../../docs/images/assets-rooms.webp)

Seventeen pieces for homes and public offices from the 1920s to 1950s (`HOME`), eight radios from the 1930s to 1950s (`RADIOS`) and six dolls (`TOYS`).

```js
import { home } from '@kritnambutt/3d-engine-kit/assets/home.js';
import { radio } from '@kritnambutt/3d-engine-kit/assets/radios.js';
import { toy } from '@kritnambutt/3d-engine-kit/assets/toys.js';

const lamp = home('lamp-table', { on: 1 });
const set = radio('radio-keys', { on: 1, tune: .4 });
scene.add(home('bed-iron', { color: 1 }), lamp, set, toy('doll-bear'));

lamp.userData.power(0);   // switch off; 0 and up sets the brightness
set.userData.tune(.7);    // move the dial needle, 0 to 1
```

- `color` picks a colour set, counting from 0. The sets are in `colors` on each entry.
- Lamps and dials glow but do not light the room. Add a light at `lamp.userData.lightAt`.
- The back of `shelf-wall`, `curtain-pair`, `clock-wall`, `door-double`, `window-sash` and `lamp-goose` is at z = 0, so they sit flush against a wall. The mattress of `bed-iron` is .46 m high and its head is on the −z side.
- The top of the rod on `lamp-hang` is at y = .95. Raise the lamp until that point meets the ceiling.
- Set `clock-wall` with `home('clock-wall', { time: [10, 25] })`, or later with `clock.userData.time(10, 25)`.
- The frosted glass on `door-double` has no lettering. `door.userData.panes` gives both panes as `[x, y, z, width, height]`, so you can place your own sign.
