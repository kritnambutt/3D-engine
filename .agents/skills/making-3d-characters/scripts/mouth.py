"""The mouth: a real cut between two lips, with the teeth and the tongue on plates behind it, as the eyes have theirs.

  M = job['face']['mouth']             z: height of the lip line, w: its width, line, fill, tongue: colours
  mouth.build(H, M)                    the part 'Mouth': lip line, teeth, tongue and the dark inside, each a loose piece with its own points
H is the head (body.Body(T).head), which has the cut. Every expression is a shape key on the lips (head.py) and on these plates."""
import numpy as np
import toon_kit as k
from toon_kit import sm, mixc
CZ, CW = 512.5, 11.4                                # the drawing space: the lip line is CW wide and crosses the middle at CZ
SMILE = [(-5.7, 513.6), (-4.4, 512.85), (-2.6, 512.45), (0, 512.5), (2.6, 512.45), (4.4, 512.85), (5.7, 513.6)]
# upper edge, lower edge (None: the lips are closed), how thick the line is above and below, teeth, tongue (middle, half width, half height)
SHAPES = dict(
    smile=(SMILE, None, .46, 0, 0, None),
    laugh=([(-5.3, 513.9), (-2.8, 513.15), (0, 512.95), (2.8, 513.15), (5.3, 513.9)], [(-5.3, 513.9), (-4.3, 510.6), (-2.1, 508.3), (0, 507.8), (2.1, 508.3), (4.3, 510.6), (5.3, 513.9)], .47, .29, 1.05, (508.5, 2.9, 1.9)),
    a=([(-3.4, 513.2), (-1.7, 512.95), (0, 512.9), (1.7, 512.95), (3.4, 513.2)], [(-3.4, 513.2), (-2.7, 511), (-1.4, 509.5), (0, 509.2), (1.4, 509.5), (2.7, 511), (3.4, 513.2)], .47, .29, .6, (509.7, 1.9, 1.15)),
    o=([(-1.6, 511.8), (-1.05, 512.9), (0, 513.25), (1.05, 512.9), (1.6, 511.8)], [(-1.6, 511.8), (-1.15, 510.5), (0, 509.95), (1.15, 510.5), (1.6, 511.8)], .29, .18, 0, (510.4, 1., .6)),
    i=([(-4.8, 513.6), (-2.4, 512.95), (0, 512.8), (2.4, 512.95), (4.8, 513.6)], [(-4.8, 513.6), (-3.4, 511.5), (-1.6, 510.6), (0, 510.4), (1.6, 510.6), (3.4, 511.5), (4.8, 513.6)], .47, .29, 1.5, (510.4, 2.2, .6)),
    frown=([(-3.6, 511.5), (-2.2, 512.35), (0, 512.7), (2.2, 512.35), (3.6, 511.5)], None, .42, 0, 0, None),
    grin=([(-6.3, 514.3), (-4.9, 512.9), (-2.6, 511.95), (0, 511.7), (2.6, 511.95), (4.9, 512.9), (6.3, 514.3)], None, .5, 0, 0, None),
    gasp=([(-2.2, 511.6), (-1.5, 513.1), (0, 513.7), (1.5, 513.1), (2.2, 511.6)], [(-2.2, 511.6), (-1.7, 509.7), (0, 508.8), (1.7, 509.7), (2.2, 511.6)], .31, .19, .5, (509.5, 1.5, .9)))
KINDS = tuple(SHAPES); POUT = dict(o=.8, gasp=.8)        # round mouths: how far both lips come forward into one ring
class Mouth:
    """The edges of the lips in units. x runs from the character's right to the left."""
    def __init__(s, M): s.M = M; s.k = M['w'] / CW
    def unit(s, P): P = np.array(P, float); return np.c_[P[:, 0] * s.k, s.M['z'] + (P[:, 1] - CZ) * s.k]
    def edges(s, kind, n=120):
        from eyes import line
        up, lo, *_ = SHAPES[kind]; U = line(s.unit(up), n); return U, line(s.unit(lo), n) if lo else U.copy()
    def rim(s, kind, t, top): q = np.linspace(0, 1, 120); U, L = s.edges(kind); g = lambda P: np.stack([np.interp(t, q, P[:, i]) for i in (0, 1)], -1); return np.where(np.asarray(top)[..., None], g(U), g(L))
    def middle(s, x): U = s.edges('smile')[0]; return np.interp(np.abs(x), U[60:, 0], U[60:, 1])     # the lip line, for the lips that are sculpted along it
def build(H, M, group='Mouth', mat='Flat', move=lambda P: P):
    import eyes
    if mat not in k.MAT: eyes.flat(mat)
    m = Mouth(M); q = m.k; L = eyes.Layers(); ln, fill, tng = [np.array(M.get(a, b), float) for a, b in (('line', (150, 82, 80)), ('fill', (150, 48, 56)), ('tongue', (226, 112, 108)))]; C0 = np.array([0., M['z'] - .6 * q])
    def piece(f, F, col): V = f('smile'); L.add(V, F, col(V) if callable(col) else col, {'mouth ' + a: f(a) - V for a in KINDS[1:]})
    def sheet(a, b, d, kd, rows=5, wide=1.):       # a plate between two lines, d behind the lips
        t = np.linspace(0, 1, rows)[:, None, None]; P = a[None] * (1 - t) + b[None] * t; P = P.reshape(-1, 2); P = C0 + (P - C0) * (wide, 1.); return np.c_[P[:, 0], back(P[:, 0], P[:, 1], kd) + d, P[:, 1]]
    back = lambda x, z, kd=None: np.maximum(H.at(x * .8, np.full(len(x), M['z'])), H.lip(x * .8, z, kd) if kd else H.at(x * .8, z))          # never in front of the lips, also where the jaw runs back below them
    grid = lambda r, c: [[i * c + j, (i + 1) * c + j, (i + 1) * c + j + 1, i * c + j + 1] for i in range(r - 1) for j in range(c - 1)]; res = lambda P, n=25: P[np.linspace(0, len(P) - 1, n).round().astype(int)]
    def dark(kd): U, D = m.edges(kd); return sheet(res(U) + (0, .5 * q * (SHAPES[kd][1] is not None)), res(D) - (0, .5 * q * (SHAPES[kd][1] is not None)), 3.4, kd, wide=1.06)
    piece(dark, grid(5, 25), lambda V: mixc(fill * .72, fill, np.repeat(np.linspace(0, 1, 5), 25)))
    def tongue(kd): t = np.linspace(0, 2 * np.pi, 24, endpoint=False); z, a, b = SHAPES[kd][5] or (CZ - .3, .2, .02); c = m.unit([(0, z)])[0]; r = np.array([0, .5, 1.])[:, None]; X = (r * np.cos(t)).ravel() * a * q; Z = (r * np.sin(t)).ravel() * b * q; return np.c_[c[0] + X, back(X, c[1] + Z, kd) + 2.7 - .5 * (1 - np.hypot(X / (a * q), Z / (b * q))), c[1] + Z]
    piece(tongue, [[i * 24 + j, (i + 1) * 24 + j, (i + 1) * 24 + (j + 1) % 24, i * 24 + (j + 1) % 24] for i in range(2) for j in range(24)], tng)
    def teeth(kd): U, D = m.edges(kd); U, D = res(U), res(D); h = np.minimum(SHAPES[kd][4] * q, np.maximum(U[:, 1] - np.interp(U[:, 0], D[:, 0], D[:, 1]), 0) * .8); up = .3 * q * (SHAPES[kd][4] > 0); return sheet(U + (0, up), np.c_[U[:, 0], U[:, 1] - h], 2., kd, rows=3)
    piece(teeth, grid(3, 25), (255, 252, 248))
    def lips(kd, low):
        P = m.edges(kd)[low]; w = SHAPES[kd][3 if low else 2] * q * M.get('thick', 1.); t = np.linspace(0, 1, len(P)); W = w * np.interp(t, [0, .12, .3, .5, .7, .88, 1], [.05, .8, 1, .62, 1, .8, .05] if not low and SHAPES[kd][1] is None else [.1, 1, 1, .9, 1, 1, .1]); return eyes.strip(np.c_[P, W][::3], lambda x, z: H.lip(x, z, kd), .10 if SHAPES[kd][1] is None else .22, n=34, thick=.5, hump=.05)
    for low in (0, 1): piece(lambda kd: lips(kd, low)[0], lips('smile', low)[1], ln)
    o = k.Mesh('Mouth', mat, (0, 0, 0), outline=0, group=group, shadow=0.); V = np.concatenate(L.V); o.V, o.F, o.C, o.n, o.W = [move(V)], L.F, [np.concatenate(L.C)], L.n, [np.zeros((L.n, 3))]; o.K = {a: np.concatenate([d[a] for d in L.D]) for a in L.D[0]}; return o.make()
