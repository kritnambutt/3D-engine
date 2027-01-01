"""Eyes in flat layers inside a real hollow: the face has an opening with a socket behind it, and in the socket lie meshes, one behind the
other, as in a paper theatre:

  brow                 a solid strip on the ridge over the eye, a part of its own
  lash, crease         solid strips that lie on the lid. The lash goes back into the opening like a thick edge
  skin                 the opening, with a rim that goes back into the socket, so that no gap shows from the side
  Glint                the two lights                       (nearest)
  Pupil
  Iris                 a flat disc that looks straight ahead, larger than the opening, so the lids cover it when it moves
  Shade                the shadow of the upper lid on the white
  White                a bowl wider than the opening        (deepest)

The lids lie on an eyeball (`ball` in head.py): flat across the front, then back to the outer corner. The white follows it, the iris stays at the
front. So from the side the iris is a narrow sliver at the front edge and the rest of the eye is white.

  import eyes
  E = job['face']['eye']                       the same numbers as for the sheet
  B = wear.figure(T, SKIN, LINE)               T['head'] has the opening and the socket, see head.py
  eyes.build(B.head, E, move=B.move)           Eye_L, Eye_R, Brow_L, Brow_R: every layer is a loose piece with its own points
  ...  k.finish()                              turns the expressions into shape keys

Everything moves by shape keys on the skin, the lashes and the layers: half, closed, happy, angry, sad, surprised, look_x, look_y (-1 .. 1).
They mix, so a blink is a movement and not a change of picture. The drivers of swing.py set them from eye_L, eye_R, look_x and look_y.
look_out goes with look_x when an eye looks away from the nose."""
import numpy as np
import toon_kit as k
from toon_kit import sm, unit, mixc
KINDS = ('open', 'half', 'closed', 'happy', 'angry', 'sad', 'surprised')
CX, CZ, CW, CH = 16.25, 531.7, 15.5, 11.            # the drawing space of face_paint.py: the opening is CW x CH round (CX, CZ)
UP = [(8.5, 531.4), (9.5, 533.7), (11.6, 535.9), (15.2, 537.2), (19.2, 536.9), (22.2, 535.2), (24.0, 533.0)]; LO = [(8.5, 531.4), (9.0, 530.2), (10.2, 528.6), (12.3, 526.8), (15.6, 526.15), (18.9, 526.9), (21.3, 528.5), (22.9, 530.2), (24.0, 533.0)]
LASH = [(7.2, 531.7, .05), (8.4, 533.4, .75), (10.4, 535.4, 1.4), (13.2, 537.1, 2.05), (17.0, 538.0, 2.5), (20.8, 537.3, 2.8), (23.8, 535.5, 2.7), (26.2, 533.9, 1.7), (28.0, 533.1, .0)]; COR = [(26.7, 533.4, 1.5), (25.0, 531.9, 2.1), (23.5, 530.1, 1.1), (22.6, 528.7, .0)]
CRE = [(9.6, 537.8, 0), (12.4, 540.1, .22), (16.6, 541.2, .30), (21.0, 540.6, .28), (25.0, 538.2, 0)]; BROW = [(8.6, 542.7, .15), (11.6, 544.5, .66), (15.6, 545.6, .66), (19.8, 545.1, .48), (23.6, 543.2, .05)]
def line(P, n):
    """n points on a smooth line through P, evenly spaced. A third column (width) is carried along."""
    P = np.asarray(P, float); Q = k.spline(np.c_[P[:, 0], np.zeros(len(P)), P[:, 1:]], 200); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q[:, [0, 2]], axis=0), axis=1))]; return np.stack([np.interp(np.linspace(0, d[-1], n), d, Q[:, i]) for i in (0, *range(2, Q.shape[1]))], -1)
class Eye:
    """The drawn lines of the character's left eye, in units, for each expression. x is to her left."""
    def __init__(s, E): s.E = E; s.sx, s.sy = E['w'] / CW, E['h'] / CH; s.box = (E['x'] - E['w'] * .78, E['z'] - E['h'] * .82, E['x'] + E['w'] * .80, E['z'] + E['h'] * .84)
    def unit(s, P): P = np.array(P, float); P[:, 0] = s.E['x'] + (P[:, 0] - CX) * s.sx; P[:, 1] = s.E['z'] + (P[:, 1] - CZ) * s.sy + np.tan(np.radians(s.E.get('tilt', 0.))) * (P[:, 0] - s.E['x']); return P
    def lines(s, kind='open'):
        E = s.E; up, lo, lash, cor, cre, brow = [np.array(p, float) for p in (UP, LO, LASH, COR, CRE, BROW)]; U = lambda x: np.clip((x - 7.2) / 16.6, 0, 1); t = E.get('tail', 1.); lash[7:, 0] = 23.8 + (lash[7:, 0] - 23.8) * t; lash[7:, 1] += (t - 1) * .6; brow[:, 0] -= E.get('brow_in', 0.) / s.sx; brow[:, 1] += E.get('brow_up', 0.) / s.sy; q = np.clip((brow[:, 0] - 8.6) / 15, 0, 1); lids = (up, lash, cre)
        def shut(g, a): up[:, 1] = up[:, 1] * (1 - a) + (g(up[:, 0]) + .15) * a; lo[:, 1] = lo[:, 1] * (1 - a) + g(lo[:, 0]) * a
        if kind == 'happy':
            g = lambda x: np.interp(x, [8.6, 10.4, 13.2, 17.0, 20.8, 24.0, 26.6], [529.6, 531.6, 533.6, 534.6, 533.8, 531.4, 528.6]); shut(g, 1.); lash = np.array([(8.6, 529.6, .0), (9.4, 530.6, .6), (10.4, 531.6, 1.1), (13.2, 533.6, 1.75), (17.0, 534.6, 2.05), (20.8, 533.8, 2.0), (24.0, 531.4, 1.6), (25.4, 530, .9), (26.6, 528.6, .0)]); cre = np.array([(11.2, 537.0, 0), (14.6, 538.8, .24), (16.6, 539.1, .25), (18.6, 538.9, .24), (22.6, 537.0, 0)]); cor = np.array([(26.3, 529., .1), (25.8, 529.5, .1), (25.3, 530., .1), (24.9, 530.4, .0)]); brow[:, 1] += 1.
        if kind == 'angry': [p.__setitem__((slice(None), 1), p[:, 1] - 3. * (1 - U(p[:, 0])) ** 1.2 - .7) for p in lids]; brow[:, 1] -= 6. * (1 - q) - .6 * q + .6; brow[:, 2] *= 1.5
        if kind == 'sad': [p.__setitem__((slice(None), 1), p[:, 1] - .6 - 1.7 * U(p[:, 0]) ** 1.3) for p in lids]; cor[:, 1] -= 1.2; brow[:, 1] += 1.9 * (1 - q) - 2.6 * q
        if kind == 'surprised': [p.__setitem__((slice(None), 1), p[:, 1] + 1.25 * np.sin(np.pi * np.clip((p[:, 0] - 7) / 21, 0, 1)) ** .7) for p in lids]; lo[1:-1, 1] -= .45; brow[:, 1] += 2.3
        a = dict(half=.42, closed=1.).get(kind, 0)
        if a:
            g = lambda x: 530.4 - 3.1 * np.sin(np.pi * U(x)) ** .8 + U(x); lash[:7, 1] = lash[:7, 1] * (1 - a) + g(lash[:7, 0]) * a; lash[7:, 1] -= 3.1 * a; lash[:, 2] *= 1 - .25 * a; cre[:, 1] -= 2.6 * a; cor[:, 1] -= 1.6 * a; cor[:, 2] *= 1 - a
            up[:, 1] = np.minimum(up[:, 1], up[:, 1] * (1 - a) + g(up[:, 0]) * a)
            if a == 1: lo[:, 1] = g(lo[:, 0]) - .15
        lo[0], lo[-1] = up[0, :2], up[-1, :2]; b = E.get('thick', 1.) * s.sx
        for p in (lash, cor, cre, brow): p[:, 2] *= b * (E.get('brow_w', 1.) if p is brow else 1.)
        return dict(up=s.unit(up), lo=s.unit(lo), lash=s.unit(lash), cor=s.unit(cor), cre=s.unit(cre), brow=s.unit(brow))
    def rim(s, kind, t, top):
        """Points of the opening: t runs 0 .. 1 from the inner to the outer corner, top says which lid. Where a lid is drawn below the other one the eye is shut: the corner is where they part."""
        L = s.lines(kind); u, l = line(L['up'], 120), line(L['lo'], 120); x = np.linspace(max(u[0, 0], l[0, 0]), min(u[-1, 0], l[-1, 0]), 400); gap = np.interp(x, u[:, 0], u[:, 1]) - np.interp(x, l[:, 0], l[:, 1]); q = np.linspace(0, 1, 120)
        if gap.max() > .1 * s.E['h']:
            m = gap.argmax(); off = np.flatnonzero(gap <= 0); lo = off[off < m]; hi = off[off > m]; a, z = [x[i] for i in (lo[-1] if len(lo) else 0, hi[0] if len(hi) else -1)]
            def cut(P): i = P[(P[:, 0] > a) & (P[:, 0] < z)]; return line(np.r_[[[a, np.interp(a, P[:, 0], P[:, 1])]], i[::6], [[z, np.interp(z, P[:, 0], P[:, 1])]]], 120)
            if len(lo) > 2 or len(hi) > 2: u, l = cut(u), cut(l)
        g = lambda P: np.stack([np.interp(t, q, P[:, i]) for i in (0, 1)], -1); return np.where(np.asarray(top)[..., None], g(u), g(l))
class Layers:
    """Collects the pieces of one eye with their colours and the place of every point in every expression."""
    def __init__(s): s.V, s.F, s.C, s.D, s.n = [], [], [], [], 0
    def add(s, V, F, C, keys): s.V.append(V); s.F += [[a + s.n for a in f] for f in F]; s.C.append(np.broadcast_to(np.asarray(C, float), V.shape)); s.D.append(keys); s.n += len(V)
def strip(P, y, out, n=36, thick=.34, hump=.18, over=lambda x, z, d: d):
    """A solid flat strip along a line (x, z, width): pointed where the width is 0. y(x, z) is the skin, out how far in front of it."""
    Q = line(P, n); T = unit(np.gradient(Q[:, :2], axis=0)); N = np.c_[-T[:, 1], T[:, 0]]; w = np.maximum(Q[:, 2:3], .02) / 2; pt = lambda o, f: (lambda a, b: np.c_[a, y(a, b) - over(a, b, np.maximum(f, 0)) + np.maximum(-f, 0), b])(Q[:, 0] + N[:, 0] * w[:, 0] * o, Q[:, 1] + N[:, 1] * w[:, 0] * o); g = np.minimum(1, w[:, 0] / .3)
    R = np.stack([pt(-1, out), pt(0, out + hump * g), pt(1, out), pt(1, out - thick * g), pt(-1, out - thick * g)], 1); i = np.arange(n * 5).reshape(n, 5); F = [[i[a, b], i[a, (b + 1) % 5], i[a + 1, (b + 1) % 5], i[a + 1, b]] for a in range(n - 1) for b in range(5)] + [list(i[0][::-1]), list(i[-1])]; return R.reshape(-1, 3), F
def build(face, E, deep=1., group='Eyes', mat='Flat', move=lambda P: P):
    """Eye_L, Eye_R and the two brows. face: what has at(x, z), the front of the face. deep: how far the layers lie behind each other (1: the
    white is about 1 unit behind the skin at its edge and 2 in the middle). move: where the finished points go (the lean of the body, its sliders)."""
    if mat not in k.MAT: flat(mat)
    e = Eye(E); lk = np.array(E.get('lash', (32, 17, 23)), float); lo, mid, top = tones(E['iris']); S0 = lambda x, z: face.at(np.asarray(x, float), np.asarray(z, float)); iw = E.get('iris_w', .67 * E['w']); rx, rz = iw / 2, iw / 2 * E.get('iris_tall', 1.32); ix, iz = E['x'] - .85 * e.sx + E.get('iris_x', 0.), E['z'] - (CH / 2 + .55) * e.sy + rz + E.get('iris_z', 0.); L = Layers(); mx = lambda a, b, q: np.asarray(a) * (1 - q) + np.asarray(b) * q
    # The iris lies on one flat plate that looks straight ahead, just behind the front of the eyeball, so from the side it is a narrow sliver in front of the white. It never bends.
    # It stays behind the lids: `need` is how far back the plate has to be where they cover it, and if a glance or a blink needs more, everything in the socket goes back a little
    X, Z = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(-1, 1, 41)); i = np.hypot(X, Z) < 1.01; X, Z = ix + rx * X[i], iz + rz * Z[i]; gx, gz = E['w'] * .10, E['h'] * .09; bx = float(S0(ix + rx, E['z']) - S0(ix - rx, E['z'])) / (2 * rx); bz = float(S0(ix, E['z'] + .3 * E['h']) - S0(ix, E['z'] - .3 * E['h'])) / (.6 * E['h'])
    def need(kind, dx=0., dz=0.): u, l = (line(e.lines(kind)[q], 80) for q in ('up', 'lo')); x, z = X + dx, Z + dz; seen = (x > u[0, 0]) & (x < u[-1, 0]) & (z < np.interp(x, u[:, 0], u[:, 1]) - .1) & (z > np.interp(x, l[:, 0], l[:, 1]) + .1); return float(np.where(seen, -1e3, S0(x, z) - bx * (x - ix) - bz * (z - iz)).max())
    b0 = max(need('open'), need('open', -gx), need('open', 0, gz), need('open', 0, -gz)); out = max(0., need('open', gx) - b0); back = {q: max(0., need(q, gx) - b0 - out) for q in KINDS[1:]}; b0 += .2
    front = lambda x, z: b0 + bx * (x - ix) + bz * (z - iz); over = lambda x, z, d: d * np.minimum(np.sqrt(1 + ((S0(x + .2, z) - S0(x - .2, z)) / .4) ** 2), 3.5)           # over: how far to go back or forward in y to be d away from the skin, also where the eyeball turns to the side
    plate = lambda x, z, d: np.maximum(S0(np.clip(x, -99, E['x'] + E['w'] * .9), z) + over(x, z, .45), front(x, z)) + d * deep
    keep = {q: 0. for q in (*KINDS[1:], 'look_x', 'look_y', 'look_out')}; go = lambda V, y: np.broadcast_to((0., y, 0.), V.shape); push = lambda V: {**keep, **{q: go(V, y) for q, y in back.items()}, 'look_out': go(V, out)}
    def disc(cx, cz, a, b, d, color, rings=6, seg=40, rot=0., look=1., e_=2., puff=0.):
        t = np.linspace(0, 2 * np.pi, seg, endpoint=False); r = np.linspace(0, 1, rings + 1)[1:]; cs, sn = np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (2 / e_), np.sign(np.sin(t)) * np.abs(np.sin(t)) ** (2 / e_); U = np.r_[0., (r[:, None] * cs).ravel()], np.r_[0., (r[:, None] * sn).ravel()]; f = lambda dx, dz: (lambda x, z: np.c_[x, front(x, z) + d * deep - puff * (1 - U[0] ** 2 - U[1] ** 2).clip(0), z])(cx + dx + a * U[0] * np.cos(rot) - b * U[1] * np.sin(rot), cz + dz + a * U[0] * np.sin(rot) + b * U[1] * np.cos(rot)); V = f(0, 0); q = lambda j, i: 1 + j * seg + i % seg
        F = [[0, q(0, i), q(0, i + 1)] for i in range(seg)] + [[q(j, i), q(j + 1, i), q(j + 1, i + 1), q(j, i + 1)] for j in range(rings - 1) for i in range(seg)]; L.add(V, F, color(U[0], U[1], V) if callable(color) else color, {**push(V), 'look_x': f(gx * look, 0) - V, 'look_y': f(0, gz * look) - V})
    # the white, and the shadow of the lid on it: a strip that moves with the lid
    t = np.linspace(0, 1, 25); O = np.concatenate([e.rim('open', t, t < 2), e.rim('open', t, t > 2)[::-1][1:-1]]); m0 = np.array([E['x'], E['z']]); r = np.array([.25, .5, .75, 1., 1.2]); X = np.concatenate([m0[None], *(m0 + (O - m0) * q for q in r)]); n = len(O); bowl = .8 + 1.1 * (1 - np.r_[0., np.repeat(r, n)] ** 2 / 1.44); q = lambda j, i: 1 + j * n + i % n
    L.add(np.c_[X[:, 0], plate(X[:, 0], X[:, 1], bowl), X[:, 1]], [[0, q(0, i + 1), q(0, i)] for i in range(n)] + [[q(j, i + 1), q(j + 1, i + 1), q(j + 1, i), q(j, i)] for j in range(4) for i in range(n)], (252, 250, 249), push(X[:, [0, 0, 1]]))
    def shade(kind): u = line(e.lines(kind)['up'], 26); t = np.linspace(0, 1, 26); dn = E['h'] * .17 * np.sin(np.pi * t) ** .5; return np.concatenate([np.c_[u[:, 0], plate(u[:, 0], u[:, 1] + a, .5), u[:, 1] + a] for a in (1.4 + 0 * t, -dn * .55, -dn)])
    V = shade('open'); i = np.arange(78).reshape(3, 26); L.add(V, [[i[a + 1, b], i[a + 1, b + 1], i[a, b + 1], i[a, b]] for a in range(2) for b in range(25)], (222, 210, 220), {**push(V), **{q: shade(q) - V + (0, back[q], 0) for q in KINDS[1:]}})
    # the iris: bright at the bottom, dark under the lid, a darker rim, fine rays; the pupil melts into the dark top
    def tint(u, v, V):
        t = (v + 1) / 2; g = np.stack([np.interp(t, [0, .12, .26, .42, .58, .74, 1], q) for q in np.array([mx(lo, mid, .12), lo, mx(lo, mid, .45), mid, mx(mid, top, .42), mx(mid, top, .85), top * .8]).T], -1); r = np.hypot(u, v); a = np.arctan2(v, u); ray = .5 + .5 * np.sin(a * 13) * np.sin(a * 5 + 1); g = g * (1 + .10 * (ray - .5) * sm(.2, .6, r) * (1 - sm(.8, 1, r)))[:, None]; return mixc(g, mx(mid, top, .62), sm(.80, 1., r) * (.45 + .5 * t))
    disc(ix, iz, rx, rz, 0., tint, rings=11, seg=48, e_=2.15, puff=-.15); disc(ix, iz + .10 * rz, .30 * rx, .40 * rz, -.02, lambda u, v, V: mixc(mx(mid, top, .95), mx(mid, top, .72), sm(.7, 1, np.hypot(u, v)) * sm(.3, -.9, v)), rings=4, seg=28)
    disc(ix, iz - .66 * rz, .50 * rx, .17 * rz, -.08, mx(lo, (255, 255, 255), .28), rings=3, seg=28); disc(ix - .36 * rx, iz + .36 * rz, .23 * rx, .150 * rz, -.16, (255, 253, 248), rings=3, seg=24, rot=-.25, look=.8, puff=.08); disc(ix + .42 * rx, iz - .30 * rz, .10 * rx, .085 * rz, -.16, mx(lo, (255, 255, 255), .55), rings=2, seg=16, look=.8, puff=.05)
    # lashes, crease and brow
    LB = Layers()
    for nm, out, col, n, th, hu in (('lash', .30, lambda V: mixc(lk * 1.25 + 14, lk, sm(.05, .30, (V[:, 0] - V[:, 0].min()) / np.ptp(V[:, 0]))), 40, 1.7, .30), ('cor', .24, lk * 1.3 + 8, 14, 1.1, .2), ('cre', .26, np.array(E.get('crease', (206, 134, 122)), float), 24, .2, .05), ('brow', .34, np.array(E.get('brow', (150, 92, 90)), float), 30, .6, .30)):
        g = lambda kind: strip(e.lines(kind)[nm], S0, out, n, th, hu, over); V, F = g('open'); (LB if nm == 'brow' else L).add(V, F, col(V) if callable(col) else col, {**keep, **{q: g(q)[0] - V for q in KINDS[1:]}})
    for nm, sg, L_ in (('Eye_L', 1., L), ('Eye_R', -1., L), ('Brow_L', 1., LB), ('Brow_R', -1., LB)):
        m = k.Mesh(nm, mat, (0, 0, 0), outline=0, group=group, shadow=0.); V = np.concatenate(L_.V) * (sg, 1, 1); m.V = [move(V)]; m.F = [list(f) if sg > 0 else list(f)[::-1] for f in L_.F]; m.C = [np.concatenate(L_.C)]; m.n = L_.n; m.W = [np.zeros((L_.n, 3))]; m.K = {q: np.concatenate([np.broadcast_to(d[q], v.shape) if np.ndim(d[q]) else np.zeros(v.shape) for d, v in zip(L_.D, L_.V)]) * (sg, 1, 1) for q in keep}
        if sg < 0: m.K['look_x'] = _turn(L_, m, sg)
        m.make()['expr'] = 0
def _turn(L, m, sg):                                # both eyes look the same way: on the mirrored eye the shift in x is turned round again
    d = np.concatenate([np.broadcast_to(q['look_x'], v.shape) if np.ndim(q['look_x']) else np.zeros(v.shape) for q, v in zip(L.D, L.V)]); return d * (1, -1, 1)
def tones(c):                                       # bottom, middle and top of the iris from one colour, as in face_paint.py
    c = np.array(c, float)
    if c.ndim == 2: return c
    g = c.mean(); return np.array([c * .30 + np.array([255, 255, 246]) * .70 - (g - c) * .25, c, c * .30 + np.array([4, 4, 12])]).clip(0, 255)
def flat(name='Flat'):
    """The vertex colours as they are, without light: what lies in the eye is drawn, not lit."""
    m = k.MAT[name] = k.new_mat(name); g = k.G(m); g.out(g.attr('Col')['Color']); return m
