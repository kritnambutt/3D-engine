"""A whole character to start from: copy it next to job.json as build.py, then replace the numbers with the ones sheet.py prints.
  python build.py                 headless: builds, saves <name>.blend, draws renders/<view>.png for sheet.py score
  python build.py front face      the same, only these views          python build.py look   other angles and clay, for the eye
  python build.py rig             adds the bones, saves <name>-rig.blend
  python fit.py all job.json 2 "what I changed"      the whole round with the push towards the sheet, the pen lines and the light (fit.py)
  from an open Blender (MCP):     exec(open(path).read(), {'__file__': path, '__name__': '__main__', 'RIG': False})
Every table is in units: 0 the ground, 600 the top of the head, x to the character's left, y to the back."""
import sys, os, json, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = os.environ.get('TOON_KIT', HERE)      # the folder of toon_kit.py
sys.path.insert(0, KIT); sys.modules.pop('toon_kit', None)
[sys.modules.pop(m, None) for m in ('eyes', 'body', 'wear')]; import toon_kit as k, eyes, wear
from toon_kit import np, sm, unit, mixc, Mesh, shell, ring, spline
JOB = json.load(open(os.path.join(HERE, 'job.json'))) if os.path.exists(os.path.join(HERE, 'job.json')) else dict(name='Starter')
RIG = globals().get('RIG', False)
SKIN, HAIR, WHITE, MAIN, TRIM, SHOE = (252, 226, 213), (196, 150, 128), (246, 243, 246), (92, 128, 176), (232, 196, 112), (96, 72, 78)

# ---------- tables: this is where most of the matching happens ----------
#        z     half  front   back        the head from the chin up. The jaw has a corner (here z 515) before it runs to the chin
HEAD = [(500.6, 1.0, -35.4, -32), (503.2, 6.6, -38.4, -23), (507, 13.6, -39.9, -15.6), (511.5, 20.2, -41.2, -9.5), (516.5, 24.7, -42.4, -1.5), (524, 27.3, -42, 15), (533, 29.8, -40.3, 30), (548, 31.2, -39.8, 37), (558, 28.8, -39, 37), (570, 26, -36, 34), (580, 20.5, -28.5, 28), (588, 12, -18, 18), (592, 1.5, -3, 3)]
NOSE = [(500.6, -35.4), (505, -38.9), (510, -41.0), (511.6, -41.6), (512.5, -41.2), (514.6, -43.0), (518, -44.2), (520, -45.8), (521.8, -47.1), (523.6, -46.1), (526, -43.9), (528, -42.6), (532, -41.2), (542, -39.8), (592, -3)]     # side view, middle line: chin, lips, nose
SKULL = [(500, 30, -30, 42), (520, 33.5, -38.5, 45), (534, 36.6, -46, 47), (548, 38.4, -52.5, 48.5), (564, 37.2, -52, 47.5), (580, 29, -40, 40.5), (589, 20.5, -28.5, 32), (595, 12, -16, 23), (598.4, 5, -5, 14), (599.2, 1, 1, 7)]       # the surface the hair lies on
SKIRT = [(196, 104, -96, 88), (240, 92, -88, 80), (290, 72, -70, 60), (340, 47, -55, 34), (366, 32.5, -47.5, 14), (384, 27, -45, 4.5)]
SHOULDER, ELBOW, WRIST, KNUCKLE = (36, -6, 462), (64, -8, 404), (104, -7, 342), (121, -8, 311)
# the bare body, one mesh. Measure it a little inside the clothes: its curves are what the clothes take their shape from. No chest in `torso`:
# `bust` (x, z, half width, half height, depth) puts it on, so that a slider can change it
LEG = [((16, -8, 344), 15.5, 17), ((17.6, -7.6, 322), 17.6, 18.8), ((18.6, -7.4, 302), 17.6, 18.8), ((19.4, -7.6, 268), 16.6, 18), ((20, -7.4, 236), 15, 16.4), ((20.6, -6.8, 206), 13.2, 14.4), ((21, -6, 186), 12.6, 13.6), ((21.6, -3.6, 168), 13, 13.4), ((22, -1, 150), 13.6, 13.6), ((21.4, .6, 128), 12.2, 12.4), ((20, 1.8, 102), 9.4, 9.8), ((18.6, 2, 78), 7.8, 8), ((17.8, 2, 60), 7, 7.4)]
FOOT = [((17.4, 1.6, 46), 7.2, 8.6), ((17.1, -1.5, 33), 7.8, 10.4), ((17, -8, 22.5), 8.5, 10), ((17, -18, 14), 9.4, 7.8), ((17, -28, 8.6), 9.2, 5), ((16.9, -35.5, 7), 7.6, 3.8), ((16.9, -40, 6.4), 5.6, 2.8)]      # from the ankle to the toes
FIGURE = dict(torso=[(312, 15, -23, 9), (318, 24, -29, 13.5), (328, 31, -35, 17.5), (340, 34, -40, 18), (352, 33.4, -42.4, 14), (364, 30, -43, 7.5), (376, 26.2, -42.4, 2.6), (388, 24, -42, .6), (400, 24.4, -42, 1.4), (412, 27.4, -42, 4.6), (424, 30.6, -42, 8.4), (436, 32.6, -41.6, 11.4), (446, 33, -39.4, 13.2), (456, 32, -34, 13.4), (465, 29.4, -27.6, 11.8), (472, 23, -22.4, 9.4), (478, 15.4, -19, 7.4), (484, 11.6, -16, 6)], bust=(14.5, 432, 12.5, 13.5, 9.),
              neck=[((0, -6.5, 466), 11.6), ((0, -6.4, 480), 10.8), ((0, -6, 494), 10.4), ((0, -5, 508), 10.8), ((0, -4, 522), 10.6)], arm=[((25, -4.6, 462), 9), (SHOULDER, 11.6), ((42.4, -6.4, 454), 11.2), ((46, -6.8, 444), 10), ((49, -7.2, 434), 9), ((55, -7.6, 421), 8.4), ((63, -8, 405), 7.6), ((72, -8, 391), 7.6), ((84, -7.8, 373), 7), ((96, -7.4, 355), 5.8)],
              leg=LEG, foot=FOOT, wrist=WRIST, knuckle=KNUCKLE, hand=dict(size=.95),
              add=[((17, 3.4, 327), (16, 15.5, 17.5), 9.), ((17.3, 4, 34.5), (7.4, 10, 11), 10.), ((21, -14.4, 184), (6.4, 4.4, 8.6), 7.), ([((4.5, -25, 464.6), 1.7), ((17, -24.4, 468), 1.8), ((26, -19.6, 468.6), 1.4), ((31, -15, 467), .9)], 5.)],      # the seat, the heel, the knee, the collar bone
              cut=[([((0, 14.6, 470), 1.5), ((0, 16.6, 456), 2.8), ((0, 12.4, 426), 3), ((0, 4, 398), 3), ((0, 5.4, 372), 2.4), ((0, 14.6, 350), 1.)], 5.)])      # the line of the spine
#          path of (angle at the crown .. tip, height), half widths, lift, strands. The lowest layer first: stack() lays the next one on top
FRINGE = [([(-1.1, 596), (-1.42, 578), (-1.56, 548), (-1.60, 512)], [4, 10, 11, 5], .8, [5, 6, 5]), ([(1.1, 596), (1.42, 578), (1.56, 548), (1.60, 512)], [4, 10, 11, 5], .8, [5, 6, 5]), ([(-.20, 596), (-.34, 576), (-.44, 552), (-.52, 533)], [3, 9, 9.5, 5], .8, [4, 5, 4]), ([(.24, 596), (.36, 576), (.44, 552), (.50, 534)], [3, 9, 9.5, 5], .8, [4, 5, 4]), ([(0., 597), (.02, 577), (0., 554), (-.04, 536)], [3, 8, 8.5, 4], 1., [4, 5, 3]),
          ([(-.60, 596), (-.76, 576), (-.94, 548), (-1.04, 526)], [3, 9, 9.5, 5], 1.6, [5, 6, 4]), ([(.60, 596), (.76, 576), (.94, 548), (1.02, 527)], [3, 9, 9.5, 5], 1.6, [5, 6, 4]), ([(-.95, 594), (-1.18, 568), (-1.38, 532), (-1.36, 507)], [3, 8, 7.5, 3], 2.4, [4, 6]), ([(.95, 594), (1.18, 568), (1.38, 532), (1.34, 508)], [3, 8, 7.5, 3], 2.4, [4, 6]),
          ([(-.12, 595), (-.18, 576), (-.24, 553), (-.22, 538)], [1.5, 4.4, 4.6, 1.8], 3.2, 2), ([(.14, 595), (.20, 576), (.24, 555), (.22, 541)], [1.2, 3, 3, 1.], 3.4, 1), ([(.80, 592), (.88, 570), (.80, 546), (.72, 533)], [1.2, 2.6, 2.6, .8], 3.6, 1)]
BACK = [(a, a * .97, 492 + 5 * (i % 2), 13.) for i, a in enumerate(np.linspace(1.75, 2 * np.pi - 1.75, 11))]

def materials():
    k.paint('Skin', shade=(.955, .885, .865), deep=(.94, .86, .84), edge=(.99, .90, .87), at=.47, brush=.01); k.paint('Face', shade=(.975, .925, .91), kind='face', brush=.008)
    k.paint('Hair', shade=(.865, .79, .865), deep=(.86, .78, .86), edge=(.95, .87, .90), at=.46, brush=.012, grain=(3.2, 26.), kind='hair')
    k.paint('Cloth', shade=(.92, .90, .94), deep=(.90, .88, .92), at=.62, brush=.02, grain=(9., 28.)); k.paint('Dark', shade=(.83, .87, .92), deep=(.80, .85, .90), edge=(.90, .95, .96), at=.66, brush=.04)
    k.paint('Gold', shade=(.88, .79, .66), deep=(.84, .75, .68), edge=(.98, .86, .66), gloss=.8, brush=.05, grain=(3., 9.)); k.paint('Shoe', shade=(.80, .78, .86), at=.60)
def head():
    E = JOB.get('face', {}).get('eye') or dict(x=16.2, z=531.7, w=15.5, h=11, iris=[56, 150, 98])      # the numbers of the eye, as in job.json
    f = k.Face(HEAD, NOSE, brow=549); f.build(SKIN, blush=((19.5, 521.5, 5.5), (251, 206, 194)), line=(150, 70, 72), nz=100, eyes=eyes.Eye(E)); eyes.build(f, E, group='Eyes'); d = os.path.join(HERE, 'face')
    if os.path.exists(d + '/face.json'):            # the mouth from face_paint.py
        I = k.sheets(d); f.patch('Mouth', 'Mouth', I['mouth_box'], gap=.6)['expr'] = 0      # 1 for a sheet with an open smile
    m = Mesh('Ears', 'Skin', SKIN, group='Head', outline=.4)
    for s in (-1, 1): t = np.linspace(0, 2 * np.pi, 24, endpoint=False); m.grid(np.stack([np.stack([s * (w + 2.2 * np.sin(t) * 0), 2 + r * 5.2 * np.cos(t) + 1.5 * np.sin(t) * r, 529 + r * 9 * np.sin(t)], -1) for w, r in ((26 * np.ones(24), .9), (31 * np.ones(24), 1.), (32.2 * np.ones(24), .8), (31.2 * np.ones(24), .45))]), close=True, cap=True)
    m.make()
def hair():
    top = lambda P, W: dict(path=[(P[0][0], 599)] + P, W=[W[0] * .5] + W)        # every lock starts at the very top, so the cap doesn't show when she nods
    h = shell(SKULL, 2.15); a = np.linspace(0, 2 * np.pi, 72, endpoint=False); fr = np.cos(a)
    # a cap under the locks, open at the forehead, so no skin shows between them
    P = []
    for z in np.linspace(510, 597, 36): lim = np.radians(78) if z < 560 else 0; q = (a + np.pi) % (2 * np.pi) - np.pi; q = np.where(np.abs(q) < lim, np.sign(q + 1e-9) * lim, q); r = h(q, z, -4.5); r[:, 1] = np.where(np.abs(q) <= lim + .001, np.maximum(r[:, 1], -8), r[:, 1]) if lim else r[:, 1]; n = np.clip((z - 508) / 34, 0, 1) ** .6; r[:, 1] = np.where(r[:, 1] > 0, r[:, 1] * n, r[:, 1]); r[:, 0] *= .7 + .3 * n; P.append(r)      # it runs in at the nape, for the moment when the hair flies up
    Mesh('Hair_Cap', 'Hair', np.array(HAIR) * .74, outline=0, group='Hair').grid(np.array(P), close=True, cap=True).make()
    b = Mesh('Hair_Back', 'Hair', HAIR, group='Hair', shadow=.4)
    for i, (a0, a1, z, w) in enumerate(BACK): k.scalp_clump(b, h, **top([(a0, 597), (a0, 583), (a0, 560), (a0, 535), ((a0 + a1) / 2, 512), (a1, z)], [3, 6.5, w * .9, w, w * .92, 5]), lift=1.5 + .8 * (i % 2), n=[5, 7, 6], split=.62, seed=i)
    b.make(); m = Mesh('Hair_Fringe', 'Hair', HAIR, group='Hair', shadow=.3)
    for i, (P, W, l, n) in enumerate(FRINGE): k.scalp_clump(m, h, **top(P, W), lift=l, n=n, split=.6 if n in (1, 2) else .68, seed=20 + i)
    m.make()
def body(): wear.figure(FIGURE, SKIN, (150, 90, 90))      # first the body, then the clothes: they are measured from it
def sleeves():
    s = Mesh('Sleeves', 'Cloth', WHITE, group='Outfit', shadow=.8, thick=.8)
    for q in (-1, 1): S_, E_, W_ = [np.array(p, float) * (q, 1, 1) for p in (SHOULDER, ELBOW, WRIST)]; s.tube([S_ + (0, 0, 2), S_ * .6 + E_ * .4, E_, E_ * .5 + W_ * .5, W_ + (W_ - E_) * -.06], [13.8, 14., 12.8, 12., 11.], k=28, n=50, cap=False)
    s.make()
def clothes():
    Mesh('Top', 'Cloth', WHITE, group='Outfit', shadow=.8, thick=.8).grid(wear.Drape().rows(40, 80, 1.3, 376, 466), close=True).make(); h = shell(SKIRT); m = Mesh('Skirt', 'Dark', MAIN, group='Outfit', shadow=.5, thick=.9); m.grid(h.rows(46, 192, 0, wave=lambda a, u: 5.5 * (1 - u) ** 1.3 * np.cos(a * 16)), close=True).make()
    w = Mesh('Waist', 'Gold', TRIM, group='Outfit', outline=.4); a = np.linspace(0, 2 * np.pi, 80, endpoint=False); w.grid(np.stack([h(a, z, l) for z, l in ((370, 1.5), (371, 3.4), (383, 3.4), (384, 1.5))]), close=True).make()
    s = Mesh('Shoes', 'Shoe', SHOE, group='Shoes', outline=.55)
    for q in (-1, 1):   # rings: up the ankle, then the foot from the heel to the toe
        s.grid(np.stack([ring(w, f, b, z, 40, 2.4, q * 17.5) for z, w, f, b in ((0, 11, -44, 16), (4, 12.5, -47, 18), (9, 12.5, -45, 18), (16, 11.5, -34, 16.5), (26, 9.8, -16, 14.5), (40, 9.4, -9, 12.5), (58, 10.6, -10, 13.5), (62, 11, -10.5, 14))]), close=True, cap=True)
    s.make()
CLOTH = ['Top', 'Sleeves', 'Waist', 'Skirt', 'Shoes']      # what hides the skin under it
INK = ['Skin', 'Top', 'Sleeves', 'Skirt', 'Shoes']      # parts that take pen lines from the sheet. Not the hair: its locks are real
def after():
    """What fit.py found: the push towards the sheet, the light, the pen lines. RAW=1 builds the plain tables."""
    f = lambda n: os.path.join(HERE, n); raw = os.environ.get('RAW')
    if not raw: k.refit(f('push.npz'))
    k.apart(['Hair_Cap'], ['Head'], .9, rise=True); k.stack(['Hair_Fringe'], ['Head', 'Hair_Cap', 'Hair_Back'], .3)      # every lock lies on the skin and on the locks made before it
    wear.note(); wear.cover(CLOTH)                  # before the light: skin under cloth keeps its own colour
    if not raw: k.rewash(f('tint.npz')); k.ink(f('ink.json'), INK)
def build():
    k.begin(JOB['name'], JOB.get('height', 1.6), JOB.get('top', 600)); materials(); head(); hair(); body(); clothes(); sleeves(); after()
def rig():
    """Only after the shape is approved by the score and by eye. See references/rigging.md."""
    [sys.modules.pop(m, None) for m in ('swing', 'touch')]; import swing; at = lambda p, part: tuple(k.moved(p, part, os.path.join(HERE, 'push.npz'))); r = swing.Rig(dict(shoulder=at(SHOULDER, 'Sleeves'), elbow=at(ELBOW, 'Sleeves'), wrist=at(WRIST, 'Skin'), knuckle=at(KNUCKLE, 'Skin'), knee=at((21, -6, 184), 'Skin')))
    r.fall('HairBack', 'Head', ['Hair_Back'], [545, 522, 497], range(108, 253, 24)); r.fall('Fringe', 'Head', ['Hair_Fringe'], [556, 540, 526], range(-60, 61, 30), 'fringe'); r.fall('Skirt', 'Hips', ['Skirt'], [366, 325, 285, 240, 198], kind='skirt', base='torso')
    r.bind(dict(Ears='Head', Hair_Cap='Head', Skin='skin', Top='skin', Sleeves='skin', Shoes='legs', Waist='torso'))
    r.acts(**{n: getattr(r, n.lower())() for n in ('Idle', 'Walk', 'Run', 'Smile', 'Laugh', 'Emotes')}); r.done('Idle')      # in an open Blender: one r.act(name, frames) a call
if __name__ == '__main__':
    A = sys.argv[1:] if k.bpy.app.background else []; build(); k.finish(os.path.join(HERE, JOB['name'] + '.blend'))
    fr = os.path.join(HERE, 'work', 'frame.json')
    if RIG or 'rig' in A: rig(); k.save(os.path.join(HERE, JOB['name'] + '-rig.blend'))
    elif 'look' in A: k.look(os.path.join(HERE, 'renders'))
    elif os.path.exists(fr): k.views(fr, os.path.join(HERE, 'renders'), A)
