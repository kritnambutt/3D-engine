"""The skin: a picture that is painted on the grey sculpt afterwards. The sculpt has no colour of its own, so one sculpt can wear many skins.

  k.paint('Skin', ..., picture=True)           a material that takes its colour from the picture (Skin, Leg and Face all do)
  B = wear.figure(T, SKIN, LINE, look=dict(blush=(238, 196, 186)))      sculpts, lays the picture out and paints it
  skin.put(B, dict(base=(150, 104, 84)))       another skin on the same sculpt
  skin.save('skin.png')                        the picture, to paint on by hand in any program
  skin.load('skin.png')                        and back again
  skin.guide(B, 'guide.png')                   the same picture with the triangles drawn in, to see what is where

LOOK lists what a recipe can say. Everything in it is found by the sculpt itself (the rims of the eyes, the lips, the knuckles), so a
recipe fits every body and every head. Light and shade are not in the picture: they stay in the material."""
import numpy as np, json
import toon_kit as k
from toon_kit import sm, unit, mixc
SIZE = 2048
LOOK = dict(
    base=(241, 212, 200), lips=.55, lip=None,                 # lips: how strong, 0 to 1. lip: their colour
    blush=None, blush_at=None, blush_k=1.,                    # a colour, (x, z, radius), strength
    lids=.35, lid=None,                                       # eye shadow round the opening, its colour
    nose=.5, joints=.5, ears=.6,                              # warmer tips: the nose, elbows, knees, knuckles, heels, the shell of the ear
    nails=0, nail=None,                                       # painted nails and their colour, for a body without real ones (nails=False)
    dots=(),                                                  # moles: (x, z, radius, colour) on the face, or (x, y, z, radius, colour) anywhere
    freckles=0, freckle=None,                                 # how many
    marks=())                                                 # pictures on the skin: dict(file, at=(x, z), w=width, back=False), with a see-through background
def bell(v): return np.exp(-np.asarray(v, float) ** 2)

# ---------- the recipe: a colour for every place on the sculpt ----------
def tone(B, look, P, N, sec, what, f):
    """Colours 0-255. P, N: points and normals of the sculpt as it was built (B.P). sec, what, f: section, opening and ring of every point."""
    L = {**LOOK, **(look or {})}; C = np.tile(np.array(L['base'], float), (len(P), 1)); base = C[0].copy(); x, y, z = P.T; ax = np.abs(x); warm = base * (.985, .90, .875)
    def on(c, a): C[:] = mixc(C, np.asarray(c, float), np.clip(a, 0, 1))
    J = B.J; T = B.T; q = np.array([1, 1, 1.]); at = lambda p, r, yk=1.: bell(np.linalg.norm((np.c_[ax, y, z] - p) * (1, yk, 1), axis=1) / r); body = sec < 6; arm = [np.array(r[0], float) for r in T['arm']]; leg = T['leg']; kn = np.array(min(leg, key=lambda r: abs(r[0][2] - .58 * leg[0][0][2] + .0))[0], float)
    a = at(arm[len(arm) // 2 + 1] + (2, 6, 0), 7.) * (N[:, 1] > -.2) + at(kn + (0, -14, 0), 11.) + sum(at(np.array(J[n][0]), 4.) + .8 * at(np.array(J[n][1]), 2.6) + .7 * at(np.array(J[n][3]), 3.) for n in J) + at(B.foot.rear(-.14, 0, .12), .11 * B.foot.L) + sum(.8 * at(np.array(t[-1][:3]), .05 * B.foot.L) for t in B.foot.toes)
    on(warm, L['joints'] * .8 * a * body)
    if L['nails']:                                            # on the back of each finger tip
        back = B.pfn[2] * -1; nc = L['nail'] or base * (1.0, .93, .92) + (4, 2, 2)
        for n, p in J.items():
            p = np.array(p, float); d = unit(p[3] - p[2]); up = back - d * (back @ d); up = unit(up if n != 'Thumb' else up + B.pfn[1] * .9); s_ = np.cross(d, up); r = .85 * B.hl * (1.25 if n == 'Thumb' else 1.15 if n != 'Pinky' else .95); v = np.c_[ax, y, z] - (p[3] - d * r * .55); u = np.hypot((v @ d) / (1.75 * r), (v @ s_) / (1.15 * r)); on(nc, L['nails'] * sm(1.06, .92, u) * ((v @ up) > .2 * r) * (np.stack([N[:, 0] * np.sign(x), N[:, 1], N[:, 2]], 1) @ up > .35) * (sec > 2))
    H = B.head
    if H:
        E, M, h = H.E, H.Mo, H.k; w, fr, b, c = H.t(z).T; head = sec >= 6; front = head * sm(c, c - 9 * h, y) * (sec == 6); zn = M.get('nose', M['z'] + 7); m = M['w'] / 14.4; side = lambda X, a, c: np.hypot(X - a, y - float(np.ravel(H.at(np.array([a]), np.array([c])))[0]))      # how far to the side of a place on the face, along the skin and not as seen from the front
        bx, bz, br = L['blush_at'] or (E['x'] + .215 * E['w'], E['z'] - 13 * h, 6.5 * h); on(L['blush'] or base * (.985, .93, .925), L['blush_k'] * bell(np.hypot(side(ax, bx, bz) / br, (z - bz) / br / .5)) * front)
        on(warm, L['nose'] * .75 * bell(np.hypot(x / (2.3 * h), (z - zn - 1.6 * h) / (1.7 * h))) * front + L['nose'] * .9 * bell(np.hypot(x / (1.7 * h), (z - zn + .9 * h) / (.8 * h))) * front)
        v = z - H.mouth.middle(x); lip = np.array(L['lip'] or base * (.94, .76, .74), float); half = 7.2 * m; t = np.clip(1 - (ax / half) ** 2, 0, 1) ** .6; upper = sm(3.0 * m * t + .25, 2.2 * m * t, v) * (v >= 0); lower = sm(-3.5 * m * t - .25, -2.5 * m * t, v) * (v < 0); on(lip, L['lips'] * (upper + lower) * (ax < half) * front * ((what == 0) | (what == 3)))
        eye = (what == 1) | (what == 2); lc = L['lid'] or base * (.95, .80, .79); on(lc, L['lids'] * eye * sm(1., .1, f) * (f > 0) * np.where(z > E['z'], 1., .55)); top = z > E['z'] - .1 * E['h']
        for d, hi, lo in ((-.02, (.80, .62, .60), (.97, .86, .84)), (-.3, (.60, .44, .45), (.86, .70, .70)), (-.55, (.46, .33, .36), (.70, .54, .56)), (-.8, (.40, .28, .32), (.56, .42, .45))): on(base * np.array(hi), eye * top * sm(d + .05, d - .02, f)); on(base * np.array(lo), eye * ~top * sm(d + .05, d - .02, f))
        ins = np.array(M.get('fill', (150, 48, 56)), float); on(lip * (.93, .80, .80), (what == 3) * sm(.0, -.08, f)); on(ins, (what == 3) * sm(-.12, -.3, f)); on(ins * .62, (what == 3) * sm(-.45, -.8, f))
        on(base * (.96, .82, .79), L['ears'] * (what > 3) * sm(.50, .72, f)); on(warm, L['ears'] * .6 * (what > 3) * sm(.2, .46, f) * sm(.72, .5, f))
        if L['freckles']: r = np.random.default_rng(4); n = int(L['freckles']); X = np.c_[r.normal(0, E['x'] * .95, n), E['z'] - 10 * h + r.normal(0, 3.6 * h, n), r.uniform(.28, .62, n) * h]; [on(L['freckle'] or base * (.90, .76, .68), .75 * sm(r_ * 1.25, r_ * .7, np.hypot(side(x, a_, b_), z - b_)) * front * (what == 0)) for a_, b_, r_ in X]
    for d in L['dots']:
        if len(d) == 4: on(d[3], sm(d[2] * 1.15, d[2] * .8, np.hypot(side(x, d[0], d[1]) if H else x - d[0], z - d[1])) * (front if H else 0))
        else: on(d[4], sm(d[3] * 1.15, d[3] * .8, np.linalg.norm(P - np.array(d[:3]), axis=1)))
    for d in L['marks']: im = pixels(k.bpy.data.images.load(d['file'], check_existing=True)); hh, ww = im.shape[:2]; u = (x - d['at'][0]) * (-1 if d.get('back') else 1) / d['w'] + .5; t = (z - d['at'][1]) / (d['w'] * hh / ww) + .5; ok = (u > 0) & (u < 1) & (t > 0) & (t < 1) & ((N[:, 1] > .1) if d.get('back') else (N[:, 1] < -.1)); g = im[(t.clip(0, .999) * hh).astype(int), (u.clip(0, .999) * ww).astype(int)]; C[:] = C + (g[:, :3] * 255 - C) * (g[:, 3] * ok)[:, None]
    return C.clip(0, 255)
def normals(P, F): a = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]); n = np.zeros_like(P); [np.add.at(n, F[:, i], a) for i in range(4)]; return unit(n)
def points(B, look=None):
    """The colour of every point of the net: for a model without a picture, and for the pen lines."""
    return tone(B, look, B.P, normals(B.P, B.F), B.places(), B.mark[:, 0], B.mark[:, 1])

# ---------- where the skin is cut open and how it lies flat ----------
def islands(B):
    """A name for every face, and which edges are cut inside an island. The cuts run where nobody looks: down the back of the head and the trunk, inside the
    arms, behind the legs, along the sides of the hands."""
    P, F, n, M = B.P, B.F, B.places(), B.mark; N = unit(np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]])); c = P[F].mean(1); any_ = lambda m: m[F].any(1); I = np.zeros(len(F), int); L = np.where(c[:, 0] > 0, 0, 1)
    I[any_(n == 6)] = 1; I[any_(n == 2)] = 2 + L[any_(n == 2)]; h = any_((n == 3) | (n > 9)); side = np.sign(P[F][:, :, 0].sum(1)); inn = (N * np.c_[side, 1 + 0 * side, 1 + 0 * side]) @ B.pfn[2] > 0; I[h] = 4 + L[h] + 2 * inn[h]; g = any_((n == 4) | (n == 5)); I[g] = 8 + L[g]; g = (n[F] == 5).all(1) & (N[:, 2] < -.62); I[g] = 10 + L[g]; I[any_(n == 7)] = 12 + L[any_(n == 7)]
    w, f = M[F][:, :, 0], M[F][:, :, 1]; deep = (w == w[:, :1]).all(1) & (w[:, 0] > 0) & (w[:, 0] < 4) & (f.mean(1) < 0); I[deep] = 13 + w[deep, 0].astype(int)
    E = B.E; cut = np.zeros(len(E), bool); a, b = P[E[:, 0]], P[E[:, 1]]; mid = (np.abs(a[:, 0]) < 1e-6) & (np.abs(b[:, 0]) < 1e-6); y = (a[:, 1] + b[:, 1]) / 2
    cut |= mid & (y > -4); nb = [[] for _ in P]; [(nb[i].append(j), nb[j].append(i)) for i, j in E.tolist()]; fo = [set() for _ in P]; [fo[v].add(i) for i, q in enumerate(F.tolist()) for v in q]; at = {tuple(e): i for i, e in enumerate(E.tolist())}
    def walk(v, u, ok):                                       # straight on along the net
        while True:
            r = [q for q in nb[v] if not (fo[q] & fo[u]) and q != u] if len(nb[v]) == 4 else []
            if len(r) != 1 or not ok(r[0]): return
            cut[at[tuple(sorted((v, r[0])))]] = True; u, v = v, r[0]
    for s in (1, -1):
        for sec, pick in ((2, lambda p: -p[:, 2] - .0 * p[:, 0]), (4, lambda p: p[:, 1])):        # from the loop where the limb begins: below for the arm, behind for the leg
            on = n == sec; e = E[(on[E[:, 0]] != on[E[:, 1]]) & (P[E[:, 0], 0] * s > 1) & ((n[E] < 2) | (n[E] == sec)).all(1)]; lo = np.where(on[e[:, 0]], e[:, 1], e[:, 0]); hi = np.where(on[e[:, 0]], e[:, 0], e[:, 1]); i = int(pick(P[lo]).argmax()); cut[at[tuple(sorted((int(lo[i]), int(hi[i]))))]] = True; walk(int(hi[i]), int(lo[i]), lambda q: n[q] in ((2, 3) if sec == 2 else (4, 5)) and P[q, 2] > P[:, 2].min() + 5)
    return I, cut
def start(B, i, P, T):
    """A first guess of how an island lies flat: the trunk and the limbs unrolled, the head seen from the front and opened towards the back, the hands as they are."""
    Q = np.abs(P) * (1, 0, 0) + P * (0, 1, 1)
    if i in (4, 5, 6, 7): W, (p, f, _) = B.W, B.pfn; return np.c_[(Q - W) @ f, -(Q - W) @ p]
    if i in (10, 11): return P[:, :2]
    if i == 1: d = unit(P - (0, B.head.t(B.head.E['z'])[3], B.head.E['z'])); a = np.arccos(np.clip(-d[:, 1], -1, 1)); g = unit(np.c_[d[:, 0], d[:, 2]] + 1e-9); return g * (a * 28)[:, None]
    if i == 0: a, r, l = np.arctan2(P[:, 0], -(P[:, 1] + 14)), 30., P[:, 2]
    else: L = B.armline if i < 4 else B.legline; n = L.k.query(Q)[1]; q = Q - L.Q[n, :3]; a, r, l = np.arctan2((q * L.V[n]).sum(1), (q * L.U[n]).sum(1)), 9. if i < 4 else 16., -n * L.L / len(L.Q)
    e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); nb = [[] for _ in P]; [(nb[x].append(y), nb[y].append(x)) for x, y in e.tolist()]; A = np.full(len(P), np.nan); s0 = int(np.abs(a).argmin()); A[s0] = a[s0]; todo = [s0]
    for v in todo:                                            # the angle goes on from neighbour to neighbour and never jumps, the cut lets it end
        for w in nb[v]:
            if np.isnan(A[w]): A[w] = A[v] + (a[w] - a[v] + np.pi) % (2 * np.pi) - np.pi; todo.append(w)
    return np.c_[A * r, l]
def filled(P, T):
    """Shuts the openings of an island (eyes, mouth, ears) with a fan, so that they keep their shape when it is laid flat. The longest edge stays open."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); have = set(map(tuple, e.tolist())); go = {}; [go.setdefault(b, a) for a, b in have if (b, a) not in have]; L = []
    while go:
        a, b = go.popitem(); q = [a, b]
        while q[-1] in go: q.append(go.pop(q[-1]))
        L.append(q[:-1] if q[-1] == q[0] else q)
    L.sort(key=lambda q: -np.linalg.norm(np.diff(P[q], axis=0), axis=1).sum()); V, F = [P], [T]; n = len(P)
    for q in L[1:]:
        if len(q) > 4: V.append(P[q].mean(0)[None]); F.append(np.array([(q[i], q[(i + 1) % len(q)], n) for i in range(len(q))])); n += 1
    return np.concatenate(V), np.concatenate(F)
def flat(P, T, U=None, rounds=40, much=None):
    """Lays triangles flat. Without a first guess U so that all angles stay (least squares conformal map), with one so that the sizes stay too: every
    triangle is turned and never stretched, as far as its neighbours allow, so the face isn't small beside the back of the head."""
    import scipy.sparse as sp, scipy.sparse.linalg as sl
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; e = unit(b - a); n = unit(np.cross(b - a, c - a)); g = np.cross(n, e); x1 = np.linalg.norm(b - a, axis=1); x2, y2 = ((c - a) * e).sum(1), ((c - a) * g).sum(1); m, n_ = len(T), len(P)
    if U is None:
        A = np.sqrt(np.maximum(x1 * y2, 1e-9)); W = np.stack([(x2 - x1) + 1j * y2, -x2 - 1j * y2, x1 + 0j], 1) / A[:, None]; M = sp.csr_matrix((W.ravel(), (np.repeat(np.arange(m), 3), T.ravel())), (m, n_)); d = P - P.mean(0); i = int((d ** 2).sum(1).argmax()); j = int(((P - P[i]) ** 2).sum(1).argmax()); pin = np.array([i, j]); free = np.setdiff1d(np.arange(n_), pin); up = np.array([0, 1. + 0j]) * np.linalg.norm(P[i] - P[j])
        R = sp.bmat([[M.real, -M.imag], [M.imag, M.real]]).tocsc(); ix = np.r_[free, free + n_]; rhs = -R[:, np.r_[pin, pin + n_]] @ np.r_[up.real, up.imag]; Q = R[:, ix]; s = sl.spsolve((Q.T @ Q + sp.identity(len(ix)) * 1e-9).tocsc(), Q.T @ rhs); u = np.zeros(n_, complex); u[pin] = up; u[free] = s[:len(free)] + 1j * s[len(free):]; return np.c_[u.real, u.imag]
    p, q = U[T[:, 1]] - U[T[:, 0]], U[T[:, 2]] - U[T[:, 0]]; y2 = y2 * (1 if (p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]).sum() > 0 else -1); X = np.stack([np.zeros((m, 2)), np.c_[x1, 0 * x1], np.c_[x2, y2]], 1); ct = []
    for i in range(3): h = (i + 2) % 3; p, q = X[:, i] - X[:, h], X[:, (i + 1) % 3] - X[:, h]; ct.append(((p * q).sum(1) / np.maximum(np.abs(p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]), 1e-9)).clip(.02, 20) / 2)
    ct = [c_ * (1 if much is None else much) for c_ in ct]; w = np.concatenate(ct); i, j = np.concatenate([T[:, h] for h in range(3)]), np.concatenate([T[:, (h + 1) % 3] for h in range(3)]); solve = sl.factorized(sp.coo_matrix((np.r_[w, w, -w, -w], (np.r_[i, j, i, j], np.r_[i, j, j, i])), (n_, n_)).tocsc() + sp.identity(n_) * 1e-7)
    for _ in range(rounds):
        S = sum(ct[h][:, None, None] * np.einsum('ni,nj->nij', U[T[:, h]] - U[T[:, (h + 1) % 3]], X[:, h] - X[:, (h + 1) % 3]) for h in range(3)); A, _, V = np.linalg.svd(S); A[:, :, 1] *= np.sign(np.linalg.det(A @ V))[:, None]; R = A @ V; v = np.concatenate([ct[h][:, None] * np.einsum('nij,nj->ni', R, X[:, h] - X[:, (h + 1) % 3]) for h in range(3)]); U = np.stack([solve(np.bincount(i, v[:, h], n_) - np.bincount(j, v[:, h], n_)) for h in (0, 1)], 1)
    return U
MORE = {1: 2.4, 12: 1.5, 13: 1.5, 4: 1.5, 5: 1.5, 6: 1.5, 7: 1.5, 14: 1.2, 15: 1.2, 16: 1.2}                   # the face gets more of the picture than the back
def unwrap(B, gap=.006):
    """A place in the picture for every corner of every face: (faces, 4, 2) in 0..1."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    I, cut = islands(B); F = B.F; m = len(F); c = np.arange(4 * m).reshape(m, 4); ends = [[] for _ in B.E]; inv = B.inv.reshape(4, m); [ends[inv[i, j]].append((j, i)) for i in range(4) for j in range(m)]; A, Z = [], []
    for e, L in enumerate(ends):
        (f, i), (g, j) = L
        if cut[e] or I[f] != I[g]: continue
        a0, a1, b0, b1 = F[f, i], F[f, (i + 1) % 4], F[g, j], F[g, (j + 1) % 4]; x = (c[g, j], c[g, (j + 1) % 4]) if a0 == b0 else (c[g, (j + 1) % 4], c[g, j]); A += [c[f, i], c[f, (i + 1) % 4]]; Z += list(x)
    lip = np.flatnonzero((B.mark[:, 0] == 3) & (np.abs(B.mark[:, 1]) < 1e-6)); own = {}; [own.setdefault(int(v), cn) for v, cn, i in zip(F.ravel(), c.ravel(), np.repeat(I, 4)) if i == 1]      # the closed lips lie on each other: in the picture they are one line
    for v in lip: u = lip[np.linalg.norm(B.P[lip] - B.P[v], axis=1) < .02]; A += [own[int(v)]] * len(u); Z += [own[int(x)] for x in u]
    lab = cc(coo_matrix((np.ones(len(A)), (A, Z)), (4 * m, 4 * m)), directed=False)[1].reshape(m, 4); pos = np.zeros((lab.max() + 1, 3)); pos[lab.ravel()] = B.P[F.ravel()]; out = np.zeros((lab.max() + 1, 2)); box = []
    fl = cc(coo_matrix((np.ones(3 * m), (np.repeat(lab[:, 0], 3), lab[:, 1:].ravel())), (len(pos),) * 2), directed=False)[1][lab[:, 0]]              # an island may still be in pieces (a few faces of a hand): each is laid out by itself
    for u in np.unique(fl):
        q = fl == u; v, T = np.unique(lab[q], return_inverse=True); T = T.reshape(-1, 4); X = pos[v]; tri = np.concatenate([T[:, [0, 1, 2]], T[:, [0, 2, 3]]]); i = int(np.bincount(I[q]).argmax()); Y = flat(X, tri) if i > 11 or q.sum() < 200 else flat(*(lambda A, K: (A, K, start(B, i, A, K), 0 if 3 < i < 8 else 40 if i != 1 else 120, 1 + 9 * (unit(np.cross(A[K[:, 1]] - A[K[:, 0]], A[K[:, 2]] - A[K[:, 0]]))[:, 1] < -.25) if i == 1 else None))(*(filled(X, tri) if i == 1 else (X, tri))))[:len(X)]
        ar = lambda Z_: np.linalg.norm(np.cross(*[np.c_[Z_[tri[:, j]] - Z_[tri[:, 0]], np.zeros((len(tri), 3 - Z_.shape[1]))] for j in (1, 2)]), axis=1).sum(); Y = Y * np.sqrt(ar(X) / max(ar(Y), 1e-9)) * MORE.get(i, 1.)
        up = np.linalg.lstsq(np.c_[Y - Y.mean(0), np.ones(len(Y))], X[:, 2], rcond=None)[0][:2]; t = np.arctan2(up[0], up[1]); Y = (Y - Y.mean(0)) @ np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
        s_ = (Y[tri[:, 1]] - Y[tri[:, 0]]); r_ = (Y[tri[:, 2]] - Y[tri[:, 0]]); Y = Y * (1 if np.sum(s_[:, 0] * r_[:, 1] - s_[:, 1] * r_[:, 0]) > 0 else -1, 1); out[v] = Y - Y.min(0); box.append((np.ptp(Y, axis=0), v))
    box.sort(key=lambda b: -b[0][1]); tot = sum(float(b[0][0] * b[0][1]) for b in box); best = None
    for W in np.sqrt(tot) * np.linspace(.95, 1.7, 40):        # shelves of islands, the width that wastes least
        g = gap * W; x = y = h = 0.; at = []
        for (w, t), _ in box:
            if x + w > W and x: y += h + g; x = h = 0.
            at.append((x, y)); x += w + g; h = max(h, t)
        side = max(W, y + h, max(b[0][0] for b in box))
        if best is None or side < best[0]: best = side, at
    side, at = best; [out.__setitem__(v, out[v] + np.array(p)) for (_, v), p in zip(box, at)]; return ((out / side) * (1 - 2 * gap) + gap)[lab]

# ---------- the picture ----------
def raster(B, UV, n):
    """For every pixel that the skin covers, and a few round it: which triangle and where in it."""
    T = np.concatenate([UV[:, [0, 1, 2]], UV[:, [0, 2, 3]]]) * n - .5; V = np.concatenate([B.F[:, [0, 1, 2]], B.F[:, [0, 2, 3]]]); lo = np.floor(T.min(1) - 1).astype(int); sz = (np.ceil(T.max(1) + 1).astype(int) - lo).max(1) + 1; best = np.full(n * n, -9.); tri = np.full(n * n, -1); W = np.zeros((n * n, 3)); a, b, c = T[:, 0], T[:, 1], T[:, 2]; D = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); D = np.where(np.abs(D) < 1e-9, 1e-9, D)
    for s in np.unique(np.minimum(2 ** np.ceil(np.log2(sz)), 1024)).astype(int):
        I = np.flatnonzero((sz <= s) & (sz > s // 2)); g = np.stack(np.meshgrid(np.arange(s), np.arange(s)), -1).reshape(-1, 2)
        for J in np.array_split(I, max(1, len(I) * s * s // 4000000)):
            p = lo[J][:, None] + g[None]; u = ((p[..., 0] - a[J, None, 0]) * (c[J, 1] - a[J, 1])[:, None] - (p[..., 1] - a[J, None, 1]) * (c[J, 0] - a[J, 0])[:, None]) / D[J, None]; v = ((b[J, 0] - a[J, 0])[:, None] * (p[..., 1] - a[J, None, 1]) - (b[J, 1] - a[J, 1])[:, None] * (p[..., 0] - a[J, None, 0])) / D[J, None]; w = np.stack([1 - u - v, u, v], -1); m = w.min(-1); ok = (m > -1.2 / np.sqrt(np.abs(D[J]))[:, None] * 1.5) & (p >= 0).all(-1) & (p < n).all(-1); q = (p[..., 1] * n + p[..., 0])[ok]; m = m[ok]; w = w[ok]; t = np.repeat(J[:, None], s * s, 1)[ok]; o = np.argsort(m); q, m, w, t = q[o], m[o], w[o], t[o]; last = np.full(n * n, -1); last[q] = np.arange(len(q)); q_ = np.flatnonzero(last >= 0); l = last[q_]; up = m[l] > best[q_]; q_, l = q_[up], l[up]; best[q_], tri[q_], W[q_] = m[l], t[l], w[l]
    px = np.flatnonzero(tri >= 0); return px, V[tri[px]], W[px].clip(0, 1) / W[px].clip(0, 1).sum(1, keepdims=True)
def draw(B, UV, look=None, n=SIZE):
    """The picture as (n, n, 3), 0-255, first row at the bottom."""
    px, V, w = raster(B, UV, n); M, S, Q = B.mark, B.places(), normals(B.P, B.F); L = {**LOOK, **(look or {})}; C = tone(B, look, B.P, Q, S, M[:, 0], M[:, 1]); im = np.tile(np.array(L['base'], float), (n * n, 1)); near = V[np.arange(len(V)), w.argmax(1)]
    for j in range(3): im[px, j] = (C[:, j][V] * w).sum(1)
    fine = np.arange(len(px)) if L['dots'] or L['marks'] else np.flatnonzero(np.isin(S[near], (3, 6, 7)) | (S[near] > 9))               # the face and the hands dot by dot, the rest has only soft spots
    def part(ix): V_, w_ = V[ix], w[ix]; mix = lambda A: np.stack([(A[:, j][V_] * w_).sum(1) for j in range(A.shape[1])], 1); m = M[V_, 0]; return tone(B, look, mix(B.P), unit(mix(Q)), S[near[ix]], np.where((m == m[:, :1]).all(1), m[:, 0], 0), (M[:, 1][V_] * w_).sum(1))
    J = np.array_split(fine, 16); [im.__setitem__(px[a], c) for a, c in zip(J, k.share(part, J))]; return im.reshape(n, n, 3)
def pixels(im): a = np.zeros(len(im.pixels), 'f4'); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)
def _hang(im):                                                # gives the picture to every material of the skin
    im.pack() if not im.packed_file else None; im[k.TAG] = k.NAME; k.SC['skin'] = im.name
    for m in {*k.part('Skin').data.materials, *(k.bpy.data.materials.get(n) for n in k.part('Skin').get('paint', []))} - {None}:
        for q in m.node_tree.nodes if m.node_tree else ():
            if q.type == 'TEX_IMAGE' and q.label == 'skin': q.image = im
    return im
def sample(im, UV, F, n):
    """The colours of a picture (rows from the bottom, 0-255) at the points of the net."""
    h, w = im.shape[:2]; p = (UV.reshape(-1, 2) * (w, h)).astype(int).clip(0, (w - 1, h - 1)); c = im[p[:, 1], p[:, 0], :3]; i = F.ravel(); return np.stack([np.bincount(i, c[:, j], n) for j in range(3)], 1) / np.maximum(np.bincount(i, minlength=n), 1)[:, None]
def put(B, look=None, size=SIZE, name='skin'):
    """Paints the recipe and puts it on the part 'Skin'. Its light from the sheet (k.wash) stays."""
    o = k.part('Skin'); me = o.data
    if 'Skin' not in me.uv_layers: l = me.uv_layers.new(name='Skin'); l.data.foreach_set('uv', unwrap(B).astype('f4').ravel())
    uv = np.zeros(len(me.loops) * 2, 'f4'); me.uv_layers['Skin'].data.foreach_get('uv', uv); A = draw(B, uv.reshape(-1, 4, 2), look, size); im = k.bpy.data.images.new(f'{k.NAME} {name}', size, size); im.pixels.foreach_set(np.concatenate([A / 255, np.ones((size, size, 1))], 2).astype('f4').ravel()); im.update(); im.file_format = 'PNG'; _hang(im); _points(points(B, look)); return im
def _points(C):                                               # the same colours on the points, with the light of the sheet
    o = k.part('Skin'); n = len(C); w = np.ones(n * 4, 'f4'); a = o.data.attributes.get('Wash')
    if a: a.data.foreach_get('color', w)
    c = np.c_[k.lin(C), np.ones(n)] * np.c_[w.reshape(-1, 4)[:, :3], np.ones(n)]; o.data.attributes['Own' if o.get('clay') else 'Col'].data.foreach_set('color', c.astype('f4').ravel()); o.data.update()
def save(path): im = k.bpy.data.images[k.SC['skin']]; im.filepath_raw = path; im.file_format = 'PNG'; im.save(); return path
def load(path):
    """A picture that was painted over by hand."""
    im = k.bpy.data.images.load(path, check_existing=False); _hang(im); me = k.part('Skin').data; uv = np.zeros(len(me.loops) * 2, 'f4'); me.uv_layers['Skin'].data.foreach_get('uv', uv); _points(sample(pixels(im) * 255, uv, np.array([p.vertices[:] for p in me.polygons]), len(me.vertices))); return im
def guide(B, path, look=None, size=SIZE, line=(70, 60, 80), every=2):
    """The picture with the net drawn in, for whoever paints over it."""
    from PIL import Image, ImageDraw
    me = k.part('Skin').data; uv = np.zeros(len(me.loops) * 2, 'f4'); me.uv_layers['Skin'].data.foreach_get('uv', uv); UV = uv.reshape(-1, 4, 2); i = Image.fromarray(draw(B, UV, look, size)[::-1].astype('u1')); d = ImageDraw.Draw(i, 'RGBA'); [d.line([(a * size, (1 - b) * size) for a, b in (*q, q[0])], fill=(*line, 120)) for q in UV.tolist()]; i.save(path); return path
