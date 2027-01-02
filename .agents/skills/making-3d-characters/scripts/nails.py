"""Nails: thin curved plates that lie in the skin of the finger tips and the toes. Parts of their own, 'Nails' and 'Toenails', so they take another
shape and another colour. They belong to the body: a hand without them looks like a glove. wear.figure() makes them, FIGURE['nails'] says which:

  nails=dict(shape='oval')                         what you get without a word: oval, in a tone of the skin. Also round, square, almond, point
  nails=dict(shape='almond', color=(196, 60, 84))  another shape, painted
  nails=dict(long=.8, wide=1.1, toes=None)         shorter and broader, and none on the toes
  nails=False                                      none at all
  nails.build(B, 'square')                         the same on the finished character, B = wear.bare(T)

A plate starts in the skin at the cuticle, is arched across like the finger, sinks into the skin along both sides and is free only at its end. Give a
nail room by making the finger tip as wide as it has to be, not by making the nail narrow."""
import numpy as np
from scipy.interpolate import PchipInterpolator
unit = lambda v: np.asarray(v, float) / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
#              past the finger tip, length of its end, how the end is cut: 1 a straight point, 2 an ellipse, more is squarer. In half widths of the nail
SHAPES = dict(oval=(.38, 1.25, 2.), round=(.26, .8, 2.5), square=(.40, .34, 3.2), almond=(1.25, 2.3, 1.55), point=(2.1, 2.9, 1.06))
def frames(B, wide=1.):
    """Where a nail lies, for index, middle, ring, little finger and thumb of the left hand: e the end of the finger tip, d along the finger, u out of
    the nail, v across, r the radius of the finger at its last joint, w the half width of the nail, a0 where it leaves the skin, behind the tip."""
    p, f, n = B.pfn; R = []
    for i, D in enumerate(B.digits):
        D = np.array(D, float); d = unit(D[-1, :3] - D[-2, :3]); u = (f - .55 * n) if i == 4 else -n; u = unit(u - d * (u @ d)); r = D[4, 3]; R.append(dict(e=D[-1, :3] + d * D[-1, 3], d=d, u=u, v=np.cross(d, u), r=r, w=.60 * r * wide, a0=-2.05 * r))
    return R
def toe_frames(B, wide=1.):
    """The same for the five toes, from the big one: short nails that end before the tip, as high as the skin of the toe really lies there."""
    R = []; f, up = B.foot, B.foot.ax[2]
    for i, D in enumerate(f.toes):
        D = np.array(D, float); d = unit(D[-1, :3] - D[-3, :3]); u = unit(up - d * (up @ d)); r = D[3, 3]; e = D[-1, :3] + d * D[-1, 3]; v = np.cross(d, u); a0 = (-2.25 if i == 0 else -2.1) * r; over = -.42 if i == 0 else -.30; w = (.74 if i == 0 else .68) * r * wide
        a = np.linspace(a0, over * w, 9); c = D[2, :3] + d * ((e - D[2, :3]) @ d + a)[:, None]; c = c; y = (f.cast(B.F0[f'toe{i}'], c, np.tile(u, (len(a), 1))) - e) @ u      # how high the skin lies over the middle line
        k = np.polyfit(a, y, 3); y = np.polyval(k, a); h = np.interp(np.linspace(0, 1, 9), [0, .10, .35, 1.], [-.30, .05, .07, .12]) * r; R.append(dict(e=e, d=d, u=u, v=v, r=r, w=w, a0=a0, over=over, high=(a, y + h), bow=1.35))
    return R
def half(q, t, shape='oval', long=1.):
    """The half width of the nail at t, 0 at the cuticle and 1 at its end, and how long it is."""
    over, end, p = SHAPES[shape]
    if 'over' in q: over, end, long = q['over'], min(end, .8), 1.
    L = -q['a0'] + (over * long - (1 - min(long, 1.)) * 1.2) * q['w']; x = np.asarray(t, float) * L / q['w']; lw = L / q['w']; c = .95; a = np.clip((c - x) / c, 0, 1); b = np.clip((x - lw + end) / end, 0, 1); return q['w'] * (1 - a ** 2.2) ** (1 / 2.2) * (1 - b ** p) ** (1 / p), L
def plate(q, shape='oval', long=1., rows=22, cols=11, thick=.07):
    """Points and faces of one plate, and for every point (0 at the cuticle to 1, -1 to 1 across, True on its underside)."""
    t = (1 - np.cos(np.linspace(0, np.pi, rows))) / 2; t[0], t[-1] = .004, .9985; w, L = half(q, t, shape, long); r = q['r']; a = q['a0'] + t * L; s = np.linspace(-1, 1, cols); s = np.sin(s * np.pi / 2) * .35 + s * .65
    y = PchipInterpolator(*q.get('high', lift(r)))(a.clip(*q['high'][0][[0, -1]]) if 'high' in q else a); X = w[:, None] * s; R = q.get('bow', 1.16) * q['w']; Y = y[:, None] - (R - np.sqrt(R ** 2 - X ** 2)); g = np.gradient(y, a); N = unit(np.stack([-g[:, None] * np.ones_like(X), X / np.sqrt(R ** 2 - X ** 2), np.ones_like(X)], -1))
    at = lambda Q: q['e'] + Q[..., :1] * q['d'] + Q[..., 1:2] * q['v'] + Q[..., 2:] * q['u']; top = np.stack([np.broadcast_to(a[:, None], X.shape), X, Y], -1); V = np.concatenate([at(top).reshape(-1, 3), at(top - N * thick * r).reshape(-1, 3)]); m = rows * cols; ix = np.arange(m).reshape(rows, cols)
    F = [[ix[i, j], ix[i, j + 1], ix[i + 1, j + 1], ix[i + 1, j]] for i in range(rows - 1) for j in range(cols - 1)]; F += [[b + m for b in f[::-1]] for f in F]; rim = [*ix[0], *ix[1:, -1], *ix[-1, -2::-1], *ix[-2:0:-1, 0]]; F += [[rim[i], rim[i - 1], rim[i - 1] + m, rim[i] + m] for i in range(len(rim))]
    T = np.broadcast_to(t[:, None], X.shape).ravel(); S = np.broadcast_to(s, X.shape).ravel(); return V, [[int(b) for b in f] for f in F], np.c_[np.r_[T, T], np.r_[S, S], np.r_[T * 0, T * 0 + 1]]
def lift(r):                                         # how high the middle of the plate lies over the middle of the finger, along it
    return np.array([-2.6, -2.05, -1.85, -1.6, -1.2, -.8, -.4, 0., .4, .8, 1.3, 1.8, 2.4]) * r, np.array([.86, .90, .965, .985, .945, .87, .755, .60, .42, .22, -.05, -.34, -.7]) * r
def build(B, shape='oval', color=None, long=1., wide=1., toes='oval', skin=(241, 212, 200), line=None):
    """The parts 'Nails' and 'Toenails' for the body B. color: of the paint, or None for a rosy tone of the skin. toes: their shape, or None. shape=None takes them off."""
    import toon_kit as k
    for n in ('Nails', 'Toenails'):
        if k.part(n): k.bpy.data.objects.remove(k.part(n))
    if 'Nail' not in k.MAT: k.paint('Nail', shade=k.ratio(skin, np.array(skin) * (.86, .76, .76)), deep=(.9, .84, .84), edge=(.99, .9, .88), at=.24, brush=0., gloss=.55)
    C = np.array(color if color is not None else np.array(skin, float) * (1., .93, .92) + (6, 2, 3), float); tip = C if color is not None else C * .35 + np.array((255, 246, 240.)) * .65; move = getattr(B, 'move', lambda P: P); out = []
    for n, Q, sh, thick in (('Nails', frames(B, wide), shape, .07), ('Toenails', toe_frames(B), toes, .06)):
        if not shape or not sh: continue
        m = k.Mesh(n, 'Nail', C, line, outline=.16, group='Body', shadow=.25)
        for side in (1, -1):
            for q in Q:
                V, F, T = plate(q, sh, long, thick=thick); free = k.sm(.80, .90, T[:, 0]) * (n == 'Nails') * (1. if color is None else 0.); m.add(move(V * (side, 1, 1)), F, k.mixc(C, tip, .55 * free))
        out.append(m.make())
    return out
