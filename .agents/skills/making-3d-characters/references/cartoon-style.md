# The cartoon style: how a Japanese-anime character should look

"สไตล์การ์ตูน" (cartoon style) here means a Japanese anime character in 3D, in the direction of Honkai: Star Rail: soft painted tones, thin outlines, big painted eyes. It is **not** what the kit calls a cartoon head, which is its plain, non-anime set.

These rules come from corrections by the owner of this repo. Each one was a mistake first, so read them before you build and again when you look at a picture. A score cannot see most of them.

## Contents
Face · Eyes · Mouth · Hair · Clothes and colour · Hands, legs, shoes · Movement · The look-by-eye list

## Face

- **The jaw has a corner.** From the front, the cheek runs down to a clear corner at about the height of the mouth, then turns towards a small chin. One smooth taper from the ear to the chin looks like an egg and is the most common mistake.
- From the side: a gentle forehead, a small pointed nose that turns up slightly, two small lips, a chin a little behind the nose. The face is flat around the eyes, not hollow.
- **No eye sockets.** The skin just curves round the head. Sockets, holes or a heavy brow ridge look wrong on this style, most of all on a clay version. (The kit's own characters do have sockets. That is the other route.)
- The nose is nearly nothing from the front: one small soft shadow.
- Skin stays bright. Cheeks get a faint blush, never two hard circles.

## Eyes

They decide whether it is the same person, so **compare the eyes on their own**, enlarged, next to the sheet, before anything else is polished.

- The eye is a painted picture that lies on the curve of the face, like a sticker. So it still shows from the side, narrower, on the cheek. It never turns to follow the viewer and never bulges out.
- The iris is **not a circle**. It is widest at the top, disappears under the upper lid, and narrows towards the bottom. Dark at the top, bright at the bottom.
- The pupil is a clear upright oval that melts into the dark top of the iris, like mixed paint. If you can't see the pupil in the close-up, it is wrong.
- The upper lid is one smooth dark line, thicker towards the outside. **No lash spikes.** Only a short tail at the outer corner. Leave a gap of skin between the lid line and the inner corner.
- One soft highlight at the top, a small one below. Expressions are more pictures on the same sheet: open, half, closed, happy, angry, sad, surprised.

## Mouth

A small soft line, a picture on the face like the eyes, also visible from the side. An open mouth is a small dark red shape with a tongue, no drawn lips.

## Hair

- **The fringe lies on the forehead.** A gap between fringe and forehead makes a pompadour. The hair adds about 6 to 10 units to the skull, not 20. With a parting, the side with the open forehead lies closest: subclass `shell` and add to y for the x of that side, so the eyebrow still shows from the side.
- Build clumps, not strands: big locks with a wide belly and a pointed tip, each one a single soft ridge. Alternate their height a little so the edges show.
- **One soft tone for the whole head.** Never colour neighbouring locks differently and never run light and dark stripes down the hair: that reads as a rainbow. Thin pen lines inside a lock (`strands`) are right.
- The highlight is a band **round** the head, across the fringe, with a zigzag edge, uneven rather than a neat ribbon. It belongs to the hair and does not move with the view.
- Keep the colour of the sheet, slightly pale. Shade shifts the hue a little (purple goes to blue-violet), it is not grey.
- No cast shadow from hair on the fringe itself. A soft one on the forehead at most.

## Clothes and colour

- **Never a flat fill.** Every piece runs softly from its light tone to its shade tone, with slightly uneven, brush-like edges and a thin warm line where light meets shade.
- Read two tones for every colour from the sheet (`sheet.py sizes` prints both) and use them. White cloth has a lilac or blue shade, not grey.
- Pieces that touch are built on the same surface, so nothing floats and nothing cuts through.
- Pen lines inside a cloth are soft: a little darker than the cloth, longer than a few units, along a fold. A short dark stroke on plain cloth looks like a scratch.
- Outlines are thin and take a dark tone of the colour beside them, not black.
- Skirts have real folds at the hem. Trims, ribbons, gems and patterns are part of the likeness: a dress without them looks like another dress.

## Hands, legs, shoes

- Hands are relaxed: slim fingers that taper, curl a little, more towards the little finger, and lie close together. The thumb rests in front. No flat paddle, no spread star, no thick sausages.
- Hands of an adult are about as long as from the chin to the brow. On this style, slightly smaller.
- Legs are slim but have a knee and a calf. Shoes need their real side view: heel, arch, toe.

## Movement

- Hair, skirt, sleeves and ribbons lag behind and swing when the body moves, more at the tips. Running pushes them back.
- Idle breathes, blinks, looks aside, and now and then smiles with closed eyes.
- Expressions slide along the curve of the face, because they are pictures on it.

## The look-by-eye list

Answer each with yes, from a picture you opened, before you call a character done (`python build.py look` draws the other angles and the clay):

1. Eyes next to the sheet: same shape, same colour, pupil visible, no spikes, a tail only outside?
2. From **both** sides: are the eye and the mouth still there, not sticking out and not behind the hair?
3. Does the jaw have its corner? Does the fringe touch the forehead?
4. Is the hair one tone, in clear clumps, with a band of light and no stripes?
5. Does every cloth have a soft change of tone and its trims?
6. Do the hands look like relaxed hands from the front **and** the side?
7. From 35° and from the back: no holes, no floating parts, nothing cutting through?
8. Would someone who knows the sheet say it is the same person?
