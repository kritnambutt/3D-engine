# Bones, swinging hair and cloth, idle, walk, run, expressions

`scripts/swing.py`, after the shape is done. It reads the parts of a `toon_kit` character, adds a skeleton with Mixamo names, chains for everything that hangs, works out the swing and what touches what, and writes it as ordinary keys. So it plays in any Blender without a simulation.

In `build.py`, the function `rig()` is a complete example. `python build.py rig` builds, rigs and saves `<name>-rig.blend`. Through Blender MCP, run the same file with `'RIG': True`. If the call times out, put the `r.act(...)` in separate calls.

## Keep parts apart

One object per part that moves by itself: the bare body (one skin from the crown to the toes), each eye, each brow, mouth, fringe, back hair, side locks, tails, ribbons, top, skirt, sleeves, hands, shoes. That is how the kit builds them. Don't join them. One object takes **one** kind of chain: `fall` or `tail`, not both. So the curls beside the face are not in the fringe, and hanging ribbons are not in the ornament they hang from.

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
3. `r.bind({part: rule})` for the rest. A rule is a bone name (`'Head'`, `'Neck'`, `'Spine2'`) for stiff things, or `'skin'` for the body of `wear.figure` (one surface with the head, so the neck, shoulders, hips and knuckles bend softly and the face stays stiff) **and for cloth that lies close to it: bodice, collar, belt, tight sleeves**. Cloth with that rule moves exactly like the skin under it, so neither comes through the other. Or `'body'`, `'torso'`, `'arms'`, `'legs'` for what is worn there. A flat or soft shoe takes `'shoe'`: it bends at the ankle and the ball like the foot in it, corrections included. A stiff boot takes `'legs'`. It stops and names the parts you forgot.
   The feet and the nails need no rule of yours: ankle, ball and toes are read from the sculpted foot, a nail goes with its finger.
   Pen lines (`Ink_<part>`) take the weights of the part they are drawn on. They need no rule.
4. `r.acts(Idle=r.idle(), Walk=r.walk(), Run=r.run(), Smile=r.smile(), Laugh=r.laugh(), Emotes=r.emotes())` works them all out side by side, then `r.done('Idle')`. In an open Blender call `r.act('Idle', r.idle())` one at a time.
5. **Check that nothing passes through anything** (next section).

The rig object has the face: `eye_L`, `eye_R` (0 open, 1 half, 2 closed, 3 happy, 4 angry, 5 sad, 6 surprised), `mouth` (0 smile, 1 laugh, 2 a, 3 o, 4 i, 5 frown, 6 closed grin, 7 gasp), `look_x`, `look_y`. All of them are shape keys on the skin and on the plates behind it, so 1.5 is half way between half and closed, and a mouth can go slowly from a smile to a laugh. For your own animation make a list of `r.pose(f, N, face, {bone: turn})` and use `swing.show(E, a, b, 'happy', 'laugh')`.

## Nothing passes through anything

`touch.py` makes solids of the finished parts: the body in its clothes, the head with its hair, the legs, cut into small cells and carried by the bones. A fuller chest is a fuller solid by itself. `act()` works in this order, because each one makes room for the next:

1. The skirt swings on its springs, then the legs push it from inside, every fold of it and not only its bones.
2. The arms are lifted aside by just as many degrees as the skirt needs, evenly over the loop. It prints how much, 26 at most.
3. Wide sleeves hang on the arms and stay off the body and the skirt.
4. The hair swings last and stays off the head, the shoulders, the chest, the sleeves and the skirt. A fringe never goes nearer to the forehead than it was made.

The pushes are not used frame by frame. `settle()` spreads them over the frames before and after and over the neighbours, wide at first, narrow at the end. So a skirt opens before the knee arrives. Pushing every frame on its own took everything out of everything too, and made sleeves and hems jump by 60 units from one frame to the next. Stills looked fine. **So measure both, what goes through and what jumps:**

```sh
python touch.py Name-rig.blend Walk Run Idle       # or touch.check('Walk') and touch.calm('Walk') in the script
```

- For each pair (hair in the head, fringe in the face, hair in the body, hair in the skirt, arms in the skirt, sleeves in the skirt, legs through the skirt, arms in the body, skin through the cloth on it) it prints the share of frames where a point lies deeper than one unit (2.7 mm) inside, the deepest, and how many points. It uses the drawn meshes, not the solids, so it finds the solver's own mistakes too. What lay inside at rest (roots) and skin hidden by `cover()` don't count.
- For each group of chains it prints the largest step from one frame to the next, and the jolt: how much a step differs from the one before it. In idle and laugh a jolt over 10 units is a twitch. In a walk hair and skirt stay under 15. In a run about 60 is the normal swing of a sleeve or a ribbon.

**The goal is 0% in every action, with no twitch.** A few points of thousands, two or three units deep in a frame of the run, can't be seen. Before this check a character with a long tail, wide sleeves and a full skirt had her sleeves 27 units inside the skirt in every frame of the walk, and nobody had written it down.

| It says | Change |
|---|---|
| sleeves or arms in the skirt | More room in the pose: `T['LeftArm']` further out. If the arms hang inside the skirt at rest, the shape is wrong, not the motion |
| legs through the skirt | More angles in the `fall` of the skirt, a lower first height, a shorter step (`thigh` in `RUN`) |
| hair in the head | The path of the `tail` begins too deep: start it at the tie or where the lock leaves the skull |
| hair in the body | The hair goes through at rest already: move the lock out in `build.py`. Then more joints in its path |
| skin through the cloth | Fewer `rows` in `wear.cover` for that limb, or more distance between cloth and skin. One or two points at a hem lie under its trim: look before you change anything |
| a part is missing in the list | It has no chain and no rule in `bind()`, or the pair isn't in the roles: give `pairs={'cape in the legs': (['Cape'], ['Skin/Legs'])}` to `touch.check` |

## Poses from a picture: holding, sitting, turning

For a drawn pose that should become a movement, `hold.py` does what the gaits can't: a hand that closes round a thing, a foot that stands or pivots, a seat, things with bones of their own. Its head shows the order: hips and spine, legs, hands, things, `write`.

1. **Read the pose as a story of four to six stops**: where she starts, what she gets ready with, the drawn moment, what happens in it, how she comes back. `spot(f, (0, 0), (40, 1), (120, 1), (156, 0))` goes softly from stop to stop. The last frame equals the first.
2. **Place the thing, not the hand.** The bag has a place and a turn in every frame, and each hand gets a point on the bag, the direction of its fingers and of its palm.
3. **`hold.depth(r, 'Bag', F[40])` before any cloth is worked out.** Change `off` and the curl of the fingers until the deepest point is about 1 to 2 units in. Guessed by eye, both hands were 11 units inside the bag and nobody saw it in the small pictures.
4. A turn on one foot: everything that is planned for a body that looks ahead goes through one turn round the ball of the standing foot, hips first, the chest 2 frames later. Give `write` the `calm` numbers of its docstring, or a fast turn throws the skirt up to the waist.
5. On a seat: hips at the seat plus 27 units, ankles at their resting height, the thing on her lap clear of the skirt. The legs push the skirt over the knees by themselves.
6. Puffed sleeves closed at the wrist are not `r.sleeve`. Their rule is `lambda v: r.like(v, ('Arms', 'Hands'))`: with `'skin'` the part beside the hip follows the hip. Socks take `'shoe'`.
7. `touch.py` doesn't know the things. Ask for them: `touch.check('Count', pairs={'bag in the chest': (['Bag'], ['Vest']), 'hands in the bag': (['Skin/Hands'], ['Bag'])})`.

Everything she wears closed (arms in sleeves, legs in socks) is best hidden for good, after `wear.cover`: take those points out of the vertex group `Bare`.

## Walk and run

`Rig.WALK` and `Rig.RUN` are tables: one leg through its step (0 is the heel meeting the ground, 1 the next time), each part as the angle a side view shows, in degrees from straight down, forward is positive. `gait()` turns a table into frames and plants the feet: a foot on the ground moves back evenly and rolls from heel to ball. The legs are solved to that.

**The foot has three joints to get right: ankle, ball and toes.** When the heel goes up, the foot turns on its ball and the toe bone turns back by the same angle, so **the toes lie flat on the ground** from a flat foot to 45° and 60° on tiptoe. Only after about 60° they leave it (`toe=` in the table of the gait). Bending skin alone would fold the ankle and pinch the ball, so `bind()` adds shape keys, `foot 0 ankle_L` and so on. They are the difference between the bent skin and the sculpted foot in that pose (`B.tiptoe`, flat, 30°, 45° and 60°), and the angle of the joint turns them on by itself. The bone of the foot turns further than the heel goes up, 53° at 45° and 70° at 60°, because it follows the middle of the foot. `r.tiptoe()` takes care of that. To see it on bare feet, take the shoes off and play `r.act('Tiptoe', r.tiptoe())`: flat, 45°, 60° and down again. A foot made for a high heel (`lift`) goes flat the same way.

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
| Something goes through something | The table in the section before |
| Hair stands up like a fan in the run | fewer degrees between `angles`, weight (third number) of that kind in `KIND` up |
| The run is upright, or the feet slide | `lean` in `RUN`, and don't move `Hips` by hand: `gait()` plants the feet |
| Too stiff, too wild | first number of the kind down or up, wind (fourth) |
| A lock crosses the face in idle | last number of the kind (degrees) down |
| A trim leaves its cloth | It is missing from the `parts` of that chain |
| A jump where the loop starts again | "loop seam" above 1.5: `r.act(name, frames, loops=5)` |
| Shoulders pinch | The `shoulder` joint is too low or too far in |

A character that got another body, outfit or hair with `wear.py` needs its bones made again: the solids come from what she wears.

Hair, skirt and ribbons should trail behind in the run and come to rest softly in idle. If they move like wood, it isn't done.

## Other rigging tools

- **Rigify, Mixamo, web auto-riggers** give a body skeleton, not the swing of hair and cloth, and most want an account. Don't make an account for the person. Learned riggers such as UniRig need an NVIDIA GPU.
- To use the character in the engine of this repo: it is a separate model, not a `createCharacter` person. Export a GLB, and see [own-models.md](own-models.md). The painted materials are node trees and don't travel in a GLB. Bake them to textures first, and say so if you haven't.
