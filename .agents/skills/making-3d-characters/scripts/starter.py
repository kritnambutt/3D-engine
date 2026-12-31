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
import toon_kit as k
from toon_kit import np, sm, unit, mixc, Mesh, shell, ring, spline
JOB = json.load(open(os.path.join(HERE, 'job.json'))) if os.path.exists(os.path.join(HERE, 'job.json')) else dict(name='Starter')
RIG = globals().get('RIG', False)
SKIN, HAIR, WHITE, MAIN, TRIM, SHOE = (252, 226, 213), (196, 150, 128), (246, 243, 246), (92, 128, 176), (232, 196, 112), (96, 72, 78)

# ---------- tables: this is where most of the matching happens ----------
#        z     half  front   back        the head from the chin up. The jaw has a corner (here z 515) before it runs to the chin
HEAD = [(500.6, 1.0, -35.4, -32), (503.2, 6.6, -38.4, -23), (507, 13.6, -39.9, -15.6), (511.5, 20.2, -41.2, -9.5), (516.5, 24.7, -42.4, -1.5), (524, 27.3, -42, 15), (533, 29.8, -40.3, 30), (548, 31.2, -39.8, 37), (558, 28.8, -39, 37), (570, 26, -36, 34), (580, 20.5, -28.5, 28), (588, 12, -18, 18), (592, 1.5, -3, 3)]
NOSE = [(500.6, -35.4), (505, -38.9), (510, -41.0), (511.6, -41.6), (512.5, -41.2), (514.6, -43.0), (518, -44.2), (520, -45.8), (521.8, -47.1), (523.6, -46.1), (526, -43.9), (528, -42.6), (532, -41.2), (542, -39.8), (592, -3)]     # side view, middle line: chin, lips, nose
SKULL = [(500, 30, -30, 42), (520, 33.5, -38.5, 45), (534, 36.6, -46, 47), (548, 38.4, -52.5, 48.5), (564, 37.2, -52, 47.5), (580, 29, -40, 40.5), (589, 20.5, -28.5, 32), (595, 12, -16, 23), (598.4, 5, -5, 14), (599.2, 1, 1, 7)]       # the surface the hair lies on
TORSO = [(362, 34, -44, 24), (382, 29, -40, 12), (398, 28, -40, 9), (420, 32, -44, 11), (440, 34, -46, 14), (456, 34, -40, 14), (468, 30, -28, 12), (476, 17, -20, 6), (484, 11.5, -19, 3), (508, 11, -20, 3)]
SKIRT = [(196, 104, -96, 88), (240, 92, -88, 80), (290, 72, -70, 60), (340, 48, -56, 36), (366, 35, -46, 24), (384, 30.5, -42, 13)]
LEG = [((19, -6, 344), 19.5), ((21, -8, 262), 17.5), ((22, -8, 186), 13.2), ((22, -2, 140), 13.8), ((19, 2, 78), 9.2), ((17, 2, 30), 7.2)]
SHOULDER, ELBOW, WRIST, KNUCKLE = (36, -6, 466), (66, -8, 404), (104, -7, 342), (123, -8, 313)
FRINGE = [(-1.45, -1.20, 508, 6.), (-1.02, -.86, 526, 8.5), (-.62, -.50, 535, 9.5), (-.22, -.12, 531, 9.5), (.20, .28, 536, 9.5), (.60, .66, 534, 9.), (.98, .92, 527, 8.5), (1.42, 1.22, 507, 6.)]        # angle at the crown, at the tip, height of the tip, half width
BACK = [(a, a * .97, 492 + 5 * (i % 2), 13.) for i, a in enumerate(np.linspace(1.75, 2 * np.pi - 1.75, 11))]

def materials():
    k.paint('Skin', shade=(.955, .885, .865), deep=(.94, .86, .84), edge=(.99, .90, .87), at=.47, brush=.01); k.paint('Face', shade=(.975, .925, .91), kind='face', brush=.008)
    k.paint('Hair', shade=(.865, .79, .865), deep=(.86, .78, .86), edge=(.95, .87, .90), at=.46, brush=.012, grain=(3.2, 26.), kind='hair')
    k.paint('Cloth', shade=(.92, .90, .94), deep=(.90, .88, .92), at=.62, brush=.02, grain=(9., 28.)); k.paint('Dark', shade=(.83, .87, .92), deep=(.80, .85, .90), edge=(.90, .95, .96), at=.66, brush=.04)
    k.paint('Gold', shade=(.88, .79, .66), deep=(.84, .75, .68), edge=(.98, .86, .66), gloss=.8, brush=.05, grain=(3., 9.)); k.paint('Shoe', shade=(.80, .78, .86), at=.60)
def head():
    f = k.Face(HEAD, NOSE, brow=549); f.build(SKIN, blush=((19.5, 521.5, 5.5), (251, 206, 194)), line=(150, 70, 72)); d = os.path.join(HERE, 'face')
    if os.path.exists(d + '/face.json'):            # the pictures from face_paint.py
        I = k.sheets(d); f.patch('Eye_L', 'EyeL', I['eye_box']); f.patch('Eye_R', 'EyeR', I['eye_box'], mirror=True); f.patch('Mouth', 'Mouth', I['mouth_box'], gap=.6)['expr'] = 0      # 1 for a sheet with an open smile
    m = Mesh('Ears', 'Skin', SKIN, group='Head', outline=.4)
    for s in (-1, 1): t = np.linspace(0, 2 * np.pi, 24, endpoint=False); m.grid(np.stack([np.stack([s * (w + 2.2 * np.sin(t) * 0), 2 + r * 5.2 * np.cos(t) + 1.5 * np.sin(t) * r, 529 + r * 9 * np.sin(t)], -1) for w, r in ((26 * np.ones(24), .9), (31 * np.ones(24), 1.), (32.2 * np.ones(24), .8), (31.2 * np.ones(24), .45))]), close=True, cap=True)
    m.make()
def hair():
    h = shell(SKULL, 2.15); a = np.linspace(0, 2 * np.pi, 72, endpoint=False); fr = np.cos(a)
    # a cap under the locks, open at the forehead, so no skin shows between them
    P = []
    for z in np.linspace(506, 597, 34): lim = np.radians(78) if z < 560 else 0; q = (a + np.pi) % (2 * np.pi) - np.pi; q = np.where(np.abs(q) < lim, np.sign(q + 1e-9) * lim, q); r = h(q, z, -4.5); r[:, 1] = np.where(np.abs(q) <= lim + .001, np.maximum(r[:, 1], -8), r[:, 1]) if lim else r[:, 1]; P.append(r)
    Mesh('Hair_Cap', 'Hair', np.array(HAIR) * .74, outline=0, group='Hair').grid(np.array(P), close=True, cap=True).make()
    b = Mesh('Hair_Back', 'Hair', HAIR, group='Hair', shadow=.4)
    for i, (a0, a1, z, w) in enumerate(BACK): k.scalp_lock(b, h, [(a0, 594), (a0, 582), (a0, 560), (a0, 535), ((a0 + a1) / 2, 512), (a1, z)], [3, 6.5, w * .9, w, w * .92, .2], lift=1.5 + .8 * (i % 2), th=.26, seed=i)
    b.make(); m = Mesh('Hair_Fringe', 'Hair', HAIR, group='Hair', shadow=0.)
    for i, (a0, a1, z, w) in enumerate(FRINGE): k.scalp_lock(m, h, [(a0 * .7, 595), (a0 * .92, 584), (a0, 566), ((a0 + a1) / 2, (566 + z) / 2 + 3), (a1, z)], [2.5, w * .8, w, w * .86, .15], lift=2.2 + .9 * (i % 2), th=.24, seed=20 + i)   # tips stay close to the forehead
    m.make()
def body():
    t = shell(TORSO, 2.3); Mesh('Body', 'Skin', SKIN, group='Body', shadow=.5).grid(t.rows(44, 56), close=True, cap=True).make(); top = Mesh('Top', 'Cloth', WHITE, group='Clothes', shadow=.8); top.grid(t.rows(40, 80, 1.6, 372, 462), close=True).make()
    g = Mesh('Legs', 'Skin', SKIN, group='Body', shadow=.35); s = Mesh('Sleeves', 'Cloth', WHITE, group='Clothes', shadow=.8, thick=.8)
    for q in (-1, 1):
        v = np.array([q, 1, 1.]); g.tube([np.array(p) * v for p, _ in LEG], [r for _, r in LEG], k=28, n=70, up=(1, 0, 0)); S_, E_, W_, K_ = [np.array(p, float) * v for p in (SHOULDER, ELBOW, WRIST, KNUCKLE)]
        s.tube([S_ + (0, 0, 2), S_ * .6 + E_ * .4, E_, E_ * .5 + W_ * .5, W_ + (W_ - E_) * -.06], [11.5, 13., 12.5, 12., 11.], k=28, n=50, cap=False)
        m = Mesh('Hand_' + 'RL'[q > 0], 'Skin', SKIN, group='Body', outline=.4, shadow=.4); J = k.hand(m, W_, K_, arm=[E_ * .2 + W_ * .8]); ob = m.make(); ob['joints'] = json.dumps({n: [list(map(float, p)) for p in P] for n, P in J.items()})
    g.make(); s.make()
def clothes():
    h = shell(SKIRT); m = Mesh('Skirt', 'Dark', MAIN, group='Clothes', shadow=.5, thick=.9); m.grid(h.rows(46, 192, 0, wave=lambda a, u: 5.5 * (1 - u) ** 1.3 * np.cos(a * 16)), close=True).make()
    w = Mesh('Waist', 'Gold', TRIM, group='Clothes', outline=.4); a = np.linspace(0, 2 * np.pi, 80, endpoint=False); w.grid(np.stack([h(a, z, l) for z, l in ((370, 1.5), (371, 3.4), (383, 3.4), (384, 1.5))]), close=True).make()
    s = Mesh('Shoes', 'Shoe', SHOE, group='Shoes', outline=.55)
    for q in (-1, 1):   # rings: up the ankle, then the foot from the heel to the toe
        s.grid(np.stack([ring(w, f, b, z, 40, 2.4, q * 17.5) for z, w, f, b in ((0, 11, -44, 16), (4, 12.5, -47, 18), (9, 12.5, -45, 18), (16, 11.5, -34, 16.5), (26, 9.8, -16, 14.5), (40, 9.4, -9, 12.5), (58, 10.6, -10, 13.5), (62, 11, -10.5, 14))]), close=True, cap=True)
    s.make()
INK = ['Hair_*', 'Body', 'Legs', 'Top', 'Sleeves', 'Skirt', 'Shoes']      # parts that take pen lines from the sheet
def after():
    """What fit.py found: the push towards the sheet, the light, the pen lines. RAW=1 builds the plain tables."""
    f = lambda n: os.path.join(HERE, n)
    if not os.environ.get('RAW'): k.refit(f('push.npz')); k.apart(['Hair_Fringe'], ['Hair_Cap']); k.rewash(f('tint.npz')); k.ink(f('ink.json'), INK)
def build():
    k.begin(JOB['name'], JOB.get('height', 1.6), JOB.get('top', 600)); materials(); head(); hair(); body(); clothes(); after()
def rig():
    """Only after the shape is approved by the score and by eye. See references/rigging.md."""
    sys.modules.pop('swing', None); import swing; at = lambda p, part: tuple(k.moved(p, part, os.path.join(HERE, 'push.npz'))); r = swing.Rig(dict(shoulder=at(SHOULDER, 'Sleeves'), elbow=at(ELBOW, 'Sleeves'), wrist=at(WRIST, 'Hand_L'), knuckle=at(KNUCKLE, 'Hand_L'), knee=at(LEG[2][0], 'Legs')))
    r.fall('HairBack', 'Head', ['Hair_Back'], [545, 522, 497], range(108, 253, 24)); r.fall('Fringe', 'Head', ['Hair_Fringe'], [556, 540, 526], range(-60, 61, 30), 'fringe'); r.fall('Skirt', 'Hips', ['Skirt'], [366, 325, 285, 240, 198], kind='skirt', base='torso')
    r.bind(dict(Ears='Head', Hair_Cap='Head', Body='body', Top='body', Sleeves='arms', Legs='legs', Shoes='legs', Hand_L='hand', Hand_R='hand', Waist='torso'))
    [r.act(n.title(), getattr(r, n)()) for n in ('idle', 'walk', 'run', 'smile', 'laugh', 'emotes')]; r.done('Idle')
if __name__ == '__main__':
    A = sys.argv[1:] if k.bpy.app.background else []; build(); k.finish(os.path.join(HERE, JOB['name'] + '.blend'))
    fr = os.path.join(HERE, 'work', 'frame.json')
    if RIG or 'rig' in A: rig(); k.save(os.path.join(HERE, JOB['name'] + '-rig.blend'))
    elif 'look' in A: k.look(os.path.join(HERE, 'renders'))
    elif os.path.exists(fr): k.views(fr, os.path.join(HERE, 'renders'), A)
