"""Bones, swinging hair and cloth, idle, run and expressions for a character made with toon_kit.py. Needs only bpy and numpy.

  r = Rig(J)                                  joints in units (see JOINTS), left side only; the right side is the mirror
  r.fall('HairBack', 'Head', ['Hair_Back'], heights=[545, 520, 492], angles=range(108, 253, 24), kind='hair')     columns round the body
  r.fall('Skirt', 'Hips', ['Skirt'], heights=[372, 320, 260, 196], kind='skirt')                                  all round: no angles
  r.tail('TwinL', 'Head', path, ['Twin_L'], kind='hair')                                                          one chain along a path
  r.sleeve('Sleeve', ['Sleeves'], lengths=[40, 70, 100])                                                          wide sleeves only
  r.bind({'Skin': 'skin', 'Top': 'skin', 'Sleeves': 'arms', 'Shoes': 'shoe', 'Waist': 'torso'})
  r.act('Idle', r.idle()); r.act('Walk', r.walk()); r.act('Run', r.run()); r.act('Smile', r.smile()); r.act('Laugh', r.laugh()); r.act('Emotes', r.emotes()); r.done('Idle')

The movement of hair and cloth is worked out here and written as keys, so it plays anywhere. Change a number, run it again."""
import bpy, json, os, numpy as np
import toon_kit as k, touch
from mathutils import Vector
from mathutils.kdtree import KDTree
from toon_kit import sm, unit, verts
FPS = 24
JOINTS = dict(hips=(0, -14, 352), spine=(0, -15, 378), chest=(0, -16, 402), upper=(0, -17, 430), neck=(0, -11, 476), head=(0, -8, 503), top=(0, -4, 592), collar=(9, -8, 466), shoulder=(38, -4, 468),
              elbow=(66, -8, 404), wrist=(106, -6, 339), knuckle=(125, -7, 311), hip=(20, -6, 334), knee=(22, -7, 182), ankle=(17, 1, 36), ball=(17, -26, 8), toe=(17.5, -48, 7))
#            pull back, drag, weight, wind, most degrees away from its shape in idle
KIND = dict(hair=(1.15, .17, .8, .62, 34), front=(1.6, .17, .8, .7, 20), fringe=(4.2, .18, .3, .5, 7), skirt=(2.6, .13, .9, .34, 180), ribbon=(.9, .11, .6, 1.4, 180), sleeve=(2.8, .16, 1., .2, 180))
EYES = dict(open=0, half=1, closed=2, happy=3, angry=4, sad=5, surprised=6); MOUTHS = dict(smile=0, laugh=1, a=2, o=3, i=4, frown=5, grin=6, gasp=7); COL = dict(Body='THEME09', Fingers='THEME04', hair='THEME06', front='THEME06', fringe='THEME06', skirt='THEME03', sleeve='THEME01', ribbon='THEME11')
def rot(ax, a): c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
rx, ry, rz = [lambda a, q=q: rot(q, a) for q in 'xyz']; I3 = np.eye(3)
def arc(a, b):
    """The shortest turns that take the directions a to b."""
    a, b = np.atleast_2d(unit(a)), np.atleast_2d(unit(b)); v = np.cross(a, b); c = np.sum(a * b, -1); K = np.zeros((len(a), 3, 3)); K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -v[:, 2], v[:, 1], v[:, 2], -v[:, 0], -v[:, 1], v[:, 0]; return I3 + K + K @ K / np.maximum(1 + c, 1e-4)[:, None, None]
def pieces(o): return k.loose(o)[0]                 # which loose piece of the mesh every point belongs to
def along(P, v):
    """Distance from points v to the path P, and where on it (0 .. number of segments)."""
    D, T = [], []
    for i in range(len(P) - 1): e = P[i + 1] - P[i]; t = np.clip((v - P[i]) @ e / (e @ e), 0, 1); D.append(np.linalg.norm(v - P[i] - t[:, None] * e, axis=1)); T.append(i + t)
    D = np.array(D); j = D.argmin(0); return D.min(0), np.array(T)[j, np.arange(len(v))]
def add(W, n, w): W[n] = W.get(n, 0) + w
def hat(W, names, u, g):                            # full weight in the middle of a bone, shared at the joints
    for i, nm in enumerate(names): w = np.clip(1 - np.abs(u - i - .5), 0, 1); w = np.where((i == 0) & (u < .5), 1., w); w = np.where((i == len(names) - 1) & (u > len(names) - .5), 1., w); add(W, nm, w * g)
def cyc(keys, p): K = np.array(keys, float); x = np.r_[K[:, 0] - 1, K[:, 0], K[:, 0] + 1]; y = np.tile(K[:, 1], 3); d = np.gradient(y, x); p = p % 1; i = int(np.clip(np.searchsorted(x, p, side='right') - 1, 0, len(x) - 2)); h = x[i + 1] - x[i]; t = (p - x[i]) / h; return float((2 * t ** 3 - 3 * t * t + 1) * y[i] + (t ** 3 - 2 * t * t + t) * h * d[i] + (-2 * t ** 3 + 3 * t * t) * y[i + 1] + (t ** 3 - t * t) * h * d[i + 1])
def ease(t, a, b, c, d): return float(sm(a, b, t) * (1 - sm(c, d, t)))
def look(n): return [dict(eye_L=0, eye_R=0, mouth=0, look_x=0., look_y=0.) for _ in range(n)]
def blink(E, f, seq=(1, 2, 2, 1)):
    for i, e in enumerate(seq): E[(f + i) % len(E)].update(eye_L=e, eye_R=e)
def show(E, a, b, eye, mouth, right=None):
    """Frames a..b with one expression, half-closed eyes in between. right: another picture for the right eye (a wink)."""
    for f in range(a, b): E[f % len(E)].update(eye_L=EYES[eye], eye_R=EYES[right or eye], mouth=MOUTHS[mouth])
    for f in (a - 1, b): E[f % len(E)].update(eye_L=1, eye_R=1)

class Rig:
    def __init__(s, J=None, radii=None):
        ob = k.part('Skin') or k.part('Hand_L'); own = json.loads(ob['joints']) if ob and 'joints' in ob else {}; s.feet_, s.tilt = own.get('feet'), None; foot = own.get('foot'); foot = dict(zip(('ankle', 'ball', 'toe'), foot)) if foot else {}      # the sculpted foot knows its own joints
        s.J = {n: np.array(p, float) for n, p in {**JOINTS, **foot, **(J or {})}.items()}; s.R = {**dict(thigh=(25, 19), shin=(19, 13), belly=32, chest=30, collar=15, arm=(13, 12), forearm=(2.5, 1.5)), **(radii or {})}; s.C = []; s.W = {}; s.F = {}; j = s.J
        s.B = [('Hips', None, j['hips'], j['spine']), ('Spine', 'Hips', j['spine'], j['chest']), ('Spine1', 'Spine', j['chest'], j['upper']), ('Spine2', 'Spine1', j['upper'], j['neck'] - (0, 0, 6)), ('Neck', 'Spine2', j['neck'], j['head'] - (0, 0, 3)), ('Head', 'Neck', j['head'], j['top'])]
        for sd, q in (('Left', 1), ('Right', -1)):
            m = np.array([q, 1, 1.]); g = lambda n: j[n] * m; s.B += [(sd + n, p if p in ('Spine2', 'Hips') else sd + p, g(a), g(b)) for n, p, a, b in (('Shoulder', 'Spine2', 'collar', 'shoulder'), ('Arm', 'Shoulder', 'shoulder', 'elbow'), ('ForeArm', 'Arm', 'elbow', 'wrist'), ('Hand', 'ForeArm', 'wrist', 'knuckle'), ('UpLeg', 'Hips', 'hip', 'knee'), ('Leg', 'UpLeg', 'knee', 'ankle'), ('Foot', 'Leg', 'ankle', 'ball'), ('ToeBase', 'Foot', 'ball', 'toe'))]
            ob = k.part('Skin') or k.part('Hand_' + sd[0]); F = json.loads(ob['joints']) if ob and 'joints' in ob else {}; F = F.get(sd[0], F)
            for f, P in F.items():
                P = np.array(P, float); s.F[sd, f] = P; s.B += [(f'{sd}Hand{f}{i + 1}', f'{sd}Hand{f}{i}' if i else sd + 'Hand', P[i], P[i + 1]) for i in range(3)]
        if s.feet_: s.tilt = s.heel(j['ankle'], j['ball']) - s.heel(*s.feet_['0'][:2])
        up, lo = j['elbow'] - j['shoulder'], j['wrist'] - j['elbow']; s.wide = np.degrees(np.arctan2(up[0], -up[2])) > 50; s.canon = {sd: (arc(up * m, np.array([28., -4, -64]) * m)[0], arc(lo * m, np.array([40., 1.7, -65]) * m)[0]) for sd, m in (('Left', np.array([1, 1, 1.])), ('Right', np.array([-1, 1, 1.])))}

    @staticmethod
    def heel(a, b): d = np.array(b, float) - np.array(a, float); return float(np.degrees(np.arctan2(-d[2], -d[1])))      # how steep a foot stands, seen from the side
    # ---------- chains ----------
    def chain(s, n, par, P, kind): q = KIND[kind]; s.C.append(dict(n=n, par=par, P=np.array(P, float), k=q[0], drag=q[1], grav=q[2], wind=q[3], cap=q[4], grp=kind)); return s.C[-1]
    def names(s, c): return [f"{c['n']}_{i}" for i in range(len(c['P']) - 1)]
    def fall(s, name, parent, parts, heights, angles=None, kind='hair', centre=None, base=None):
        """Columns of bones that hang round the body: long hair, skirts, capes. angles in degrees: 0 the front, 90 her left, 180 the
        back; leave them out for a closed ring of 16. parts take their weight from the nearest columns; above heights[0] they follow
        `base` (the parent if empty; 'torso' for a dress that goes on up)."""
        V = np.concatenate([verts(k.part(p)) for p in parts]); Z = np.array(heights, float); shut = angles is None; A = np.arange(0, 360, 22.5) if shut else np.array(list(angles), float); st = A[1] - A[0]
        cy = k.HEAD['y'] - 10 if centre is None else centre; zs = np.linspace(V[:, 2].min(), V[:, 2].max(), 40); h = (zs[1] - zs[0]) * 1.2; M = []
        for z in zs: q = V[np.abs(V[:, 2] - z) < h]; M.append((np.abs(q[:, 0]).max(), q[:, 1].min(), q[:, 1].max()) if len(q) else M[-1] if M else (1, -1, 1))
        M = np.array(M, float); size = lambda z: [np.interp(z, zs, M[:, i]) for i in range(3)]
        def ang(v):
            if not shut: return np.degrees(np.arctan2(v[:, 0], cy - v[:, 1])) % 360
            w, f, b = size(v[:, 2]); return np.degrees(np.arctan2(v[:, 0] / w, ((f + b) / 2 - v[:, 1]) / np.maximum((b - f) / 2, 1))) % 360
        off = lambda a, b: np.abs((a - b + 180) % 360 - 180); av = ang(V); L = []
        for i, a in enumerate(A):
            P = []
            for z in Z:
                if shut: w, f, b = size(z); t = np.radians(a); P.append((w * np.sin(t), (f + b) / 2 - (b - f) / 2 * np.cos(t), z)); continue
                for t in (1, 1.7, 3, 6): q = V[(np.abs(V[:, 2] - z) < 9 * t) & (off(av, a) < st * .55 * t)]; \
                    good = len(q) > 6
                if not good: raise SystemExit(f'{name}: no hair near angle {a:.0f}, height {z:.0f}. Change angles or heights.')
                q = next(q for t in (1, 1.7, 3, 6) for q in [V[(np.abs(V[:, 2] - z) < 9 * t) & (off(av, a) < st * .55 * t)]] if len(q) > 6); P.append((*q[:, :2].mean(0), z))
            L.append(s.chain(f'{name}{i:02d}', parent, P, kind))
        d = Z[0] - Z[1]
        def w(v, o):
            W = {}; g = 1 - sm(Z[0] - .45 * d, Z[0] + .15 * d, v[:, 2]); a = ang(v); a = a if shut else np.where(off(a, A[0]) < off(a, A[-1]), np.maximum((a - A[0] + 180) % 360 - 180, 0) + A[0], A[-1] + np.minimum((a - A[-1] + 180) % 360 - 180, 0)); u = np.interp(-v[:, 2], -Z, np.arange(len(Z)))
            for c, q in zip(L, A): hat(W, s.names(c), u, g * np.clip(1 - off(a, q) / st, 0, 1))
            for n, q in (s.torso(v) if base == 'torso' else {parent: 1.}).items(): add(W, n, q * (1 - g))
            return W
        s.W.update({p: w for p in parts}); return L
    def tail(s, name, parent, path, parts, kind='hair', start=.25):
        """One chain along a path (4 to 6 points, root to tip): twin tails, a ponytail, a side lock, a ribbon. Several tails may share
        a part: every loose piece goes to the nearest one."""
        c = s.chain(name, parent, path, kind)
        for p in parts:
            old = s.W.get(p); T = getattr(old, 'tails', []) + [c]
            def w(v, o, T=T):
                C = pieces(o); D = np.array([along(q['P'], v)[0] for q in T]); W = {}; own = np.zeros(len(v), int)
                for u in np.unique(C): m = C == u; own[m] = D[:, m].mean(1).argmin()
                for i, q in enumerate(T): t = along(q['P'], v)[1]; e = q['P'][1] - q['P'][0]; lead = np.clip((v - q['P'][0]) @ e / (e @ e), -1, 1); g = sm(-start, start, np.where(t < 1, lead, 1.)); m = (own == i) * 1.; hat(W, s.names(q), t, g * m); add(W, q['par'], (1 - g) * m)
                return W
            w.tails = T; s.W[p] = w
        return c
    def sleeve(s, name, parts, lengths, n=8):
        """Wide sleeves: a ring of short chains round each forearm. lengths: distances from the elbow
        along the cloth, from where it stops following the arm to its hem."""
        SL = np.array(lengths, float); V = np.concatenate([verts(k.part(p)) for p in parts]); L = V[V[:, 0] > 0]; o = s.J['elbow']; d = unit(s.J['wrist'] - o); off = lambda a, b: np.abs((a - b + 180) % 360 - 180); st = 360 / n
        for _ in range(4):                          # the middle line of the cloth, which hangs lower than the arm
            l = (L - o) @ d; a, b = [L[np.abs(l - z) < 14].mean(0) for z in (SL[0], SL[-1])]; d = unit(b - a); o = a - d * SL[0]
        ft = unit(np.array([0, -1., 0]) + d * d[1]); ot = np.cross(d, ft); ot = ot * np.sign(ot[0] or 1)
        def at(v, q): p = v * [q, 1, 1] - o; return p @ d, np.degrees(np.arctan2(p @ ft, p @ ot)) % 360
        def mid(a, l, an, z, c): return next(a[m].mean(0) for w in (12, 18, 30, 60) for m in [(np.abs(l - z) < w) & (off(an, c) < st * w / 8)] if m.sum() > 2)
        for sd, q in (('Left', 1), ('Right', -1)):
            a = V[V[:, 0] * q > 0]; l, an = at(a, q)
            for i in range(n): c = s.chain(f'{name}{sd[0]}{i}', sd + 'ForeArm', [mid(a, l, an, z, i * st) for z in SL], 'sleeve'); c['ring'] = sd
        def w(v, o):
            W = {}
            for sd, q in (('Left', 1), ('Right', -1)):
                m = (v[:, 0] * q > 0) * 1.; l, an = at(v, q); f = s.arm(W, v, sd, q, m) if 'Skin' not in s.skins else 0.; g = sm(SL[0] - 4, SL[0] + .6 * (SL[1] - SL[0]), l)
                if 'Skin' in s.skins:               # the top of the sleeve goes with the skin of the arm
                    for b, u in s.like(v, ('Arms', 'Hands')).items():
                        if 'Hand' in b or 'ForeArm' in b: f = f + u * m * b.startswith(sd)
                        else: add(W, b, u * m)
                add(W, sd + 'ForeArm', f * (1 - g))
                for i in range(n): hat(W, [f'{name}{sd[0]}{i}_{j}' for j in range(len(SL) - 1)], np.interp(l, SL, np.arange(len(SL))), f * g * np.clip(1 - off(an, i * st) / st, 0, 1))
            if near:                                # where the top of a sleeve touches the chest, it goes half with the chest, like cloth in an armpit
                by = .6 * sm(7., 2., np.array([near.find(Vector(x))[2] for x in v]))
                for sd in ('Left', 'Right'):
                    if sd + 'Arm' in W: add(W, 'Spine2', W[sd + 'Arm'] * by); W[sd + 'Arm'] = W[sd + 'Arm'] * (1 - by)
            return W
        lo, hi = s.J['spine'][2], s.J['shoulder'][2]; Q = [x[(x[:, 2] > lo) & (x[:, 2] < hi)] for q in k.SC.objects if q.type == 'MESH' and q.get('part') and q['part'] not in parts and not q['part'].startswith(('Hair', 'Ink_')) for x in [verts(q)]]; Q = [x for x in Q if len(x) and np.abs(x[:, 0]).min() < 4 and np.ptp(x[:, 1]) > 25]; near = None
        if Q and not k.part('Skin'): Q = np.concatenate(Q); near = KDTree(len(Q)); [near.insert(Vector(x), i) for i, x in enumerate(Q)]; near.balance()
        s.W.update({p: w for p in parts})

    # ---------- weights of the body ----------
    def torso(s, v):
        c = [s.J['hips'][2] + 12, s.J['spine'][2] + 12, s.J['chest'][2] + 14, s.J['upper'][2] + 16]; z = np.clip(v[:, 2], c[0], c[-1]); return {nm: (sm(c[i - 1], c[i], z) if i else 1) * (1 - sm(c[i], c[i + 1], z) if i < 3 else 1) for i, nm in enumerate(('Hips', 'Spine', 'Spine1', 'Spine2'))}
    def arm(s, W, v, sd, q, g, soft=15):
        a, b, c = s.J['shoulder'], s.J['elbow'], s.J['wrist']; e = sm(-soft, soft, (v * [q, 1, 1] - b) @ unit(unit(b - a) + unit(c - b))); add(W, sd + 'Arm', g * (1 - e)); return g * e
    def arms(s, v):
        W = {}; [add(W, sd + 'ForeArm', s.arm(W, v, sd, q, (v[:, 0] * q > 0) * 1.)) for sd, q in (('Left', 1), ('Right', -1))]; return W
    def body(s, v, a=None):
        x, y, z = v.T; ax = np.abs(x); X, _, Z = s.J['shoulder']; W = {}; a = a if a is not None else np.where(z > Z - 13, sm(X - 12, X + 5, ax), sm(-4, 4, ax - (X - 4 + (Z - 13 - z) * .28))); nk = sm(s.J['neck'][2] - 2, s.J['neck'][2] + 14, z) * (ax < X * .53); hd = sm(s.J['head'][2] - 5, s.J['head'][2] + 11, z); cl = sm(9, 30, ax) * sm(Z - 22, Z - 2, z) * .65 * (1 - a) * (1 - nk)
        for sd, q in (('Left', 1), ('Right', -1)): m = (x * q > 0) * 1.; add(W, sd + 'ForeArm', s.arm(W, v, sd, q, a * m)); add(W, sd + 'Shoulder', cl * m)
        add(W, 'Neck', nk * (1 - hd) * (1 - a)); add(W, 'Head', nk * hd * (1 - a)); [add(W, n, w * ((1 - a) * (1 - nk) - cl)) for n, w in s.torso(v).items()]; return W
    def legs(s, v, o=None):
        x, y, z = np.array(v).T; W = {}; K, A, T = s.J['knee'][2], s.J['ankle'][2], s.J['ball']; kn = 1 - sm(K - 17, K + 17, z); ft = 1 - sm(A - 12, A + 12, z + (y - 1) * .25); to = ft * (1 - sm(T[1] - 8, T[1] + 6, y)) * (z < T[2] + 22)
        if o is not None:                           # a boot that reaches over the middle still belongs to one leg
            C = pieces(o)
            for c in np.unique(C): i = C == c; x[i] = np.sign(x[i].mean()) if abs(x[i].mean()) > .2 * np.ptp(x[i]) else x[i]
        for sd, q in (('Left', 1), ('Right', -1)): m = (x * q > 0) * 1.; tp = .75 * sm(s.J['hip'][2] - 18, s.J['hip'][2] + 16, z); add(W, 'Hips', tp * m); add(W, sd + 'UpLeg', (1 - kn - tp) * m); add(W, sd + 'Leg', kn * (1 - ft) * m); add(W, sd + 'Foot', (ft - to) * m); add(W, sd + 'ToeBase', to * m)
        return W
    def skin(s, v, o):
        """The one skin of wear.figure(). Every point asks the section it lies in, and the borders are drawn soft over the mesh itself, so a shoulder,
        a hip and a knuckle bend as one surface."""
        n = k.read(o, 'Sec'); _, e = k.loose(o); cnt = np.bincount(e.ravel(), minlength=len(v)) + 1.; x = v[:, 0]; W = {}
        def soft(w, turns):
            for _ in range(turns): w = (w + np.bincount(e[:, 0], w[e[:, 1]], len(w)) + np.bincount(e[:, 1], w[e[:, 0]], len(w))) / cnt
            return w
        j = s.J; ax = unit(j['elbow'] - j['shoulder']); m = np.abs(x)[:, None] * [1, 0, 0] + v * [0, 1, 1]; hand = (n == 3) | (n > 9); arm = (n == 2) | hand; leg = (n == 4) | (n == 5)
        a = soft(np.where(arm, sm(-9, 9, (m - j['shoulder']) @ ax), 0.), 14); t = (1 - sm(j['hip'][2] - 26, j['hip'][2] + 26, v[:, 2])) * (1 - arm)
        z0 = v[n == 0, 2].min(); t = soft(t * (1 - (1 - sm(0., 13., np.abs(x))) * sm(z0 - 34, z0 - 4, v[:, 2])), 14)      # between the legs the skin stays with the hips, or a step would tear it
        for nm, w in s.body(v, a).items(): add(W, nm, w * (1 - t))
        side = {q: soft(np.where(leg, (x * q > 0) * 1., sm(-5, 5, x * q)), 8) for q in (1, -1)}; L = s.legs(v)
        if 'Toes' in o.data.attributes:              # the sculpted foot says itself what bends with the toes, with the foot and with the leg
            to, sh = k.read(o, 'Toes'), k.read(o, 'Shin'); low = v[:, 2] < j['knee'][2] - 20
            for sd, q in (('Left', 1), ('Right', -1)): g = np.where(low, L[sd + 'Leg'] + L[sd + 'Foot'] + L[sd + 'ToeBase'], 0); [L.__setitem__(sd + b, np.where(low, g * u, L[sd + b])) for b, u in (('Leg', sh), ('ToeBase', to), ('Foot', 1 - to - sh))]
        for sd, q in (('Left', 1), ('Right', -1)):
            g = L[sd + 'UpLeg'] + L['Hips'] * (x * q > 0); w = {sd + b: L[sd + b] for b in ('Leg', 'Foot', 'ToeBase')}; w[sd + 'UpLeg'] = g; up = v[:, 2] > j['knee'][2] + 20; w[sd + 'UpLeg'] = np.where(up, 1., g)
            for nm, u in w.items(): add(W, nm, np.where(up, u * (nm == sd + 'UpLeg'), u) * side[q] * t)
            J = {f: P for (a_, f), P in s.F.items() if a_ == sd}; wr = j['wrist'] * [q, 1, 1]; h = sm(-8, 8, (v - wr) @ unit((j['wrist'] - j['elbow']) * [q, 1, 1])) * (x * q > 0); fa = W.get(sd + 'ForeArm', 0) * 1.; W[sd + 'ForeArm'] = fa * (1 - h); H = fa * h; rest = H.copy()
            for c, f in enumerate(('Index', 'Middle', 'Ring', 'Pinky', 'Thumb')):
                if f not in J: continue
                P = J[f]; on = ((n == 10 + c) & (x * q > 0)) * 1.; d = unit(P[1] - P[0]); u = along(P, v)[1]; on = on * sm(-2.5, 3., (v - P[0]) @ d); on = soft(on, 3); e1, e2 = sm(.84, 1.16, u), sm(1.84, 2.16, u); rest = rest - H * on
                for i, w in enumerate((1 - e1, e1 * (1 - e2), e1 * e2)): add(W, f'{sd}Hand{f}{i + 1}', H * on * w)
            add(W, sd + 'Hand', np.maximum(rest, 0))
        h = (n == 6) | (n == 7)
        if h.any():                                 # the head turns in one piece, and the upper neck gives way
            h = sm(0, .5, soft(h * 1., 14)); W['Neck'] = W['Neck'] + W['Head']; W = {b: w * (1 - h) for b, w in W.items() if b != 'Head'}; W['Head'] = h
        return W
    def nails(s, v, o):
        """Every nail goes stiffly with the last joint of its finger, or with the toes."""
        C = pieces(o); W = {}; last = {f'{sd}Hand{f}3': P[2:] for (sd, f), P in s.F.items()}
        for c in np.unique(C): m = C == c; x = v[m].mean(0); n = ('Left' if x[0] > 0 else 'Right') + 'ToeBase' if x[2] < s.J['knee'][2] else min(last, key=lambda b: along(last[b], x[None])[0][0]); add(W, n, m * 1.)
        return W
    def feet(s, o, shoes=()):
        """A foot that is only bent at its two joints folds at the ankle and loses its heel. The sculpted foot was also made flat and on tiptoe (wear.TREAD): what
        bending alone gets wrong there becomes shape keys, one for the ankle and one for the ball of each foot, and the joints themselves drive them.
        Soft shoes get the same corrections as the skin in them."""
        if not s.feet_ or 'Tread 0' not in o.data.attributes: return
        from mathutils import Euler
        v, j = verts(o), s.J; K, Q = s.skins['Skin']; side = (('Left', 'L', 1), ('Right', 'R', -1)); low = v[:, 2] < j['knee'][2] - 20; G = {}; l2 = (j['ball'] - j['ankle']) @ (j['ball'] - j['ankle'])
        for a, (an, ba, _) in s.feet_.items():
            th = s.heel(an, ba) - s.heel(j['ankle'], j['ball'])
            if abs(th) < 9: continue
            g = np.zeros(len(v) * 3, 'f4'); o.data.attributes['Tread ' + a].data.foreach_get('vector', g); goal = g.reshape(-1, 3).astype(float)
            for sd, c, q in side:
                m = np.flatnonzero(low & (v[:, 0] * q > 0)); w = lambda b: Q[m, K.index(sd + b)] if sd + b in K else np.zeros(len(m)); A, B = j['ankle'] * [q, 1, 1], j['ball'] * [q, 1, 1]; R = rx(th); B1 = A + R @ (B - A); x = v[m]; wf, wt = w('Foot'), w('ToeBase'); wl = 1 - wf - wt
                bent = wl[:, None] * x + wf[:, None] * ((x - A) @ R.T + A) + wt[:, None] * (x + B1 - B); M = (wl + wt)[:, None, None] * I3 + wf[:, None, None] * R; d = np.linalg.solve(M, (goal[m] + (B1 - np.array(ba) * [q, 1, 1]) * (wt + .5 * wf)[:, None] - bent)[:, :, None])[:, :, 0]; f = sm(.35, .85, ((x - A) @ (B - A)) / l2)
                for n, u in (('ankle', 1 - f), ('ball', f)): G.setdefault((n, sd, c), []).append((th, a, m, d * u[:, None]))
        if not G: return
        from scipy.spatial import cKDTree
        near = np.flatnonzero(low); tree = cKDTree(v[near])
        def moved(x, m, d):                          # what the skin next to these points does
            if x is o: y = v.copy(); y[m] += d; return y
            y = verts(x); D = np.zeros_like(v); D[m] = d; e, i = tree.query(y, 10); w = np.exp(-(e ** 2 - e[:, :1] ** 2) / 18)[:, :, None]; return y + (w * D[near][i]).sum(1) / w.sum(1)
        for x in (o, *shoes):
            if not x.data.shape_keys: x.shape_key_add(name='Basis', from_mix=False)
        for (n, sd, c), L in G.items():
            b = s.rig.data.bones[sd + ('Foot' if n == 'ankle' else 'ToeBase')]; ax = np.array(b.matrix_local.to_3x3())[0]; i = int(np.abs(ax[[0, 2]]).argmax()) * 2; sg = float(np.sign(ax[i])) * (1 if n == 'ankle' else -1); at = sorted([th for th, *_ in L] + [0.])
            for th, a, m, d in L:
                e = at.index(th); up = f'(v-({at[e - 1]:.2f}))/{th - at[e - 1]:.2f}' if e else '1'; dn = f'(({at[e + 1]:.2f})-v)/{at[e + 1] - th:.2f}' if e + 1 < len(at) else '1'
                for x in (o, *shoes):
                    key = x.shape_key_add(name=f'foot {a} {n}_{c}', from_mix=False); key.data.foreach_set('co', (moved(x, m, d) * k.S).ravel()); key.value = 0.
                    D = key.driver_add('value').driver; D.type = 'SCRIPTED'; u = D.variables.new(); u.name = 'r'; u.type = 'TRANSFORMS'; t = u.targets[0]; t.id = s.rig; t.bone_target = b.name; t.transform_type = 'ROT_' + 'XYZ'[i]; t.transform_space = 'LOCAL_SPACE'; t.rotation_mode = 'XYZ' if i == 0 else 'ZYX'; D.expression = 'max(0,min(1,' + up.replace('v', f'({sg * 57.29578:.5f}*r)') + ',' + dn.replace('v', f'({sg * 57.29578:.5f}*r)') + '))'
    def like(s, v, names=('Torso', 'Neck', 'Arms')):
        """What lies close to the skin moves like the skin under it: the mean weight of the nearest points of these sections."""
        from scipy.spatial import cKDTree
        K, Q = s.skins['Skin']; m = np.any([k.section('Skin/' + n)[1] for n in names], 0); d, i = cKDTree(verts(k.part('Skin'))[m]).query(v, 10); w = np.exp(-(d ** 2 - d[:, :1] ** 2) / 18); A = (w[:, :, None] * Q[m][i]).sum(1) / w.sum(1, keepdims=True); return {n: A[:, j] for j, n in enumerate(K) if A[:, j].any()}
    def hand(s, v, o):
        sd, q = ('Left', 1) if v[:, 0].mean() > 0 else ('Right', -1); W = {}; C = pieces(o); U = np.unique(C); F = {f: P for (a, f), P in s.F.items() if a == sd}; w = s.J['wrist'] * [q, 1, 1]; h = sm(-8, 8, (v - w) @ unit((s.J['wrist'] - s.J['elbow']) * [q, 1, 1])); palm = np.isin(C, U[:1]) if len(U) > 1 else np.ones(len(v), bool); f = s.arm(W, v, sd, q, palm * (1 - h)); add(W, sd + 'ForeArm', f); add(W, sd + 'Hand', palm * h)
        for u in U[1:]:
            m = C == u; n = min(F, key=lambda a: along(F[a], v[m])[0].mean()); P = F[n]; t = along(P, v)[1]; back = (v - P[0]) @ unit(P[1] - P[0]); e = [sm(-1.8, 1.8, back), sm(.88, 1.12, t), sm(1.88, 2.12, t)]; add(W, sd + 'Hand', m * (1 - e[0])); add(W, f'{sd}Hand{n}1', m * e[0] * (1 - e[1])); add(W, f'{sd}Hand{n}2', m * e[1] * (1 - e[2])); add(W, f'{sd}Hand{n}3', m * e[2])
        return W
    def bind(s, how):
        """how: part -> the name of a bone it follows stiffly, or 'skin' (the body of wear.figure, and what lies close on it: a bodice, a collar, a tight sleeve) 'body' 'torso' 'arms' 'legs' 'hand',
        'shoe' (a flat or soft shoe: it bends at the ankle and the ball like the foot in it. 'legs' is for a stiff boot), or a function (points) -> weights.
        Parts of the chains are bound already. Stops when a part was forgotten."""
        T = dict(body=lambda v, o: s.body(v), torso=lambda v, o: s.torso(v), arms=lambda v, o: s.arms(v), legs=lambda v, o: s.legs(v, o), hand=s.hand, nails=s.nails, shoe=lambda v, o: s.like(v, ('Legs', 'Feet')), skin=lambda v, o: s.skin(v, o) if o['part'] == 'Skin' else s.like(v)); O = [o for o in k.SC.objects if o.type == 'MESH']; B = {b[0] for b in s.B}; how = {**{n: 'Head' for n in ('Head', 'Eye_L', 'Eye_R', 'Brow_L', 'Brow_R', 'Mouth')}, 'Nails': 'nails', 'Toenails': 'nails', **how}; ink = lambda p: p.startswith('Ink_') and p not in how; O.sort(key=lambda o: (ink(o['part']), o['part'] != 'Skin')); done = {}; miss = [o['part'] for o in O if o.get('part') not in s.W and o.get('part') not in how and not ink(o['part'])]
        if miss: raise SystemExit('bind() needs a rule for: ' + ', '.join(miss))
        chains = {n: c['grp'] for c in s.C for n in s.names(c)}; hang = lambda p: p in s.W; s.skins = {}; own = lambda *q: [o['part'] for o in O if not ink(o['part']) and not hang(o['part']) and how.get(o['part']) in q]
        s.armature()
        for o in O:
            p = o['part']; v = verts(o)
            if ink(p):                              # pen lines move with the part they are drawn on
                K, B_, t = done[p[4:]]; Q = B_[[t.find(Vector(x))[1] for x in v]]
                for i, n in enumerate(K):
                    if Q[:, i].any(): g = o.vertex_groups.new(name=n); ix = np.flatnonzero(Q[:, i]); w = Q[ix, i]; [g.add(ix[w == u].tolist(), float(u) / 100, 'REPLACE') for u in np.unique(w)]
                o.parent = s.rig; m = o.modifiers.new('Rig', 'ARMATURE'); m.object = s.rig; o.modifiers.move(len(o.modifiers) - 1, 0); continue
            q = s.W.get(p) or how[p]; W = {q: np.ones(len(v))} if q in B else (T[q] if isinstance(q, str) else q)(v, o) if isinstance(q, str) or p in s.W else q(v); K = list(W); A = np.stack([np.broadcast_to(W[n], len(v)) for n in K], 1).astype(float); A[A < .012] = 0
            if A.shape[1] > 4: A[A < np.sort(A, 1)[:, -4][:, None]] = 0          # four bones a point at most
            A /= np.maximum(A.sum(1, keepdims=True), 1e-9); Q = np.round(A * 100).astype(int); [o.vertex_groups.remove(g) for g in list(o.vertex_groups) if g.name not in ('Thin', 'Bare')]; s.skins[p] = (K, Q / np.maximum(Q.sum(1, keepdims=True), 1))
            if any(x.get('part') == 'Ink_' + p for x in O): t = KDTree(len(v)); [t.insert(Vector(x), i) for i, x in enumerate(v)]; t.balance(); done[p] = (K, Q, t)
            for i, n in enumerate(K):
                if Q[:, i].any(): g = o.vertex_groups.new(name=n); ix = np.flatnonzero(Q[:, i]); w = Q[ix, i]; [g.add(ix[w == u].tolist(), float(u) / 100, 'REPLACE') for u in np.unique(w)]
            o.parent = s.rig; m = o.modifiers.new('Rig', 'ARMATURE'); m.object = s.rig; o.modifiers.move(len(o.modifiers) - 1, 0)
        if k.part('Skin'): s.feet(k.part('Skin'), [o for o in O if how.get(o['part'].replace('Ink_', '')) == 'shoe'])
        cloth = lambda g: [p for p in s.skins if hang(p) and any(chains.get(n) == g for n in s.skins[p][0])]
        s.hard = dict(head=(['Skin/Head'] if k.section('Skin/Head')[0] else []) + [p for p in own('Head') if p == 'Head' or p.startswith('Hair')], body=own('skin', 'body', 'torso', 'arms', 'hand'), sleeve=cloth('sleeve'), legs=[p for p in own('skin', 'legs', 'shoe') if p == 'Skin' or how.get(p) != 'skin']); s.solid = None; s.face(); k.SC['touch'] = json.dumps(s.meets(chains, cloth)); return s.rig
    def meets(s, chains, cloth):
        """What must not pass through what, for touch.check(), from the roles that the parts have."""
        at = lambda p: s.skins[p.split('/')[0]]; cut = s.cut
        own = lambda p, *q: any(b.endswith(q) and at(p)[1][k.section(p)[1], i].max(initial=0) > .5 for i, b in enumerate(at(p)[0])); hair = [p for p in s.skins if p not in cloth('skirt') and any(chains.get(b) in ('hair', 'front', 'ribbon') for b in s.skins[p][0])]; body = cut(s.hard['body'], 'Torso', 'Neck', 'Arms', 'Hands'); arms = [p for p in body if own(p, 'ForeArm', 'Hand')]; hands = [p for p in arms if not own(p, 'Shoulder', 'Spine2')]
        return {'hair in the head': (hair, s.hard['head']), 'fringe in the face': (cloth('fringe'), s.hard['head'][:1]), 'hair in the body': (hair, body + s.hard['sleeve']), 'hair in the skirt': (hair, cloth('skirt')), 'arms in the skirt': (arms, cloth('skirt')), 'sleeves in the skirt': (s.hard['sleeve'], cloth('skirt')), 'legs through the skirt': (cloth('skirt'), cut(s.hard['legs'], 'Legs', 'Feet')), 'arms in the body': (hands + s.hard['sleeve'], [p for p in body if p not in arms])}
    @staticmethod
    def cut(L, *q): return [x for p in L for x in ([p + '/' + n for n in q if k.section(p + '/' + n)[0]] if p == 'Skin' else [p])]      # the one skin counts by its sections
    def armature(s):
        n = k.NAME + ' Rig'; A = bpy.data.armatures.new(n); s.rig = rig = bpy.data.objects.new(n, A); k.put(rig, 'Rig'); A.display_type = 'STICK'; rig.show_in_front = True; w = bpy.context.window or (bpy.context.window_manager.windows[0] if len(bpy.context.window_manager.windows) else None); vl = k.SC.view_layers[0]
        if w: w.scene = k.SC
        with bpy.context.temp_override(**(dict(window=w) if w else {}), scene=k.SC, view_layer=vl):
            for o in vl.objects: o.select_set(False)
            vl.objects.active = rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); E = A.edit_bones
            def mk(n, p, h, t): b = E.new(n); b.head = np.array(h, float) * k.S; b.tail = np.array(t, float) * k.S; b.parent = E[p] if p else None; b.use_connect = bool(p) and (b.head - E[p].tail).length < 1e-5
            for b in s.B: mk(*b)
            for sd in ('Left', 'Right'):            # the axis they bend round is their x, also for whoever poses them by hand
                for n in ('UpLeg', 'Leg', 'Foot', 'ToeBase'): b = E[sd + n]; b.align_roll(Vector((1, 0, 0)).cross(b.tail - b.head))
            for c in s.C:
                N = s.names(c); [mk(n, N[i - 1] if i else c['par'], c['P'][i], c['P'][i + 1]) for i, n in enumerate(N)]
            bpy.ops.object.mode_set(mode='OBJECT')
        G = {n: c['grp'] for c in s.C for n in s.names(c)}
        for b in A.bones: q = G.get(b.name, 'Fingers' if 'Hand' in b.name and b.name[-1].isdigit() else 'Body'); (A.collections.get(q) or A.collections.new(q)).assign(b); b.color.palette = COL[q]
        for p in rig.pose.bones: p.rotation_mode = 'QUATERNION'
    def face(s):
        r = s.rig; tip = lambda d: ' '.join(f'{v} {n}' for n, v in d.items())
        for n, d in (('eye_L', EYES), ('eye_R', EYES), ('mouth', MOUTHS)): r[n] = 0; r.id_properties_ui(n).update(min=0, max=len(d) - 1, description=tip(d))
        for n, d in (('look_x', 'eyes to the side'), ('look_y', 'eyes up and down')): r[n] = 0.; r.id_properties_ui(n).update(min=-1., max=1., description=d)
        for o in k.SC.objects:                      # every expression is a shape key of the skin, the eye, the brow and the mouth
            K = o.data.shape_keys if o.type == 'MESH' else None
            for b in (K.key_blocks[1:] if K else ()):
                n, _, sd = b.name.partition('_'); m = b.name[6:] if b.name.startswith('mouth ') else None; sd = sd if sd in ('L', 'R') else o['part'][-1]; src = 'mouth' if m else 'look_x' if b.name == 'look_out' else b.name if n == 'look' else 'eye_' + sd
                if n != 'look' and n not in EYES and m not in MOUTHS: continue
                if n == 'look' and b.name != 'look_out': b.slider_min = -1
                d = b.driver_add('value').driver; d.type = 'SCRIPTED'; v = d.variables.new(); v.name = 'v'; v.targets[0].id = r; v.targets[0].data_path = f'["{src}"]'; d.expression = f'max(0, {"" if sd == "L" else "-"}v)' if b.name == 'look_out' else 'v' if n == 'look' else f'max(0, 1 - abs(v - {MOUTHS[m] if m else EYES[n]}))'
        for p, a, b in (('Eye_L', 'expr', 'eye_L'), ('Eye_R', 'expr', 'eye_R'), ('Mouth', 'expr', 'mouth'), ('Eye_L', 'look_x', 'look_x'), ('Eye_R', 'look_x', 'look_x'), ('Eye_L', 'look_y', 'look_y'), ('Eye_R', 'look_y', 'look_y')):
            o = k.part(p)
            if o and not o.data.shape_keys: o[a] = o.get(a, 0); d = o.driver_add(f'["{a}"]').driver; d.type = 'SUM'; v = d.variables.new(); v.name = 'v'; v.targets[0].id = r; v.targets[0].data_path = f'["{b}"]'

    # ---------- poses: a frame is (turns of the bones from rest, shift of the hips, face) ----------
    def fk(s, Q, root):
        D = {}
        for n, p, h, _ in s.B: R0, t0 = D[p] if p else (I3, root); R = R0 @ Q.get(n, I3); D[n] = (R, R0 @ h + t0 - R @ h)
        return D
    def natural(s, Q, always=False):
        """The poses are written for arms that hang at an A. This fits them to a model built in a T pose or with its arms straight down."""
        if not (always or s.wide): return Q
        for sd, (a, b) in s.canon.items():
            Q[sd + 'Arm'] = Q.get(sd + 'Arm', I3) @ a; Q[sd + 'ForeArm'] = a.T @ Q.get(sd + 'ForeArm', I3) @ b
            for n in list(Q):
                if n == sd + 'Hand': Q[n] = b.T @ Q[n] @ b
        return Q
    def stand(s, Q, root):
        """Keeps the feet where they are: bends hips and knees to fit."""
        D = s.fk(Q, root)
        for sd, q in (('Left', 1), ('Right', -1)):
            m = np.array([q, 1, 1.]); hp, ke, an = [s.J[n] * m for n in ('hip', 'knee', 'ankle')]; H = D['Hips'][0] @ hp + D['Hips'][1]; l1, l2 = np.linalg.norm(ke - hp), np.linalg.norm(an - ke); d = an - H; L = min(np.linalg.norm(d), (l1 + l2) * .9995); u = unit(d); a = (l1 * l1 - l2 * l2 + L * L) / (2 * L); f = np.array([0, -1., 0]); f = unit(f - u * (f @ u)); K = H + u * a + f * np.sqrt(max(l1 * l1 - a * a, 0)); Rh = D['Hips'][0]; R1 = arc(ke - hp, K - H)[0]; R2 = arc(R1 @ (an - ke), an - K)[0] @ R1; Q[sd + 'UpLeg'] = Rh.T @ R1; Q[sd + 'Leg'] = R1.T @ R2; Q[sd + 'Foot'] = R2.T
        return Q
    def fingers(s, Q, amount):
        """Curls the fingers into the palm, each about the line across its own knuckle, and the thumb over the palm, or along the side of
        the index finger when the hand is closed, as far as the fingers leave it room. Read from the joints of this hand, so that it is right for a hand held any way round."""
        turn = lambda a, deg: (lambda K, r: I3 + np.sin(r) * K + (1 - np.cos(r)) * K @ K)(np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]), np.radians(deg))
        def line(P, n):                              # points along a finger as it is bent now
            X, R = [P[0]], I3
            for i in range(3): R = R @ Q[f'{n}{i + 1}']; X.append(X[-1] + R @ (P[i + 1] - P[i]))
            return np.concatenate([X[i] + (X[i + 1] - X[i]) * np.linspace(0, 1, 9)[:, None] for i in range(3)])
        for sd, q in (('Left', 1), ('Right', -1)):
            J = {f: P for (a, f), P in s.F.items() if a == sd}; four = [f for f in ('Index', 'Middle', 'Ring', 'Pinky') if f in J]
            if len(four) < 2: continue
            p = unit(np.mean([J[f][0] for f in four], 0) - s.J['wrist'] * [q, 1, 1]); f = J[four[0]][0] - J[four[-1]][0]; n = unit(np.cross(p, f)); n = n * (np.sign(sum((J[g][3] - J[g][0]) @ n for g in four)) or 1)      # n: out of the palm, where the fingers already lean
            for i, g in enumerate(four):
                ax = unit(np.cross(J[g][1] - J[g][0], n))
                for k_ in range(3): Q[f'{sd}Hand{g}{k_ + 1}'] = turn(ax, amount * (1 + .12 * i) * (1., 1.15, .8)[k_])
            if 'Thumb' in J:
                P = J['Thumb']; ax = unit(np.cross(P[2] - P[1], J[four[-2]][0] + n * np.linalg.norm(f) * .6 - P[3])); o = np.concatenate([line(J[g], f'{sd}Hand{g}') for g in four]); free = .16 * np.linalg.norm(J[four[0]][3] - J[four[0]][0])
                up = unit(np.cross(P[2] - P[1], n))  # the thumb folds over the palm (ax), and where closed fingers are in the way along the side of the index finger (up)
                for c, e in sorted(((c, e) for c in np.linspace(0, 1, 11) for e in np.linspace(0, 1, 11) if c + e < 1.01), key=lambda q: (-round(q[0] + q[1], 3), -q[0])):
                    for k_ in range(3): Q[f'{sd}HandThumb{k_ + 1}'] = turn(up, e * amount * (.1, .5, .7)[k_]) @ turn(ax, c * amount * (.3, .5, .7)[k_])
                    if np.linalg.norm(line(P, sd + 'HandThumb')[9:, None] - o[None], axis=2).min() > free: break
    def breathe(s, t, T, amp=1.):
        w = 2 * np.pi / T; n = max(1, round(T / 3.7)); b, b2, a, c = np.sin(w * n * t), np.sin(w * n * t - .6), np.sin(w * t), np.cos(w * t); Q = dict(Hips=ry(.9 * a * amp) @ rz(1.2 * c * amp), Spine=ry(-.7 * a * amp) @ rx(-.4 * b), Spine1=rx(-.9 * b) @ rz(-.7 * c), Spine2=rx(-.8 * b) @ ry(-.5 * a), Neck=rx(.8 * b2), Head=rx(.7 * b2) @ ry(-1.6 * a * amp) @ rz(1.5 * np.sin(w * t - .8)))
        for sd, q in (('Left', 1), ('Right', -1)): Q[sd + 'Shoulder'] = ry(-1.5 * b * q); Q[sd + 'Arm'] = ry(q * (1.6 + 1.1 * b2)) @ rx(-1.5 * np.sin(w * t - .5 * q)); Q[sd + 'ForeArm'] = rx(-3 - 1.5 * np.sin(w * t - .9)) @ ry(.8 * q * b2); Q[sd + 'Hand'] = rx(-1.5 * np.sin(w * t - 1.4))
        s.fingers(Q, 1.5 + 2. * np.sin(w * t - 1.)); return Q, np.array([2. * a * amp, 0, .5 * b - .8]) * s.J['hip'][2] / 334
    def pose(s, f, N, E, turns, hop=0., amp=1.):
        """One frame that breathes, plus turns {bone: matrix}, feet on the ground."""
        Q, r = s.breathe(f / FPS, N / FPS, amp); [Q.__setitem__(n, Q.get(n, I3) @ R) for n, R in turns.items()]; return s.stand(s.natural(Q), r + np.array([0, 0, hop])), r + np.array([0, 0, hop]), E
    def idle(s, N=192):
        """Breathes, blinks, looks aside, then smiles with closed eyes and lifts the shoulders."""
        N = max(N, 192); E = look(N); F = []; [E[f].update(mouth=MOUTHS['grin']) for f in range(100, 166)]; show(E, 114, 146, 'happy', 'laugh'); [blink(E, f) for f in (30, 74, 81, 176)]
        for f in range(N):
            lk, hp = ease(f, 36, 48, 66, 80), ease(f, 104, 118, 144, 160); E[f]['look_x'] = round(.45 * ease(f, 34, 40, 64, 72), 3); T = dict(Neck=rz(5 * lk), Head=rz(7 * lk) @ ry(-7 * hp) @ rx(5.1 * hp * (1 + .3 * np.sin((f - 112) * .42)) - 1.5 * lk), Spine2=ry(-1.6 * hp))
            for sd, q in (('Left', 1), ('Right', -1)): T[sd + 'Shoulder'] = ry(-2.5 * hp * q); T[sd + 'ForeArm'] = rx(-7 * hp)
            F.append(s.pose(f, N, E[f], T))
        return F
    def emotes(s, N=336):
        """Smile, happy, angry, sad, surprised, a wink, talking, happy again."""
        N = max(N, 336); E = look(N); F = []; blink(E, 16); [E[f].update(mouth=MOUTHS['grin']) for f in range(28, 52)]; [show(E, *a) for a in ((54, 98, 'happy', 'laugh'), (100, 138, 'angry', 'frown'), (140, 178, 'sad', 'frown'), (180, 214, 'surprised', 'gasp'), (216, 242, 'closed', 'grin', 'open'), (292, 326, 'happy', 'laugh'))]
        for i, m in enumerate(('a', 'i', 'o', 'a', 'laugh', 'o', 'i', 'a', 'smile')): [E[f].update(mouth=MOUTHS[m]) for f in range(246 + i * 5, 251 + i * 5)]
        blink(E, 262)
        for f in range(N):
            a = lambda *t: ease(f, *t); hp, an, sa, wo, wi, tk = a(48, 58, 94, 104) + a(286, 296, 322, 334), a(96, 106, 134, 144), a(136, 150, 172, 186), a(177, 184, 206, 218), a(212, 222, 238, 250), a(240, 250, 284, 294); E[f]['look_y'] = round(-.5 * sa, 3)
            T = dict(Head=ry(-6 * hp + 9 * wi) @ rx(3 * hp + 7 * an + 9 * sa - 6 * wo - wi + 1.8 * hp * np.sin(f * .55) + 2.2 * tk * np.sin(f * .33)) @ rz(6 * sa - 5 * an + 4 * wi + 3 * tk * np.sin(f * .12)), Neck=rx(3 * an + 3 * sa - 3 * wo), Spine2=rx(2 * an + 2.5 * sa - 2.5 * wo))
            for sd, q in (('Left', 1), ('Right', -1)): T[sd + 'Shoulder'] = ry(-q * (4 * hp + 2 * an - 2 * sa + 6 * wo + 2 * wi)); T[sd + 'Arm'] = ry(-q * (3 * hp + 4 * wo)); T[sd + 'ForeArm'] = rx(-(9 * hp + 5 * an + 16 * wo + 6 * wi + 8 * tk))
            F.append(s.pose(f, N, E[f], T, -1.2 * sa + .6 * hp * np.sin(f * .55) - .4 * hp, .8))
        return F
    # Two gaits. One leg through its step: 0 is the heel meeting the ground, 1 the next time. Angles are what a side view shows, in degrees from straight down, forward is positive; foot: heel up is positive. arm and fore belong to the same side as the leg.
    WALK = dict(N=28, on=.58, thigh=[(.05, 28), (.17, 19), (.29, 3), (.42, -11), (.56, -20), (.62, -14), (.70, 8), (.79, 25), (.87, 33), (.95, 29)], shin=[(.01, 20), (.08, 9), (.17, -1), (.29, -9), (.42, -21), (.55, -33), (.65, -47), (.71, -48), (.79, -29), (.85, -3), (.90, 16), (.95, 22)],
                foot=[(0, -17), (.05, -4), (.11, 0), (.43, 0), (.55, 18), (.64, 60), (.71, 53), (.80, 18), (.88, -10), (.95, -21)], arm=[(.05, -19), (.20, -8), (.35, 4), (.47, 6), (.61, 2), (.75, -7), (.87, -18), (.95, -21)], fore=[(.07, -3), (.20, 11), (.33, 29), (.48, 44), (.61, 34), (.75, 15), (.87, 3), (.95, -4)],
                lean=(3.5, .5, 0, 0, 0, -3), turn=5.5, tip=2.6, line=.45, out=20, bend=(6, 6), grip=9, flat=(.11, .43))
    RUN = dict(N=16, on=.21, thigh=[(0, 34), (.10, 27), (.20, -9), (.29, -28), (.42, -19), (.50, -4), (.60, 22), (.70, 46), (.80, 55), (.90, 42)], shin=[(0, 6), (.05, -12), (.13, -34), (.24, -39), (.34, -58), (.42, -79), (.53, -102), (.62, -91), (.72, -48), (.80, -11), (.90, 18), (.95, 17)],
               foot=[(0, -16), (.07, 0), (.15, 0), (.25, 46), (.34, 82), (.55, 122), (.66, 105), (.76, 43), (.85, -14), (.93, -27)], arm=[(0, -46), (.10, -32), (.20, -10), (.32, 1), (.45, 1), (.55, -18), (.66, -42), (.85, -46)], fore=[(0, 3), (.10, 55), (.18, 90), (.28, 108), (.42, 95), (.52, 76), (.60, 42), (.70, -3), (.80, -18), (.92, -12)],
               lean=(17, 2.5, 3.5, 1, 0, -15), turn=9, tip=3, bob=(.027, .33), line=.25, out=22, bend=(-4, 22), grip=40, flat=(.07, .15))
    def gait(s, K, mouth='smile', **change):
        """One loop on the spot from a table such as WALK or RUN. The foot on the ground is planted: it moves back evenly, heel, flat, ball. The other joints follow the table."""
        K = {**K, **change}; N, on, j = K['N'], K['on'], s.J; hp, ke, an, ba = [j[n] for n in ('hip', 'knee', 'ankle', 'ball')]; l1, l2 = np.linalg.norm(ke - hp), np.linalg.norm(an - ke); LL = hp[2] - an[2]; heel, ball, tip = np.array([an[0], an[1] + 11, 0]), np.array([ba[0], ba[1], 0]), np.array([*j['toe'][:2], 0]); C = lambda n, p: cyc(K[n], p); c2 = lambda p: np.array([np.cos(4 * np.pi * p), np.sin(4 * np.pi * p)]); side = (('Left', 1, 0.), ('Right', -1, .5)); down = np.array([0, 0, -1.])
        def body(p):
            c = lambda x, n=1: float(np.cos(2 * np.pi * n * (p - x))); hy, hr, l = K['turn'] * c(-.03), K['tip'] * c(.81), K['lean']; b = .6 if N > 20 else 1.2; Q = dict(Hips=rz(-hy) @ ry(hr) @ rx(l[0]), Spine=rz(hy * .8) @ ry(-hr * .7) @ rx(l[1] + b * c(.41, 2)), Spine1=rz(hy * .8) @ ry(-hr * .5) @ rx(l[2]), Spine2=rz(hy * .5) @ rx(l[3] - b * c(.41, 2)), Neck=rz(-hy * .6) @ ry(.1 * hr) @ rx(l[4]), Head=rz(-hy * .5) @ rx(l[5] + 1.3 * b * c(.45, 2)) @ ry(-1. * c(.4)))
            for sd, q, o in side:
                a, f = C('arm', p + o), C('fore', p + o); Q[sd + 'Shoulder'] = rz((a + 20) * -.14 * q); R = s.fk(Q, np.zeros(3))[sd + 'Shoulder'][0]; m = np.array([q, 1, 1.]); A = rx(-a) @ ry(-K['out'] * q) @ arc((j['elbow'] - j['shoulder']) * m, down)[0]; w = float(sm(10, 80, f)); B = rx(-f) @ ry(q * (K['bend'][0] * (1 - w) + K['bend'][1] * w - (1 - w) * K['out'] * .6)) @ arc((j['wrist'] - j['elbow']) * m, down)[0]; Q[sd + 'Arm'] = R.T @ A; Q[sd + 'ForeArm'] = A.T @ B
            s.fingers(Q, K['grip']); return Q
        roll = K.get('toe', 38 if s.tilt is None else float(np.clip(62 - s.tilt, 26, 60)))      # the toes stay flat on the ground until the heel is this much higher than at rest
        def held(p): a = C('foot', p); a = 0. if K['flat'][0] < p < K['flat'][1] else a; b = max(a - roll, 0); return (a, heel + rx(a) @ (an - heel)) if a < 0 else (a, tip + rx(b) @ (ball - tip) + rx(a) @ (an - ball))              # the ankle while its foot stands at the origin
        def free(D, p, q): m = np.array([q, 1, 1.]); a, b = np.radians([C('thigh', p), C('shin', p)]); H = D['Hips'][0] @ (hp * m) + D['Hips'][1]; return H, H + l1 * np.array([0, -np.sin(a), -np.cos(a)]) + l2 * np.array([0, -np.sin(b), -np.cos(b)])
        P = np.arange(N) / N; Qs = [body(p) for p in P]; Ds = [s.fk(Q, np.zeros(3)) for Q in Qs]; bob = K.get('bob'); up = bob[0] * LL * np.cos(4 * np.pi * (P - bob[1])) if bob else P * 0; rows, rhs, hz = [], [], []
        for i, p in enumerate(P):
            for sd, q, o in side:
                ph = (p + o) % 1
                if ph <= on: _, g = held(ph); H, k_ = free(Ds[i], ph, q); rows.append([-1, ph, *-c2(p)]); rhs.append(k_[1] - g[1]); hz.append((p, g[2] - k_[2] - up[i]))
        x = np.linalg.lstsq(np.array(rows, float), np.array(rhs), rcond=None)[0]; at = lambda ph: np.array([0, -x[0] + x[1] * ph, 0]); hz = np.array(hz); y = np.linalg.lstsq(np.c_[np.ones(len(hz)), c2(hz[:, 0]).T], hz[:, 1], rcond=None)[0]; up = up + (hz[:, 1].mean() if bob else y[0] + y[1:] @ c2(P)); top = up.copy()
        for i, p in enumerate(P):                   # never higher than the standing leg can reach
            for sd, q, o in side:
                ph = (p + o) % 1
                if ph <= on: g = held(ph)[1] + at(ph); H = free(Ds[i], ph, q)[0]; top[i] = min(top[i], g[2] - H[2] + np.sqrt(((l1 + l2) * .998) ** 2 - (g[1] - H[1] - c2(p) @ x[2:]) ** 2 - (an[0] * K['line'] - q * H[0]) ** 2))
        z = top.copy()
        for _ in range(3): z = (np.roll(z, 1) + 2 * z + np.roll(z, -1)) / 4
        z -= max(0, (z - top).max()); root = np.array([[0, c2(p) @ x[2:], h] for p, h in zip(P, z)]); rt = lambda p: np.array([np.interp(p % 1, np.r_[P, 1], np.r_[root[:, i], root[0, i]]) for i in range(3)]); F = []; e = dict(eye_L=0, eye_R=0, mouth=MOUTHS[mouth], look_x=0., look_y=0.)
        def miss(ph, q, o): p = (ph - o) % 1; D = s.fk(body(p), rt(p)); return held(ph % 1)[1] + at(ph % 1) - free(D, ph % 1, q)[1]
        ends = {q: (miss(on, q, o), miss(0., q, o)) for _, q, o in side}
        for i, p in enumerate(P):
            Q = dict(Qs[i]); D = s.fk(Q, root[i])
            for sd, q, o in side:
                m = np.array([q, 1, 1.]); ph = (p + o) % 1; H, g = free(D, ph, q)
                if ph <= on: a, g = held(ph); g = g + at(ph); toe = -max(a, 0)
                else: t = (ph - on) / (1 - on); w = t * t * (3 - 2 * t); a = C('foot', ph); g = g + ends[q][0] * (1 - w) + ends[q][1] * w; toe = -min(max(a, 0), roll) * max(0, 1 - (ph - on) / .16); low = min((g + rx(a) @ (v - an))[2] for v in (heel, ball, j['toe'] * [1, 1, 0])); g[2] += max(0, 2 * np.sin(np.pi * t) - low)
                g[0] = q * an[0] * K['line']; d = g - H; L = min(np.linalg.norm(d), (l1 + l2) * .9995); u = unit(d); t = (l1 * l1 - l2 * l2 + L * L) / (2 * L); f = np.array([.04 * q, -1., 0]); f = unit(f - u * (f @ u)); kn = H + u * t + f * np.sqrt(max(l1 * l1 - t * t, 0)); Rh = D['Hips'][0]; R1 = arc((ke - hp) * m, kn - H)[0]; R2 = arc(R1 @ ((an - ke) * m), H + u * L - kn)[0] @ R1; Q[sd + 'UpLeg'] = Rh.T @ R1; Q[sd + 'Leg'] = R1.T @ R2; Q[sd + 'Foot'] = R2.T @ rx(a); Q[sd + 'ToeBase'] = rx(max(toe, -roll))
            F.append((Q, root[i], e))
        return F
    def walk(s, **change): return s.gait(s.WALK, **change)
    def run(s, **change): return s.gait(s.RUN, **{'mouth': 'i', **change})
    def tiptoe(s, N=120, top=60.):
        """Stands flat on bare feet, goes up on the toes to 45 degrees, then to `top`, and comes down again. The toes stay flat on the ground all the time."""
        j, E, F = s.J, look(N), []; blink(E, 12); blink(E, N - 16); rest = s.tilt or 0.; at = sorted((float(a), s.heel(*P[:2])) for a, P in (s.feet_ or {'0': (j['ankle'], j['ball'])}).items()); turn = lambda up: float(np.interp(up, [a for a, _ in at], [h - at[0][1] for _, h in at])) if len(at) > 1 else up      # the middle of the foot turns further than the heel
        for f in range(N):
            up = np.interp(f / N, [0, .10, .30, .42, .58, .72, .92, 1], [0, 0, 45, 45, top, top, 0, 0]); u = .5 - .5 * np.cos(np.pi * up / max(top, 1)); th = turn(up) - rest; Q, r = s.breathe(f / FPS, N / FPS, .5); Q = s.natural(Q); R = rx(th)
            for sd, q in (('Left', 1), ('Right', -1)): Q[sd + 'Arm'] = ry(-q * 12 * u) @ Q.get(sd + 'Arm', I3); Q[sd + 'Foot'] = R; Q[sd + 'ToeBase'] = R.T
            d = R @ (j['ankle'] - j['ball']) + j['ball'] - j['ankle']; r = np.array([0, d[1], d[2]]); Q['Hips'] = I3; F.append((Q, r, E[f]))
        return F
    def side(s, F):
        """The angles of WALK and RUN as the finished frames show them, side view, both sides: {part: [(phase, angle)]}; body is the line from the hips to the head, against how she stands."""
        j, O = s.J, {}; ang = lambda v: float(np.degrees(np.arctan2(-v[1], -v[2]))); st = ang(j['hips'] - j['head']); parts = dict(thigh=('UpLeg', 'hip', 'knee'), shin=('Leg', 'knee', 'ankle'), arm=('Arm', 'shoulder', 'elbow'), fore=('ForeArm', 'elbow', 'wrist'))
        for i, (Q, r, _) in enumerate(F):
            D = s.fk(Q, r); p = i / len(F); at = lambda b, n: D[b][0] @ j[n] + D[b][1]; O.setdefault('body', []).append((p, st - ang(at('Hips', 'hips') - at('Head', 'head'))))
            for sd, q, o in (('Left', 1, 0.), ('Right', -1, .5)):
                m = np.array([q, 1, 1.]); [O.setdefault(n, []).append(((p + o) % 1, ang(D[sd + b][0] @ ((j[y] - j[x]) * m)))) for n, (b, x, y) in parts.items()]; f = D[sd + 'Foot'][0]; O.setdefault('foot', []).append(((p + o) % 1, float(np.degrees(np.arctan2(f[2, 1], f[1, 1])))))
        return {n: sorted(v) for n, v in O.items()}
    def match(s, F, ref, zero=45.):
        """How close the frames are to angles read from a picture or a clip, {part: [(phase, angle)]}: 100 is the same, 0 is `zero` degrees off on average."""
        S = s.side(F); out = {}
        for n, v in ref.items(): a = np.array(S[n]); a[:, 1] = np.degrees(np.unwrap(np.radians(a[:, 1]))); out[n] = float(np.mean([abs((np.interp(p % 1, np.r_[a[:, 0] - 1, a[:, 0], a[:, 0] + 1], np.tile(a[:, 1], 3)) - x + 180) % 360 - 180) for p, x in v]))
        t = float(np.mean(list(out.values()))); print('match', round(100 * (1 - t / zero), 1), '| mean', round(t, 1), 'degrees |', {n: round(e, 1) for n, e in out.items()}); return 100 * (1 - t / zero), out
    def smile(s, N=96):
        """Calm, a smile, then a big smile with closed eyes and a tilted head, and back."""
        E = look(N); F = []; blink(E, 8); [E[f].update(mouth=MOUTHS['grin']) for f in range(18, N - 10)]; show(E, 34, N - 24, 'happy', 'grin')
        for f in range(N): a, b = ease(f, 14, 26, N - 16, N - 3), ease(f, 30, 42, N - 28, N - 12); F.append(s.pose(f, N, E[f], {'Head': ry(-3 * a - 5 * b) @ rx(1.5 * a + 3 * b), 'Neck': rx(1.5 * b), 'Spine2': ry(-1.5 * b), 'LeftShoulder': ry(-3 * b), 'RightShoulder': ry(3 * b), 'LeftForeArm': rx(-6 * b), 'RightForeArm': rx(-6 * b)}, amp=.8))
        return F
    def laugh(s, N=108):
        """Ha ha ha: closed eyes, the mouth opens and closes with the shoulders, first the head goes back, then forward."""
        E = look(N); F = []; blink(E, 4); [E[f].update(mouth=MOUTHS['grin']) for f in (*range(8, 14), *range(N - 18, N - 6))]; show(E, 14, N - 18, 'happy', 'laugh'); beat = 6
        for f in range(18, N - 24): E[f]['mouth'] = MOUTHS['laugh' if f % beat < 4 else 'a']
        for f in range(N):
            a, up, dn = ease(f, 10, 20, N - 24, N - 8), ease(f, 12, 22, 42, 56), ease(f, 44, 58, N - 26, N - 8); h = a * np.cos(2 * np.pi * f / beat); T = dict(Head=rx(-8 * up + 9 * dn + 1.8 * h) @ ry(-4 * a) @ rz(3 * dn), Neck=rx(-3 * up + 4 * dn), Spine2=rx(-3 * up + 4 * dn + .9 * h), Spine1=rx(-2 * up + 3 * dn))
            for sd, q in (('Left', 1), ('Right', -1)): T[sd + 'Shoulder'] = ry(-q * a * (3 + 2 * np.cos(2 * np.pi * f / beat))); T[sd + 'Arm'] = ry(-2 * q * dn); T[sd + 'ForeArm'] = rx(-(8 * a + 7 * dn + h))
            F.append(s.pose(f, N, E[f], T, .5 * h, .6))
        return F

    # ---------- swing ----------
    def air(s, a, moving):
        """Wind that repeats with the loop: a breeze, or the air met while running forward."""
        def w(P, t, T):
            o = 2 * np.pi / T; x, z = P[..., 0], P[..., 2]
            if moving: h = z * .028 + x * .011; return a * ((1 + .22 * np.sin(o * 2 * t + h))[..., None] * np.array([0, 1., .13]) + (.22 * np.sin(o * t + h * 1.4))[..., None] * np.array([1., 0, 0]))
            h = z * .021 + x * .013; n, m = max(1, round(T / 2.7)), max(1, round(T / 1.55)); return a * ((.35 + .55 * np.sin(o * n * t + h) + .28 * np.sin(o * m * t + h * 1.7 + 1))[..., None] * unit([.55, .83, .05]) + (.35 * np.sin(o * n * t + h * 1.3 + 2.))[..., None] * np.array([.8, -.5, 0]))
        return w
    def guard(s):
        """The solids that hair and cloth stay out of, made once from the finished parts. r.hard says which parts count, sorted by how bind()
        tied them: change it before the first act() to leave a part out."""
        if getattr(s, 'solid', None) is None:
            H = s.hard; own = {n: c['par'] for c in s.C for n in s.names(c)}
            def flat(p): K, Q = s.skins[p.split('/')[0]]; N = sorted({own.get(b, b) for b in K}); return N, np.stack([sum(Q[:, i] for i, b in enumerate(K) if own.get(b, b) == n) for n in N], 1)
            sk = {p.split('/')[0]: flat(p) for g in H.values() for p in g}; H = {g: s.cut(L, *k.SECTIONS[:6]) if g == 'body' else L for g, L in H.items()}; s.flat = sk; s.solid = dict(zip(H, k.share(lambda g: touch.solids(H[g], sk, above=s.J['hip'][2] - 40 if g == 'body' else None) if H[g] and g != 'legs' else [], list(H))))      # the legs push the skirt as a hull, see swing()
        return s.solid
    def path(s, DD, sub):
        """Turn and shift of every body bone at every small step, frame -1 to 0 first."""
        N = len(DD); nm = [b[0] for b in s.B]; h = np.array([b[2] for b in s.B]); R = np.array([[D[n][0] for n in nm] for D in DD]); P = np.einsum('fbij,bj->fbi', R, h) + np.array([[D[n][1] for n in nm] for D in DD]); f = np.repeat(np.arange(N), sub); g = np.tile((np.arange(sub) + 1) / sub, N)[:, None, None]; U, _, W = np.linalg.svd(R[f - 1] * (1 - g[..., None]) + R[f] * g[..., None]); R = U @ W; P = P[f - 1] * (1 - g) + P[f] * g; return R, P - np.einsum('fbij,bj->fbi', R, h)
    def springs(s, C, F, wind, loops=3, sub=4, gentle=True):
        """A spring on every chain of C: the tip lags, is pulled back to its shape, feels wind and weight, and goes round the rough shape of the
        limbs (capsules, s.R). That gives the movement. What still touches is the work of settle(). Returns the joints in every frame."""
        nc = len(C); N = len(F)
        M = max(len(c['P']) for c in C); P = np.zeros((nc, M, 3)); on = np.zeros((nc, M), bool)
        for i, c in enumerate(C): P[i, :len(c['P'])] = c['P']; on[i, :len(c['P'])] = True
        d = np.zeros_like(P); d[:, 1:] = P[:, 1:] - P[:, :-1]; l = np.linalg.norm(d, axis=2); l[~on] = 1; u = d / np.maximum(l, 1e-9)[..., None]; kk, dr, gr, wi = [np.array([c[q] for c in C])[:, None] for q in ('k', 'drag', 'grav', 'wind')]; dt = 1 / (FPS * sub); is_ = lambda *g: np.array([c['grp'] in g for c in C]); skirt, hair = is_('skirt'), is_('hair', 'front', 'fringe'); G = {}
        if not gentle: dr = np.where(skirt[:, None], dr * 1.9, np.where(is_('hair')[:, None], dr * 1.6, dr))      # a run throws cloth and hair about, so they feel more air
        for i, c in enumerate(C):
            if c['grp'] == 'skirt': G.setdefault(c['n'].rstrip('0123456789'), []).append(i)
        DD = [s.fk(Q, r) for Q, r, _ in F]; Rr = np.array([[D[c['par']][0] for c in C] for D in DD]); Tr = np.array([[D[c['par']][1] for c in C] for D in DD]); j, R = s.J, s.R; CAP = []; side = (('Left', np.array([1, 1, 1.])), ('Right', np.array([-1, 1, 1.])))
        for sd, m in side: CAP += [(sd + 'UpLeg', j['hip'] * m, j['knee'] * m, *R['thigh'], skirt, .42), (sd + 'Leg', j['knee'] * m, j['ankle'] * m, *R['shin'], skirt, .42), (sd + 'Arm', j['shoulder'] * m, j['elbow'] * m, *R['arm'], hair, 1.), (sd + 'ForeArm', j['elbow'] * m, j['wrist'] * m, *R['forearm'], np.array([c.get('ring') == sd for c in C]), 1.)]
        CAP += [('Spine1', j['chest'] - (0, 6, 17), j['upper'] - (0, 5, 5), R['belly'], R['belly'], hair, 1.), ('Spine2', j['upper'] + (-14, -7, 14), j['upper'] + (14, -7, 14), R['chest'], R['chest'], hair, 1.), ('Spine2', j['shoulder'] * [-.7, 1, 1] - (0, 0, 4), j['shoulder'] * [.7, 1, 1] - (0, 0, 4), R['collar'], R['collar'], hair, 1.)]
        def push(x, a, b, ra, rb, flat): e = b - a; t = np.clip((x - a) @ e / (e @ e), 0, 1); w = (x - (a + t[..., None] * e)) * [flat, 1, 1.]; return w * (1 if flat == 1 else np.array([0, 1, 1.])), np.linalg.norm(w, axis=-1), ra + (rb - ra) * t + 7      # flat < 1: cloth is wide, so it is pushed beside the leg too
        lim = [np.minimum(0, (lambda q: q[1] - q[2] - .3)(push(P, a, b, ra, rb, f))) for _, a, b, ra, rb, _, f in CAP]; cm = np.radians([c['cap'] if gentle else {'fringe': 14., 'front': 50.}.get(c['grp'], 180.) for c in C]); rings = [(sd, np.array([i for i, c in enumerate(C) if c.get('ring') == sd])) for sd, _ in side]; rings = [(sd, r, np.linalg.norm(P[r] - P[np.roll(r, -1)], axis=2) * 1.04, next(i for i, c in enumerate(CAP) if c[0] == sd + 'ForeArm')) for sd, r in rings if len(r)]
        X = np.einsum('cij,cmj->cmi', Rr[0], P) + Tr[0][:, None]; V = X.copy(); out = np.zeros((N, nc, M, 3)); dn = np.array([0, 0, -1.])
        for lp in range(loops):
            for f in range(N):
                for q0 in range(sub):
                    g = (q0 + 1) / sub; f0 = (f - 1) % N; U_, _, Vt = np.linalg.svd(Rr[f0] * (1 - g) + Rr[f] * g); R0 = U_ @ Vt; T = Tr[f0] * (1 - g) + Tr[f] * g; nX = X.copy(); nX[:, 0] = np.einsum('cij,cj->ci', R0, P[:, 0]) + T; cur = R0; B = [[DD[f0][c[0]][i] * (1 - g) + DD[f][c[0]][i] * g for i in (0, 1)] for c in CAP]; Wd = wind(P, ((f - 1) + g) / FPS, N / FPS); Gv = dn - np.einsum('cij,j->ci', R0, dn)
                    for m in range(1, M):
                        td = np.einsum('cij,cj->ci', cur, u[:, m]); L = l[:, m:m + 1]; x = X[:, m] + (X[:, m] - V[:, m]) * (1 - dr) + dt * L * (kk * td + gr * Gv + wi * Wd[:, m]); q = nX[:, m - 1] + L * unit(x - nX[:, m - 1])
                        for (n, a, b, ra, rb, mk, fl), lm, (Rb, Tb) in zip(CAP, lim, B):
                            if mk.any(): w, ds, r = push(q, Rb @ a + Tb, Rb @ b + Tb, ra, rb, fl); q = q + w / np.maximum(ds, 1e-6)[:, None] * np.where(mk & on[:, m], np.maximum(0, r + lm[:, m] - ds), 0)[:, None]
                        e = unit(q - nX[:, m - 1]); g0 = unit(np.einsum('cij,cj->ci', R0, u[:, m])); c0 = np.clip(np.sum(e * g0, 1), -1, 1); an = np.arccos(c0); far = (an > cm * .5) & (cm < 3); a2 = np.where(far, cm * .5 + cm * .5 * np.tanh((an - cm * .5) / (cm * .5)), an)[:, None]; e = np.where(far[:, None], np.cos(a2) * g0 + np.sin(a2) * unit(e - c0[:, None] * g0), e); q = nX[:, m - 1] + L * e; nX[:, m] = q; cur = arc(td, q - nX[:, m - 1]) @ cur
                    for r in G.values():            # neighbours of a skirt hold hands, then the legs push once more
                        r = np.array(r); goal = np.einsum('cij,cmj->cmi', R0[r], P[r]) + T[r][:, None]; ds = nX[r] - goal; nX[r] += .22 * ((np.roll(ds, 1, 0) + np.roll(ds, -1, 0)) / 2 - ds) * np.r_[0, .5, np.ones(M - 2)][None, :, None]
                        for (n, a, b, ra, rb, mk, fl), lm, (Rb, Tb) in zip(CAP, lim, B):
                            if mk is skirt: w, ds, rr = push(nX[r, 1:], Rb @ a + Tb, Rb @ b + Tb, ra, rb, fl); nX[r, 1:] += w / np.maximum(ds, 1e-6)[..., None] * np.maximum(0, rr + lm[r, 1:] - ds)[..., None]
                        for m in range(1, M): nX[r, m] = nX[r, m - 1] + l[r, m][:, None] * unit(nX[r, m] - nX[r, m - 1])
                    for sd, r, rl, ci in rings:     # a wide sleeve cannot stretch round the arm and cannot fall off it
                        n, a, b, ra, rb, mk, fl = CAP[ci]; Rb, Tb = B[ci]; n2 = np.roll(r, -1); ln = np.cross(Rb @ unit(b - a), [0, 0, 1.]); cr = np.linalg.norm(ln); ln = ln / max(cr, 1e-6); gl = np.einsum('ij,cmj->cmi', Rb, P[r]) + Tb; J_ = [m for m in range(1, M) if on[r[0], m]]
                        for _ in range(4):
                            dv = (nX[r] - gl) @ ln; nX[r] -= (dv - np.clip(dv, -5 / max(cr, .12), 5 / max(cr, .12)))[..., None] * ln
                            for o in (0, 1): ia, ib = r[o::2], n2[o::2]; e = nX[ib] - nX[ia]; ds = np.linalg.norm(e, axis=2); ov = np.maximum(0, ds - rl[o::2]) / np.maximum(ds, 1e-6) * .5; ov[:, 0] = 0; nX[ia] += e * ov[..., None]; nX[ib] -= e * ov[..., None]
                            for m in J_: w, ds, rr = push(nX[r, m], Rb @ a + Tb, Rb @ b + Tb, ra, rb, 1.); nX[r, m] += w / np.maximum(ds, 1e-6)[:, None] * np.maximum(0, rr + lim[ci][r, m] - ds)[:, None]
                        for m in J_: e = nX[r, m] - nX[r, m - 1]; le = l[r, m] * np.clip(np.linalg.norm(e, axis=1) / l[r, m], .8, 1); e = unit(e); g0 = unit(u[r, m] @ Rb.T); c = np.sum(e * g0, 1); am = np.radians(26 if m == 1 else 46); e = np.where((c < np.cos(am))[:, None], np.cos(am) * g0 + np.sin(am) * unit(e - c[:, None] * g0), e); nX[r, m] = nX[r, m - 1] + le[:, None] * e
                    V = X; X = nX
                if lp >= loops - 2: out[f] = X if lp < loops - 1 else X + (out[f] - X) * f / N        # the last loop fades into the one before it, so frame 0 always follows the last frame
        return out
    ROOT, SLACK = 1.2, .7                           # units that the inner side of a lock or a fold may sink in, and near its root this much more
    def settle(s, C, out, R_, T_, meet, gentle, rounds=None):
        """Takes hair and cloth out of what they touch and keeps the movement calm. In every round the points of the finished shape (not the
        bones) are measured against the solids in all frames, and the pushes that the joints need are spread before they are used: over the
        neighbours of a skirt, down the chain, and over the frames before and after, wide at first and narrow at the end. So a skirt opens
        before the knee arrives and closes after it, and nothing jumps. meet: [(Cloth, [(solid, limits)])]."""
        N, nc, M = out.shape[:3]; rounds = rounds or (24 if gentle else 60); P = np.zeros((nc, M, 3)); on = np.zeros((nc, M), bool); bone = {b[0]: i for i, b in enumerate(s.B)}; par = np.array([bone[c['par']] for c in C]); X = out.copy()
        for i, c in enumerate(C): n = len(c['P']); P[i, :n] = c['P']; P[i, n:] = c['P'][-1]; on[i, :n] = True; X[:, i, n:] = X[:, i, n - 1:n]
        d = np.diff(P, axis=1); l = np.linalg.norm(d, axis=2); u = d / np.maximum(l, 1e-9)[..., None]; u[l < 1e-6] = (0, 0, -1); dn = np.array([0, 0, -1.]); Rp, Tp = R_[:, par], T_[:, par][:, :, None]; rings = {}
        for i, c in enumerate(C):
            if c['grp'] in ('skirt', 'sleeve'): rings.setdefault(c['n'].rstrip('0123456789'), []).append(i)
        fr = np.flatnonzero([c['grp'] == 'fringe' for c in C]); hd = k.points('Head') if len(fr) and k.section('Head')[0] else np.zeros((2, 3)); mid = (hd[:, :2].min(0) + hd[:, :2].max(0)) / 2; r0 = np.linalg.norm(P[fr][..., :2] - mid, axis=-1)
        def turns(x, R0):                           # the turn of every bone of the chains, from where the joints are
            cur = R0; R = np.zeros((nc, M, 3, 3)); R[:, M - 1] = I3
            for m in range(1, M): td = np.einsum('cij,cj->ci', cur, u[:, m - 1]); cur = arc(td, np.where(on[:, m:m + 1], x[:, m] - x[:, m - 1], td)) @ cur; R[:, m - 1] = cur
            return R
        def one(f):                                 # what the joints of frame f need, in the frame of the bone they hang on
            R = turns(X[f], Rp[f]); t = X[f] - np.einsum('cmij,cmj->cmi', R, P); RR = np.concatenate([R.reshape(-1, 3, 3), R_[f]]); TT = np.concatenate([t.reshape(-1, 3), T_[f]]); mv = np.zeros((nc * M, 3)); worst = 0.
            for cl, solids in meet:
                y = cl.at(RR, TT); deep = np.zeros(len(y)); way = np.zeros_like(y)
                for so, lim in solids:
                    near, ds, n = so(y, R_[f, bone[so.bone]], T_[f, bone[so.bone]]) if isinstance(so, touch.Solid) else so.at(y, R_[f, 0], T_[f, 0], f)
                    if len(near): e = lim[near] - ds; q = e > deep[near]; deep[near[q]] = e[q]; way[near[q]] = n[q]
                if deep.any(): a = cl.pull(way * deep[:, None]); m = np.linalg.norm(a, axis=1) > np.linalg.norm(mv, axis=1); mv[m] = a[m]; worst = max(worst, deep.max())
            return np.einsum('cji,cmj->cmi', Rp[f], mv.reshape(nc, M, 3)), worst
        big = np.clip(N / 8, 1.2, 4.); far = np.arange(N); far = np.minimum(far, N - far); s.left = 0.
        for r in range(rounds):
            got = [one(f) for f in range(N)]; q = np.stack([a for a, _ in got]); q[:, :, 0] = 0; s.left = max(b for _, b in got)
            if s.left < .15: break
            for m in range(2, M): a = q[:, :, m - 1] * .8; w = np.linalg.norm(q[:, :, m], axis=2) < np.linalg.norm(a, axis=2); q[:, :, m][w] = a[w]        # what hangs below moves along
            t = min(1., r / (rounds * .7)); hit = (np.linalg.norm(q, axis=3) > .05) * 1.
            if t < 1:
                for I in rings.values(): g = .6 * (1 - t); w = hit[:, I] + g * (np.roll(hit[:, I], 1, 1) + np.roll(hit[:, I], -1, 1)); v = q[:, I] + g * (np.roll(q[:, I], 1, 1) + np.roll(q[:, I], -1, 1)); q[:, I] = v / np.maximum(w, 1.)[..., None]; hit[:, I] = np.minimum(w, 1.)
            K = np.exp(-.5 * (far / max(big * (1 - t), .55)) ** 2); K /= K.sum(); K = np.stack([np.roll(K, i) for i in range(N)]); a = np.tensordot(K, hit, 1); q = np.tensordot(K, q, 1) * np.minimum(1 / np.maximum(a, 1e-6), 2.)[..., None]
            X += np.einsum('fcij,fcmj->fcmi', Rp, q)
            for m in range(1, M): X[:, :, m] = X[:, :, m - 1] + l[:, m - 1:m] * unit(np.where(on[:, m:m + 1], X[:, :, m] - X[:, :, m - 1], dn))
            if len(fr): v = np.einsum('fcji,fcmj->fcmi', Rp[:, fr], X[:, fr] - Tp[:, fr]); e = v[..., :2] - mid; v[..., :2] = mid + e * np.maximum(r0 / np.maximum(np.linalg.norm(e, axis=-1), 1e-6), 1)[..., None]; X[:, fr] = np.einsum('fcij,fcmj->fcmi', Rp[:, fr], v) + Tp[:, fr]        # a fringe never goes nearer to the forehead than it was made
        Q = []
        for f in range(N): R = turns(X[f], Rp[f]); Q.append({f"{c['n']}_{m}": (Rp[f, i] if m == 0 else R[i, m - 1]).T @ R[i, m] for i, c in enumerate(C) for m in range(len(c['P']) - 1)})
        def skins(cl):                              # the points of a Cloth in every frame, in the frame of the hips
            for f in range(N): R = turns(X[f], Rp[f]); t = X[f] - np.einsum('cmij,cmj->cmi', R, P); yield (cl.at(np.concatenate([R.reshape(-1, 3, 3), R_[f]]), np.concatenate([t.reshape(-1, 3), T_[f]])) - T_[f, 0]) @ R_[f, 0]
        return X, Q, skins
    def clear(s, F, hull, maps, gap=5., most=26):
        """Lifts the arms aside where a hand or forearm would go through the skirt, or the top of a sleeve into the chest: the least turn of the
        shoulder that keeps them free, made even over the loop. hull: None without a skirt."""
        from scipy.ndimage import maximum_filter1d as mx, gaussian_filter1d as g1
        N = len(F); A = np.radians(np.arange(0, most + 1, 1.)); rad = max(2, N // 10); lift = {}
        for sd, q in (('Left', 1), ('Right', -1)):
            V, B = [], []
            for p in s.hard['body']:
                K, Q = s.flat[p]; own = np.array(K)[Q.argmax(1)]; v = verts(k.part(p)); m = np.flatnonzero([b.startswith((sd + 'ForeArm', sd + 'Hand')) for b in own]); m = m[::max(1, len(m) // 260)]; V.append(v[m]); B += list(own[m])
            V = np.concatenate(V); need = np.zeros(N); j = s.J['shoulder'] * [q, 1, 1]; U = []
            for p in s.hard['sleeve']:              # the part of a sleeve that goes with the upper arm
                K, Q = s.skins[p]
                if sd + 'Arm' in K: v = verts(k.part(p))[Q[:, K.index(sd + 'Arm')] > .6]; U.append(v[::max(1, len(v) // 300)])
            U = np.concatenate(U) if U else np.zeros((0, 3)); trunk = []
            for so in s.solid['body']:
                if so.bone.startswith(('Spine', 'Hips')) and len(U): near, d, _ = so(U, I3, np.zeros(3)); L = np.full(len(U), -1.); L[near] = np.minimum(-1., d - .9); trunk.append((so, L))      # a sleeve may press on the dress a little
            for f, (Q, r, _) in enumerate(F):
                D = s.fk(Q, r); x = np.stack([D[b][0] @ v + D[b][1] for b, v in zip(B, V)]); Rs, Ts = D[sd + 'Shoulder']; S = Rs @ j + Ts; Rh, Th = D['Hips']; u = U @ D[sd + 'Arm'][0].T + D[sd + 'Arm'][1]
                def turned(a, x): return (x - S) @ (Rs @ ry(-q * np.degrees(a)) @ Rs.T).T + S
                top = next((a for a in A if hull is None or hull((turned(a, x) - Th) @ Rh, maps[f])[0].min() >= gap), A[-1]); worst = []
                for a in A[:9] if trunk else ():    # the top of a sleeve is close to the joint, so more than 8 degrees do not help it
                    w = 0.
                    for so, L in trunk: near, d, _ = so(turned(a, u), *D[so.bone]); w = max(w, (L[near] - d).max(initial=0.))
                    worst.append(w)
                    if w == 0: break
                need[f] = np.degrees(max(top, A[int(np.argmin(worst))] if worst else 0))
            lift[sd] = g1(mx(need, 2 * rad + 1, mode='wrap'), rad / 2, mode='wrap', truncate=2.)
            for f in range(N): F[f][0][sd + 'Arm'] = ry(-q * lift[sd][f]) @ F[f][0].get(sd + 'Arm', I3)
        return lift
    def swing(s, F, wind, loops=3, sub=4, gentle=True):
        """The skirt first (the legs push it), then the arms (they make room for the skirt), the sleeves, and the hair last. Returns the frames
        with the arms moved, the turns of the chains, and how well the loop closes."""
        F = [(dict(Q), r, e) for Q, r, e in F]; N = len(F); Qs = [{} for _ in F]; seam = 0.; so = s.guard(); bones = [b[0] for b in s.B]; kinds = lambda *g: [c for c in s.C if c['grp'] in g]; of = lambda C: [p for p in s.skins if set(s.skins[p][0]) & {n for c in C for n in s.names(c)}]; hull = maps = None
        class At:                                   # a hull that changes from frame to frame
            def __init__(a, H, Ms): a.H, a.M = H, Ms
            def at(a, x, R, T, f): d, n = a.H((x - T) @ R, a.M[f]); near = np.flatnonzero(d < 30); return near, d[near], n[near] @ R.T
        def keep(cl, solid, gap): near, d, _ = solid(cl.v, I3, np.zeros(3)); L = np.full(len(cl.v), gap); L[near] = np.minimum(gap, d - .2); L = L - s.SLACK - s.ROOT * (1 - cl.free); return solid, np.where(cl.free > .7, np.maximum(L, .5), L)        # what lies closer in the rest pose may stay that close, and roots may sink
        def go(C, meet):
            nonlocal seam
            out = s.springs(C, F, wind, loops, sub, gentle); X, Q, skins = s.settle(C, out, R_, T_, meet, gentle); [a.update(b) for a, b in zip(Qs, Q)]; step = np.abs(np.diff(X, axis=0)).max() if N > 1 else 0; seam = max(seam, float(np.abs(X[0] - X[-1]).max() / max(step, 1e-6))); return skins
        R_, T_ = s.path([s.fk(Q, r) for Q, r, _ in F], 1); C = kinds('skirt'); s.lift = {}
        if C:
            M = max(len(c['P']) for c in C); cl = touch.Cloth(C, M, of(C), s.skins, bones, 800, joints=3); z0, z1 = cl.v[:, 2].min() - 25, max(c['P'][0][2] for c in C); cy = np.mean([c['P'][0][1] for c in C]); hull = touch.Hull((0, cy), z0, z1); V, W, meet = [], [], []
            for p in s.hard['legs']: K, Q = s.flat[p]; v = verts(k.part(p)); ar = Q[:, [i for i, b in enumerate(K) if 'Arm' in b or 'Hand' in b]].sum(1); m = np.flatnonzero((ar < .1) & (v[:, 2] < s.J['hip'][2] + 4) & (v[:, 2] > (s.J['knee'][2] + s.J['ankle'][2]) / 2)); m = m[::max(1, len(m) // 1500)]; V.append(v[m]); w = np.zeros((len(m), len(bones))); w[:, [bones.index(b) for b in K]] = Q[m]; W.append(w)
            if V:
                V, W = np.concatenate(V), np.concatenate(W); legs = [hull.read((np.einsum('nb,bij,nj->ni', W, R_[f], V) + W @ T_[f] - T_[f, 0]) @ R_[f, 0]) for f in range(N)]
                d0 = hull(cl.v, hull.read(V))[0]; meet = [(cl, [(At(hull, legs), np.minimum(2.5, d0 - .2) - s.SLACK - s.ROOT * (1 - cl.free))])]
            maps = [hull.read(x, fill=True, soft=.7) for x in go(C, meet)(cl)]; sk = At(hull, maps)
        if s.hard['body']: lift = s.clear(F, hull, maps, 5. if gentle else 8.); s.lift = {a: round(float(b.max()), 1) for a, b in lift.items()}; R_, T_ = s.path([s.fk(Q, r) for Q, r, _ in F], 1)
        C = kinds('sleeve')
        if C: M = max(len(c['P']) for c in C); cl = touch.Cloth(C, M, of(C), s.skins, bones, 2600); go(C, [(cl, [keep(cl, q, 1.6) for q in so['body']] + ([(sk, np.full(len(cl.v), 5. if gentle else 7.))] if maps else []))])
        C = kinds('hair', 'front', 'fringe', 'ribbon')
        if C:
            M = max(len(c['P']) for c in C); meet = []
            for p in of(C): cl = touch.Cloth(C, M, [p], s.skins, bones, 2400, grip=1.4); meet.append((cl, [keep(cl, q, 3.2) for g in ('head', 'body', 'sleeve') for q in so[g] if not (q.bone.endswith(('ForeArm', 'Hand')) and g == 'body')] + ([(sk, np.full(len(cl.v), 2.5))] if maps else [])))
            go(C, meet)
        return F, Qs, seam

    # ---------- keys ----------
    def acts(s, **all):
        """r.acts(Idle=r.idle(), Walk=r.walk(), ...): several actions, worked out side by side on all cores."""
        s.guard(); L = list(all.items()); got = k.share(lambda a: (os.environ.__setitem__('TOON_ONE', '1'), s.sway(*a), getattr(s, 'lift', None))[1:], sorted(L, key=lambda a: -len(a[1]))); got = {n: g for (n, _), g in zip(sorted(L, key=lambda a: -len(a[1])), got)}; os.environ.pop('TOON_ONE', None); out = []
        for n, F in L: s.lift = got[n][1] or {}; out.append(s.act(n, F, done=got[n][0]))
        return out
    def sway(s, name, F, wind=None, running=None, loops=None):
        run = name.lower().startswith(('run', 'walk')) if running is None else running; fast = name.lower().startswith('run'); return s.swing(F, s.air((.62 if fast else .30) if wind is None else wind, run), loops or (5 if run else 2), gentle=not fast)
    def act(s, name, F, wind=None, running=None, loops=None, done=None):
        """Works out the swing for the frames F and writes one looping action, '<character> <name>'."""
        run = name.lower().startswith(('run', 'walk')) if running is None else running; F, Qs, seam = done or s.sway(name, F, wind, running, loops); N = len(F); rig = s.rig; st = 1 if run else 3; full = f'{k.NAME} {name}'; old = bpy.data.actions.get(full)
        if old and old.get(k.TAG) == k.NAME: bpy.data.actions.remove(old)
        A = bpy.data.actions.new(full); A[k.TAG] = k.NAME; A.use_fake_user = True; rig.animation_data_create(); rig.animation_data.action = A; fr = np.unique(np.r_[np.arange(0, N, st), N])
        def curve(path, ix, t, v, how, grp): c = A.fcurve_ensure_for_datablock(rig, path, index=ix, group_name=grp); c.keyframe_points.add(len(t)); c.keyframe_points.foreach_set('co', np.c_[t, v].astype(float).ravel()); c.keyframe_points.foreach_set('interpolation', np.full(len(t), how, 'i4')); c.update()
        from mathutils import Matrix
        for b in rig.data.bones:
            m = np.array(b.matrix_local.to_3x3()); q = np.array([Matrix((m.T @ F[f % N][0].get(b.name, Qs[f % N].get(b.name, I3)) @ m).tolist()).to_quaternion() for f in fr])
            for i in range(1, len(q)): q[i] *= 1 if q[i] @ q[i - 1] >= 0 else -1
            if np.abs(q[:, 1:]).max() > 1e-4: [curve(f'pose.bones["{b.name}"].rotation_quaternion', i, fr, q[:, i], 1 if st == 1 else 2, b.name) for i in range(4)]
        m = np.array(rig.data.bones['Hips'].matrix_local.to_3x3()); r = np.array([m.T @ F[f % N][1] for f in fr]) * k.S; [curve('pose.bones["Hips"].location', i, fr, r[:, i], 1 if st == 1 else 2, 'Hips') for i in range(3)]
        for n in ('eye_L', 'eye_R', 'mouth', 'look_x', 'look_y'): v = np.array([F[f % N][2][n] for f in range(N + 1)], float); t = np.r_[0, 1 + np.flatnonzero(np.diff(v))]; curve(f'["{n}"]', 0, t, v[t], 0 if n[0] in 'em' else 1, 'Face')
        A.use_frame_range = True; A.frame_start = 0; A.frame_end = N; A.use_cyclic = True; print(full, N, f'frames, loop seam {seam:.2f} of the largest step (under 1.5 is smooth)' + (f', arms lifted aside by up to {s.lift} degrees' if hasattr(s, 'lift') else '')); return A
    def use(s, name): A = bpy.data.actions[f'{k.NAME} {name}']; s.rig.animation_data.action = A; k.SC.frame_start = 0; k.SC.frame_end = int(A.frame_end) - 1; k.SC.frame_set(0)
    def done(s, name='Idle'): k.SC.render.fps = FPS; k.SC.sync_mode = 'FRAME_DROP'; s.use(name); print(len(s.rig.data.bones), 'bones,', len(s.C), 'chains')
def clip(folder, action, az=(0,), frames=None, box=(-160, -8, 160, 612), px=(720, 1396)):
    """Pictures of an action, <folder>/<az>_<frame>.png. In an open Blender draw at most about 150 a call, or the call times out."""
    import os; os.makedirs(folder, exist_ok=True); A = bpy.data.actions[f'{k.NAME} {action}']; rig = next(o for o in k.SC.objects if o.type == 'ARMATURE'); keep = rig.animation_data.action, k.SC.frame_current; rig.animation_data.action = A
    try:
        for f in frames if frames is not None else range(int(A.frame_end)):
            k.SC.frame_set(int(f)); [k.shoot(f'{folder}/{a}_{int(f):04d}.png', a, box, px) for a in az]
    finally: rig.animation_data.action = keep[0]; k.SC.frame_set(keep[1])
