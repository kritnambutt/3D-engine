"""Parts that many anime characters need, made from tables read off `sheet.py grid`. Import next to toon_kit. Each one adds to a Mesh
that you made, so you choose the material and call .make(). Copy one into build.py and change it when the sheet has something else."""
import numpy as np
import toon_kit as k
from toon_kit import sm, unit, spline, ring, rings, table, mixc, lock
R = np.pi / 180
def curve(P, *corners):
    """A drawn edge from a few points (angle or x, height): smooth between them, sharp only at the corners you name by their first number.
    For the edge of a petal, a panel or a collar. Straight pieces between read-off points show as a polygon, most of all under a gold trim."""
    P = np.array(P, float); i = [0, *[int(np.argmin(np.abs(P[:, 0] - c))) for c in corners], len(P) - 1]; S = [spline(np.c_[P[a:b + 1] * (1.8, 1), np.zeros(b + 1 - a)], max(12, 7 * (b - a)))[:, :2] / (1.8, 1) for a, b in zip(i, i[1:])]; Q = np.vstack([S[0], *[q[1:] for q in S[1:]]]); return Q[np.r_[True, np.diff(np.maximum.accumulate(Q[:, 0])) > 1e-3]]
def panel(mesh, hull, way, cuts, lift=1.5, th=2.2, ridge=.3, cup=.3, rows=12, tips=10, cols=4, dark=.16):
    """Hair the way anime modellers lay it: first one wide curved sheet on the head, then cut from the hem up, and every cut end is its own pointed tip.
    hull: shell(SKULL). way: (angle, height, half width in radians) of the sheet from the crown to the hem. cuts: the tips from one side of the sheet to
    the other, each (share of the width, cut, end, turn, flick): cut = where along the sheet the cut begins (0 the root, 1 the hem), end = where the tip
    ends (a little under or over 1, no two neighbours alike), turn = how far the tip bends sideways (1 = half the sheet), flick = how far it stands off
    the head (below 0 rolls in). lift: one number, or one per row of way. th: thickness, ridge: how early the grooves between the tips show, 0 .. 1.
    One closed piece. Lay the long inner sheets first, then shorter ones over the joints, then single strands with scalp_clump(n=1)."""
    Q = spline(np.c_[np.array(way, float), np.broadcast_to(np.asarray(lift, float), (len(way),))], 120); mid = hull(Q[:, 0], Q[:, 1], Q[:, 3]); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))]; t /= t[-1]; slope = (Q[-1] - Q[-9]) / (t[-1] - t[-9]); base = mesh.color
    row = lambda s: Q[-1] + slope * (s - 1) if s > 1 else np.array([np.interp(max(s, 0), t, Q[:, i]) for i in range(4)])
    def at(c, s): a, z, h, l = row(s); return hull(a + c * h, z, l)
    def look(c, s):
        p = at(c, s); n = np.cross(at(c + .03, s) - at(c - .03, s), at(c, s + .012) - at(c, max(0, s - .012))); n = n / max(np.linalg.norm(n), 1e-9); return p, n * (1 if np.dot(n, p - (0, mid[:, 1].mean() * .1, min(p[2], hull.z1 - 45))) > 0 else -1)
    share = np.cumsum([0] + [c[0] for c in cuts]); edge = share / share[-1] * 2 - 1; c0 = min(c[1] for c in cuts); V, C, F, key, m = [], [], [], {}, cols
    def put(k, p, shade): key.setdefault(k, len(V)); V.append(p) if key[k] == len(V) else None; C.append(base * (1 - np.array([1, 1.25, .9]) * dark * shade)) if len(C) < len(V) else None; return key[k]
    def ring_(g, i, s, across, q, size, off):
        """One row of one tip: the front points, then the back points. In the whole sheet the neighbours share the points between them."""
        top, low = [], []
        for j in range(m + 1):
            x = np.sin((j / m - .5) * np.pi); c = across(x); p, n = look(c, s); H = th * size * min(1, .3 + s * 3); e = 1 - min(1, abs(c)); own = max(0, 1 - abs(x) ** 2.3) ** .6; up = H * ((1 - q) * (1 - min(1, abs(c)) ** 2.6) ** .55 + q * own); down = -cup * H * ((1 - q) * max(0, 1 - c * c) + q * (1 - x * x)); K = ('s', (g * m + j), i) if i <= rows else (g, j, i); thin = j in (0, m) and (i > rows or (g + j // m) in (0, len(cuts))); shade = .25 * max(0, 1 - s / .2) + .65 * ((1 - q) * abs(c) + q * abs(x)) ** 4
            top.append(put(K + ('f',), p + n * (up + off), shade)); low.append(top[-1] if thin else put(K + ('k',), p + n * (min(down, up - .12 * th) + off), 1.))
        return top, low
    for g, (w, cut, end, turn, flick) in enumerate(cuts):
        a, b = edge[g], edge[g + 1]; mc, hc = (a + b) / 2, (b - a) / 2; A = []
        for i in range(rows + 1): s = c0 * i / rows; A.append(ring_(g, i, s, lambda x: mc + hc * x, max(ridge * min(1, s * 3), np.clip((s - c0 + .34) / .34, 0, 1) ** 2), 1, 0))
        for i in range(1, tips):
            s = c0 + (end - c0) * i / tips; u = max(0, (s - cut) / (end - cut)); z = (1 - u ** 1.9) ** .9; A.append(ring_(g, rows + i, s, lambda x: mc + hc * x * z * (1 - .04 * min(1, i / 2)) + turn * u ** 1.9, 1, z ** .6, flick * u ** 2.1))
        p, n = look(mc + turn, end); e = put((g, 'tip'), p + n * flick, .3)
        for i in range(len(A) - 1):
            (f0, k0), (f1, k1) = A[i], A[i + 1]; F += [[f0[j], f0[j + 1], f1[j + 1], f1[j]] for j in range(m)] + [[k0[j + 1], k0[j], k1[j], k1[j + 1]] for j in range(m)]
            if i == rows: F += [[k0[0], f0[0], f1[0]]] * (k0[0] != f0[0]) + [[f0[m], k0[m], f1[m]]] * (k0[m] != f0[m])
        F += [[A[-1][0][j], A[-1][0][j + 1], e] for j in range(m)] + [[A[-1][1][j + 1], A[-1][1][j], e] for j in range(m)] + [A[0][0][::-1] + [q for q in A[0][1] if q not in A[0][0]]]
    return mesh.add(V, [f for f in (list(dict.fromkeys(f)) for f in F) if len(f) > 2], C, c=mid)
def hair_sheet(mesh, hull, edge, top=None, cap=False, groove=13., deep=.22, lift=1.1, n=60):
    """All the hair on the skull as one sheet with a drawn lower edge: a fringe with clean corners, a bob, hair combed to tails.
    hull: shell(SKULL). edge: (degrees from the front, height of the edge) for one side, 0 .. 180, or -180 .. 180 when the sides differ.
    Two rows with nearly the same angle make a sharp corner. groove: degrees between the combed lines."""
    e = np.array(sorted(edge), float); two = e[0, 0] < 0; d = np.unique(np.r_[np.arange(0, 181, 2.5), np.abs(e[:, 0])]); a = np.r_[-d[::-1], d[1:-1]]; low = np.interp(a if two else np.abs(a), e[:, 0], e[:, 1]); top = hull.z1 if top is None else top; u = np.linspace(0, 1, n); q = np.abs(a) % groove; g = np.interp(q, [0, .9, groove - .9, groove], [1, 0, 0, 1]) * (np.abs(a) > 16)
    P = np.stack([hull(a * R, low + (top - low) * (1 - (1 - v) ** 1.35), (lift - .8 * g) * np.clip((1 - v) * 3, 0, 1)) for v in u]); C = np.broadcast_to(mesh.color, P.shape) * (1 - deep * (g[None] * np.sin(np.pi * u[:, None]) ** .8)[..., None]); return mesh.grid(P, C, close=True, cap=cap)
def hair_inside(mesh, sheet, head, rise=2.5, n=7, gap=.5, dark=.6):
    """The inside of the hair: from the lower edge of the finished part `sheet` (made with hair_sheet) back to the skin. The hair stands well off the skull, and this closes
    the gap, so that from below and from the side its thickness shows and never a hole. Call it after refit(). head: body.Body(T).head. rise: how much higher it meets the skin."""
    o = k.part(sheet); v = k.verts(o); q = list(o.data.polygons[0].vertices); b = max(abs(q[i] - q[j]) for i in range(4) for j in range(i)) ; b = b if b > 2 else len(v) // 60; b -= (b * (len(v) // b) != len(v)); P = v[:b]
    S = head.on(P + (0, 0, rise), gap); far = lambda X: np.hypot(X[:, 0], X[:, 1] + 5); S = np.where((far(P) < far(S) + .6)[:, None], P + (0, 0, .6), S); t = np.linspace(0, 1, n)[:, None, None]; G = P[None] * (1 - t) + S[None] * t; G[..., 2] = P[None, :, 2] + (S[None, :, 2] - P[None, :, 2]) * np.sin(t[..., 0] * np.pi / 2)
    return mesh.grid(G, np.broadcast_to(mesh.color * dark, G.shape) * (1 - .25 * t), close=True, flip=True)
def tail(mesh, T, depth=1.1, ridges=7, ends=((-.25, 7, -45), (-.2, -3, -36), (-.12, 5, -28), (-.16, -4, -20), (-.22, 1, -52)), seed=0):
    """A pony or twin tail. T: (x, y, z, half width) from the tie to the tip, 6 to 12 rows. ends: loose points near the tip, each
    (where, back from the tip as a share of the length, x shift outwards, z shift)."""
    Q = spline(np.array(T, float), 90); c = Q[:, :3]; r = np.maximum(Q[:, 3], .05); t = unit(np.gradient(c, axis=0)); A = unit(np.cross(t, np.broadcast_to([0., -1, 0], t.shape))); B = np.cross(A, t); w = np.linspace(0, 2 * np.pi, 108, endpoint=False); e = np.abs(np.sin(w * ridges / 2 + .4)); v = np.linspace(0, 1, 90)[:, None]
    q = r[:, None] * (1 - .15 * (1 - e[None]) ** 3 * sm(0, .12, v)); mesh.grid(c[:, None] + (q * np.cos(w))[..., None] * A[:, None] + (q * depth * np.sin(w))[..., None] * B[:, None], mesh.color * (1 - .27 * ((1 - e[None]) ** 6 * sm(.03, .15, v))[..., None]), close=True, cap=True); s = np.sign(np.mean(np.array(T)[:, 0])) or 1.; g = np.random.default_rng(seed); m = r.max()
    for f, dx, dz in ends:
        i = int(np.clip(90 * (1 + f), 5, 88)); y = g.uniform(-.25, .25) * m; p = c[i] + (s * np.sign(dx) * .2 * r[i], y, 0); lock(mesh, [p + (0, 0, .9 * m), p, p + (s * (dx * .2 - 3), y * .3, dz * .45), p + (s * dx * .55, y * .2, dz * .8), p + (s * dx, 0, dz)], np.array([.1, .33, .23, .14, .005]) * m, [(0, np.sign(y) or 1, 0)] * 5, n=34)
    return mesh
def tie(mesh, T, r=2.9, size=1.15):
    """A band round the root of a tail."""
    p = np.array(T, float); a, d = p[0, :3] * .9 + p[1, :3] * .1, unit(p[1, :3] - p[0, :3]); s = unit(np.cross(d, (0, 1., 0))); o = np.cross(s, d); w = np.linspace(0, 2 * np.pi, 25); q = p[:2, 3].mean() * size; return mesh.tube([a + q * np.cos(x) * s + q * np.sin(x) * o for x in w], r, k=12, n=60, cap=False)
def puff(mesh, rows, folds=11, tilt=.27, cuff=None):
    """A puffed sleeve from rows (z, left x, right x, front y, back y). It gathers into `folds` creases at the lower end, which leans up to
    the outside by tilt. cuff: another Mesh for the band."""
    P = rings(rows, 40, 72); u = np.linspace(0, 1, 40); w = np.linspace(0, 2 * np.pi, 72, endpoint=False); mid = P.mean(1, keepdims=True); q = np.sign(mid[..., 0].mean()); low = np.exp(-u / .22); P = mid + (P - mid) * (1 + .035 * (np.cos(w * folds)[None] * low[:, None])[..., None] * [1, 1, 0]); P[..., 2] += (P[..., 0] - mid[..., 0]) * q * tilt * low[:, None]; mesh.grid(P, close=True, cap=True)
    if cuff is not None: e = P[0]; o = e + unit(e - e.mean(0)) * 1.2; cuff.tube(np.vstack([o, o[:1]]), 2.1, k=10, n=110, cap=False)
    return mesh
def pleats(mesh, hull, z0, z1, n=24, depth=2.7, dark=.38, wave=None, width=.13):
    """A pleated skirt on shell(SKIRT). dark, width: how dark and how wide the folds are drawn (.07 is a thin pen line). wave(angle) raises the hem."""
    a = np.linspace(0, 2 * np.pi, n * 14, endpoint=False); f = np.exp(-(((a / (2 * np.pi) * n) % 1 - .5) / width) ** 2); u = np.linspace(0, 1, 70); P = []
    for v in u: p = hull(a, np.full(len(a), z0 + (z1 - z0) * v), 1. * sm(.8, 1., v) - depth * f * sm(1., .6, v) * (1 - .35 * v)); p[:, 2] += (wave(a) if wave else 0.) * (1 - v) ** 2.2; P.append(p)
    d = f[None] * (.25 + .75 * np.sin(np.pi * np.clip(1.08 - u, 0, 1)) ** .5 * sm(.97, .78, u))[:, None]; return mesh.grid(np.stack(P), mesh.color * (1 - dark * np.array([1.15, 1., .7]) * d[..., None]).clip(0, 1), close=True)
def frill(mesh, hull, z, drop=11, out=8, waves=13, shade=.06, wave=None):
    """A gathered edge below height z of a shell: hem, collar, cuff."""
    a = np.linspace(0, 2 * np.pi, 320, endpoint=False); w = .8 * np.cos(a * waves) + .8 * np.sin(a * int(waves * 1.6)); P = []
    for v in np.linspace(1, 0, 8): p = hull(a, np.full(len(a), float(z)), -.5 + out * v + w * v); p[:, 2] += (wave(a) if wave else 0.) - drop * v + w * v * .5; P.append(p)
    return mesh.grid(np.stack(P), np.broadcast_to(mesh.color * (1 - shade * sm(.1, .9, .5 + .5 * np.sin(a * waves + .8)))[:, None], (8, 320, 3)), close=True)
def bow(mesh, at, w=19, h=9, tails=26, dark=.76):
    """A ribbon bow whose knot is at (x, y, z), w wide on each side, h half high. tails: length of the hanging ends, 0 for none."""
    x0, y0, z0 = at; v = np.linspace(0, 1, 16); t = np.linspace(0, 2 * np.pi, 28, endpoint=False); H = np.interp(v, [0, .15, .6, .85, 1], np.array([.24, .37, .87, 1., .78]) * h); D = np.interp(v, [0, .3, .8, 1], np.array([.2, .4, .42, .16]) * h)
    for q in (-1, 1):
        mesh.grid(np.stack([np.stack([x0 + q * (1 + (w - 1) * s) + q * .13 * h * np.cos(2 * t) * s, y0 + .5 * h * s ** 1.5 - D[i] * np.cos(t), z0 + H[i] * np.sin(t) * (1 - .12 * np.cos(t) ** 2)], -1) for i, s in enumerate(v)]), close=True, cap=True)
        for dz, l in ((.24, .55), (-.22, .45)): mesh.tube([(x0 + q * w * .16, y0 - .44 * h, z0 + dz * h * .5), (x0 + q * w * (.16 + l * .5), y0 - .40 * h, z0 + dz * h * .9), (x0 + q * w * (.16 + l), y0 - .18 * h, z0 + dz * h * 1.4)], np.array([.055, .05, .006]) * h, C=mesh.color * dark, k=6, n=14)
        if tails: a = np.linspace(-1, 1, 7)[None]; s = np.linspace(0, 1, 16)[:, None]; hw = h * (.16 + .34 * s); mesh.grid(np.stack([x0 + q * h * (.15 + .75 * s ** 1.2) + a * hw, y0 + .12 * h + .1 * h * np.sin(3 * s) + 0 * a, z0 - h * .3 - tails * s + 0 * a - (s > .95) * h * .3 * np.abs(a)], -1))
    mesh.tube([(x0, y0 - .3 * h, z0 + .5 * h), (x0, y0 - .42 * h, z0), (x0, y0 - .3 * h, z0 - .5 * h)], np.array([.31, .37, .31]) * h, k=16, n=14); return mesh
def shoe(mesh, sole, at, half=16, toe=-43, heel=18, turn=0., sole_h=16, height=11, straps=((-15, 20),)):
    """A low shoe on a platform sole, turned by `turn` degrees. at: (x, y) of the ankle. straps: (y, height above the shoe)."""
    c, d = np.cos(turn * R), np.sin(turn * R); X = lambda P: np.stack([at[0] + P[..., 0] * c - P[..., 1] * d, at[1] + P[..., 0] * d + P[..., 1] * c, P[..., 2]], -1); z = sole_h; h = height / 11
    sole.grid(X(np.stack([ring(half + g, toe - g, heel + g, q * z / 16, 48, 2.5) for q, g in ((0, -.6), (1, 0), (13, 0), (13.8, .8), (16, .8), (16.6, 0))])), close=True, cap=True); mesh.grid(X(np.stack([ring(half - w, toe + f, heel - b, z + q * h, 48, 2.4) for q, w, f, b in ((0, .8, .8, .8), (4, .8, 1.2, 1), (7, 2, 4.5, 1.6), (9.5, 3.6, 11, 2), (10.6, 5, 18, 3))])), close=True, cap=True)
    w = np.linspace(np.pi * .62, np.pi * 1.38, 26); H = lambda q, g: np.stack([(half - 2.2 + g) * np.sin(w), -2 - (heel + .5 + g) * np.cos(w), q + 0 * w], -1); top = z + 10 * h + 14 * h * np.clip(-np.cos(w), 0, 1) ** 1.5; mesh.grid(X(np.concatenate([np.stack([H(z + 4 + (top - z - 4) * v, .6) for v in np.linspace(0, 1, 10)]), np.stack([H(top - 1, -1.4), H(top * 0 + z + 4, -1.6)])])))
    for y, up in straps:
        for q in (-1, 1): mesh.tube([X(np.array(p, float)) for p in ((q * (half - .6), y + 2, z + 3), (q * (half - 1.8), y + 1, z + .6 * up), (q * half * .5, y - .5, z + .92 * up), (0, y - 1.5, z + up))], 2.1, k=10, n=24)
    return mesh
