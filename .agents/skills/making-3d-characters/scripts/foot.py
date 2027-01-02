"""The bare foot: heel, heel cord, ankle bones, instep, arch, the ball of the foot and five toes, in any pose from flat to the tips of the toes.

  FIGURE['foot'] = dict(ankle=(14.6, -3.8, 43), size=73, lift=46)      see FOOT for the rest

Make the foot first and the shoe after it: a shoe takes its shape from the foot that stands in it. It is modelled flat on the ground, in
foot lengths: a forward (-.18 the heel, .80 the big toe, the ankle near 0), b to the little toe, h up. Then `lift` raises the heel. The foot turns
on its ball and the toes stay flat on the ground, so a foot in a high shoe, a foot on tiptoe and a foot in a flat shoe are one and the same foot.
A foot on tiptoe is not a flat foot that is turned. Its middle turns further than its heel, and its ankle stays as thin as it was."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
FOOT = dict(size=80., lift=0., turn=4., wide=1., slim=1., arch=1., toes=1., spread=1.)
#       ankle: the joint, in the middle of the leg and .205 of the length above the ground when flat, .50 at 45 degrees. lift: degrees the heel is up. turn: how far the toes point out. wide: the ball and the toes. slim: the ankle and the heel. toes: how long, spread: how far apart
unit = lambda v: np.asarray(v, float) / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
# The side view is drawn, not added up from balls: one closed line from the shin over the instep to the toes, under the ball, the arch and the heel, and up the heel cord. Every point of it has
# three places (a, h) in foot lengths: flat on the ground, and with the heel 45 and 60 degrees up. a is 0 under the ankle, .80 at the tip of the big toe. Standing, the foot is a wedge: from the crease
# of the ankle the instep falls in one hollow sweep to the toes, with no hump after the crease. Standing or on tiptoe, the cord runs from the calf into the heel in one line, and the heel is furthest back low
# down, a third of its height above the sole. On tiptoe the sole leaves the ground right behind the toes: it is round there, because the skin is stretched over the ball, and only the front of the ball touches the ground.
#        how round the foot is across there, and the three places
FRONT = ((.120, (.180, .80), (.487, 1.08), (.642, 1.14)), (.120, (.162, .55), (.470, .83), (.622, .89)), (.115, (.163, .45), (.478, .70), (.620, .70)), (.110, (.180, .400), (.492, .55), (.614, .55)), (.105, (.245, .342), (.510, .45), (.612, .45)), (.100, (.355, .264), (.523, .363), (.611, .345)),
         (.090, (.440, .216), (.534, .300), (.606, .270)), (.080, (.520, .172), (.547, .240), (.604, .215)), (.070, (.590, .139), (.568, .183), (.606, .165)), (.055, (.635, .114), (.605, .135), (.625, .128)), (.050, (.655, .075), (.645, .075), (.650, .075)))
SOLE = ((.045, (.635, .022), (.625, .022), (.630, .022)), (.045, (.560, .004), (.560, .004), (.565, .004)), (.050, (.495, .002), (.490, .006), (.500, .008)), (.055, (.420, .004), (.416, .030), (.436, .034)), (.060, (.355, .008), (.378, .072), (.408, .084)), (.060, (.295, .014), (.360, .125), (.397, .137)), (.065, (.230, .018), (.312, .200), (.380, .215)),
        (.070, (.140, .020), (.235, .268), (.330, .305)), (.075, (.040, .018), (.146, .318), (.257, .375)), (.080, (-.050, .014), (.065, .360), (.183, .434)), (.085, (-.125, .034), (.025, .402), (.145, .475)), (.090, (-.166, .075), (.008, .450), (.130, .525)), (.090, (-.183, .125), (.011, .505), (.133, .575)), (.085, (-.173, .190), (.035, .565), (.160, .625)),
        (.075, (-.148, .250), (.085, .612), (.210, .670)), (.070, (-.122, .315), (.145, .672), (.280, .725)), (.070, (-.100, .400), (.195, .742), (.347, .792)), (.085, (-.084, .490), (.222, .815), (.374, .855)), (.110, (-.077, .570), (.228, .880), (.380, .930)), (.120, (-.084, .670), (.220, .970), (.368, 1.01)), (.120, (-.104, .800), (.200, 1.08), (.342, 1.14)))
# The bones of the side view, down the shin into the ball (STEM) and back into the heel (HEEL): how wide the foot is there, to the big toe and to the little toe. slant: how far its outer half lies back, like the
# toes, fall: how much its top falls off to the little toe. Then how far it has turned at 45 and 60 degrees, and the three places.
STEM = ((.103, .103, 0, 0, 0, 0, (.040, .500), (.350, .796), (.494, .816)), (.106, .106, 0, 0, 14, 18, (.050, .385), (.362, .690), (.490, .705)), (.113, .113, 0, .02, 34, 44, (.100, .285), (.372, .560), (.486, .575)), (.128, .128, .15, .05, 50, 64, (.200, .205), (.398, .430), (.490, .430)),
        (.146, .146, .45, .13, 56, 72, (.320, .145), (.428, .290), (.494, .290)), (.166, .164, .85, .20, 52, 66, (.430, .105), (.456, .180), (.500, .180)), (.172, .172, 1, .24, 16, 20, (.540, .075), (.540, .078), (.545, .080)))
HEEL = ((.090, .090, 0, 0, 10, 12, (-.030, .420), (.270, .745), (.415, .775)), (.094, .094, 0, 0, 28, 38, (-.055, .285), (.200, .610), (.335, .655)), (.118, .118, 0, 0, 40, 53, (-.075, .145), (.118, .487), (.238, .548)), (.114, .114, 0, 0, 42, 56, (.045, .115), (.205, .400), (.320, .455)), (.112, .114, .05, .03, 48, 63, (.165, .105), (.290, .340), (.394, .370)))
JOINT = ((.030, .205), (.335, .501), (.487, .521))    # the ankle turns here: under the middle of the shin, as far from the ball of the foot in every pose, so a joint can do it
BALL = lambda b: (.485 - .55 * np.maximum(np.asarray(b, float) + .03, 0) ** 1.05, .055)      # where the toes bend: in a slanted line, further back at the little toe
#        root (a, b), where it ends, its half width, and where it comes out of the foot. Toes are short and full, not fingers: they come out late, lie close, and end round
TOES = (((.500, -.116), (.746, -.125), .054, .56), ((.500, -.030), (.748, -.034), .0340, .62), ((.475, .035), (.717, .032), .0315, .63), ((.445, .095), (.672, .093), .0295, .65), ((.405, .150), (.615, .151), .0285, .68))
def line(P, n=14):                                   # a smooth closed line through the points
    P = np.asarray(P, float); Q = np.concatenate([P[-1:], P, P[:2]]); t = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(Q[:, :2], axis=0), axis=1), 1e-6) ** .5)]; R = []
    for i in range(1, len(P) + 1):
        a, b, c, d = Q[i - 1:i + 3]; t0, t1, t2, t3 = t[i - 1:i + 3]; u = np.linspace(t1, t2, n, endpoint=False)[:, None]; A, B, C = (t1 - u) / (t1 - t0) * a + (u - t0) / (t1 - t0) * b, (t2 - u) / (t2 - t1) * b + (u - t1) / (t2 - t1) * c, (t3 - u) / (t3 - t2) * c + (u - t2) / (t3 - t2) * d; R.append((t2 - u) / (t2 - t1) * ((t2 - u) / (t2 - t0) * A + (u - t0) / (t2 - t0) * B) + (u - t1) / (t2 - t1) * ((t3 - u) / (t3 - t1) * B + (u - t1) / (t3 - t1) * C))
    return np.concatenate(R)
class Foot:
    """The left foot of the tables T. Limb and melt come from body.py."""
    def __init__(s, T, lift=None):
        o = T['foot']
        if not isinstance(o, dict):                  # tables of an older build: a path from the ankle to the toes
            A, E = np.array(o[0][0], float), np.array(o[-1][0], float); L = 1.16 * (A[1] - E[1] + o[-1][2]); u = float(np.degrees(np.arcsin(np.clip((A[2] - .02 * L - E[2] - .215 * L) / (.5 * L), 0, .9)))); o = dict(ankle=(A[0], A[1] - .03 * L, E[2] + L * (np.interp(u, [0, 45, 60], [.205, .501, .521]) - .035)), size=L, lift=u)
        s.o = o = {**FOOT, **o, **({} if lift is None else dict(lift=lift))}; s.L = o['size']; t = np.radians(o['turn']); s.ax = np.array([[np.sin(t), -np.cos(t), 0], [np.cos(t), np.sin(t), 0], [0, 0, 1.]]); s.pose(); s.at0 = np.zeros(3); s.at0 = np.array(o['ankle'], float) - s._put(s.J[0], 0., s.J[1]); w, k, L, q = o['wide'], o['slim'], s.L, o['lift'] / 60
        R = lambda rows: [(*s.rear(a, b, h), x * L, y * L) for a, b, h, x, y in rows]; s.shin(T['leg'])
        g = o['arch'] * (1 + .4 * q); s.arch = R([(.06, -.150 * w, -.004, .05, .028 * g), (.19, -.150 * w, .002, .095, .054 * g), (.32, -.150 * w, -.004, .05, .028 * g)])      # the hollow on the inner side
        s.cord = [R([(-.022, v * k, .48, .050, .050), (-.036, v * k, .39, .060, .060), (-.046, v * k, .30, .062, .062), (-.046, v * k, .21, .052, .050)]) for v in (-.161, .161)]      # the hollows beside the heel cord, behind the ankle bones
        s.bones = [(s.rear(.034, -.072 * k, .305), .060 * L), (s.rear(.006, .073 * k, .262), .057 * L)]      # the inner ankle bone is higher and further forward than the outer one
        s.pad = (s.front(.505 + .010 * q, -.110 * w, .058 + .010 * q), np.array([.050 * w, .062, .040]) * L)      # the ball of the big toe stands out on the inner side
        s.toes, s.web = [], []
        for i, ((a, b), (e, c), r, out) in enumerate(TOES):
            e = a + (e - a) * o['toes']; c = b + (c - b) + (c - .01) * .18 * (o['spread'] - 1); n = e - a; z = [(0, .070, 1.06, 1.02), (.40, .066, .99, .95), (.62, .059, .96, .87), (.84, .053, .99, .86), (1., .047, .90, .80)] if i == 0 else [(0, .066, .96, 1.2), (.40, .070, .96, 1.2), (.62, .066, .92, 1.16), (.84, .051, 1.0, 1.24), (1., .042, .96, 1.12)]
            s.toes.append([(*s.front(a + n * t_, (b + (c - b) * t_) * w, h_ * (1 if i < 4 else .94)), r * g * w * L, r * g * v * L) for t_, h_, g, v in z]); s.web.append(out)
        s.ankle, s.ball, s.tip = np.array(o['ankle'], float), s.front(BALL(-.02)[0], 0, .055), s.front(.76, -.07, .035); s.under = s.rear(-.11, 0, 0); s.draw()
    def shin(s, rows):
        """The leg of the tables and the ankle of the foot made one: the lowest part of the shin takes the place and the thickness of the ankle and runs into its own by the middle of the calf, and the ankle leans as the shin does."""
        L, k, z0 = s.L, s.o['slim'], s.o['ankle'][2]; R = np.array(sorted([(*c, *(r if len(r) > 1 else r * 2)) for c, *r in rows], key=lambda q: q[2])); z = R[:, 2]; at = lambda t: np.array([np.interp(t, z, R[:, j]) for j in range(5)]); t = z0 + .42 * L; was = at(t); c = s._put(s.J[0] + .012, 0., s.J[1] + .42); d = np.array([0, c[1] - was[1], 0, .104 * k * L - was[3], .119 * L - was[4]]); g = np.clip((z - t) / (1.1 * L), 0, 1); R = R + d * (1 - g * g * (3 - 2 * g))[:, None]
        s.x = (was[0] - s.o['ankle'][0]) / L, z, R[:, 0]; R = R[z > t]; s.leg = [tuple(q) for q in R[::-1]]; s.stem = [(was[0], c[1], z0 + v * L, .104 * k * L, .119 * L) for v in (.42, .20)]      # it goes on a little inside the foot
    def lean(s, h):                                  # how far the shin lies to the outside at h
        u, z, x = s.x; q = np.asarray(h, float) - s.J[1]; Z = s.o['ankle'][2] + q * s.L; return np.where(q < .42, u * (np.clip(q, 0, .42) / .42) ** 1.6, (np.interp(Z, z, x) - s.o['ankle'][0]) / s.L)
    def _put(s, a, b, h): return s.at0 + (np.multiply.outer(a, s.ax[0]) + np.multiply.outer(b, s.ax[1]) + np.multiply.outer(h, s.ax[2])) * s.L
    def front(s, a, b, h): return s._put(np.asarray(a, float), np.asarray(b, float), np.asarray(h, float))      # the toes: flat on the ground
    def pose(s):
        """Where the lines and the bones of the side view stand with the heel up as far as `lift` says. Between the three poses every place swings round the ball."""
        v = s.o['lift']; at = np.array([0, 45, 60.]); f = lambda y: np.interp(v, at, y) + max(v - 60, 0) * (y[2] - y[1]) / 15; A0, H0 = BALL(0.)
        def put(Q, p=0., q=0.): d = np.array(Q) - (A0, H0); r, t = np.hypot(*d.T), np.degrees(np.unwrap(np.arctan2(d[:, 1], -d[:, 0]))); r, t = f(r), np.radians(f(t)); return A0 - r * np.cos(t), H0 + r * np.sin(t), np.radians(f([0, p, q]))
        s.S, s.H = [np.array([put(q[6:], q[4], q[5]) for q in T]) for T in (STEM, HEEL)]; s.J = put(JOINT)[:2]; s.out = np.array([(*put(q[1:])[:2], q[0], u) for T, u in ((FRONT, 1.), (SOLE, 0.)) for q in T])
        flat = lambda T: np.array([q[6] for q in T]); many = lambda P, n: np.stack([np.interp(np.linspace(0, len(P) - 1, n), np.arange(len(P)), c) for c in np.asarray(P).T], 1)
        up = np.array([[0, .25], [0, .12]]); leg = flat(STEM)[:1]; toe = np.array([[.62, .05], [.70, .045], [.78, .04]]); s.K0 = np.concatenate([leg + up, many(flat(STEM), 25), many(flat(HEEL)[1:], 13), toe]); z = lambda P: np.c_[P, np.zeros(len(P))]; s.K1 = np.concatenate([s.S[:1] + z(up), many(s.S, 25), many(s.H[1:], 13), z(toe)])
        w = lambda T: np.array([q[:4] for q in T]); s.Kw = np.concatenate([w(STEM)[[0, 0]], many(w(STEM), 25), many(w(HEEL)[1:], 13), w(STEM)[[-1] * 3]])
    def draw(s):
        """The side view as a map, a to the front and h up: how deep a place lies inside the line, how round the edge nearest to it is, whether that is the top or the sole, and the width."""
        e = .006; top = max(s.out[0, 1], s.out[-1, 1]) + .25; A = np.concatenate([[(s.out[0, 0], top, .12, 1)], s.out, [(s.out[-1, 0], top, .12, 0)]]); C = line(A); x, y = np.arange(-.40, 1., e), np.arange(-.16, top, e); X, Y = np.meshgrid(x, y, indexing='ij'); P = np.stack([X.ravel(), Y.ravel()], 1); t = cKDTree(C[:, :2]); d, i = t.query(P)
        p, q = C[:, :2], np.roll(C[:, :2], -1, 0); inside = np.zeros(len(P), bool)
        for (ax, ay), (bx, by) in zip(p, q): inside ^= ((ay > P[:, 1]) != (by > P[:, 1])) & (P[:, 0] < (bx - ax) * (P[:, 1] - ay) / (by - ay if by != ay else 1) + ax)
        S = np.where(inside, -d, d).reshape(X.shape); N = np.c_[(q - np.roll(p, 1, 0))[:, 1], -(q - np.roll(p, 1, 0))[:, 0]]; N = unit(N); N *= 1 if s.look(S, x, y, p + .012 * N).mean() < s.look(S, x, y, p - .012 * N).mean() else -1      # N looks into the foot
        k = np.arange(.01, .2, .005); D = -np.stack([s.look(S, x, y, p + N * z) for z in k], 1); deep = np.maximum.accumulate(np.where(np.minimum.accumulate(D > k * .8, 1), D, 0), 1)[:, -1]; r = np.maximum(np.minimum(C[:, 2], .96 * np.maximum(deep, .02)), .02); m = np.arange(-12, 13); r = np.stack([np.roll(r, j) for j in m]).T @ np.exp(-(m / 6) ** 2) / np.exp(-(m / 6) ** 2).sum()      # never rounder than the foot is thick
        g = cKDTree(p[C[:, 3] > .5]).query(P)[0]; h = cKDTree(p[C[:, 3] <= .5]).query(P)[0]; z = ((P[:, None] - s.K1[None, :, :2]) ** 2).sum(-1) + .002; z = z ** -2.; z /= z.sum(1, keepdims=True); s.map = (x[0], y[0], e, [gaussian_filter(S, 1.), *(gaussian_filter(v.reshape(X.shape), g_) for v, g_ in zip((r[i], h / (g + h + 1e-6), *(z @ s.Kw).T), (2, 3, 5, 5, 4, 4)))])
    def look(s, S, x, y, p): return map_coordinates(S, [(p[:, 0] - x[0]) / (x[1] - x[0]), (p[:, 1] - y[0]) / (y[1] - y[0])], order=1, mode='nearest')
    def solid(s, P):
        """The foot without its toes: negative inside, about the distance outside, in units. Every place has its depth in the side view and its share of the width there, and the two close like an oval."""
        a, b, h = s.local(P).T; b = b - s.lean(h); x0, y0, e, M = s.map; at = lambda m, a: map_coordinates(m, [(a - x0) / e, (h - y0) / e], order=1, mode='nearest'); w, k = s.o['wide'], s.o['slim']; b = b / (k + (w - k) * np.clip(at(M[5], a) * 1.2, 0, 1)); a = a + at(M[5], a) * .55 * ((b + .03 + np.hypot(b + .03, .10)) / 2 - .025); off = np.maximum(np.abs(a - x0 - .7) - .69, 0) + np.maximum(y0 - h, 0)
        d = at(M[0], a) + at(M[6], a) * at(M[2], a) * ((b + np.hypot(b, .14)) / 2 - .05); r = at(M[1], a); W = np.where(b < 0, at(M[3], a), at(M[4], a)); u = np.maximum(1 + d / r, 0); v = np.abs(b) / W; n = 2.15; q = np.maximum((u ** n + v ** n) ** (1 / n), 1e-3); return ((q - 1) / np.maximum(np.hypot((u / q) ** (n - 1) / r, (v / q) ** (n - 1) / W), 1.) + off) * s.L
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
        """The leg that runs into its foot, and the five toes. leg: the shin. Above the ankle the one passes into the other, so neither swells where they lie in each other."""
        L, side = s.L, s.ax[1]; lim = lambda R, step=1.2: Limb(R, side, step); toes = [lim(R, .6) for R in s.toes]; hollow = lim(s.arch); cord = [lim(R, .8) for R in s.cord]; bone = [Egg(c, (r * .62, r, r * 1.2)) for c, r in s.bones]; pad = Egg(*s.pad); low = s.at0[2] + .003 * L; z0 = s.at0[2] + (s.J[1] + .30) * L
        def foot(p):
            g = np.clip((p[:, 2] - z0) / (.30 * L), 0, 1); g = g * g * (3 - 2 * g); d = np.zeros(len(p)); i = g > 0; d[i] = g[i] * leg(p[i]); i = g < 1; d[i] += (1 - g[i]) * s.solid(p[i]); i = np.flatnonzero(g < .5); q, e = p[i], d[i]
            if len(i):
                e = melt(e, pad(q), .07 * L); e = carve(e, hollow(q), .07 * L) if s.o['arch'] > 0 else e
                for c in cord: e = carve(e, c(q), .13 * L)
                for b in bone: e = melt(e, b(q), .11 * L)
                d[i] = carve(e, q[:, 2] - low, .012 * L)      # and it stands on the ground
            return d
        return foot, toes
    # the net. ROWS turn from the ankle over the instep to the foot: (a, h) of the middle on the flat foot, and where their front looks, 0 forward, 90 up.
    # The first is the last ring of the leg, the last is the first ring of the foot; what is left open between them at the back is the heel, a net of its own like a ball.
    ROWS = ((-.010, .400, 4), (.000, .340, 18), (.020, .275, 38), (.055, .215, 58), (.100, .170, 72)); RINGS = ((.155, .150, 80), (.21, .135, 84), (.265, .120, 87), (.315, .107, 89), (.365, .096, 91), (.41, .086, 93), (.455, .077, 94), (.50, .068, 94), (.545, .060, 93))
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
