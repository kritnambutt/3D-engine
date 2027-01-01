"""The head, on the same skin as the body: skull, brow, hollows with real sockets for the eyes, nose, lips, chin, jaw and ears.

  T['head'] = cartoon(E, M, chin=, crown=, front=, face=[(z, half width)...])   the usual way: a cartoon head from where things are in the front view
  T['head'] = dict(rows=[(z, half width, front y, back y, y of the widest place)...]   or every line by hand, from the chin to the crown
                   nose=[(z, y)...]       the middle line of the face from the side
                   muzzle=[(z, y)...]     the same line without the nose: how far the mouth is pulled forward out of the cheeks
                   eye=E, mouth=M         the same numbers as in job.json: where the eyes and the mouth are
                   ears=dict(y, z, size, out), form=dict(...))
  body.Body(T) lets it grow out of the neck. H = B.head:
  H.at(x, z)                              y of the face there, for everything that lies on it or behind it
  H.keys(B)                               how the skin moves in every expression

form (1 is the usual strength, 0 leaves it out): brow the ridge over the eye, hollow the dip round the eye and beside the nose, ball the eyeball under the lids, cheek, lips, chin.

The net is always the same: loops run round the eyes, the mouth and the ears. So every head has the same points in the same order."""
import numpy as np
from body import sm, unit, melt, curve
FORM = dict(brow=1., hollow=1., ball=1., cheek=1., lips=1., chin=1.)
M = 40                                               # points in a ring, as many as the trunk has
def table(rows):                                     # a smooth curve through rows (key, values...), never beyond them
    t = np.array(sorted(map(tuple, rows)), float); x, y = t[:, 0], t[:, 1:]; h = np.diff(x)[:, None]; m = np.diff(y, axis=0) / h; d = np.zeros_like(y); ok = m[:-1] * m[1:] > 0; a, b = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
    d[1:-1] = np.where(ok, (a + b) / (a / np.where(ok, m[:-1], 1) + b / np.where(ok, m[1:], 1)), 0); d[0], d[-1] = m[0], m[-1]
    def f(q):
        q = np.clip(np.asarray(q, float), x[0], x[-1]); i = np.clip(np.searchsorted(x, q, side='right') - 1, 0, len(x) - 2); u = ((q - x[i]) / h[i, 0])[..., None]; H = h[i]; return (2 * u ** 3 - 3 * u ** 2 + 1) * y[i] + (u ** 3 - 2 * u ** 2 + u) * H * d[i] + (3 * u ** 2 - 2 * u ** 3) * y[i + 1] + (u ** 3 - u ** 2) * H * d[i + 1]
    return f
def bell(v, w): return np.exp(-(np.asarray(v, float) / w) ** 2)
# a ring inside an opening: f -> (how wide against the opening, how deep behind its edge)
SOCKET = np.array([(0, 1., 0.), (-.1, 1.0, .55), (-.3, 1.05, 1.5), (-.55, 1.10, 4.4), (-.8, .84, 7.6), (-1, .4, 8.4)])
POCKET = np.array([(0, 1., 0.), (-.1, 1.0, .5), (-.3, 1.02, 1.6), (-.55, .98, 5.), (-.8, .8, 9.), (-1, .4, 10.)])
# the ear from its root over the back and the rim into the shell: (size against the outline, how far out)
EAR = np.array([(0, .66, 0.), (.12, .84, 1.0), (.25, .98, 2.3), (.36, 1.02, 3.3), (.46, .965, 3.95), (.56, .85, 3.5), (.66, .74, 2.9), (.76, .62, 3.35), (.88, .46, 2.3), (1., .34, 1.1)])
RIM = np.array([(-.21, 0), (-.20, .16), (-.16, .33), (-.05, .47), (.10, .50), (.24, .43), (.32, .28), (.33, .10), (.29, -.07), (.21, -.22), (.125, -.34), (.06, -.435), (-.025, -.485), (-.11, -.44), (-.165, -.31), (-.19, -.14)])

# A cartoon head from the side. Shares of the height from the chin (0) to the crown (1); forward of the forehead is +. It is not a small real head: the skull is low and round,
# the bridge of the nose dips in between the eyes, the nose juts out at once below them, and the lips stand on a muzzle in front of the cheeks. The hair makes the head big, not the skull.
AT = dict(mouth=.175, nose=.32, eye=.41)             # where the lip line, the tip of the nose and the middle of the eyes lie in these tables
LINE = [(0, -.072), (.012, -.050), (.03, -.030), (.055, -.016), (.10, -.005), (.13, .002), (.15, .013), (.172, .026), (.195, .043), (.225, .047), (.25, .052), (.28, .064), (.30, .079), (.318, .092), (.333, .080), (.35, .050), (.372, .010), (.395, -.011), (.43, -.015), (.50, -.010), (.56, -.002), (.63, .003), (.70, -.003), (1, -.45)]
MUZZLE = [(0, -.072), (.012, -.050), (.03, -.030), (.055, -.016), (.10, -.005), (.13, .002), (.15, .013), (.172, .026), (.195, .043), (.225, .046), (.25, .043), (.28, .035), (.32, .018), (.36, -.002), (.395, -.013), (.43, -.015), (.50, -.010), (.56, -.002), (.63, .003), (.70, -.003), (1, -.45)]
CHEEK = [(0, -.080), (.012, -.066), (.03, -.052), (.055, -.043), (.10, -.037), (.172, -.035), (.25, -.030), (.32, -.023), (.395, -.016), (.43, -.014), (.50, -.010), (.56, -.002), (.63, .003), (.70, -.003), (.75, -.016), (.80, -.040), (.85, -.078), (.90, -.128), (.925, -.162), (.95, -.205), (.975, -.270), (.99, -.345), (1, -.455)]
BACK = [(0, .14), (.012, .21), (.03, .27), (.055, .34), (.08, .41), (.10, .48), (.14, .56), (.18, .61), (.22, .64), (.27, .67), (.32, .70), (.40, .755), (.50, .797), (.60, .811), (.70, .811), (.75, .800), (.80, .778), (.85, .745), (.90, .702), (.925, .672), (.95, .635), (.975, .582), (.99, .53), (1, .475)]
WIDEST = [(0, .12), (.03, .20), (.055, .26), (.08, .33), (.11, .40), (.16, .435), (.25, .45), (.40, .465), (.60, .47), (1, .465)]
SKULL = [(.50, .965), (.56, .99), (.62, 1.), (.68, .995), (.74, .96), (.80, .895), (.85, .81), (.90, .69), (.94, .55), (.97, .39), (.985, .275), (.996, .14), (1, .02)]
def cartoon(E, M, chin, crown, front, face, wide=None, muzzle=1., nose=1., **more):
    """The tables of a cartoon head. chin, crown: heights. Put the crown where the SKULL ends, about 1/6 of the head below the top of the hair. front: y of the forehead.
    face: (z, half width) of the face in the front view, from the chin up to the eyes. wide: half width of the skull (default .37 of its height).
    muzzle, nose: how far the mouth and the nose stand out (1 is the usual). more: ears=, form=, and any table of Head to replace."""
    H = crown - chin; h = (E['z'] - chin) / AT['eye']; zn = M.get('nose', M['z'] + 7) + .02 * H; at = lambda q: np.interp(q, [0, AT['mouth'], AT['nose'], AT['eye'], 1], [chin, M['z'], zn, E['z'], crown]); wide = wide or .37 * H; face = sorted(map(tuple, face)); q = lambda T, t: table(T)(t)[..., 0]
    R = sorted([(z, w) for z, w in face] + [(at(a), wide * b) for a, b in SKULL if at(a) > face[-1][0] + 2]); Z = np.array([z for z, _ in R]); W = table(R); Z = np.unique(np.r_[Z, [at(a) for a, _ in CHEEK]].round(3)); Z = Z[np.r_[True, np.diff(Z) > .25]]; Z[-1] = crown; t = np.interp(Z, at(np.linspace(0, 1, 400)), np.linspace(0, 1, 400))
    line = lambda T, by: [(float(at(a)), float(front - H * q(CHEEK, a) - h * by * (b - q(CHEEK, a)))) for a, b in T]; m = line(MUZZLE, muzzle); n = [(z, y - h * nose * (b - q(MUZZLE, a))) for (z, y), (a, b) in zip([(float(at(a)), float(np.interp(at(a), *np.array(m).T))) for a, _ in LINE], LINE)]
    v = np.linspace(0, 1, 1200); zz = np.interp(v, t, Z); V = np.stack([W(zz)[:, 0], front - H * q(CHEEK, v), front + H * q(BACK, v), front + H * q(WIDEST, v)], 1); g = .03 * np.minimum(1, np.minimum(v / .10, (1 - v) / .14)) + 1e-5          # evened out, or every row of the tables shows as a band across the grey cheek
    u = (1 - np.cos(np.linspace(0, np.pi, 90))) / 2; i = np.searchsorted(v, u).clip(0, 1199); K = np.exp(-((v[None] - v[i, None]) / g[i, None]) ** 2 / 2); V = K @ V / K.sum(1, keepdims=True); k = np.r_[True, np.diff(zz[i]) > .02]
    return {**dict(rows=[(float(z), *map(float, a)) for z, a in zip(zz[i][k], V[k])], nose=n, muzzle=m, eye=E, mouth=M), **more}

class Head:
    def __init__(s, T, neck=None):
        H = T['head']; s.T, s.neck = H, neck; R = sorted(map(tuple, H['rows'])); s.t = table(R); s.n = table(H['nose']); s.z0, s.z1 = R[0][0], R[-1][0]; s.E, s.Mo = H['eye'], H['mouth']; s.m = table(H['muzzle']) if 'muzzle' in H else None; s.form = {**FORM, **H.get('form', {})}; s.ear = {**dict(y=3., z=None, size=16.5, out=1.), **H.get('ears', {})}; s.k = (s.E['z'] - s.z0) / 34.5; N = np.array(sorted(map(tuple, H['nose']))); N = N[(N[:, 0] > s.Mo['z'] + 4 * s.k) & (N[:, 0] < s.E['z'])]; s.tip = float(N[N[:, 1].argmin(), 0])          # the height of the tip of the nose
        import eyes, mouth; s.eye, s.mouth = eyes.Eye(s.E), mouth.Mouth(s.Mo); z = np.linspace(s.z0, s.z1, 300); g = np.gradient(s.t(z), z, axis=0); s.zg, s.g = z, 1 / np.sqrt(1 + ((np.abs(g[:, 0]) + np.abs(g[:, 2] - g[:, 1]) / 2) / 2) ** 2)
        if s.ear['z'] is None: s.ear['z'] = s.E['z'] - 8.4 * s.k
        u = s.eye.lines('open')['up']; s.b = None; yi, yo = s.at(u[[0, -1], 0], u[[0, -1], 1]); s.b = (*u[[0, -1], 0], float(yi), float(yo - yi))
    # ---------- the shape ----------
    def relief(s, x, z):
        """How far the face stands out (+) or in (-) from the plain oval of `rows`."""
        x = np.abs(x); E, F, k = s.E, s.form, s.k; w, h = E['w'], E['h']; e = s.eye; ln = e.lines('open'); u = np.clip((x - E['x']) / w, -.6, .7); zb = np.interp(x, ln['brow'][:, 0], ln['brow'][:, 1]); zn = s.Mo.get('nose', s.Mo['z'] + 7); f = s.t(z)[..., 1]
        wide = np.interp(z, [s.z0, s.Mo['z'] - 4 * k, s.Mo['z'] + 3 * k, zn - 1.5 * k, zn + 1.5 * k, zn + 7 * k, E['z'], E['z'] + 9 * k, E['z'] + 20 * k], np.array([5.5, 6., 6., 3.7, 2.7, 2.2, 2.6, 5., 9.]) * k); n = s.n(z)[..., 0]; m = f if s.m is None else s.m(z)[..., 0]; up = 1 - sm(E['z'] + 18 * k, E['z'] + 30 * k, z)
        r = (m - n) * bell(x, wide) * up
        if s.m is not None: r = r + (f - m) * np.exp(-np.abs(x / np.interp(z, [s.z0, s.Mo['z'] - 9 * k, s.Mo['z'], zn, E['z']], np.array([6.5, 7.2, 7.4, 7.0, 4.5]) * k)) ** 2.3) * up          # the muzzle: a soft block that carries both lips, so the mouth runs back round it and shows from the side
        r = r + F['brow'] * k * 1.5 * bell(z - zb + .6 * k, 3.4 * k) * sm(1.5 * k, 8 * k, x) * sm(E['x'] + w * .95, E['x'] + w * .45, x)                                   # the ridge that carries the eyebrow
        d = np.hypot((x - E['x']) / (w * .92), (z - E['z'] - .10 * h) / (h * 1.08)); r = r - F['hollow'] * k * 2.1 * np.exp(-d ** 2.8)                                                   # the basin the eye lies in, wider than the eye
        r = r - F['hollow'] * k * 1.9 * bell(np.hypot((x - (E['x'] - w * .60)) / (.27 * w), (z - E['z'] - .30 * h) / (.60 * h)), 1.)                                                     # deepest beside the nose, under the brow
        r = r - F['hollow'] * k * .9 * sm(E['x'] + .22 * w, E['x'] + .72 * w, x) * bell(z - E['z'], .75 * h)                                                                           # the outer corner runs back, so the eye shows from the side
        r = r + F['cheek'] * k * 1.0 * bell(np.hypot((x - E['x'] - .5 * k) / (8.5 * k), (z - E['z'] + 13.5 * k) / (6.2 * k)), 1.)
        q = s.Mo['w'] / 14.4; zl = s.mouth.middle(x); v = z - zl
        r = r + F['lips'] * k * (1.05 * bell(v - 1.9 * q, 1.5 * q) * bell(x, 5.6 * q) + 1.15 * bell(v + 2.1 * q, 1.55 * q) * bell(x, 4.6 * q) - .5 * bell(v, 1.1 * q) * sm(7.2 * q, 4.6 * q, x) - .35 * bell(v + 5.1 * q, 1.5 * q) * bell(x, 5. * q) - .35 * bell(v - 4.6 * q, 1.6 * q) * bell(x, 1.5 * q) - .7 * bell(np.hypot(x - 7.6 * q, v), 1.5 * q))
        r = r + F['chin'] * k * .5 * bell(np.hypot(x / (5.4 * k), (z - s.z0 - 3.4 * k) / (3. * k)), 1.)
        if s.b is None: return r
        xi, xo, yi, d = s.b; t = np.clip((x - xi) / (xo - xi), 0, 1.15); y = yi + d * t ** 6.5 - .12 * (z - E['z'])                                                                     # the lids lie on an eyeball: it looks straight ahead over the whole iris and turns to the side only behind it, so from the side the iris is a narrow sliver in front of the white
        v = (z - E['z'] - .02 * h) / (.52 * h + .5 * k); m = F['ball'] * sm(1.85, 1.12, np.hypot((x - (xi + xo) / 2) / (.5 * (xo - xi) + .5 * k), np.where(v < -1, .5 * v - .5, v))) * sm(xo + 1.6 * k, xo - .4 * k, x); return r + m * (s.oval(x, z) - y - r)
    def oval(s, x, z): w, f, b, c = np.moveaxis(s.t(z), -1, 0); p = s.power(z); return c + (f - c) * (1 - np.clip(np.abs(x) / np.maximum(w, .01), 0, 1) ** p) ** (1 / p)
    def on(s, P, gap=0.):
        """The points P brought onto the skin of the skull, gap above it, each straight towards the upright middle of the head."""
        P = np.array(P, float); z = np.minimum(P[..., 2], s.z1 - 1.); w, f, b, c = np.moveaxis(s.t(z), -1, 0); x, y = P[..., 0], P[..., 1] - c; r = np.where(y < 0, c - f, b - c); e = np.where(y < 0, s.power(z), 2.2); u = ((np.abs(x) / w) ** e + (np.abs(y) / r) ** e) ** (1 / e); l = np.maximum(np.hypot(x, y), 1e-6); q = 1 / np.maximum(u, 1e-6) + gap / l; return np.stack([x * q, c + y * q, z], -1)
    def power(s, z): return 2.05 + .75 * np.clip((z - s.z0) / (s.E['z'] + 21 * s.k - s.z0), 0, 1)
    def at(s, x, z):
        x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); c = s.t(z)[..., 3]; y = s.oval(x, z); return y - s.relief(x, z) * sm(c - 2, c - 14 * s.k, y)
    def lip(s, x, z, kind, f=0.):
        """y of the edge of the mouth. Round mouths (POUT in mouth.py) push the lips forward into one ring, or the upper lip hides half of the hole from the side."""
        from mouth import POUT; a = POUT.get(kind, 0.) * (1 - np.clip(f, 0, 1)) ** 2; y = s.at(x, z); return y + a * (s.at(x, np.full(np.shape(x), s.Mo['z'] + 1. * s.k)) - y)
    def side(s, y, z): w, f, b, c = np.moveaxis(s.t(np.asarray(z, float)), -1, 0); d = np.asarray(y, float) - c; r = np.where(d < 0, c - f, b - c); p = np.where(d < 0, s.power(z), 2.2); return w * (1 - np.clip(np.abs(d) / r, 0, 1) ** p) ** (1 / p)
    def __call__(s, p):
        z = np.clip(p[:, 2], s.z0, s.z1); w, f, b, c = s.t(z).T; x = p[:, 0]; y = p[:, 1] + s.relief(x, z) * sm(c - 2, c - 14 * s.k, p[:, 1]) - c; r = np.where(y < 0, c - f, b - c); e = np.where(y < 0, s.power(z), 2.2); l = np.hypot(x, y); u = ((np.abs(x) / w) ** e + (np.abs(y) / r) ** e) ** (1 / e); d = np.where(u > .03, l - l / np.maximum(u, .03), -np.minimum(w, r)) * np.interp(z, s.zg, s.g); v = np.maximum(s.z0 - p[:, 2], p[:, 2] - s.z1); return np.minimum(np.maximum(d, v), 0) + np.hypot(np.maximum(d, 0), np.maximum(v, 0))
    # ---------- the net ----------
    def net(s, ring, put, F, lid, mark):
        """Goes on from a ring of the neck. put(points, section) gives numbers, mark[number] = (what, ring, cos, sin) says what a point belongs to."""
        E, Mo, k = s.E, s.Mo, s.k; e0, e1 = E['z'] - .80 * E['h'], E['z'] + .94 * E['h']; zm = Mo['z']; q = Mo['w'] / 14.4; zn = s.tip; c = s.z0; lo = zm - 4.8 * q; hi = zm + 4.3 * q
        front = [(c + 2.8 * k, .10), (c + 2.9 * k, .38), (c + .7 * k, .68), c + 2.2 * k, *np.linspace(c + 2.2 * k, lo, 4)[1:], zm, hi, (hi + zn) / 2, zn, zn + 2. * k, (zn + 2. * k + e0) / 2, *np.linspace(e0, e1, 7), *(e1 + (s.z1 - e1) * np.array([.08, .172, .288, .42, .56, .705]))]; n = len(front); ez = s.ear['z']; H_ = s.ear['size']
        up = lambda a, b, m: list(np.linspace(a, b, m + 1)[1:]); top = front[-1]
        side = [*(c + k * np.linspace(1.6, 15, 8)), ez - .50 * H_]; side += up(side[-1], ez + .50 * H_, 5); side += up(side[-1], top - 1.5 * k, n - len(side)); back = [c + 3.4 * k, c + 6.4 * k, c + 9.4 * k, c + 12.6 * k, c + 15.8 * k]; back += up(back[-1], top - 1 * k, n - 5); D = np.linspace(0, 1, M // 4 + 1); R = [ring]
        xi, xo = E['x'] - .74 * E['w'], E['x'] + .68 * E['w']; eyeq = np.r_[0, xi / 2, np.linspace(xi, xo, 7), 0, 0]; mouq = np.r_[0, 1, 2, 3] * (Mo['w'] / 2 + 2.3 * q) / 3; plain = np.array([0, .105, .215, .33, .44, .55, .66, .765, .865, .945, 1.])
        for i in range(n):
            zf = front[i]; under = None
            if isinstance(zf, tuple): zf, under = zf
            P = np.zeros((M, 3)); w = s.t(zf)[0]
            for j in range(M // 2 + 1):
                if j <= 10:
                    t = D[j]; z = zf + (side[i] - zf) * (sm(.12, 1, t) if zf < zm + 3 else sm(.72, 1.04, t))
                    if under is not None:            # below the chin: an arc from the throat round to the side
                        a = t * np.pi / 2; N = s.neck.Q; yc, xs = [np.interp(side[i], N[:, 2], N[:, q_]) for q_ in (1, 3)]; xs += .5; yf = yc - xs + (s.t(zf + 3 * k)[1] + 3 * k - yc + xs) * under; P[j] = (xs * np.sin(a), yc + (yf - yc) * np.cos(a), z); continue
                    W = s.t(z); g = plain[j]
                    if e0 - 2 * k < zf < e1 + 9 * k: u = sm(e1 + 9 * k, e1, zf); g = g * (1 - u) + u * (eyeq[j] / W[0] if j < 9 else (1 + (eyeq[8] / W[0] - 1) * (.42 if j == 9 else 0)))
                    elif c + 3 * k < zf < e0: u = bell(zf - zm, 9 * k) if zf > zm + 5 * q else 1.; m = mouq[j] / W[0] if j < 4 else mouq[3] / W[0] + (1 - mouq[3] / W[0]) * (j - 3) / 7; g = g * (1 - u) + u * m
                    x = min(g, 1) * W[0]; P[j] = (x, s.at(x, z) if j < 10 else W[3], z)
                else: t = (j - 10) / 10; z = side[i] + (back[i] - side[i]) * sm(0, 1, t); W = s.t(z); a = t * np.pi / 2; P[j] = (W[0] * np.cos(a), W[3] + (W[2] - W[3]) * np.sin(a), z)
            if s.neck is not None and i < 9:         # never inside the neck
                N = s.neck.Q; cy, rn = [np.interp(P[:, 2], N[:, 2], N[:, a]) for a in (1, 3)]; rn = rn + .4 + .4 * i; an = np.arange(M) * 2 * np.pi / M; bk = np.arange(M) >= 10; on = bk | (i < 3); P[:, 0] = np.where(on, np.maximum(P[:, 0], rn * np.sin(an)), P[:, 0]); P[:, 1] = np.where(bk, np.maximum(P[:, 1], cy - rn * np.cos(an)), np.where(on, np.minimum(P[:, 1], cy - rn * np.cos(an)), P[:, 1]))
            for j in range(1, M // 2): P[M - j] = P[j] * (-1, 1, 1)
            R.append(put(P, 'head'))
        r = lambda i, j: R[i + 1][j % M]; re = 13; rm = 6; ra = 8; hole = lambda i, j: re <= i < re + 6 and (2 <= j < 8 or M - 8 <= j < M - 2) or rm <= i < rm + 2 and (j < 3 or j >= M - 3) or ra <= i < ra + 5 and (10 <= j < 12 or M - 12 <= j < M - 10); face = lambda a, b, c_, d: F.append([a, b, c_, d])
        for i in range(-1, n - 1):
            for j in range(M):
                if not hole(i, j): face(r(i, j), r(i, j + 1), r(i + 1, j + 1), r(i + 1, j))
        lid(R[-1], 'head', end=False); mark[r(10, 0)] = (6, 0., 0., 0.)          # one point stays on the tip of the nose
        def box(i0, j0, h, w, q_, f0=0):             # the edge of a hole, from the middle of its inner side, over the top
            a = [(i0 + i, j0) for i in range(h)] + [(i0 + h, j0 + j) for j in range(w)] + [(i0 + h - i, j0 + w) for i in range(h)] + [(i0, j0 + w - j) for j in range(w)]; a = a[h // 2:] + a[:h // 2]; return [r(i, j if q_ > 0 else -j) for i, j in a]
        def rings(loop, what, levels, place, first, cap, h, w, half=0.):
            m = len(loop); u = (np.arange(m) + half) / m; cs = np.c_[np.cos(2 * np.pi * u), np.sin(2 * np.pi * u)]; old = loop
            for a, b in zip(loop, cs): mark[a] = (what, first, *b)
            for f in levels:
                new = put(place(u, f), cap if f < 0 or what > 3 else 'head'); [mark.__setitem__(a, (what, f, *b)) for a, b in zip(new, cs)]
                for i in range(m): a = (i + 1) % m; face(old[i], old[a], new[a], new[i])
                old = new
            G = np.full((h + 1, w + 1), -1); P0 = {a: p for a, p in zip(new, place(u, levels[-1]))}; e = [(i, 0) for i in range(h)] + [(h, j) for j in range(w)] + [(h - i, w) for i in range(h)] + [(0, w - j) for j in range(w)]; e = e[h // 2:] + e[:h // 2]; [G.__setitem__(x, a) for x, a in zip(e, new)]
            for i in range(1, h):
                for j in range(1, w): y, x = i / h, j / w; X = ((1 - y) * P0[G[0, j]] + y * P0[G[h, j]] + (1 - x) * P0[G[i, 0]] + x * P0[G[i, w]]) / 2; G[i, j] = put([X], 'cap')[0]; mark[G[i, j]] = (what, levels[-1] + (-.1 if what < 4 else .05), 0., 0.)
            for i in range(h):
                for j in range(w): face(G[i, j], G[i, j + 1], G[i + 1, j + 1], G[i + 1, j])
        for w_, q_ in ((1, 1), (2, -1)):
            L = box(re, 2, 6, 6, q_); X = s.P0(R, L, put); rings(L, w_, (.62, .30, .10, 0, -.1, -.3, -.55, -.8), lambda u, f: s.inside(w_, u, f) if f <= 0 else X * f + s.inside(w_, u, 0.) * (1 - f), 1., 'cap', 6, 6)
        L = [r(rm + 1, -3), r(rm + 2, -3)] + [r(rm + 2, j) for j in range(-2, 4)] + [r(rm + 1, 3), r(rm, 3)] + [r(rm, j) for j in range(2, -4, -1)]; X = s.P0(R, L, put); rings(L, 3, (.60, .32, .13, 0, -.1, -.3, -.55, -.8), lambda u, f: s.inside(3, u, f, 'a') if f <= 0 else X * f + s.inside(3, u, 0., 'a') * (1 - f), 1., 'cap', 2, 6)
        for w_, q_ in ((4, 1), (5, -1)): L = box(ra, 10, 5, 2, q_); rings(L, w_, (0, .12, .25, .36, .46, .56, .66, .76, .88, 1.), lambda u, f: s.earat(w_, u, f), -1., 'ear', 5, 2, .5)
        return R
    def P0(s, R, loop, put): return np.array([put.at[i] for i in loop])
    # ---------- where the rings of an opening are ----------
    def rim(s, what, u, kind=None):
        """The edge of the eye (1 left, 2 right) or the mouth (3) in the expression `kind`: u runs 0 .. 1 from the inner corner over the top and back."""
        u = np.asarray(u, float) % 1; top = u < .5; t = np.where(top, 2 * u, 2 - 2 * u)
        if what == 3: return s.mouth.rim(kind or 'smile', t, top)
        return s.eye.rim(kind or 'open', t, top) * (1 if what == 1 else -1, 1)
    def inside(s, what, u, f, kind=None):
        """Points of ring f <= 0: 0 is the edge, below that it goes back into the head."""
        f = np.broadcast_to(np.asarray(f, float), np.shape(u)); T = POCKET if what == 3 else SOCKET; a = -f; g, d = [np.interp(a, -T[:, 0], T[:, i]) for i in (1, 2)]; base = s.rim(what, u); c = np.array([(1, -1, 0)[what - 1] * s.E['x'], s.E['z']]) if what < 3 else np.array([0, s.Mo['z'] - .5]); stay = np.interp(a, [.3, .55], [1, 0]); R = s.rim(what, u, kind); b2 = s.rim(what, u, 'a') if what == 3 else base; R = R * stay[..., None] + b2 * (1 - stay)[..., None]; y = s.lip(R[..., 0], R[..., 1], kind) if what == 3 else s.at(R[..., 0], R[..., 1]); Q = c + (R - c) * g[..., None]; return np.stack([Q[..., 0], y + d * s.k, Q[..., 1]], -1)
    def earat(s, what, u, f):
        u = np.asarray(u, float) % 1; f = np.broadcast_to(np.asarray(f, float), u.shape); A = s.ear; h, sg = A['size'], 1 if what == 4 else -1; O = np.r_[RIM, RIM[:1]]; d = np.linspace(0, 1, len(O)); Q = curve(np.c_[np.r_[O[-3:-1], O, O[1:3]], np.zeros(len(O) + 4)], 400)[:, :2]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; a, b = [L[np.linalg.norm(Q - O[0], axis=1)[i].argmin() + i.start] for i in (slice(0, 200), slice(200, 400))]; e = np.stack([np.interp(a + u * (b - a), L, Q[:, i]) for i in (0, 1)], -1)
        g, o = [np.interp(f, EAR[:, 0], EAR[:, i]) for i in (1, 2)]; m = np.array([-.06, .02]); e = m + (e - m) * g[..., None]; y = A['y'] + (e[..., 0] + .16 * e[..., 1]) * h; z = A['z'] + e[..., 1] * h; x0 = s.side(y, z); flat = float(s.side(A['y'], A['z'])); q = sm(0, .2, f); out = o * h / 16.5 * (.40 + .60 * sm(-.22, .08, e[..., 0])) * (1 - .45 * sm(-.15, -.45, e[..., 1])) + np.tan(np.radians(21)) * np.maximum(e[..., 0] + .2, 0) * h * q * (1 - .5 * sm(0, -.45, e[..., 1])); return np.stack([sg * (x0 * (1 - q) + (flat - .2) * q + out * A['out']), y, z], -1)
    def round(s, w, u, f, X, kind=None):
        """Points of ring f (0 the edge .. 1 the loop X where the free net begins) on the face round an opening."""
        u = u % 1; top = u < .5; t = np.where(top, 2 * u, 2 - 2 * u); at = lambda t, top: s.rim(w, np.where(top, t / 2, 1 - t / 2) % 1, kind); m = -1 if w == 2 else 1; T = unit(at(np.minimum(t + .03, .999), top) - at(np.maximum(t - .03, 0), top)); N = np.stack([-T[:, 1], T[:, 0]], -1) * np.where(top, 1, -1)[:, None] * m
        R = s.rim(w, u, kind); C = np.array([unit((X - R)[i]) for i in (t.argmin(), t.argmax())]); g = np.clip(3 * np.abs(np.sin(2 * np.pi * u)), 0, 1)[:, None]; n = unit(N * g + C[(t > .5).astype(int)] * (1 - g)) * ((.4 + .6 * g) if w == 3 else 1)     # away from the edge, and at a corner straight to the loop
        Q = R + n * (np.interp(f, [0, .3, 1], [0, 1, 0]) * (1. if w < 3 else .9) * s.k)[:, None] + (X - R) * (np.clip((f - .08) / .92, 0, 1) ** 1.2)[:, None]; return np.c_[Q[:, 0], s.lip(Q[:, 0], Q[:, 1], kind, f) if w == 3 else s.at(Q[:, 0], Q[:, 1]), Q[:, 1]]
    def hold(s, P, mk):
        """Sets the points that are not free: the edges and the inside of the openings, the ears and the tip of the nose."""
        i = mk[:, 0] == 6; P[i] = (0., float(s.at(0., s.tip)), s.tip)
        for w in (1, 2, 3, 4, 5):
            i = np.flatnonzero((mk[:, 0] == w) & (np.hypot(mk[:, 2], mk[:, 3]) > .5) & ((mk[:, 1] <= 0) if w < 4 else (mk[:, 1] >= 0))); u = np.arctan2(mk[i, 3], mk[i, 2]) / (2 * np.pi)
            P[i] = s.inside(w, u, mk[i, 1]) if w < 4 else s.earat(w, u, mk[i, 1])
            if w < 4:                                # the rings on the face: evenly from the edge to the loop where the free net begins
                on = (mk[:, 0] == w) & (np.hypot(mk[:, 2], mk[:, 3]) > .5); i, j = np.flatnonzero(on & (mk[:, 1] > 0) & (mk[:, 1] < .999)), np.flatnonzero(on & (mk[:, 1] >= .999)); f = mk[i, 1]; u = np.arctan2(mk[i, 3], mk[i, 2]) / (2 * np.pi)
                if w == 3: q = s.Mo['w'] / 14.4; r_ = s.rim(3, np.linspace(0, 1, 41)); c = r_[:, 1].mean(); P[j, 0] = -mk[j, 2] * (s.Mo['w'] / 2 + 2.6 * q); P[j, 2] = c + mk[j, 3] * np.where(mk[j, 3] > 0, 4.2, 4.9) * q + (r_[0, 1] - c) * mk[j, 2] ** 2; P[j, 1] = s.at(P[j, 0], P[j, 2])
                P[i] = s.round(w, u, f, P[j][(mk[i, 2:] @ mk[j, 2:].T).argmax(1)][:, [0, 2]])
        return P
    def keys(s, B):
        """name -> how far every point goes in that expression. Lids and lips slide over the face and the skin round them gives way: every point goes along with the nearest place
        on the edge, less and less further out, over a distance that grows with the way. What lies beyond a corner goes with the corner, so the two lids never cross there."""
        from eyes import KINDS; from mouth import KINDS as MK; mk, P, K = B.mark, B.P, {}; u = np.arange(160) / 160; x, y, z = P.T; c = s.t(z)[:, 3]; front = sm(c - 6 * s.k, c - 13 * s.k, y) * (B.places() == 6)
        for w, kinds in ((1, KINDS[1:]), (2, KINDS[1:]), (3, MK[1:])):
            R0 = s.rim(w, u); A, Z = R0[0], R0[80]; r = np.hypot(mk[:, 2], mk[:, 3]) > .5; out = np.flatnonzero((front > 0) & np.isin(mk[:, 0], (0, 6)) | (mk[:, 0] == w) & (mk[:, 1] > 0)); q = P[out][:, [0, 2]]; n = (Z - A) / np.linalg.norm(Z - A); t = np.clip((q[:, 0] - A[0]) / (Z[0] - A[0]), 0, 1); mid = s.mouth.middle(q[:, 0]) if w == 3 else A[1] * (1 - t) + Z[1] * t; own = (mk[out, 0] == w) & r[out] & (np.abs(mk[out, 3]) > .05)
            over = np.maximum(np.maximum(-(q - A) @ n, (q - Z) @ n), 0); up = np.where(over > 0, sm(-.6, .6, (q[:, 1] - mid) / np.maximum(over, 1e-6)), np.where(own, mk[out, 3], q[:, 1] - mid) > 0)[:, None]                        # 1 above the opening, 0 below, and beyond a corner in between
            def near(a):                                 # the way of the nearest place on the upper or the lower half of the edge
                i = np.r_[a, a[-1] + 1] % 160; d = np.linalg.norm(q[:, None] - R0[i][None], axis=2); m = d.min(1); W = np.exp(-(d ** 2 - m[:, None] ** 2) / (2 * np.minimum(.35 * m + .05 * s.k, 1.3 * s.k)[:, None] ** 2)); return m, W / W.sum(1, keepdims=True), i
            (d1, W1, i1), (d2, W2, i2) = near(np.arange(80)), near(np.arange(80, 160)); d = np.where(up[:, 0] > .5, d1, d2); ins = np.flatnonzero((mk[:, 0] == w) & (mk[:, 1] <= 0) & r); ui = np.arctan2(mk[ins, 3], mk[ins, 2]) / (2 * np.pi)
            ri, lo = np.flatnonzero((mk[:, 0] == w) & (mk[:, 1] > 0) & (mk[:, 1] < .999) & r), np.flatnonzero((mk[:, 0] == w) & (mk[:, 1] >= .999) & r); ur = np.arctan2(mk[ri, 3], mk[ri, 2]) / (2 * np.pi); rj = lo[(mk[ri, 2:] @ mk[lo, 2:].T).argmax(1)]
            for kd in kinds:
                a = s.rim(w, u, kd) - R0; far = max(4. * s.k, 2.1 * np.linalg.norm(a, axis=1).max()); go = q + (W1 @ a[i1] * up + W2 @ a[i2] * (1 - up)) * (sm(far, 0, d) * np.where(mk[out, 0] == w, 1., front[out]))[:, None]; D = np.zeros((len(P), 3)); D[out] = np.c_[go[:, 0] - q[:, 0], s.at(go[:, 0], go[:, 1]) - s.at(q[:, 0], q[:, 1]), go[:, 1] - q[:, 1]]; D[ins] = s.inside(w, ui, mk[ins, 1], kd) - P[ins]; D[ri] = s.round(w, ur, mk[ri, 1], (P + D)[rj][:, [0, 2]], kd) - P[ri]; K[f'mouth {kd}' if w == 3 else f'{kd}_{"LR"[w - 1]}'] = D
        return K
