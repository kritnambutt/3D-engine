"""The bare foot: heel, heel cord, ankle bones, instep, arch, the ball of the foot and five toes, in any pose from flat to the tips of the toes.

  FIGURE['foot'] = dict(ankle=(17.2, -1, 46), size=80, lift=37)      see FOOT for the rest

Make the foot first and the shoe after it: a shoe takes its shape from the foot that stands in it. It is modelled flat on the ground, in
foot lengths: a forward from the ankle (-.22 the heel, .78 the big toe), b to the little toe, h up. Then `lift` raises the heel. The foot turns
on its ball and the toes stay flat on the ground, so a foot in a high shoe, a foot on tiptoe and a foot in a flat shoe are one and the same foot."""
import numpy as np
FOOT = dict(size=80., lift=0., turn=4., wide=1., slim=1., arch=1., toes=1., spread=1., give=.24)
#       lift: degrees the heel is up. give: how much of that the middle of the foot takes. turn: how far the toes point out. wide: the ball and the toes. slim: the ankle and the heel. toes: how long, spread: how far apart
unit = lambda v: np.asarray(v, float) / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
JOINT = (.055, 0., .325)                               # the ankle turns here: inside the foot, a little in front of the middle of the leg, so that the shin and the instep become one line on tiptoe
BALL = lambda b: (.485 - .55 * np.maximum(np.asarray(b, float) + .03, 0) ** 1.05, .055)      # where the toes bend: in a slanted line, further back at the little toe
#        root (a, b), where it ends, and its half width; the toes lie like the fingers of a hand, the big one thicker and on its own
TOES = (((.500, -.118), (.775, -.122), .053), ((.500, -.031), (.762, -.031), .0325), ((.475, .033), (.720, .036), .0305), ((.445, .094), (.668, .099), .0295), ((.405, .152), (.600, .157), .0295))
class Foot:
    """The left foot of the tables T. Limb and melt come from body.py."""
    def __init__(s, T, lift=None):
        o = T['foot']
        if not isinstance(o, dict):                  # tables of an older build: a path from the ankle to the toes
            A, E = np.array(o[0][0], float), np.array(o[-1][0], float); L = 1.16 * (A[1] - E[1] + o[-1][2]); o = dict(ankle=(A[0], A[1] - .03 * L, A[2] - .02 * L), size=L, lift=float(np.degrees(np.arcsin(np.clip((A[2] - .02 * L - E[2] - .215 * L) / (.5 * L), 0, .9)))))
        s.o = o = {**FOOT, **o, **({} if lift is None else dict(lift=lift))}; s.L = o['size']; t, r = np.radians([o['turn'], o['lift']]); s.ax = np.array([[np.sin(t), -np.cos(t), 0], [np.cos(t), np.sin(t), 0], [0, 0, 1.]]); s.c, s.s = np.cos(r), np.sin(r); s.at0 = np.zeros(3); s.at0 = np.array(o['ankle'], float) - s.rear(*JOINT) + (JOINT[0] * s.ax[0] + (JOINT[2] - .27) * s.ax[2]) * s.L; w, k, L = o['wide'], o['slim'], s.L
        R = lambda rows: [(*s.rear(a, b * w, h), x * w * L, y * L) for a, b, h, x, y in rows]; G = lambda rows: [(*s.front(a, b * w, h), x * w * L, y * L) for a, b, h, x, y in rows]; H = lambda rows: [(*s.rear(a, b * k, h), x * k * L, y * L) for a, b, h, x, y in rows]; u = .05 * (o['arch'] - 1)
        q0, q1 = s.rear(-.050, 0, .54), s.rear(-.108, .002, .17); cord = [(*(q0 + (q1 - q0) * t), x * k * L, y * L) for t, x, y in ((0, .050, .050), (.25, .050, .054), (.5, .058, .064), (.75, .076, .082))]      # the cord behind the ankle runs straight from the calf to the heel, whatever the foot does
        s.heel = cord + H([(-.108, .002, .17, .098, .100), (-.103, .004, .134, .114, .110), (-.03, .008, .121, .112, .100)])
        s.core = H([(-.005, 0, .36, .096, .110), (.045, -.004, .275, .104, .122)]) + R([(.12, -.008, .208, .112, .121), (.20, -.006, .166 + u, .124, .126), (.29, 0, .130 + u, .142, .112), (.37, .006, .110, .158, .094), (.44, .012, .094, .168, .079), (.49, .012, .083, .168, .069)])
        s.edge = R([(-.04, .045, .070, .060, .068), (.08, .078, .066, .062, .064), (.20, .104, .060, .060, .058), (.31, .128, .064, .056, .052), (.40, .143, .061, .050, .046)])      # the outer edge stands on the ground
        s.pads = [[(*s.front(a, b * w, h), x * L, y * L) for a, b, h, x, y in Q] for Q in (((.425, -.102, .068, .066, .058), (.475, -.112, .067, .070, .060), (.520, -.112, .063, .062, .056)), ((.440, -.03, .060, .05, .048), (.495, -.026, .056, .054, .047)), ((.425, .035, .060, .05, .046), (.470, .037, .055, .05, .045)), ((.395, .092, .059, .05, .045), (.440, .095, .055, .05, .044)), ((.355, .146, .059, .048, .045), (.400, .152, .055, .048, .043)))]
        s.arch = R([(.07, -.160, -.008, .05, .03 * o['arch']), (.20, -.155, -.006, .088, .052 * o['arch']), (.34, -.150, -.008, .05, .03 * o['arch'])])      # the hollow on the inner side
        s.bones = [(s.rear(.022, -.098 * k, .300), .050 * L), (s.rear(-.040, .098 * k, .248), .046 * L)]      # the inner ankle bone is higher and further forward than the outer one
        s.toes, s.web = [], []
        for i, ((a, b), (e, c), r) in enumerate(TOES):
            e = a + (e - a) * o['toes']; c = b + (c - b) + (c - .01) * .18 * (o['spread'] - 1); n = e - a; z = [(0, .070, 1.0), (.30, .064, .95), (.55, .056, .97), (.80, .047, 1.08), (.93, .043, .88)] if i == 0 else [(0, .072, 1.0), (.28, .078, .98), (.52, .070, .97), (.78, .037, 1.07), (.90, .031, .90)]
            q = [(*s.front(a + n * t_, (b + (c - b) * t_) * w, h_ * (1 if i < 4 else .93)), r * g * w * L, r * g * L * (.84 if i == 0 else .98)) for t_, h_, g in z]; tip = np.array(q[-1][:3]); d = unit(tip - np.array(q[-2][:3])); s.toes.append(q); s.web.append((.45, .50, .52, .54, .56)[i])
        s.ankle, s.ball, s.tip = np.array(o['ankle'], float), s.front(BALL(-.02)[0], 0, .055), s.front(.76, -.07, .035); s.under = s.rear(-.11, 0, 0)
    def _put(s, a, b, h): return s.at0 + (np.multiply.outer(a, s.ax[0]) + np.multiply.outer(b, s.ax[1]) + np.multiply.outer(h, s.ax[2])) * s.L
    def front(s, a, b, h): return s._put(np.asarray(a, float), np.asarray(b, float), np.asarray(h, float))      # the toes: flat on the ground
    def rear(s, a, b, h):
        """The rest. On tiptoe it turns on its ball, its middle gives a little so that the heel rises less than the front of the foot, and what is above the ankle stays with the leg."""
        a, h = np.asarray(a, float), np.asarray(h, float); th, fl = np.radians(s.o['lift']), s.o['give']; q = np.clip((h - .24) / .24, 0, 1); q = q * q * (3 - 2 * q); m = np.clip((.36 - a) / .30, 0, 1); m = np.maximum(m * m * (3 - 2 * m), q)
        for (x0, y0), t in (((JOINT[0], JOINT[2]), th * (1 - fl) * q), ((.21, .10), th * fl * m)): x, y = a - x0, h - y0; a, h = x0 + x * np.cos(t) - y * np.sin(t), y0 + y * np.cos(t) + x * np.sin(t)
        a0, h0 = BALL(b); a, h = a - a0, h - h0; return s._put(a0 + a * s.c + h * s.s, np.asarray(b, float), h0 + h * s.c - a * s.s)
    def local(s, P): return (np.asarray(P, float) - s.at0) @ s.ax.T / s.L      # back from the body to a, b, h. Right for a flat foot, and for the toes of any
    def tread(s, P, to):                             # the points P of this flat foot on the foot `to`, which is the same one with its heel up
        a, b, h = s.local(P).T; a0 = BALL(b)[0]; f, r = to.front(a, b, h), to.rear(a, b, h); q = np.clip((a0 + .075 - a) / .13, 0, 1); w = (q * q * (3 - 2 * q))[:, None]
        t = np.radians(to.o['lift']) * w[:, 0]; x, y = a - a0, h - .055; m = to.front(a0 + x * np.cos(t) + y * np.sin(t), b, .055 + y * np.cos(t) - x * np.sin(t)); return np.where(w < 1, m, r)      # between toes and foot they turn by a part of the angle
    def bends(s, P):
        """For the points P of the flat foot: how much they belong to the toes, which stay on the ground, and to the leg above the ankle. The rest turns with the foot."""
        a, b, h = s.local(P).T; q = lambda t: (lambda c: c * c * (3 - 2 * c))(np.clip(t, 0, 1)); toe = q((a - BALL(b)[0] + .055) / .13); return toe, q((h + .28 * (a - .02) - .24) / .22) * (1 - toe)
    def joints(s): return [s.rear(*JOINT).tolist(), s.ball.tolist(), s.front(.74, -.04, .04).tolist()]      # ankle, ball, toe tip
    def volumes(s, Limb, Egg, melt, carve, leg):
        """The leg that runs into its foot, and the five toes."""
        L, side = s.L, s.ax[1]; lim = lambda R, step=1.2: Limb(R, side, step); heel, core, edge = lim(s.heel), lim(s.core), lim(s.edge); pads = [lim(R, .8) for R in s.pads]; toes = [lim(R, .6) for R in s.toes]; hollow = lim(s.arch); bone = [Egg(c, (r * .75, r, r * 1.15)) for c, r in s.bones]
        def sole(p):
            d = melt(core(p), edge(p), .10 * L); g = pads[0](p)
            for q in pads[1:]: g = melt(g, q(p), .030 * L)
            d = melt(d, g, .05 * L); return carve(d, hollow(p), .05 * L) if s.o['arch'] > 0 else d
        def foot(p):
            d = melt(leg(p), sole(p), .11 * L); d = melt(d, heel(p), .10 * L)
            for b in bone: d = melt(d, b(p), .05 * L)
            return d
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
