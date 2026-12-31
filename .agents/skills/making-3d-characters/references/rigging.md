# Bones, swinging hair and cloth, idle, walk, run, expressions

`scripts/swing.py`, after the shape is done. It reads the parts of a `toon_kit` character, adds a skeleton with Mixamo names, chains for everything that hangs, works out the swing and writes it as ordinary keys. So it plays in any Blender without a simulation.

In `build.py`, the function `rig()` is a complete example. `python build.py rig` builds, rigs and saves `<name>-rig.blend`. Through Blender MCP, run the same file with `'RIG': True`. If the call times out, put the `r.act(...)` in separate calls.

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
4. `r.act('Idle', r.idle())`, then the same for `Walk`, `Run`, `Smile`, `Laugh` and `Emotes`, then `r.done('Idle')`.

The rig object has the face: `eye_L`, `eye_R` (0 open, 1 half, 2 closed, 3 happy, 4 angry, 5 sad, 6 surprised), `mouth` (0 smile, 1 laugh, 2 a, 3 o, 4 i, 5 frown, 6 closed grin, 7 gasp), `look_x`, `look_y`. For your own animation make a list of `r.pose(f, N, face, {bone: turn})` and use `swing.show(E, a, b, 'happy', 'laugh')`.

## Walk and run

`Rig.WALK` and `Rig.RUN` are tables: one leg through its step (0 is the heel meeting the ground, 1 the next time), each part as the angle a side view shows, in degrees from straight down, forward is positive. `gait()` turns a table into frames and plants the feet: a foot on the ground moves back evenly and rolls from heel to ball. The legs are solved to that.

What makes it look alive, read from anime motion:

- **A run leans.** The head is about 20° in front of the hips, and the hips, the waist and the chest share it (`lean`). The head turns back up, so she looks where she goes. An upright run looks like jogging on the spot.
- **A walk leans a little**, 3 or 4°, and the front knee is never quite straight.
- **In the run the heel swings up behind** until the shin is level, and the arms are not mirrored pumps: in front the elbow closes to about 100°, behind it opens and the hand passes the hip.
- **The feet land near one line** (`line`), and the body is lowest just after the foot lands, highest as it leaves.
- 16 frames for a run, 28 for a walk, at 24 a second.

Another temper is a small change: `r.run(N=18, lean=(12, 2, 3, 1, 0, -10))`, `r.walk(turn=8, mouth='grin')`.

### When someone sends a clip and says "like this"

1. Take stills, and find a stretch seen from the **side** that holds half a step or more. The other leg shows the other half.
2. Read hip, knee, ankle, toe, shoulder, elbow, wrist and head on 8 to 20 stills. A clip that shows a skeleton gives exact points. If the view is turned by φ from a true side, divide the sideways distance by cos φ.
3. Give each still its place in the step and write `ref = {'thigh': [(0, 33), (.05, 33), ...], 'shin': ..., 'foot': ..., 'arm': ..., 'fore': ..., 'body': ...}`. `foot` is 0 when flat and positive with the heel up. `body` is hips to head, against how she stands.
4. `r.match(r.run(), ref)` prints the score and the mean error of every part in degrees: 100 is the same, 0 is 45° off on average, so 90 means 4.5° off. Correct the table, not `ref`, until it is 90 or more. Then look at it from the front too: `match` sees the side only.
5. Write your own table: under a dozen round keys a part, the same for left and right. Don't copy a clip frame by frame. Clips, stills and `ref` stay out of the repo unless their licence allows sharing.

Say what you compared: the angles in the side view, not hair, cloth or the front.

## Look at it moving

`swing.clip(folder, 'Run', az=(0, 90), frames=[0, 4, 8, 12], px=(300, 582))` draws frames. Look at eight frames of the walk and the run from the front and the side, and at the idle and every expression, before you make a film. For a film draw all frames, at most about 150 a call through MCP, and join them: `ffmpeg -framerate 24 -i 0_%04d.png -vf format=yuv420p out.mp4` (put a background behind them first, the pictures are see-through). Preparing a frame takes longer than drawing it, so draw all cameras of a frame at once (`render.use_multiview`, one view a camera), and only every second frame of slow actions.

| You see | Change |
|---|---|
| A knee comes through the skirt | `Rig(J, radii={'thigh': (30, 27), 'shin': (24, 16)})` |
| Hair goes through the back | `radii` `chest`, `belly` |
| Hair stands up like a fan in the run | fewer degrees between `angles`, weight (third number) of that kind in `KIND` up |
| The run is upright, or the feet slide | `lean` in `RUN`, and don't move `Hips` by hand: `gait()` plants the feet |
| Too stiff, too wild | first number of the kind down or up, wind (fourth) |
| A lock crosses the face in idle | last number of the kind (degrees) down |
| A trim leaves its cloth | It is missing from the `parts` of that chain |
| A jump where the loop starts again | "loop seam" above 1.5: `r.act(name, frames, loops=5)` |
| Shoulders pinch | The `shoulder` joint is too low or too far in |

Hair, skirt and ribbons should trail behind in the run and come to rest softly in idle. If they move like wood, it isn't done.

## Other rigging tools

- **Rigify, Mixamo, web auto-riggers** give a body skeleton, not the swing of hair and cloth, and most want an account. Don't make an account for the person. Learned riggers such as UniRig need an NVIDIA GPU.
- To use the character in the engine of this repo: it is a separate model, not a `createCharacter` person. Export a GLB, and see [own-models.md](own-models.md). The painted materials are node trees and don't travel in a GLB. Bake them to textures first, and say so if you haven't.
