# The cartoon style: how a Japanese-anime character should look

"สไตล์การ์ตูน" (cartoon style) here means a Japanese anime character in 3D, in the direction of Honkai: Star Rail: soft painted tones, thin outlines, big flat eyes. It is **not** what the kit calls a cartoon head, which is its plain, non-anime set.

These rules come from corrections by the owner of this repo. Each one was a mistake first, so read them before you build and again when you look at a picture. A score cannot see most of them.

## Contents
Grey first, skin last · Face · Eyes · Mouth · Hair · Clothes and colour · Hands, legs, shoes · Everything comes apart · Movement · The look-by-eye list

## Grey first, skin last

- **Sculpt in one plain grey.** No skin, no eyes, no outline. Colour hides a bad shape, grey shows every bump, and the triangles can be read on it. Judge the face and the body like that, from the front, 35° and the side, until they are right (`python build.py clay`).
- **The skin is a picture that is painted on afterwards**, a file of its own for each character. The sculpt has no colour in it, so the same sculpt can wear a pale, a tanned or a freckled skin, and a new character gets a new picture, not a new sculpt.

## Head and face

A cartoon head is **not a small real head**. These are the proportions that make it one, measured from the side, with the chin at 0 and the top of the skull at 1:

- **The skull is low, the hair makes the head big.** The top of the skull lies about 1/6 of the head below the top of the hair, and the hair stands 9 to 15 units off it in front, on top and behind. The mistake in one line: a tall skull with a long forehead and a thin cap of hair on it.
- The skull is round and deep, about .8 of its height from the forehead to the back, and widest behind the ear.
- The middle of the eyes lies at .41. There the **bridge of the nose dips in**, a little behind the forehead.
- **The nose juts out at once below the eyes**, to a small point at .32 that stands .08 to .09 in front of the forehead.
- **The lips stand on a muzzle**, a soft block in front of the cheeks: the upper lip .05 in front of the forehead, the lower lip .02. The cheeks beside it lie .03 behind the forehead. Under the lips a dent, then a round chin right under the forehead.
- **The mouth shows from the side.** The lip line runs back round the muzzle, so the side view has a short dark line behind the lips. If it isn't there, the face is too flat: no muzzle, or the mouth is too narrow.

More about the face:

- **The jaw has a corner.** From the front, the cheek runs down to a clear corner at about the height of the mouth, then turns towards a small chin. One smooth taper from the ear to the chin looks like an egg and is the most common mistake.
- **The eyes lie in real hollows.** The brow is a soft ridge, under it the face goes in, deepest beside the nose, and the cheek comes out again below. The eye itself is a clean almond-shaped opening with a socket behind it. In grey, without eyes, it must look like a face already: you can see where the eyes will sit and which way she looks. The mistake in one line: a smooth egg with two holes, or with eyes drawn on it.
- Soft, not a skull: the ridge stands out by about 1.5 units and the hollow goes in by 2 to 4, of a head that is 90 units high. A heavy brow makes her old or angry. The painted light evens it out again, so it shows in grey and from the side more than in colour.
- **Head, ears, neck and body are one skin.** No seam under the chin and no head that sits on the neck like a ball on a stick: the jaw runs into the throat in one curve.
- From the front the nose is nearly nothing, one small soft shadow, however far it stands out from the side.
- Skin stays bright. Cheeks get a faint blush, never two hard circles.

## Eyes

They decide whether it is the same person, so **compare the eyes on their own**, enlarged, next to the sheet, before anything else is polished.

- The eye is built in **flat layers inside the hollow**, like a paper theatre: behind the opening lie flat meshes at different depths (white, shadow of the lid, iris, pupil, lights), and on the skin solid strips for the lash line and the crease. `eyes.py` makes all of it. Not one picture on the skin, and no whole ball in the socket.
- **The eyebrow is a part of its own**, a solid strip that lies on the ridge and moves with the expression.
- **From the side, the iris is only at the front edge of the eye.** It is a narrow upright sliver there, about a fifth as wide as it is high, and all the rest of the eye is white, back to the corner of the lash. An iris that shows full and round from the side is the mistake that makes a profile look strange at once. It comes from laying the iris on the slope of the face.
- So the **lids lie on an eyeball** and the iris looks straight ahead. Across the front of the eye the opening stays nearly flat, then it turns back round the ball to the outer corner (`ball` of `form`, in `head.py`). The iris is one flat plate just behind the front. The white follows the turn, 1 to 2 units behind the skin. From the front nothing changes: same outline, same iris.
- The eye never bulges out of the face, and no gap opens between the lid and the white.
- The iris is larger than what you see of it. The lids cover the rest, so it can look about without showing its edge.
- The iris is **not a circle**. It is widest at the top, disappears under the upper lid, and narrows towards the bottom. Dark at the top, bright at the bottom.
- The pupil is a clear upright oval that melts into the dark top of the iris, like mixed paint. If you can't see the pupil in the close-up, it is wrong.
- The upper lid is one smooth dark line, thicker towards the outside. **No lash spikes.** Only a short tail at the outer corner. Leave a gap of skin between the lid line and the inner corner.
- One soft highlight at the top, a small one below. Expressions move the points: the lids, the lash line and the brow slide to half, closed, happy, angry, sad, surprised, and mix. A blink is a movement, not a change of picture.

## Mouth

Two small lips, sculpted, with a real cut between them. In colour they are hardly there: a thin soft line, a breath of a warmer tone. An open mouth is a small dark red shape with a strip of teeth and a tongue behind it. The lips move, the picture never changes.

## Hair

- **The hair is a thick shape of its own, not a skin on the skull.** First a cap that stands well off a low skull (9 to 15 units), then the locks on it. Close the gap under its lower edge (`parts.hair_inside`), or you look into an empty bowl from below.
- **The inside of the fringe lies on the forehead** at the hairline. Empty air between them makes a pompadour. With a parting, the side with the open forehead lies closest: subclass `shell` and add to y for the x of that side, so the eyebrow still shows from the side.
- **Sheets first, then cut, then layers.** Lay a wide curved sheet on the head, from the crown to the hem. Cut it from the hem up into several ends. Each end gets narrower and runs out in a sharp point, each with its own length and bend, one or two flicking out. Then lay the next, shorter sheet over the joints. Dark inner sheets first, long ones, short ones, single strands last. In Blender that is `parts.panel` (blender.md, Hair).
- **A new way of building is not a new haircut.** When you rebuild the hair of a character that exists, keep its outline, its curls, its parting and how much of the forehead and brows shows. Put old and new side by side, rebuild one character first, and keep the old one if the new one is not clearly nicer.
- **Real locks in layers, never one shell with lines drawn on it.** The mistake in one line: it looks like one piece with paint on it. Every lock is a loose closed piece with thickness. Its lower part is cut into strands that are really apart, with pointed tips.
- **Mix the sizes.** Thick locks of 15 to 30 strands carry the shape, a few of 4 to 8 lie over them, and one or two single strands stray: between the eyes, at the cheek, out of the outline. All the same size looks like a comb.
- Three to five layers at the front: a dark under layer on the skin, the inner sweep, the outer sweep, the locks between the eyes, the strays. Each starts nearer to the parting or the crown and ends at another height, so the edges show.
- Big locks have a wide belly and a pointed tip.
- **One soft tone for the whole head.** Never colour neighbouring locks differently and never run light and dark stripes down the hair: that reads as a rainbow. Lines inside the hair come from the gaps between real strands.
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

## Arms, hands, legs, feet

- **Arms have flesh.** The upper arm is about as thick as the neck and tapers softly to the wrist. The shoulder slopes from the neck and rounds over into the arm, without a ball. Slim is fine, bony is not.
- Hands are relaxed: long slim fingers that taper to a round tip, bend at the knuckles, curl a little, more towards the little finger, and lie close together. No flat paddle, no spread star, no thick sausages.
- **The back of the hand is one smooth arch that runs on into the fingers,** and the palm has its pads: the ball of the thumb, the edge of the hand, a roll below the fingers, and a hollow between them. The thumb comes out of the side near the wrist and is turned towards the palm, not a fifth finger beside the others. Between the fingers the skin dips down to the web.
- The wrist is slim and runs into the hand without a step. Joints show by where the finger bends, not as lumps.
- Hands of an adult are about as long as from the chin to the brow. On this style, slightly smaller.
- Every finger has a nail, and every toe. Oval and in a tone of the skin, unless the design shows another shape or colour.
- Legs are slim but have a knee and a calf.
- **The bare foot is a real foot:** from the side a wedge that slopes from the shin to the toes without a hump, a heel that grows out of the calf along the heel cord, ankle bones, a hollow on the inner side, a broad ball and five short, full toes. Long thin toes make it look like a hand. When the heel goes up the foot bends at the ball and the toes stay flat on the ground. **On tiptoe it stays slender:** shin and instep run into one line, the ankle keeps its thickness, the cord runs into the heel, the arch gets deeper, and the sole curves up right behind the toes instead of lying flat. A bulging heel or a thick ankle looks like a swollen foot.
- Shoes need their real side view: heel, arch, toe.

## Everything comes apart

Body, eyes, mouth, hair, ornaments, outfit and shoes are separate groups, and so is every expression. The head belongs to the body.

- **The bare body is sculpted first, as one piece,** from the crown to the fingertips and toes, face and ears included. No seams at the neck, shoulders, hips, wrists or ankles, no limb stuck into another. Without the outfit it is a clay mannequin: one colour, smooth, adult proportions, no inner suit, no anatomical detail. Taking the outfit off leaves no hole and no stains from the sheet.
- It has a shape worth dressing: collar bones, shoulders that round into the arm, a rib cage, a waist, hips that run into the thighs, a knee, a calf, a heel. A tube with a belt is not a body.
- **Clothes follow that shape.** Bodice, belt, collar and trims are measured from the body, so the curve of the chest, waist and back shows through them.
- **An outfit fits whoever wears it.** On a fuller chest or wider hips the same dress stands out more, on a slim body less. It is refitted to the skin, not scaled.
- A shoe is built round the bare foot in the pose it forces on it: a high heel lifts the heel, and the toes stay flat.

## Movement

- **Nothing passes through anything.** Not hair through the head, the shoulders or the back, not a hand or a sleeve through the skirt, not a knee through the cloth. It is measured on the finished frames, not judged from one view.

- Hair, skirt, sleeves and ribbons lag behind and swing when the body moves, more at the tips. Running pushes them back.
- Idle breathes, blinks, looks aside, and now and then smiles with closed eyes.
- Lids and lips are skin that moves. A blink closes the lid over the eye, and the skin round it gives way without creases.

## The look-by-eye list

Answer each with yes, from a picture you opened, before you call a character done (`python build.py look` draws the other angles and the clay):

0. **In grey, without eyes:** is it a face already? Brow, hollows, nose, lips, chin and ears, the jaw that runs into the neck, from the front, 35° and the side? From the side: a low skull, the bridge dipped in, nose and lips in front of the forehead, the lip line in sight?
1. Eyes next to the sheet: same shape, same colour, pupil visible, no spikes, a tail only outside?
2. From **both** sides: are the eye and the mouth still there, not sticking out and not behind the hair? Is the iris only a narrow sliver at the front edge of the eye, with white behind it? Look at 35°, 60° and 90°, also while she looks aside and blinks: a clean edge, nothing through the lid?
3. Does the jaw have its corner? Does the fringe touch the forehead? From the side: no background between the two?
4. Is the hair one tone, in real locks of different sizes that lie over each other, with a band of light and no stripes? Look at the triangles too (`apart.py`): every lock its own piece?
5. Does every cloth have a soft change of tone and its trims?
6. Do the hands look like relaxed hands from the front **and** the side, in grey too? Do the fingers close into the palm in the run? Does the palm have its pads, and every finger its nail?
   Are the arms as full as the neck, with a shoulder that slopes? Are the standing feet wedges with short toes, not hands, and do they stay slender on tiptoe, with a heel that runs on from the calf?
7. From 35° and from the back: no holes, no floating parts, nothing cutting through? In every action: does `touch.py` say 0?
8. Would someone who knows the sheet say it is the same person?
