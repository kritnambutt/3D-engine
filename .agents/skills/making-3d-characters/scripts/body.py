"""The bare body as ONE mesh: neck, trunk, arms, hands, legs and feet share their points. No seams, no piece stuck into another.

  B = body.Body(T)                     T: the tables of a figure, see wear.figure()
  B.P, B.F, B.sec                      points, four-sided faces, and the name of the section each point is in
  B.P[:B.cage], B.Fc                   the same body with a quarter of the faces
  B.points(bust=1.6, arms=1.1)         the same body with other sliders: same points, same order
  B.head                               with T['head'] the head grows out of the neck, on the same skin: see head.py

How it is made: the volumes of the tables (rib cage, hips, chest, limbs, fingers) melt into one surface. A net of four-sided faces that
always has the same knots (loops round the shoulder, the hip and every finger) is laid on it and drawn even."""
import numpy as np
from scipy.spatial import cKDTree
N, ARM, LEG = 40, 20, 24                             # points in a ring of the trunk, an arm, a leg
unit = lambda v: np.asarray(v, float) / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def sm(a, b, t): q = np.clip((np.asarray(t, float) - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
def melt(a, b, r): h = np.maximum(r - np.abs(a - b), 0) / r; return np.minimum(a, b) - h * h * r / 4      # two volumes flow together over the distance r
def carve(a, b, r): return -melt(-a, b, r)            # takes b out of a, with soft edges
def curve(P, n):                                     # a smooth path through the points, evenly spaced
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, :3], axis=0), axis=1))]; G = np.gradient(P, d, axis=0) if len(P) > 2 else np.repeat((P[1:] - P[:1]) / d[1], 2, 0); t = np.linspace(0, d[-1], n); i = np.clip(np.searchsorted(d, t, 'right') - 1, 0, len(d) - 2); h = (d[i + 1] - d[i])[:, None]; u = ((t - d[i]) / h[:, 0])[:, None]
    return (2 * u ** 3 - 3 * u ** 2 + 1) * P[i] + (u ** 3 - 2 * u ** 2 + u) * h * G[i] + (3 * u ** 2 - 2 * u ** 3) * P[i + 1] + (u ** 3 - u ** 2) * h * G[i + 1]

# ---------- volumes: negative inside, about the distance outside ----------
class Limb:
    """A path with an oval round it. rows: (x, y, z, half width towards `side`, half width the other way)."""
    def __init__(s, rows, side=(1, 0, 0), step=2.):
        R = np.array([r if len(r) == 5 else (*r, r[3]) for r in rows], float); L = np.linalg.norm(np.diff(R[:, :3], axis=0), axis=1).sum(); s.Q = Q = curve(R, max(8, int(L / step))); s.T = unit(np.gradient(Q[:, :3], axis=0)); s.U = unit(np.asarray(side, float) - s.T * (s.T @ np.asarray(side, float))[:, None]); s.V = np.cross(s.T, s.U); s.k = cKDTree(Q[:, :3]); s.L = L
    def __call__(s, p):
        i = s.k.query(p)[1]; q = p - s.Q[i, :3]; t = (q * s.T[i]).sum(1); e = np.where(t > 0, i < len(s.Q) - 1, i > 0); h = s.L / (len(s.Q) - 1); j = np.clip(i + np.sign(t).astype(int), 0, len(s.Q) - 1); f = np.clip(np.abs(t) / h, 0, 1)[:, None] * e[:, None]; r = s.Q[i, 3:] * (1 - f) + s.Q[j, 3:] * f; q = p - (s.Q[i, :3] * (1 - f) + s.Q[j, :3] * f); a, b, c = (q * s.U[i]).sum(1), (q * s.V[i]).sum(1), (q * s.T[i]).sum(1); m = r.min(1)
        d = np.sqrt((a / r[:, 0]) ** 2 + (b / r[:, 1]) ** 2 + (c / m) ** 2); l = np.linalg.norm(q, axis=1); return np.where(d > .05, l - l / np.maximum(d, .05), -m)
class Egg:
    """An ellipsoid. turn: degrees round x (top to the back), then round z."""
    def __init__(s, c, r, turn=(0, 0)): s.c, s.r = np.array(c, float), np.array(r, float); a, b = np.radians(turn); s.R = np.array([[np.cos(b), -np.sin(b), 0], [np.sin(b), np.cos(b), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, np.cos(a), np.sin(a)], [0, -np.sin(a), np.cos(a)]])
    def __call__(s, p): q = (p - s.c) @ s.R; a = np.linalg.norm(q / s.r, axis=1); b = np.linalg.norm(q / s.r ** 2, axis=1); return np.where(b > 1e-6, a * (a - 1) / np.maximum(b, 1e-6), -s.r.min())
class Trunk:
    """Rows (z, half width, front y, back y), from the crotch to the neck."""
    def __init__(s, rows, p=2.25):
        R = np.array(rows, float); R = R[np.argsort(R[:, 0])]; s.p = p; z = np.linspace(R[0, 0], R[-1, 0], 240); d = np.gradient(R[:, 1:], R[:, 0], axis=0); i = np.clip(np.searchsorted(R[:, 0], z, 'right') - 1, 0, len(R) - 2); h = (R[i + 1, 0] - R[i, 0])[:, None]; u = ((z - R[i, 0]) / h[:, 0])[:, None]; A = R[:, 1:]
        s.z = z; s.t = (2 * u ** 3 - 3 * u ** 2 + 1) * A[i] + (u ** 3 - 2 * u ** 2 + u) * h * d[i] + (3 * u ** 2 - 2 * u ** 3) * A[i + 1] + (u ** 3 - u ** 2) * h * d[i + 1]
        for _ in range(6): s.t[1:-1] = (s.t[:-2] + 2 * s.t[1:-1] + s.t[2:]) / 4
        g = np.gradient(s.t, z, axis=0); s.g = 1 / np.sqrt(1 + ((np.abs(g[:, 0]) + np.abs(g[:, 2] - g[:, 1]) / 2) / 2) ** 2)
    def at(s, z): return np.stack([np.interp(z, s.z, s.t[:, i]) for i in range(3)], -1)
    def ring(s, a, z): w, f, b = np.moveaxis(s.at(z), -1, 0); e = 2 / s.p; q, c = np.sin(a), np.cos(a); return np.stack(np.broadcast_arrays(w * np.sign(q) * np.abs(q) ** e, (f + b) / 2 - (b - f) / 2 * np.sign(c) * np.abs(c) ** e, z), -1)
    def __call__(s, p): z = np.clip(p[:, 2], s.z[0], s.z[-1]); w, f, b = s.at(z).T; x, y = p[:, 0], p[:, 1] - (f + b) / 2; l = np.hypot(x, y); u = ((np.abs(x) / w) ** s.p + (np.abs(y) / ((b - f) / 2)) ** s.p) ** (1 / s.p); d = np.where(u > .03, l - l / np.maximum(u, .03), -np.minimum(w, (b - f) / 2)) * np.interp(z, s.z, s.g); v = np.maximum(s.z[0] - p[:, 2], p[:, 2] - s.z[-1]); return np.minimum(np.maximum(d, v), 0) + np.hypot(np.maximum(d, 0), np.maximum(v, 0))

class Body:
    def __init__(s, T, fine=1, rounds=60):
        s.T = T; s.head = None; s.hand(); s.net(); s.F0 = s.volumes({}); s.lay(s.F0, rounds); s.cage = len(s.P); s.Fc = s.F
        s.pin = s.tips
        for _ in range(fine): s.split(); s.lay(s.F0, 8)
    # ---------- what it is made of ----------
    def hand(s):
        T = s.T; W, K = np.array(T['wrist'], float), np.array(T['knuckle'], float); o = {**dict(size=1., curl=(2, 5, 10, 16), front=(-.55, -.83, 0), radius=5.4), **(T.get('hand') or {})}; p = unit(K - W); f = np.array(o['front'], float); f = unit(f - p * (f @ p)); n = np.cross(p, f); n *= -np.sign(n[0]) or 1.; L = np.linalg.norm(K - W) / 34 * o['size']; s.W, s.K, s.pfn, s.hl = W, K, (p, f, n), L; J = {}
        s.palm = [(*(W + p * q * L + f * e * L), a * L, b * L) for q, e, a, b in ((-4, 0, 5.3, 4.9), (4, 0, 5.5, 4.6), (12, .3, 7.4, 4.5), (20, .3, 8.9, 4.0), (28, .1, 9.3, 3.4), (34, 0, 8.8, 2.7))]; s.digits = []
        for nm, e, ln, r, c, t in (('Index', 6.9, 26, 2.65, o['curl'][0], .07), ('Middle', 2.35, 28.5, 2.7, o['curl'][1], .015), ('Ring', -2.25, 26.5, 2.6, o['curl'][2], -.03), ('Pinky', -6.6, 21, 2.25, o['curl'][3], -.09)):
            q = B = K + f * e * L - p * (abs(e) * .36) * L; P = [B - p * 7 * L, B]; j = [B]
            for g, u in zip((c * .4, c, c * 1.5), (.45, .30, .25)): g = np.radians(g); d = unit(np.cos(g) * p + np.sin(g) * n + f * t); P += [q + d * ln * L * u * .5, q + d * ln * L * u]; q = P[-1]; j.append(q)
            P.append(q + d * r * L * .55); s.digits.append([(*a, b * r * L, b * r * L * .96) for a, b in zip(P, (.9, 1.02, .98, .97, .92, .93, .88, .76, .5))]); J[nm] = j
        B = W + p * 9 * L + f * 4 * L; P = [B + (p * a + f * b + n * c) * L for a, b, c in ((-5, -2.5, .5), (4, 3.6, 1.4), (12, 7.4, 1.8), (20, 9.7, 1.4), (25, 10.5, 1.), (27, 10.7, .8))]; s.digits.append([(*a, b * L, b * L * .94) for a, b in zip(P, (3.6, 4.5, 3.2, 2.8, 2.2, 1.3))]); J['Thumb'] = P[1:5]; s.J = J
    def volumes(s, o):
        """section -> the surface its points lie on. o: sliders for the chest and the thickness of arms and legs."""
        T = s.T; bust, ka, kl = o.get('bust', 1.), o.get('arms', 1.), o.get('legs', 1.); M = np.array([-1., 1, 1]); two = lambda g, p, r: melt(g(p), g(p * M), r); z, w, f, b = sorted(T['torso'])[-1]; m = (f + b) / 2; tr = Trunk([*T['torso'], (z + 7, w * .8, m + .8 * (f - m), m + .8 * (b - m)), (z + 15, w * .5, m + .5 * (f - m), m + .5 * (b - m))]);      # the top runs out inside the neck
        rows = lambda R, q=1.: [(*c, *(np.array(r) * q)) for c, *r in R]
        arm = Limb(rows(T['arm'], ka) + s.palm, s.pfn[1], 1.5); leg = Limb(rows(T['leg'], kl) + rows(T['foot']), (1, 0, 0)); neck = Limb(rows(T['neck'])); hd = s.head; dig = [Limb(d, s.pfn[1], 1.) for d in s.digits]; sh = np.array(T['arm'][1][0], float); X, Z = sh[0], sh[2]
        # the chest: a round cup, and a slope that runs into it from above
        bx, bz, bw, bh, bd = T['bust']; g = bust ** .5; zc = np.array([bz]); y0 = float(tr.ring(np.arcsin(min(.95, bx / tr.at(zc)[0, 0]) ** (tr.p / 2)), zc)[0][1]); ry = 1.1 * bw * g; cup = Egg((bx * (1 + .05 * (g - 1)), y0 - bd * bust + ry, bz - 1.5 * (g - 1)), (bw * g, ry, bh * g), (-8, 10))
        def slope(p): x, z = np.abs(p[:, 0]) - bx * .97, p[:, 2] - bz - .55 * bh; h = .62 * bd * bust * np.exp(-(x / (1.12 * bw)) ** 2 - (z / np.where(z > 0, 1.25 * bh, .9 * bh)) ** 2) * sm(0, -12, p[:, 1] + 14); q = p.copy(); q[:, 1] += h; return q
        add = [(Limb(rows(e[0]), step=1.) if isinstance(e[0], list) else Egg(*e), r) for *e, r in T.get('add', ())]; cut = [(Limb(rows(c)), r) for c, r in T.get('cut', ())]
        def trunk(p):
            d = melt(tr(slope(p)), neck(p), 9)
            for e, r in add: d = melt(d, two(e, p, 3.), r)
            for c, r in cut: d = carve(d, c(p), r)
            d = melt(d, two(cup, p, 2.5), 10.)
            if hd is not None and (i := p[:, 2] > hd.z0 - 14).any(): d[i] = melt(d[i], hd(p[i]), 7.)
            return d
        def joint(p, d): z = p[:, 2]; r = 2.5 + 11 * sm(Z - 30, Z - 8, z); return melt(d, arm(p), r)       # the arm flows into the shoulder, and hardly into the side of the chest
        def hip(p, d, a): r = 4 + 9 * sm(T['torso'][0][0] - 14, T['torso'][0][0] + 18, p[:, 2]); return melt(d, a, r)
        def whole(p): d = trunk(p); d = joint(p, d); return hip(p, d, two(leg, p, 2.5))
        def side(p): return hip(p, trunk(p), leg(p))
        def hand(p):
            d = melt(arm(p), dig[4](p), 5)
            for g in dig[:4]: d = melt(d, g(p), 2.2)
            return d
        F = dict(trunk=whole, head=trunk, arm=lambda p: joint(p, trunk(p)), leg=side, hand=hand, thumb=lambda p: melt(arm(p), dig[4](p), 5)); [F.__setitem__(f'finger{i}', lambda p, g=dig[i]: melt(arm(p), g(p), 2.2)) for i in range(4)]; s.tr, s.neckline, s.armline, s.legline = tr, neck, arm, leg; return F
    # ---------- the net ----------
    def net(s):
        s.volumes({}); T = s.T; s.head = __import__('head').Head(T, s.neckline) if T.get('head') else None; P, sec, F, pin, tips, mark = [], [], [], [], [], {}; tr = s.tr; sh = np.array(T['arm'][1][0], float); z0 = T['torso'][0][0]; zt = T['torso'][-1][0]; a = np.arange(N) * 2 * np.pi / N
        def put(Q, name): i = len(P); P.extend(np.asarray(Q, float)); sec.extend([name] * len(Q)); return list(range(i, i + len(Q)))
        def band(A, B, flip=False):
            for i in range(len(A)): j = (i + 1) % len(A); f = [A[i], A[j], B[j], B[i]]; F.append(f[::-1] if flip else f)
        lo, hi = sh[2] - 23, sh[2] + 11; nl = int(round((lo - z0 - 3) / 5.7)); Z = np.r_[np.linspace(z0 + 3, lo, nl + 1), np.linspace(lo, hi, 7)[1:], np.linspace(hi, zt - 1, 4)[1:]]; r0 = nl
        low = lambda z: z + 14 * np.sin(a) ** 2 * (1 - sm(z0, z0 + 50, z)) * 1.; R = [put(tr.ring(a, low(z)), 'trunk') for z in Z]; c0, c1 = N // 4 - 2, N // 4 + 2; bx, bz = T['bust'][:2]; rc = int(np.abs(Z - bz).argmin()); jc = int(np.clip(round(np.arcsin(min(.95, bx / tr.at(np.array([bz]))[0, 0]) ** (tr.p / 2)) * N / 2 / np.pi), 3, c0 - 3)); chest = lambda i, j: rc - 2 <= i < rc + 2 and (jc - 2 <= j < jc + 2 or N - jc - 2 <= j < N - jc + 2)
        for i in range(len(R) - 1):
            for j in range(N):
                if r0 <= i < r0 + 6 and (c0 <= j < c1 or N - c1 <= j < N - c0) or chest(i, j): continue
                F.append([R[i][j], R[i][(j + 1) % N], R[i + 1][(j + 1) % N], R[i + 1][j]])
        def lid(loop, name, flip=False, end=True):   # shuts a ring of 4n points with a square of n x n faces
            n = len(loop) // 4; C = np.array([P[i] for i in loop]); G = np.full((n + 1, n + 1), -1); e = [(0, i) for i in range(n)] + [(i, n) for i in range(n)] + [(n, n - i) for i in range(n)] + [(n - i, 0) for i in range(n)]
            for q, i in zip(e, loop): G[q] = i
            X = np.zeros((n + 1, n + 1, 3)); [X.__setitem__(q, v) for q, v in zip(e, C)]
            for i in range(1, n):
                for j in range(1, n): u, v = i / n, j / n; X[i, j] = ((1 - u) * X[0, j] + u * X[n, j] + (1 - v) * X[i, 0] + v * X[i, n]) / 2; G[i, j] = put([X[i, j]], name)[0]
            c = int(G[n // 2, n // 2]); pin.extend([*loop, c] if end else [c]); tips.extend([c] * end)      # an end that nothing holds would be drawn in
            for i in range(n):
                for j in range(n): f = [G[i, j], G[i, j + 1], G[i + 1, j + 1], G[i + 1, j]]; F.append([int(q) for q in (f[::-1] if flip else f)])
        if s.head:                                   # the neck goes on into the head with all its points
            c, nk = s.head.z0, s.neckline.Q; t0 = R[-1]; put.at = P
            for g in (.3, .62, 1.): zf, zb = Z[-1] + (c + .6 - Z[-1]) * g, Z[-1] + (c + .8 - Z[-1]) * g; z = (zf + zb) / 2 - (zf - zb) / -2 * np.cos(a); q = np.stack([np.interp(z, nk[:, 2], nk[:, i]) for i in range(4)]); t1 = put(np.c_[q[0] + q[3] * np.sin(a), q[1] - q[3] * np.cos(a), z], 'trunk'); band(t0, t1); t0 = t1
            s.head.net(t0, put, F, lid, mark)
        else:
            # the neck has half the points: four faces become two
            nk = s.neckline.Q; zz = np.linspace(zt + 2.5, nk[-1, 2] - 1, 9); ring = lambda z, m, w=1.: np.stack([(lambda q: np.stack([q[0] + w * q[3] * np.sin(t), q[1] - w * q[3] * np.cos(t), np.full_like(t, z)], -1))(np.array([np.interp(z, nk[:, 2], nk[:, i]) for i in range(4)])) for t in [np.arange(m) * 2 * np.pi / m]])[0]
            t0 = put(ring(zz[0], 20), 'trunk'); mid = (tr.ring(a, np.full(N, Z[-1])) + ring(zz[0], N)) / 2; M = {j: put(mid[j:j + 1], 'trunk')[0] for j in range(N) if j % 4}; B = R[-1]
            for g in range(0, N, 4): b = [B[(g + i) % N] for i in range(5)]; u, v, w = t0[g // 2], t0[(g // 2 + 1) % 20], t0[(g // 2 + 2) % 20]; m = [M[g + 1], M[g + 2], M[g + 3]]; F += [[b[0], b[1], m[0], u], [b[1], b[2], m[1], m[0]], [b[2], b[3], m[2], m[1]], [b[3], b[4], w, m[2]], [u, m[0], m[1], v], [v, m[1], m[2], w]]
            for z in zz[1:]: t1 = put(ring(z, 20), 'trunk'); band(t0, t1); t0 = t1
            lid(t0, 'cap')
        for q in (1, -1):                            # round loops on the chest, as the shape is round there
            at = lambda i, j: R[rc + i][(jc + j) if q > 0 else (N - jc - j) % N]; loop = [at(-2, j) for j in range(-2, 2)] + [at(i, 2) for i in range(-2, 2)] + [at(2, -j) for j in range(-2, 2)] + [at(-i, -2) for i in range(-2, 2)]; C = np.array([P[i] for i in loop]); m = C.mean(0); m[0], m[2] = q * bx, bz; l = np.linalg.norm(C - m, axis=1)
            for g in (.68, .42): new = put(m + (C - m) / l[:, None] * l.mean() * g, 'trunk'); band(loop, new); loop = new
            lid(loop, 'trunk', end=False)
        def frames(Q): return unit(np.gradient(Q[:, :3], axis=0))
        def out(loop, Q, q, name, flip):             # rings that grow out of a loop along a path. Q: centre and radius of each ring
            Q = np.array(Q, float); n = len(loop); D = frames(Q); C = np.array([P[i] for i in loop]) * [q, 1, 1]; c = C.mean(0); u = unit(np.cross(D[0], [.3, .2, 1.])); v = np.cross(D[0], u); an = np.unwrap(np.arctan2((C - c) @ v, (C - c) @ u)); sg = np.sign(an[-1] - an[0]); base = np.arange(n) * 2 * np.pi / n * sg; off = np.angle(np.exp(1j * (an - base)).mean()); old = loop; L = []
            for i in range(len(Q)):
                if i: u = unit(u - D[i] * (u @ D[i])); v = np.cross(D[i], u)
                t = base + off; X = Q[i, :3] + Q[i, 3] * (np.cos(t)[:, None] * u + np.sin(t)[:, None] * v); new = put(X * [q, 1, 1], name); band(old, new, flip); old = new; L.append(new)
            return L
        st = put([(0, y, z) for y, z in T.get('crotch', [(-26, z0 - 1), (-10, z0 - 5), (6, z0 - 1)])], 'trunk'); W, K = s.W, s.K; p, f, n_ = s.pfn; L_ = s.hl
        for q in (1, -1):
            c = lambda j: j if q > 0 else (N - j) % N; e = 1 if q > 0 else 0
            loop = [R[r0 + i][c(c0)] for i in range(6)] + [R[r0 + 6][c(c0 + i)] for i in range(4)] + [R[r0 + 6 - i][c(c1)] for i in range(6)] + [R[r0][c(c1 - i)] for i in range(4)]
            A = s.armline.Q; k = np.argmin(np.linalg.norm(A[:, :3] - sh, axis=1)); e = np.argmin(np.linalg.norm(A[:, :3] - W, axis=1)); m = np.linspace(k + 2, e - 2, 26).round().astype(int); rings = out(loop, A[m], q, 'arm', q > 0)
            # palm: back 0..8, side 9, inside 10..18, side 19 (towards the thumb)
            E = [np.array(x[:3]) for x in s.palm]; H = curve(np.array(s.palm), 9)[2:]; th = np.radians(18 * (np.arange(20) + 1)); ov = lambda h: np.array(h[:3]) + h[3] * np.cos(th)[:, None] * f - h[4] * np.sin(th)[:, None] * n_; w = np.array([P[i] for i in rings[-1]]) * [q, 1, 1]; w = w - w.mean(0); o0 = ov(H[0]); o0 = o0 - o0.mean(0)
            best = min(((np.linalg.norm(w[(sg * np.arange(20) + k) % 20] - o0, axis=1).sum(), sg, k) for sg in (1, -1) for k in range(20))); ix = (best[1] * np.arange(20) + best[2]) % 20; old = [rings[-1][i] for i in ix]; fl = (q > 0) == (best[1] > 0); PR = [old]
            for h in H: new = put(ov(h) * [q, 1, 1], 'hand'); PR.append(new)
            tb = 2                                   # the thumb grows out of the side of the palm, two rows high
            for i in range(len(PR) - 1):
                for j in range(20):
                    if tb <= i < tb + 2 and j in (18, 19): continue
                    g = [PR[i][j], PR[i][(j + 1) % 20], PR[i + 1][(j + 1) % 20], PR[i + 1][j]]; F.append(g[::-1] if fl else g)
            hole = [PR[tb][18], PR[tb][19], PR[tb][0], PR[tb + 1][0], PR[tb + 2][0], PR[tb + 2][19], PR[tb + 2][18], PR[tb + 1][18]]; D = curve(np.array(s.digits[4]), 12); tip = out(hole, D[4:], q, 'thumb', fl)[-1]
            def close(r, c, name, flip): i = put([np.asarray(c) * [q, 1, 1]], name)[0]; pin.extend([*r, i]); tips.append(i); F.extend([(lambda g: g[::-1] if flip else g)([r[a], r[(a + 1) % 8], r[(a + 2) % 8], i]) for a in (0, 2, 4, 6)])
            close(tip, D[-1, :3] + unit(D[-1, :3] - D[-2, :3]) * D[-1, 3], 'thumb', fl); B = PR[-1]; web = [B[19]] + [put([(np.array(P[B[2 * i]]) + P[B[18 - 2 * i]]) / 2], 'hand')[0] for i in (1, 2, 3)] + [B[9]]
            for i in range(4): r = [B[2 * i], B[2 * i + 1], B[2 * i + 2], web[i + 1], B[16 - 2 * i], B[17 - 2 * i], B[18 - 2 * i], web[i]]; D = curve(np.array(s.digits[i]), 13); tip = out(r, D[4:], q, f'finger{i}', fl)[-1]; close(tip, D[-1, :3] + unit(D[-1, :3] - D[-2, :3]) * D[-1, 3], f'finger{i}', fl)
            r = [R[0][c(j)] for j in range(N // 2 + 1)] + [st[2], st[1], st[0]]; path = s.legline.Q; path = curve(path[np.argmin(np.abs(path[:, 2] - (z0 - 12)))::4, :4], 62); rings = out(r, path, q, 'leg', q < 0); lid(rings[-1], 'leg', q < 0)
        s.P = np.array(P); s.sec = np.array(sec); s.F = np.array(F); u = np.unique(s.F); new = np.full(len(s.P), -1); new[u] = np.arange(len(u)); s.P, s.sec, s.F = s.P[u], s.sec[u], new[s.F]; s.pin, s.tips = new[pin], new[tips]; s.mark = np.zeros((len(u), 4)); [s.mark.__setitem__(new[i], m) for i, m in mark.items() if new[i] >= 0]; s.link(); s.turn()
    def link(s, twin=None):
        E = np.sort(np.concatenate([s.F[:, [i, (i + 1) % 4]] for i in range(4)]), 1); s.E, s.inv, s.cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); s.inv = s.inv.ravel(); s.deg = np.bincount(s.E.ravel(), minlength=len(s.P))
        if twin is None: m = cKDTree(s.P).query(s.P * [-1, 1, 1]); assert m[0].max() < .01, m[0].max(); twin = m[1]
        s.twin = twin; s.mid = s.twin == np.arange(len(s.P)); s.half = np.flatnonzero((s.P[:, 0] > 0) | s.mid); assert (s.cnt == 2).all(), 'the net has a hole'
    def turn(s):                                     # all faces look out: one face tells its neighbours the way round
        at = {}; [at.setdefault(tuple(sorted((f[i], f[(i + 1) % 4]))), []).append(k) for k, f in enumerate(s.F.tolist()) for i in range(4)]; F = s.F.tolist(); seen = {0}; todo = [0]
        while todo:
            k = todo.pop(); f = F[k]
            for i in range(4):
                a, b = f[i], f[(i + 1) % 4]; o = next(x for x in at[tuple(sorted((a, b)))] if x != k)
                if o in seen: continue
                g = F[o]; j = g.index(a); F[o] = g[::-1] if g[(j + 1) % 4] == b else g; seen.add(o); todo.append(o)
        F = np.array(F); c = s.P[F]; v = (c[:, 0] * np.cross(c[:, 1], c[:, 2])).sum() + (c[:, 0] * np.cross(c[:, 2], c[:, 3])).sum(); assert len(seen) == len(F), 'the net is in pieces'; s.F = F if v > 0 else F[:, ::-1]; s.link(s.twin)
    def mean(s, X): return np.stack([np.bincount(s.E[:, 0], X[s.E[:, 1], j], len(X)) + np.bincount(s.E[:, 1], X[s.E[:, 0], j], len(X)) for j in range(3)], 1) / s.deg[:, None]
    def split(s):                                    # every face becomes four
        n, m = len(s.P), len(s.E); fc = s.P[s.F].mean(1); k = len(s.F); ec = s.P[s.E].mean(1); I = s.inv.reshape(4, k).T + n; c = np.arange(k) + n + m; name = np.r_[s.sec, s.sec[s.E[:, 0]], s.sec[s.F[:, 0]]]
        for i, e in enumerate(s.E):                  # the finer section wins on a border, as it knows both sides
            if s.sec[e[0]] != s.sec[e[1]]: a, b = s.sec[e]; name[n + i] = next((q for q in ('cap', 'ear', 'head') if q in (a, b) and s.head), a if (a.startswith(('fin', 'thu')) or b == 'trunk') else b)
        def mean(ix): q = s.mark[ix]; on = (q[:, :, 0] == q[:, :1, 0]).all(1) & (q[:, 0, 0] > 0); v = q[:, :, 2:].sum(1); l = np.linalg.norm(v, axis=1); return np.c_[q[:, 0, 0], q[:, :, 1].mean(1), v / np.maximum(l, 1e-9)[:, None] * (l > .3)[:, None]] * on[:, None]
        t = s.twin; find = lambda A, B: (lambda o: o[np.searchsorted(A[o], B)])(np.argsort(A)); key = lambda e: (lambda e: e[:, 0] * n + e[:, 1])(np.sort(e, 1)); face = lambda f: (lambda f: (f[:, 0] * n + f[:, 1]) * n + f[:, 2])(np.sort(f, 1).astype(np.int64)); tw = np.r_[t, n + find(key(s.E), key(t[s.E])), n + m + find(face(s.F), face(t[s.F]))]
        s.mark = np.concatenate([s.mark, mean(s.E), mean(s.F)]); s.F = np.concatenate([np.stack([s.F[:, i], I[:, i], c, I[:, i - 1]], 1) for i in range(4)]); s.P = np.concatenate([s.P, ec, fc]); s.sec = name; s.link(tw)
    def onto(s, F, P, ix, turns=2):                  # along the slope onto the surface
        X = P[ix].copy(); H = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]]) * .25; G = np.zeros_like(X); sec = s.sec[ix]
        for nm in np.unique(sec):
            if nm in ('cap', 'ear'): continue
            m = np.flatnonzero(sec == nm); f = F[nm]
            for _ in range(turns):
                x = X[m]; v = np.stack([f(x + h) for h in H]); d = v.mean(0); g = (v[:, :, None] * H[:, None]).sum(0); l = np.maximum((g * g).sum(1) / .25 ** 2 / 16 * 1., 1e-6); g = g / .25; g2 = np.maximum((g * g).sum(1), .05); st = -d[:, None] * g / g2[:, None] * 1.; ln = np.linalg.norm(st, axis=1, keepdims=True); X[m] = x + st * np.minimum(1, 4 / np.maximum(ln, 1e-6)); G[m] = g
        return X, unit(G)
    def lay(s, F, rounds):
        P = s.P.copy(); h = s.half; mir = lambda X: (X.__setitem__((s.mid, 0), 0.), X.__setitem__(s.twin[h], X[h] * [-1, 1, 1]), X)[-1]; cap = s.sec == 'cap'; hold = (lambda P: s.head.hold(P, s.mark)) if s.head else lambda P: P; X, G = s.onto(F, P, h, 4); P[h] = X; P = hold(mir(P))
        for r in range(rounds):
            D = s.mean(P) - P; D[s.pin] = 0; D = D[h]; X, G = s.onto(F, P, h, 1); D = D - G * (D * G).sum(1, keepdims=True); P[h] = X + .55 * D; P = hold(mir(P))
        X, G = s.onto(F, P, h, 4); P[h] = X; s.P = P = hold(mir(P))
        if s.head:                                   # the corner under the chin, where the neck comes in, is smoothed once more
            c, k = s.head.z0, s.head.k; w = (.6 * sm(c - 10 * k, c - 5 * k, P[:, 2]) * sm(c + 7 * k, c + 3 * k, P[:, 2]) * sm(-4 * k, -9 * k, P[:, 1]) * sm(-31 * k, -25 * k, P[:, 1]) * (s.mark[:, 0] == 0))[:, None]
            for _ in range(8): P += w * (s.mean(P) - P)
            s.P = mir(P)
    def points(s, bust=1., arms=1., legs=1., **o):  # the same points on the same body with a fuller chest, other arms or legs
        if (bust, arms, legs) == (1, 1, 1): return s.P.copy()
        h = s.half; P = s.P.copy(); P[h] = s.onto(s.volumes(dict(bust=bust, arms=arms, legs=legs)), P, h, 8)[0]; D = P - s.P; P = s.P + .5 * D + .5 * s.mean(D); P[h] = s.onto(s.volumes(dict(bust=bust, arms=arms, legs=legs)), P, h, 3)[0]; P[s.mid, 0] = 0; P[s.twin[h]] = P[h] * [-1, 1, 1]; P[s.mid, 0] = 0; return P
    def places(s):                                   # the number of the section of every point, see toon_kit.SECTIONS; 10 to 14 are index, middle, ring, little finger, thumb
        z = s.P[:, 2]; n = np.zeros(len(z), int); t = s.sec; n[(t == 'trunk') & (z > s.T['torso'][-1][0]) | (t == 'cap')] = 1; n[(t == 'head') | (t == 'cap') & (s.head is not None)] = 6; n[t == 'ear'] = 7; n[t == 'arm'] = 2; n[t == 'hand'] = 3; n[t == 'leg'] = 4; n[(t == 'leg') & (z < s.T['foot'][0][0][2] + 4)] = 5; [n.__setitem__(t == q, 10 + i) for i, q in enumerate(('finger0', 'finger1', 'finger2', 'finger3', 'thumb'))]; return n
    def sway(s, P):                                  # the trunk of a drawing is seldom quite straight: its middle line, (z, x)
        t = s.T.get('sway'); P = P.copy()
        if t: z, x = np.array(sorted(t), float).T; P[:, 0] += np.interp(P[:, 2], z, x) * (1 - sm(44, 60, np.abs(P[:, 0])))
        return P
