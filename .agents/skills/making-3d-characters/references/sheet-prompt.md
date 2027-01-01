# The prompt for a design sheet

For a person who has an idea but no sheet yet, or whose sheet contradicts itself. Fill in the character, give the prompt to an image model, and sculpt from the picture it makes.

A sheet for 3D is not an illustration. Every view has to show the same object, because one model can't have two skirts. The prompt therefore says more about the camera and the agreement of the views than about beauty.

## Before you use it

- **Write the character as a list of things, with numbers:** how long the hair is, how many panels the skirt has, where each one is. What isn't written comes out different in every view.
- **Say on which side a one-sided ornament is, view by view.** Image models mix up her right and the right of the picture.
- **Nothing in the wind, and nothing swung to one side to show it.** A ponytail that is drawn beside the body from the front and behind it from the back can't be built.
- **Arms away from the body and open hands.** Hidden hands and a hidden waist are guessed later.
- **A see-through background,** or one flat colour that the character doesn't wear.
- **Don't copy a character, and don't put somebody else's picture in as the reference.** A sheet of your own may go in as a reference for the style and the layout.

## The prompt

Put the character in place of `{CHARACTER}` and leave the rest as it is.

```text
A turnaround sheet of ONE anime character for a polished Japanese fantasy RPG, drawn for a 3D modeller. Think of a finished, painted statue that never moves. Only the camera moves around it, so every view shows the same object.

CHARACTER
{CHARACTER}

LAYOUT
Square canvas. 3 columns and 2 rows of equal, invisible cells with one figure in each:
Row 1: FRONT | BACK | straight from ABOVE, the front of the body at the bottom of the cell
Row 2: LEFT PROFILE, the nose points to the left edge | RIGHT PROFILE, the nose points to the right edge | THREE-QUARTER FRONT, head and body turned 45 degrees together towards the right edge
The five standing figures are exactly the same height. In each row all heads touch one horizontal line and all soles stand on another. Wide empty gaps between the cells. Nothing is cropped.

CAMERA
Orthographic, level, far away. No perspective and no tilt. The soles are a flat line, never seen from above.

POSE, the same in all six views
Standing straight, weight on both feet, head upright and looking forward. Feet parallel, a hand apart, toes forward. Both arms straight and lifted 30 degrees away from the body, the same on both sides, clear of the skirt. Hands empty, open and fully visible, never hidden by a sleeve. No wind.

THE VIEWS MUST AGREE
- The outline of BACK is the mirror image of the outline of FRONT: the same width of hair, sleeves, skirt and legs at every height.
- RIGHT PROFILE is the mirror image of LEFT PROFILE, except for what is worn on one side only.
- Chin, shoulders, waist, fingertips, hems, knees and boot tops are at the same height in all five standing views.
- What hangs in the middle of the back is hidden behind the head and the body in FRONT. Never swing it out to one side to show it.
- Hair has the same length, the same waves and the same volume in every view.
- Panels, folds, bows and ornaments are fixed to the statue. Count them and keep each one in its place when the camera goes round.

DRAWING
High-end game illustration. Crisp, fine, dark ink lines, closed around every part. Clean cel colours: one light tone and one or two shade tones for each material, cool violet shadows. Soft even light from the front in every view. No glow, no rim light, no cast shadow, no floor.
Transparent background. If that is not possible, one flat colour that the character does not wear.

Do not draw text, numbers, arrows, guide lines, frames, logos, watermarks, props, weapons or more figures.
```

## A character, as an example

```text
Luna, a moon moth astronomer. An elegant adult woman with slender, graceful proportions, 6.5 heads tall, a small delicate chin.
Face: large luminous amber eyes with long dark lashes, a closed gentle smile.
Hair: midnight indigo that turns periwinkle at the tips, with fine highlights. Airy side-swept bangs, two thin curled strands in front of the ears. One high, full, wavy ponytail in layered locks. It hangs down the exact middle of the back, as wide on the left as on the right, and ends at the waist.
Ornament: a large ivory and gold luna moth clasp with two short gold ribbon tails on HER RIGHT temple only. It is on the left of the picture in FRONT, on the right in BACK, hidden in LEFT PROFILE.
Top: fitted ivory bodice with a high navy collar and a navy yoke, gold piping, a gold crescent choker, one oval amber gem. Long fitted ivory sleeves with wide, flared, scalloped navy cuffs that end above the wrist.
Waist: navy belt with gold edges and a crescent buckle in front, a structured navy bow with gold trim at the back.
Skirt: knee length, flared, lavish. Underneath, a crisply pleated periwinkle skirt with a ruffled hem. On top, exactly 8 midnight blue panels shaped like scalloped moth wings, edged in gold, with a gold crescent and tiny constellations embroidered near the hem: 2 in front with a gap between them, 2 on each side, 2 at the back with a gap between them.
Shoes: navy calf-high boots with pointed toes, gold trim, a small moon on the outer side, slim curved gold heels.
```

## Check the picture before you sculpt

`sheet.py cut job.json` prints how well the sheet agrees with itself. Measured on Luna with one picture for each prompt, so a part of the difference is luck:

| Sheet | Front and mirrored back | Left and mirrored right |
|---|---|---|
| The one she was sculpted from. The prompt described her richly and asked for six angles, but not that they agree | 85 | 90 |
| The same prompt again, with another image model | 91 | 88 |
| The prompt above, with that model | 93 | 97 |

- **Below 90, make another picture first.** It takes a minute. Sculpting after a sheet that contradicts itself takes hours and stops at 84 to 87 in the views that lose.
- Look at it too: count the panels, look for the ornament on the right side in every view, and look at the hands. The outline doesn't show these.
- One view wrong and the rest good? Crop the good ones and give them to the image model as the reference for that view.
- Keep the prompt next to the sheet. Like the sheet, it stays out of git unless its owner wants it public.
