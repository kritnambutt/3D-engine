# Bones, swinging hair and cloth, idle, run, expressions

`scripts/swing.py`, after the shape is done. It reads the parts of a `toon_kit` character, adds a skeleton with Mixamo names, chains for everything that hangs, works out the swing and writes it as ordinary keys. So it plays in any Blender without a simulation.

In `build.py`, the function `rig()` is a complete example. `python build.py rig` builds, rigs and saves `<name>-rig.blend`. Through Blender MCP, run the same file with `'RIG': True`. If the call times out, put the three `r.act(...)` in separate calls.

## Keep parts apart

One object per part that moves by itself: head, each eye, mouth, fringe, back hair, side locks, tails, ribbons, body, top, skirt, sleeves, hands, legs, shoes. That is how the kit builds them. Don't join them. One object takes **one** kind of chain: `fall` or `tail`, not both. So the curls beside the face are not in the fringe, and hanging ribbons are not in the ornament they hang from.

## Steps

1. `r = swing.Rig({...})`: joints of the left side in units. Take them from the tables of `build.py`. After `fit.py push` the parts are no longer where the tables say: wrap the numbers in `k.moved(point, 'Sleeves', 'push.npz')`, as `starter.py` does, also the paths of `r.tail`. `swing.JOINTS` lists all of them with working defaults for a character of about 6.5 heads. Change `hips spine chest upper neck head top` too when the proportions differ much.
2. A chain for everything that hangs:

| What | Call |
|---|---|
| Hair down the back, a cape | `r.fall('HairBack', 'Head', parts, heights, angles)`, 0° front, 90° the character's left, 180° back |
| Fringe | the same with `kind='fringe'`, two or three heights |
| Skirt, dress, long coat | `r.fall('Skirt', 'Hips', parts, heights, kind='skirt', base='torso')` with **all** layers and trims of the skirt in `parts` |
| A ponytail with a part that falls forward | two `r.tail(...)` on the same part, every lock goes to the nearest path |
| A bow on the skirt | in the `parts` of the skirt: its loops stay with the waist, its ends swing |
| A twin tail, side lock, ribbon | `r.tail(name, 'Head', path, parts, kind)`, kinds `hair`, `front`, `ribbon` |
| Wide sleeves | `r.sleeve('Sleeve', parts, lengths)`. Tight sleeves need nothing |

   `heights` go from where it starts to move down to the tips: three points for short hair, five or six for long.
3. `r.bind({part: rule})` for the rest. A rule is a bone name (`'Head'`, `'Neck'`, `'Spine2'`) for stiff things, or `'body'`, `'torso'`, `'arms'`, `'legs'`, `'hand'`. It stops and names the parts you forgot.
   Pen lines (`Ink_<part>`) take the weights of the part they are drawn on. They need no rule.
4. `r.act('Idle', r.idle())`, `r.act('Run', r.run())`, `r.act('Emotes', r.emotes())`, `r.done('Idle')`.

The rig object has the face: `eye_L`, `eye_R` (0 open, 1 half, 2 closed, 3 happy, 4 angry, 5 sad, 6 surprised), `mouth` (0 smile, 1 laugh, 2 a, 3 o, 4 i, 5 frown, 6 closed grin, 7 gasp), `look_x`, `look_y`. For your own animation make a list of `r.pose(f, N, face, {bone: turn})` and use `swing.show(E, a, b, 'happy', 'laugh')`.

## Look at it moving

`swing.clip(folder, 'Run', az=(0, 90), frames=[0, 4, 8, 12], px=(300, 582))` draws frames. Look at four frames of the run from the front and the side, and at the idle and every expression, before you make a film. For a film draw all frames, at most about 150 a call through MCP, and join them: `ffmpeg -framerate 24 -i 0_%04d.png -vf format=yuv420p out.mp4` (put a background behind them first, the pictures are see-through).

| You see | Change |
|---|---|
| A knee comes through the skirt | `Rig(J, radii={'thigh': (30, 27), 'shin': (24, 16)})` |
| Hair goes through the back | `radii` `chest`, `belly` |
| Hair stands up like a fan in the run | fewer degrees between `angles`, weight (third number) of that kind in `KIND` up |
| Too stiff, too wild | first number of the kind down or up, wind (fourth) |
| A lock crosses the face in idle | last number of the kind (degrees) down |
| A trim leaves its cloth | It is missing from the `parts` of that chain |
| A jump where the loop starts again | "loop seam" above 1.5: `r.act(name, frames, loops=5)` |
| Shoulders pinch | The `shoulder` joint is too low or too far in |

Hair, skirt and ribbons should trail behind in the run and come to rest softly in idle. If they move like wood, it isn't done.

## Other rigging tools

- **Rigify, Mixamo, web auto-riggers** give a body skeleton, not the swing of hair and cloth, and most want an account. Don't make an account for the person. Learned riggers such as UniRig need an NVIDIA GPU.
- To use the character in the engine of this repo: it is a separate model, not a `createCharacter` person. Export a GLB, and see [own-models.md](own-models.md). The painted materials are node trees and don't travel in a GLB. Bake them to textures first, and say so if you haven't.
