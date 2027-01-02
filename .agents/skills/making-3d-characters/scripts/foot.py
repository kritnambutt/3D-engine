"""The bare foot: heel, heel cord, ankle bones, instep, arch, the ball of the foot and five toes, in any pose from flat to the tips of the toes.

  FIGURE['foot'] = dict(ankle=(14.6, -3.8, 43), size=73, lift=46)      see FOOT for the rest

Make the foot first and the shoe after it: a shoe takes its shape from the foot that stands in it. It is modelled flat on the ground, in
foot lengths: a forward (-.19 the heel, .83 the big toe, the ankle near 0), b to the little toe, h up. Then `lift` raises the heel. The foot turns
on its ball and the toes stay flat on the ground, so a foot in a high shoe, a foot on tiptoe and a foot in a flat shoe are one and the same foot.
A foot on tiptoe is not a flat foot that is turned. Its middle turns further than its heel, and its ankle stays as thin as it was."""
import numpy as np
FOOT = dict(size=80., lift=0., turn=4., wide=1., slim=1., arch=1., toes=1., spread=1.)
#       ankle: the joint, in the middle of the leg and .205 of the length above the ground when flat, .50 at 45 degrees. lift: degrees the heel is up. turn: how far the toes point out. wide: the ball and the toes. slim: the ankle and the heel. toes: how long, spread: how far apart
unit = lambda v: np.asarray(v, float) / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
# The skeleton of the side view, flat and with the heel 45 and 60 degrees up: (a, h) in foot lengths, a 0 in the middle of the ankle. Down the shin, over the instep and
# into the ball runs one even tube, about as thick as the ankle. The heel is a ball behind it, and between the two the cord and the arch are hollow. On tiptoe the shin and the instep become
# one straight line, the heel comes close under the calf, and the arch deepens, because the middle of the foot turns further than the heel.
#          half width, half depth, turned at 45 and 60, and the three places
STEM = ((.105, .122, 0, 0, (.030, .500), (.335, .840), (.474, .880)), (.108, .122, 18, 24, (.056, .380), (.340, .710), (.472, .730)), (.114, .124, 36, 46, (.128, .268), (.354, .555), (.469, .570)),
        (.122, .123, 51, 65, (.228, .198), (.380, .412), (.466, .418)), (.136, .104, 56, 70, (.353, .148), (.416, .275), (.470, .280)), (.150, .090, 54, 68, (.440, .112), (.450, .172), (.484, .172)), (.126, .066, 20, 26, (.500, .083), (.512, .083), (.518, .084)))
HEEL = ((.040, .045, 8, 10, (-.006, .450), (.320, .765), (.460, .800)), (.066, .062, 28, 38, (-.050, .290), (.222, .608), (.345, .662)), (.114, .114, 39, 52, (-.077, .145), (.128, .480), (.238, .548)), (.102, .088, 42, 56, (.038, .122), (.190, .412), (.312, .465)), (.094, .070, 48, 63, (.158, .112), (.276, .355), (.384, .390)))
JOINT = (.030, .205)                                   # the ankle turns here: under the middle of the shin, as far from the ball of the foot in every pose, so a joint can do it
BALL = lambda b: (.485 - .55 * np.maximum(np.asarray(b, float) + .03, 0) ** 1.05, .055)      # where the toes bend: in a slanted line, further back at the little toe
#        root (a, b), where it ends, and its half width; the toes lie like the fingers of a hand, the big one thicker and on its own
TOES = (((.500, -.118), (.775, -.122), .055), ((.500, -.031), (.762, -.031), .0335), ((.475, .033), (.720, .036), .0315), ((.445, .094), (.668, .099), .0300), ((.405, .152), (.600, .157), .0300))
class Foot:
    """The left foot of the tables T. Limb and melt come from body.py."""
    def __init__(s, T, lift=None):
        o = T['foot']
        if not isinstance(o, dict):                  # tables of an older build: a path from the ankle to the toes
            A, E = np.array(o[0][0], float), np.array(o[-1][0], float); L = 1.16 * (A[1] - E[1] + o[-1][2]); u = float(np.degrees(np.arcsin(np.clip((A[2] - .02 * L - E[2] - .215 * L) / (.5 * L), 0, .9)))); o = dict(ankle=(A[0], A[1] - .03 * L, E[2] + L * (np.interp(u, [0, 45, 60], [.205, .501, .521]) - .035)), size=L, lift=u)
        s.o = o = {**FOOT, **o, **({} if lift is None else dict(lift=lift))}; s.L = o['size']; t = np.radians(o['turn']); s.ax = np.array([[np.sin(t), -np.cos(t), 0], [np.cos(t), np.sin(t), 0], [0, 0, 1.]]); s.pose(); s.at0 = np.zeros(3); s.at0 = np.array(o['ankle'], float) - s._put(s.J[0], 0., s.J[1]); w, k, L = o['wide'], o['slim'], s.L
        R = lambda rows: [(*s.rear(a, b * w, h), x * w * L, y * L) for a, b, h, x, y in rows]; G = lambda rows: [(*s.front(a, b * w, h), x * w * L, y * L) for a, b, h, x, y in rows]; u = .05 * (o['arch'] - 1); mix = np.linspace(k, w, len(STEM))
        s.stem = [(*s._put(a, [0, 0, 0, 0, .004, 0, -.030][i], h + u * (i in (3, 4))), x * mix[i] * L, y * (k if i < 3 else 1) * L) for i, ((a, h), (x, y)) in enumerate(zip(s.S[:, :2], [q[:2] for q in STEM]))]
        s.heel = [(*s._put(a, [0, .003, .004, .012, .020][i], h), x * k * L, y * L) for i, ((a, h), (x, y)) in enumerate(zip(s.H[:, :2], [q[:2] for q in HEEL]))]
        q = o['lift'] / 60; s.edge = R([(-.02, .030, .076, .070, .060), (.08, .050, .070 + .014 * q, .074, .054), (.18, .068, .064 + .036 * q, .078, .050), (.28, .088, .060 + .048 * q, .076, .046), (.37, .106, .058 + .034 * q, .070, .042)])      # the outer half of the sole stands on the ground, and draws in under the instep on tiptoe
        s.pads = [[(*s.front(a + .02 * q * (b > .08), b * w, h), x * L, y * L) for a, b, h, x, y in Q] for Q in (((.425, -.102, .068, .066, .058), (.475, -.112, .067, .070, .060), (.520, -.112, .063, .062, .056)), ((.440, -.03, .060, .05, .048), (.495, -.026, .056, .054, .047)), ((.425, .035, .060, .05, .046), (.470, .037, .055, .05, .045)), ((.402, .092, .057, .05, .043), (.438, .095, .055, .05, .042)), ((.372, .146, .056, .046, .042), (.402, .152, .054, .046, .041)))]
        g = o['arch'] * (1 + .5 * q); s.arch = R([(.05, -.150, -.008, .05, .03 * g), (.19, -.145, -.004, .098, .056 * g), (.33, -.145, -.008, .05, .03 * g)])      # the hollow on the inner side
        s.bones = [(s.rear(.022, -.066 * k, .315), .064 * L), (s.rear(-.012, .068 * k, .270), .062 * L)]      # the inner ankle bone is higher and further forward than the outer one
        s.toes, s.web = [], []
        for i, ((a, b), (e, c), r) in enumerate(TOES):
            e = a + (e - a) * o['toes']; c = b + (c - b) + (c - .01) * .18 * (o['spread'] - 1); n = e - a; z = [(0, .070, 1.0), (.30, .064, .95), (.55, .056, .97), (.80, .047, 1.08), (.93, .043, .88)] if i == 0 else [(0, .072, 1.0), (.28, .078, .98), (.52, .070, .97), (.78, .037, 1.07), (.90, .031, .90)]
            q = [(*s.front(a + n * t_, (b + (c - b) * t_) * w, h_ * (1 if i < 4 else .93)), r * g * w * L, r * g * L * (.84 if i == 0 else .98)) for t_, h_, g in z]; tip = np.array(q[-1][:3]); d = unit(tip - np.array(q[-2][:3])); s.toes.append(q); s.web.append((.45, .50, .52, .54, .56)[i])
        s.ankle, s.ball, s.tip = np.array(o['ankle'], float), s.front(BALL(-.02)[0], 0, .055), s.front(.76, -.07, .035); s.under = s.rear(-.11, 0, 0)
    def _put(s, a, b, h): return s.at0 + (np.multiply.outer(a, s.ax[0]) + np.multiply.outer(b, s.ax[1]) + np.multiply.outer(h, s.ax[2])) * s.L
    def front(s, a, b, h): return s._put(np.asarray(a, float), np.asarray(b, float), np.asarray(h, float))      # the toes: flat on the ground
    def pose(s):
        """Where the skeleton stands with the heel up as far as `lift` says. Between the three poses every place swings round the ball."""
        v = s.o['lift']; at = np.array([0, 45, 60.]); f = lambda y: np.interp(v, at, y) + max(v - 60, 0) * (y[2] - y[1]) / 15; A0, H0 = BALL(0.)
        def put(T):
            R = []
            for _, _, p, q, *Q in T: d = np.array(Q) - (A0, H0); r, t = np.hypot(*d.T), np.degrees(np.arctan2(d[:, 1], -d[:, 0])); r, t = f(r), np.radians(f(t)); R.append((A0 - r * np.cos(t), H0 + r * np.sin(t), np.radians(f([0, p, q]))))
            return np.array(R)
        s.S, s.H = put(STEM), put(HEEL); s.J = (s.S[0, 0], H0 + np.sqrt((A0 - JOINT[0]) ** 2 + (JOINT[1] - H0) ** 2 - (A0 - s.S[0, 0]) ** 2)); flat = lambda T: np.array([q[4] for q in T]); many = lambda P, n: np.stack([np.interp(np.linspace(0, len(P) - 1, n), np.arange(len(P)), c) for c in P.T], 1)
        up = np.array([[0, .25], [0, .12]]); leg = flat(STEM)[:1]; toe = np.array([[.62, .05], [.70, .045], [.78, .04]]); s.K0 = np.concatenate([leg + up, many(flat(STEM), 25), many(flat(HEEL)[1:], 13), toe]); z = lambda P: np.c_[P, np.zeros(len(P))]; s.K1 = np.concatenate([s.S[:1] + z(up), many(s.S, 25), many(s.H[1:], 13), z(toe)])
    def rear(s, a, b, h):
        """The same place in the pose: it keeps its place beside the nearest pieces of the skeleton, and turns with them. The toes stay as they are."""
        a, b, h = np.broadcast_arrays(*[np.asarray(q, float) for q in (a, b, h)]); q = np.clip((a - .12) / .22, 0, 1); o = (BALL(0.)[0] - BALL(b)[0]) * q * q * (3 - 2 * q); P = np.stack([a + o, h], -1); d = ((P[..., None, :] - s.K0) ** 2).sum(-1) + 1e-4; w = d ** -3; w = w / w.sum(-1, keepdims=True)      # the outer toes bend further back
        c, e = w @ s.K0, w @ s.K1; x, y = (P - c)[..., 0], (P - c)[..., 1]; t = e[..., 2]; u, v = np.cos(t), np.sin(t); return s._put(e[..., 0] + x * u + y * v - o, b, e[..., 1] + y * u - x * v)
    def local(s, P): return (np.asarray(P, float) - s.at0) @ s.ax.T / s.L      # back from the body to a, b, h. Right for a flat foot, and for the toes of any
    def tight(s, P): a, b, h = s.local(P).T; return 1 + 4 * np.exp(-((a - .36) ** 2 + (h - .03) ** 2) / .06 ** 2)[:, None] * (s.o['lift'] / 60)      # more points where the sole turns up behind the ball
    def tread(s, P, to): return to.rear(*s.local(P).T)      # the points P of this flat foot on the foot `to`, which is the same one with its heel up
    def bends(s, P):
        """For the points P of the flat foot: how much they belong to the toes, which stay on the ground, and to the leg above the ankle. The rest turns with the foot."""
        a, b, h = s.local(P).T; q = lambda t: (lambda c: c * c * (3 - 2 * c))(np.clip(t, 0, 1)); toe = q((a - BALL(b)[0] + .055) / .13); return toe, q((h + .28 * (a - .02) - .24) / .22) * (1 - toe)
    def joints(s): return [s._put(s.J[0], 0., s.J[1]).tolist(), s.ball.tolist(), s.front(.74, -.04, .04).tolist()]      # ankle, ball, toe tip
    def volumes(s, Limb, Egg, melt, carve, leg):
        """The leg that runs into its foot, and the five toes. leg: the shin, which goes on as the stem of the foot, one tube down to the ball. Where two volumes of the same
        size lie in each other, melt() swells them by a quarter of its distance. So there is one tube, and the rest melts into it over short distances."""
        L, side = s.L, s.ax[1]; lim = lambda R, step=1.2: Limb(R, side, step); heel, edge = lim(s.heel), lim(s.edge); pads = [lim(R, .8) for R in s.pads]; toes = [lim(R, .6) for R in s.toes]; hollow = lim(s.arch); bone = [Egg(c, (r * .75, r, r * 1.15)) for c, r in s.bones]; low = s.at0[2] + .006 * L
        def foot(p):
            d = melt(leg(p), heel(p), .15 * L); d = melt(d, edge(p), .13 * L); g = pads[0](p)
            for q in pads[1:]: g = melt(g, q(p), .030 * L)
            d = melt(d, g, .09 * L); d = carve(d, hollow(p), .07 * L) if s.o['arch'] > 0 else d
            for b in bone: d = melt(d, b(p), .07 * L)
            return carve(d, p[:, 2] - low, .05 * L)      # and it stands on the ground: what would hang lower is cut level
        return foot, toes
    # the net. ROWS turn from the ankle over the instep to the foot: (a, h) of the middle on the flat foot, and where their front looks, 0 forward, 90 up.
    # The first is the last ring of the leg, the last is the first ring of the foot; what is left open between them at the back is the heel, a net of its own like a ball.
    ROWS = ((-.030, .375, 4), (-.022, .325, 18), (.000, .265, 38), (.035, .215, 58), (.085, .175, 72)); RINGS = ((.145, .150, 80), (.20, .128, 85), (.25, .112, 88), (.30, .098, 90), (.345, .086, 92), (.385, .077, 94), (.42, .069, 95), (.45, .062, 94), (.478, .058, 93))
    def cast(s, F, c, D):                            # from c along every D to the skin
        x = np.linspace(0, .42 * s.L, 48); c = np.broadcast_to(c, D.shape); V = F((c[:, None] + D[:, None] * x[None, :, None]).reshape(-1, 3)).reshape(len(D), -1); j = np.maximum(np.argmax(V > 0, 1), 1); k = np.arange(len(D)); a, b = V[k, j - 1], V[k, j]; t = np.where(b > a, -a / np.where(b > a, b - a, 1), 0).clip(0, 1); return c + D * (x[j - 1] + (x[j] - x[j - 1]) * t)[:, None]
    def rings(s, F, rows, n=24):
        """Rings of n points round the foot: top 0..10 from the big toe to the little one, side 11, sole 12..22, side 23."""
        th = np.radians(360 / n * (np.arange(n) + 1)); R = []
        for a, h, u in rows:                         # near the ball the rings slant back towards the little toe, as the ball does
            u = np.radians(u); c = s.rear(a, 0., h); to = lambda x, y: unit(s.rear(a + .1 * x, 0., h + .1 * y) - c); k = .30 * np.clip((a - .18) / .22, 0, 1) * np.maximum(-np.cos(th), 0); R.append(s.cast(F, c, unit(-np.cos(th)[:, None] * s.ax[1] + np.sin(th)[:, None] * to(np.cos(u), np.sin(u)) - k[:, None] * to(1, 0))))
        return R
    def ball_of_heel(s, F, X, g):                    # the points X drawn together towards the tip of the heel, g of the way
        c, t = s.rear(-.085, .004, .125), unit(s.rear(-.17, .004, .085) - s.rear(-.085, .004, .125)); return s.cast(F, c, unit(unit(X - c) * (1 - g) + t * g))
    def root(s, i, t):                               # the middle of toe i, t of its length from its root, and its radius there
        Q = np.array(s.toes[i]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q[:, :3], axis=0), axis=1))]; return np.array([np.interp(t * l[-1], l, Q[:, j]) for j in range(5)])
    def last(s, n=24):
        """The ring in the webs: for every toe a point on its top and its sole, and a pair of points between two toes."""
        C = [s.root(i, s.web[i] - .10) for i in range(5)]; up, m = s.ax[2], s.ax[1]; B = [None] * n
        for i, c in enumerate(C): B[2 * i + 1] = c[:3] + up * c[4]; B[21 - 2 * i] = c[:3] - up * c[4]
        for i in range(1, 5): a, b = C[i - 1], C[i]; x = (a[:3] + m * a[3] + b[:3] - m * b[3]) / 2; B[2 * i] = x + up * .62 * (a[4] + b[4]) / 2; B[22 - 2 * i] = x - up * .62 * (a[4] + b[4]) / 2
        a, b = C[0], C[4]; B[0], B[22], B[23] = [a[:3] - m * a[3] * x + up * a[4] * y for x, y in ((.75, .66), (.75, -.66), (1, 0))]; B[10], B[12], B[11] = [b[:3] + m * b[3] * x + up * b[4] * y for x, y in ((.75, .66), (.75, -.66), (1, 0))]; return np.array(B)
