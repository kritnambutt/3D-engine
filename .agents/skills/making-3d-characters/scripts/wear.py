"""A body under the clothes, and clothes that fit any body.

  B = wear.figure(T, bust=1.6, hips=1.1)       the bare body as ONE mesh, the part 'Skin', from the tables T, with sliders. Every body made here
                                               has the same points in the same order, whatever the sliders say: that is what makes clothes fit
  d = wear.Drape()                             the finished body as cloth sees it. Build bodice, belt and trims on d(angle, z, lift)
  wear.become(T, bust=1.6)                     gives the finished character other sliders and refits all that she wears
  wear.cover(clothes)                          hides the skin that lies under cloth, so it can never come through while she moves
  wear.show(['Body'])                          takes everything else off. Without the outfit the body is a plain clay mannequin
  wear.clay()                                  the grey sculpt, head and body, without skin: what to look at while you model
  wear.save(folder, groups)                    one .blend per group: Outfit, Shoes, Hair, Eyes..., each with the body it was made on
  wear.take(path)                              puts a saved group on the body that is in the scene, fitted

A garment is not scaled. Each of its points follows the skin nearest to it, so a skirt widens with the hips and a bodice with the chest,
and then it is pushed out until it is as far from the new skin as it was from the old one."""
import bpy, os, json, numpy as np
import toon_kit as k, body, foot, nails
from toon_kit import sm, unit, shell, Mesh, verts, part, place, loose, normals
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SHAPE = dict(bust=1., waist=1., hips=1., shoulders=1., arms=1., legs=1., tall=1.)
CLAY = (176, 176, 178); NAILS = ('Nails', 'Toenails')

# ---------- the body ----------
def grow(P, shape):
    """The sliders, as one smooth change of space: every point of a body, and every joint, goes through it."""
    s = {**SHAPE, **shape}; P = np.array(P, float); x, z = P[..., 0].copy(), P[..., 2].copy(); w = np.ones(z.shape)
    for q, c, d in ((s['waist'], 396, 22), (s['hips'], 338, 30)): w += (q - 1) * np.exp(-((z - c) / d) ** 2) * (np.abs(x) < 60) * (1 - sm(40, 60, np.abs(x)))
    P[..., 0] *= w; P[..., 1] = -14 + (P[..., 1] + 14) * w; P[..., 0] += np.sign(x) * 38 * (s['shoulders'] - 1) * sm(24, 42, np.abs(x)) * sm(404, 440, z)
    leg = s['tall'] - 1; P[..., 2] = z + leg * (np.clip(z, 60, 330) - 60); return P
LAST = {}; TREAD = (0, 30, 45, 60)               # the heel so many degrees up: the poses of the foot that are sculpted, not only bent
def bare(T):
    """The body.Body of the tables T. It takes some seconds, so the last one is kept."""
    q = repr(T)
    if q not in LAST: LAST.clear(); LAST[q] = body.Body(T)
    return LAST[q]
def points(T, **shape): B = bare(T); s = {**SHAPE, **shape}; return grow(B.sway(B.points(**s)), s)
def figure(T, color, line=None, group='Body', look=None, **shape):
    """One mesh from the crown to the toes and the fingers. look: what the skin is like, see skin.LOOK. T, all in units, left side only:
    head=dict(...) the head with its hollows for the eyes, on the same skin as the neck: see head.py. Without it the body ends at the neck
    torso=[(z, half width, front y, back y)...] from the crotch to the neck, WITHOUT the chest: bust=(x, z, half width, half height, depth) puts it on
    neck=[((x, y, z), radius)...]  arm=[...] from inside the shoulder to just above the wrist; the second row is the joint of the shoulder
    leg=[((x, y, z), half width, half depth)...] from the hip down  foot=dict(ankle=(x, y, z), size, lift, turn, wide, slim, arch, toes): see foot.FOOT
    wrist, knuckle=(x, y, z)  hand=dict(size, bend, curl, front, thumb, long, slim, wide, fan, pads, wrist), if wanted: see body.HAND
    nails=dict(shape, color, long, wide, toes) or False: see nails.py
    add=[(egg or limb, r)...] lays muscles and bones on, cut=[(limb, r)...] draws a groove, sway=[(z, x)...] a middle line that isn't straight."""
    import skin as sk
    B = bare(T); s = {**SHAPE, **shape}; B.move = lambda P: grow(B.sway(np.asarray(P, float)), s); look = {'base': color, **(look or {})}; P = points(T, **shape); n = B.places(); m = Mesh('Skin', 'Skin', color, line, group=group, shadow=.4); m.V, m.C, m.F, m.n = [P], [sk.points(B, look)], B.F.tolist(), len(P); m.W = [np.c_[P[:, 0], P[:, 2], np.zeros(len(P))]]; M = B.mark
    m.sh = np.array([.5, .7, .35, .3, .35, .3, 0., .3])[np.where(n > 9, 3, n)]; m.thin = np.where((n == 3) | (n > 9), .7, 1.); m.also = []
    if 'Leg' in k.MAT: m.also.append(('Leg', P[B.F][:, :, 2].mean(1) < T['torso'][0][0] - 60))
    if B.head:                                       # the face has a paint of its own, a thin line, no shadow but the one under the chin, and its expressions
        H = B.head; y = B.P[:, 1]; jaw = np.interp(y, [H.t(H.z0 + 4 * H.k)[1], H.neck.Q[-1, 1] - 15 * H.k, H.ear['y'], H.ear['y'] + 30], [H.z0 + .6 * H.k, H.z0 + 3 * H.k, H.ear['z'] - .5 * H.ear['size'], H.ear['z'] - .62 * H.ear['size']]); low = T['torso'][-1][0]; m.fix = .75 * np.where(n == 6, np.clip((jaw + 2 * H.k - B.P[:, 2]) / (3 * H.k), 0, 1), (n == 1) * sm(-3 * H.k, 3 * H.k, B.P[:, 2] - .02 * B.P[:, 0] ** 2 - low - .4 * (H.z0 - low)))      # the shadow of the chin on the neck, always there as in a drawing: it ends before the chest begins
        f = M[:, 1]; open_ = (M[:, 0] > 0) & (M[:, 0] < 4); m.thin = np.where(open_, np.round(np.where(M[:, 0] == 3, np.interp(f, [-.1, 0, .35, 1.], [.02, .15, .3, 1.]), np.interp(f, [0, .5, 1.], [.02, .04, 1.])), 2), np.where(n == 7, .6, m.thin)); m.line = np.where((n > 5)[:, None], np.array(T['head'].get('line', (120, 70, 70)), float), m.line)
        if 'Face' in k.MAT: m.also.append(('Face', ((n[B.F] == 6) | (n[B.F] == 1)).any(1)))
        m.K = {q: B.move(B.P + d) - B.move(B.P) for q, d in B.head.keys(B).items()}
    o = m.make(); [o.data.attributes.new(a, 'INT', 'POINT').data.foreach_set('value', np.asarray(v).astype('i4')) for a, v in (('Sec', n), ('What', np.where((M[:, 1] >= 0) | (M[:, 0] > 3), M[:, 0], -M[:, 0])))]; g = lambda Q, q: B.move(np.array(Q, float) * (q, 1, 1)).tolist(); o['joints'] = json.dumps({**{sd: {f: g(Q, q) for f, Q in B.J.items()} for sd, q in (('L', 1), ('R', -1))}, 'wrist': g([B.W], 1), 'foot': g(B.foot.joints(), 1), 'feet': {str(a): g(foot.Foot(T, a).joints(), 1) for a in TREAD}})
    for a in TREAD: o.data.attributes.new(f'Tread {a}', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', (P + B.move(B.tiptoe(a)) - B.move(B.P)).astype('f4').ravel())      # the same foot flat and on tiptoe, for the joints of swing.py
    near = B.flat.local(np.abs(B.P0) * (1, 0, 0) + B.P0 * (0, 1, 1))[:, 2] < .9; near &= (n == 4) | (n == 5); W = np.stack(B.flat.bends(np.abs(B.P0) * (1, 0, 0) + B.P0 * (0, 1, 1)), 1); W = np.where(near[:, None], W, (0, 1)); [o.data.attributes.new(a, 'FLOAT', 'POINT').data.foreach_set('value', W[:, i].astype('f4')) for i, a in enumerate(('Toes', 'Shin'))]
    if T.get('nails') is not False: nails.build(B, **{'skin': color, **(T.get('nails') or {})})
    if any(q.type == 'TEX_IMAGE' for x in o.data.materials for q in x.node_tree.nodes): o.data.attributes.new('Wash', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.ones(len(P) * 4, 'f4')); sk.put(B, look)
    return B
def clay(on=True):
    """The bare sculpt in one smooth grey, without skin and outline, so that only the shape counts. show() calls it for a body without clothes."""
    if not part('Skin'): return
    on = bool(on)
    if on and 'Clay' not in k.MAT:                   # no painted light here: a soft round shade, so every bump of the shape can be seen
        m = k.MAT['Clay'] = k.new_mat('Clay'); g = k.G(m); n = g.n('NewGeometry').outputs['Normal']; ao = g.n('SeparateColor'); g.L(g.attr('Bk')['Color'], ao.inputs[0]); up = g.M('MULTIPLY_ADD', g.V('DOT_PRODUCT', n, tuple(map(float, k.KEY))), .5, .5); lit = g.M('ADD', g.M('MULTIPLY', g.M('POWER', g.M('MAXIMUM', up, 0.), 1.5), .78), g.M('MULTIPLY_ADD', ao.outputs[1], .10, .12)); g.out(g.mix(1., g.attr('Col')['Color'], g.comb(lit, lit, lit), 'MULTIPLY'))
    for o in filter(None, map(part, ('Skin', *NAILS))):
        M = o.data.materials
        if on != bool(o.get('clay')):
            c = o.data.attributes['Col'].data
            if on: q = np.zeros(len(c) * 4, 'f4'); c.foreach_get('color', q); (o.data.attributes.get('Own') or o.data.attributes.new('Own', 'FLOAT_COLOR', 'POINT')).data.foreach_set('color', q); c.foreach_set('color', np.tile(np.r_[k.lin(CLAY), 1.], len(c)).astype('f4')); o['paint'] = [m.name for m in M]
            else: q = np.zeros(len(c) * 4, 'f4'); o.data.attributes['Own'].data.foreach_get('color', q); c.foreach_set('color', q)
            for i in range(0, len(M), 2): M[i] = k.MAT['Clay'] if on else bpy.data.materials[o['paint'][i]]
            o['clay'] = on
        if (m := o.modifiers.get('Outline')): m.show_render = m.show_viewport = not on
    for q in k.SC.objects:
        if q.get('part') == 'Ink_Skin': q.hide_render = on
def skin(names=None):
    """The points of the body, or of some sections of it."""
    v = verts(part('Skin')); return v if names is None else v[np.any([k.section('Skin/' + n)[1] for n in names], 0)]
def faces(): return [list(p.vertices) for p in part('Skin').data.polygons]

# ---------- clothes that start from the body ----------
class Drape(shell):
    """The finished body as cloth sees it: d(angle, z, lift) gives points like toon_kit.shell does, but the surface is measured from the skin, so a
    bodice, a belt and every trim have her shape without a table of their own. Cloth is stretched over hollows: taut=0 goes into each of them,
    1 spans them like a drum. gap: how far it lies off the skin. names: the sections that count."""
    def __init__(s, names=('Torso', 'Neck'), taut=.75, gap=.3, span=26., step=1.5, p=2.25):
        from scipy.spatial import ConvexHull
        from scipy.ndimage import gaussian_filter as gf
        o = part('Skin'); v = verts(o); on = np.any([k.section('Skin/' + n)[1] for n in names], 0); _, e = loose(o); e = e[on[e].all(1)]; a, b = v[e[:, 0]], v[e[:, 1]]; N = 180; an = np.arange(N) * 2 * np.pi / N; D = np.stack([np.sin(an), -np.cos(an)], 1)
        def cut(h): m = (a[:, 2] - h) * (b[:, 2] - h) <= 0; d = b[m, 2] - a[m, 2]; t = ((h - a[m, 2]) / np.where(np.abs(d) < 1e-6, 1., d)).clip(0, 1)[:, None]; return (a[m] * (1 - t) + b[m] * t)[:, :2]
        z = np.arange(v[on][:, 2].min() + 1, v[on][:, 2].max() - 1, step); S = [cut(h) for h in z]; few = np.flatnonzero([len(q) < 24 for q in S]); i0 = few[few < len(z) // 2].max(initial=-1) + 1; i1 = few[few >= len(z) // 2].min(initial=len(z)); z, S = z[i0:i1], S[i0:i1]; lo, hi = z[0], z[-1]; R = np.zeros((len(z), N)); c = np.array([(q.min(0) + q.max(0)) / 2 for q in S]); c = np.stack([gf(c[:, j], 3) for j in (0, 1)], 1)
        for i, q in enumerate(S):
            q = q - c[i]; E = ConvexHull(q).equations; w = D @ E[:, :2].T; hull = np.where(w > 1e-6, -E[:, 2] / np.maximum(w, 1e-6), 1e9).min(1)
            r = np.linalg.norm(q, axis=1); f = np.arctan2(q[:, 0], -q[:, 1]) % (2 * np.pi); j = np.argsort(f); f, r = f[j], r[j]; raw = np.interp(an, np.r_[f[-1] - 2 * np.pi, f, f[0] + 2 * np.pi], np.r_[r[-1], r, r[0]]); k_ = np.searchsorted(f, an) % len(f); wide = (f[k_] - f[k_ - 1]) % (2 * np.pi) > .25; raw = np.where(wide, hull, raw); R[i] = np.minimum(raw, hull) + taut * np.maximum(hull - raw, 0)      # where an arm grows out there is no skin: the cloth goes straight on
        n = max(1, int(span / step)); T = R.copy()          # and from rib to hip, over a length of `span`, but not from the shoulder to the neck
        for w in range(2, n + 1, 2):
            for u in range(1, w): T[u:len(z) - w + u] = np.maximum(T[u:len(z) - w + u], R[:len(z) - w] * (1 - u / w) + R[w:] * (u / w))
        arm = skin(['Arms'])[:, 2].max(); R0 = R; R = gf(R + taut * .5 * (1 - sm(arm - 26, arm - 12, z))[:, None] * (T - R), (1., 1.6), mode=('nearest', 'wrap')); s.R = np.maximum(R, R0) + gap; s.c, s.z, s.p, s.z0, s.z1 = c, z, p, lo, hi; s.N = N
        x = s.R * D[:, 0]; y = s.R * D[:, 1]; Q = np.c_[(x.max(1) - x.min(1)) / 2, c[:, 1] + y.min(1), c[:, 1] + y.max(1)]; s.t = lambda h: np.stack([np.interp(h, z, Q[:, i]) for i in range(3)], -1)
    def away(s, x, y, h, lift=0.):
        """The surface in the direction of the points (x, y) at the height h."""
        x, y, h, lift = np.broadcast_arrays(*[np.asarray(q, float) for q in (x, y, h, lift)]); i = np.clip((h - s.z[0]) / (s.z[1] - s.z[0]), 0, len(s.z) - 1.001); a = i.astype(int); f = i - a; cx, cy = [s.c[a, j] * (1 - f) + s.c[a + 1, j] * f for j in (0, 1)]; t = np.arctan2(x - cx, -(y - cy)); u = t / (2 * np.pi) * s.N % s.N; b = u.astype(int) % s.N; g = u - u.astype(int); d = (b + 1) % s.N
        r = (s.R[a, b] * (1 - g) + s.R[a, d] * g) * (1 - f) + (s.R[a + 1, b] * (1 - g) + s.R[a + 1, d] * g) * f + lift; return np.stack([cx + r * np.sin(t), cy - r * np.cos(t), h], -1)
    def __call__(s, a, z, lift=0.): P = shell.__call__(s, a, z); return s.away(P[..., 0], P[..., 1], P[..., 2], lift)

# ---------- from one body to another ----------
class Fit:
    """The change from body A to body B (the same points in both) as a smooth field in space, and the skin of both to keep cloth outside."""
    def __init__(s, A, B, faces, h=7.):
        s.A, s.B = np.asarray(A, float), np.asarray(B, float); s.TA, s.TB = [BVHTree.FromPolygons(q.tolist(), faces) for q in (s.A, s.B)]; i = np.arange(0, len(s.A), max(1, len(s.A) // 5000)); s.a, s.d, s.h = s.A[i], (s.B - s.A)[i], h
    def __call__(s, V, wide=6.):
        """Where points of A's space go: the mean change of the nearest skin, over a wider piece of it the further away the point is."""
        V = np.atleast_2d(np.asarray(V, float)); lo = V.min(0) - s.h; n = np.ceil((V.max(0) - lo) / s.h).astype(int) + 2; c = np.floor((V - lo) / s.h).astype(int); ix = np.unique(np.concatenate([((c + b) * (n[1] * n[2], n[2], 1)).sum(1) for b in np.ndindex(2, 2, 2)])); G = np.stack(np.unravel_index(ix, n), 1) * s.h + lo; X = np.zeros((int(n.prod()), 3))
        for q in np.array_split(np.arange(len(G)), len(G) // 1500 + 1): D = np.linalg.norm(G[q][:, None] - s.a[None], axis=2); r = D.min(1, keepdims=True); w = np.exp(-(D ** 2 - r ** 2) / (2 * np.maximum(wide, .55 * r) ** 2)); X[ix[q]] = w @ s.d / w.sum(1, keepdims=True)
        return V + k.blend3(V, lo, s.h, n, X)
    def off(s, T, p, most=16.):                     # how far p is outside the skin
        q, nn, _, d = T.find_nearest(Vector(p), most)
        if q is None: return most, None
        e = np.array(p) - np.array(q); return float(np.copysign(d, e @ np.array(nn))), np.array(nn)
    def cloth(s, o, least=.7, near=12., hug=True, deep=4.):
        """Fits one finished part: follows the field, then stands as far from the new skin as it stood from the old. Points that lie deeper in the body than `deep` are left: they belong inside."""
        v = verts(o); w = s(v); need = np.zeros(len(v)); dr = np.zeros_like(v); held = 0
        L, e = loose(o); cnt = np.bincount(e.ravel(), minlength=len(v)) + 1.; ease = lambda A: np.stack([(A[:, j] + np.bincount(e[:, 0], A[e[:, 1], j], len(A)) + np.bincount(e[:, 1], A[e[:, 0], j], len(A))) / cnt for j in range(3)], 1)
        for _ in range(3 * hug):                    # cloth that lay close lies close again: an edge must not gape on a narrower shoulder
            M = np.zeros_like(v)
            for i in range(len(v)):
                c0, _ = s.off(s.TA, v[i], near)
                if -4 < c0 < 9: c1, nn = s.off(s.TB, w[i], near); M[i] = 0 if nn is None else nn * min(c0 - c1, 0) * sm(9, 4, c0)
            for _ in range(4): M = ease(M)
            w = w + M
        for _ in range(2):
            need[:] = 0
            for i in range(len(v)):
                c0, _ = s.off(s.TA, v[i], near)
                if c0 >= near or c0 < -deep: continue
                c1, nn = s.off(s.TB, w[i], near)
                if nn is not None and c1 < (g := max(least, min(c0, 3.) if hug else 0)): need[i] = g - c1; dr[i] = nn
            if need.max() < .05: break
            held += int((need > .05).sum()); M = dr * need[:, None]
            S = M.copy()
            for _ in range(6): S = ease(S); q = np.einsum('ij,ij->i', S, dr); short = need - q; S = np.where((need > 0)[:, None] & (short > 0)[:, None], S + dr * short[:, None], S)
            w = w + S
        place(o, w)
        return held

def lift(names, least=.7, deep=4.):
    """Lets finished cloth out where the body stands through it, as a tailor does, after the push towards the sheet for example. Returns the largest move of each part.
    deep: cloth further inside the body than this stays there, such as a sleeve in the armpit. A boot has nothing inside the leg, so give it 10."""
    f = Fit(skin(), skin(), faces()); out = {}
    for n in names: o = part(n); v = verts(o); f.cloth(o, least, hug=False, deep=deep); out[n] = round(float(np.linalg.norm(verts(o) - v, axis=1).max()), 1)
    return out

# ---------- a wardrobe ----------
def _under(clothes, names, reach, rows):             # the skin of these sections, and what of it lies under the cloth
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    o = part('Skin'); on = np.any([k.section('Skin/' + n)[1] for n in names], 0); ix = np.flatnonzero(on); C = [part(c) for c in clothes if part(c)]
    if not C: return ix, np.zeros(len(ix), bool)
    V, F = k._joined(C); T = BVHTree.FromPolygons(np.concatenate(V).tolist(), F); v, n = verts(o), normals(o); peek = lambda p, q: (h := T.ray_cast(Vector(p), Vector(-q), 3.))[0] is not None and h[1] @ Vector(q) > 0        # skin that already stands out of the cloth a little
    under = lambda p, q: T.ray_cast(Vector(p + q * .05), Vector(q), reach)[0] is not None or T.ray_cast(Vector(p + q * reach), Vector(-q), reach)[0] is not None or peek(p, q); bare_ = np.ones(len(v), bool); foot = k.section('Skin/Feet')[1]; shoe = lambda p, q: (h := T.ray_cast(Vector(p + q * .05), Vector(q), 32.))[0] is not None and h[1] @ Vector(q) > 0      # the side of a toe looks past the next toe at the far side of the shoe, from inside
    bare_[ix] = [not (under(v[i], n[i]) or foot[i] and shoe(v[i], n[i])) for i in ix]; _, e = loose(o); w = e[bare_[e].all(1)]; isle = connected_components(coo_matrix((np.ones(len(w)), w.T), (len(v), len(v))), False)[1]; fold = np.where(np.any([k.section('Skin/' + q)[1] for q in ('Arms', 'Hands', 'Feet')], 0), 160, 24); bare_ &= np.bincount(isle)[isle] > fold      # a few points that see no cloth, in the fold of an armpit or between the toes, are not bare skin
    for _ in range(rows): b = bare_.copy(); b[e[bare_[e[:, 1]], 0]] = True; b[e[bare_[e[:, 0]], 1]] = True; bare_ = b          # some rows of faces go on under the edge of the cloth
    return ix, ~bare_[ix]
def cover(clothes, names=('Torso', 'Neck', 'Arms', 'Legs', 'Feet'), reach=11., rows=2):
    """Hides the skin under cloth with a mask, so it cannot come through while she moves. rows: how many
    rows of skin go on under the edge of the cloth. Where the skin shows inside a wide opening, a boot for example, give it more, but only there:
    cover(clothes, ['Legs'], rows=5). names: sections of the skin. Take the clothes off: uncover()."""
    C = json.loads(k.SC.get('covers', '{}')); C[''] = [q for q in C.get('', []) if not set(q[1]) <= set(names)] + [[list(clothes), list(names), reach, rows]]; k.SC['covers'] = json.dumps(C); return recover()
def recover():
    """Hides the skin again for what she wears now, after a change of clothes or of the body. take() and become() do it themselves."""
    o = part('Skin'); hide = np.zeros(len(o.data.vertices), bool); over = {}
    for calls in json.loads(k.SC.get('covers', '{}')).values():      # her own clothes, and each group that take() brought
        h, w = hide * False, {}
        for clothes, names, reach, rows in calls: ix, b = _under(clothes, names, reach, rows); h[ix] = b; w.update({'Skin/' + n: [c for c in clothes if part(c)] for n in names})
        hide |= h; [over.setdefault(n, []).extend(c for c in L if c not in over[n]) for n, L in w.items()]
    k.SC['cover'] = json.dumps(over); g = o.vertex_groups.get('Bare') or o.vertex_groups.new(name='Bare'); g.remove(list(range(len(hide)))); g.add(np.flatnonzero(~hide).tolist(), 1., 'REPLACE')
    m = o.modifiers.get('Under') or o.modifiers.new('Under', 'MASK'); m.vertex_group = 'Bare'; m.show_viewport = m.show_render = True; o.modifiers.move(o.modifiers.find('Under'), 0); o['worn'] = [n for n, q in zip(NAILS, ('Hands', 'Feet')) if (on := k.section('Skin/' + q)[1]) is not None and hide[on].mean() > .7]; _nails(True); return int(hide.sum())
def _nails(on):                                      # nails in a shoe or a glove are hidden with the skin they lie on
    for n in NAILS:
        if part(n): part(n).hide_render = part(n).hide_viewport = on and n in part('Skin').get('worn', [])
def uncover(on=False):
    m = part('Skin') and part('Skin').modifiers.get('Under')
    if m: m.show_viewport = m.show_render = on; _nails(on)
def group(n): c = next((c for c in k.SC.collection.children if c.get('group') == n), None); return [o for o in c.objects if o.type == 'MESH'] if c else []
def show(names):
    """Only these groups are seen: wear.show(['Body', 'Head', 'Eyes', 'Hair']) takes the outfit and the shoes off, and the body is a clay mannequin."""
    for c in k.SC.collection.children:
        if c.get('group'): c.hide_render = c.hide_viewport = c['group'] not in names
    dressed = 'Outfit' in names; uncover(dressed); clay(not dressed)
def note():
    """Writes the body and the head that the parts were made on into the scene. save() sends them along."""
    k.SC['body'] = json.dumps({n: np.round(verts(part(n)), 2).tolist() for n in ('Skin', 'Head') if part(n)})
def save(folder, names):
    os.makedirs(folder, exist_ok=True); t = bpy.data.texts.new('made on'); t.write(k.SC['body'].replace('], [', '],\n[')); keep = []        # one endless line would take Blender a quarter of a minute
    for n in names:
        O = set(group(n)); own = {o['part'] for o in O}; C = [[[c for c in q[0] if c in own], *q[1:]] for L in json.loads(k.SC.get('covers', '{}')).values() for q in L]
        for o in O: o['group'] = n; o['hides'] = json.dumps(C); o['unit'] = k.SC['unit']
        p = os.path.join(folder, f'{k.NAME}-{n}.blend'); bpy.data.libraries.write(p, O | {t}, fake_user=True, compress=True); keep.append(p)
    bpy.data.texts.remove(t); return keep
def _face(P, on):
    """The front of a face as a smooth sheet y(x, z), closed over the eyes and the mouth, from the points of the skin that lie round them."""
    from scipy.interpolate import RBFInterpolator as Sheet
    Q = P[on]; c = (P[on][:, 1].min() + P[on][:, 1].max()) / 2; Q = Q[Q[:, 1] < c - 12]; f = Sheet(Q[::2][:, [0, 2]], Q[::2][:, 1], neighbors=90, smoothing=.05); return lambda p: f(np.asarray(p, float)[:, [0, 2]])
def _lay(o, move, old, new, size=1.):
    """Lays the plates of an eye or a mouth as deep behind another face as they lay behind their own, in every expression. size: of the new opening against the old one."""
    P0 = verts(o); Q0 = move(P0)
    def there(P): Q = Q0 + (P - P0) * size; Q[:, 1] = P[:, 1] + new(Q) - old(P); return Q
    K = o.data.shape_keys.key_blocks if o.data.shape_keys else []; U = k.S; D = []
    for b in K: q = np.zeros(len(b.data) * 3); b.data.foreach_get('co', q); D.append(there(q.reshape(-1, 3) / U))
    place(o, there(P0)); [b.data.foreach_set('co', (q * U).ravel()) for b, q in zip(K, D)]; o.data.update()
def _scale(o, r):
    for D in (o.data.vertices, *[b.data for b in (o.data.shape_keys.key_blocks if o.data.shape_keys else [])]): q = np.zeros(len(D) * 3); D.foreach_get('co', q); D.foreach_set('co', q * r)
    o.data.update()
def take(path):
    """Brings a saved group into the scene and fits it to the character that stands there: clothes and shoes to the body, hair, ornaments and
    eyes to the head. Any two characters made with figure() can swap. What was there of that group goes out."""
    with bpy.data.libraries.load(path) as (src, dst): dst.objects = src.objects; dst.texts = [t for t in src.texts if t.startswith('made on')]
    O = [o for o in dst.objects if o]; n = O[0]['group']; [bpy.data.objects.remove(o) for o in group(n)]; hides = json.loads(O[0].get('hides', '[]')); old = {m: np.array(v, float) for m, v in json.loads(dst.texts[0].as_string()).items()}; bpy.data.texts.remove(dst.texts[0]); worn = n in ('Outfit', 'Shoes')
    if worn:
        o = part('Skin'); v = verts(o); w = old.get('Skin', v[:0])
        if len(v) != len(w): raise SystemExit('this body was not made with wear.figure()')
        if n == 'Shoes':                            # a shoe shapes the foot: a high heel stands on its toes, whoever wears it. It flows into the leg above the ankle
            low = k.section('Skin/Feet')[1]; top = v[low][:, 2].max(); u = v.copy()
            for q in (-1, 1): m = (v[:, 0] * q > 0) & (v[:, 2] < top + 26); ring = m & (np.abs(v[:, 2] - top) < 5); d = (v[ring] - w[ring]).mean(0) * (1, 1, 0); f = sm(top + 24, top - 2, v[m][:, 2])[:, None]; u[m] = v[m] * (1 - f) + (w[m] + d) * f
            place(o, u); g = Fit(v, u, faces()); [place(part(q), g(verts(part(q)), 2.)) for q in NAILS if part(q)]; J = json.loads(o['joints'])
            if 'foot' in J: J['foot'] = g(np.array(J['foot']), 4.).tolist(); o['joints'] = json.dumps(J)
        f = Fit(w, skin(), faces())
    elif 'Head' in old:                             # heads of an older build, a part of their own: they have no points in common, and the same direction from the middle is the same place
        A = old['Head'][::3]; v = k.points('Head'); F_ = k.surf(['Head'])[1]; c0, c1 = [np.array([0, (q[:, 1].min() + q[:, 1].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2]) for q in (old['Head'], v)]; sc = np.ptp(v[:, 2]) / np.ptp(old['Head'][:, 2]); T = BVHTree.FromPolygons(v.tolist(), F_); B = []
        for a in A: d = unit((a - c0) * (1, 1, 1)); h = T.ray_cast(Vector(c1 + d * 200), Vector(-d)); B.append(h[0] if h[0] is not None else c1 + (a - c0) * sc)
        f = Fit(A, np.array(B, float), [[0, 1, 2]])
    else:                                           # every head has the same points: the eyes go with the rim of the eyes, the mouth with the lips, the hair with the skull
        o = part('Skin'); v = verts(o); w = old['Skin']; on = k.section('Skin/Head')[1]
        if len(v) != len(w): raise SystemExit('this head was not made with wear.figure()')
        if n in ('Eyes', 'Mouth'): q = k.read(o, 'What'); on = on & np.isin(np.abs(q), (1, 2) if n == 'Eyes' else (3,))
        f = Fit(w[on], v[on], [[0, 1, 2]])
        if n in ('Eyes', 'Mouth'): skin_ = [_face(p, (q >= 0) & k.section('Skin/Head')[1]) for p in (w, v)]; rim = q == (1 if n == 'Eyes' else 3); size = np.ptp(v[rim, 0]) / np.ptp(w[rim, 0])
    held = {}
    for o in O:
        k.put(o, n); _scale(o, k.SC['unit'] / o.get('unit', k.SC['unit']))      # a taller character has larger units
        for m in o.data.materials:
            if m: m[k.TAG] = k.NAME
        if worn: held[o['part']] = f.cloth(o)
        elif n in ('Eyes', 'Mouth') and 'Head' not in old: _lay(o, lambda P: f(P, 2.), *skin_, size)
        else: place(o, f(verts(o), 2. if n in ('Eyes', 'Mouth') else 10.))
    if worn: k.SC['covers'] = json.dumps({**json.loads(k.SC.get('covers', '{}')), n: hides}); recover()
    if n == 'Hair': k.apart([p for p in ('Hair_Skull', 'Hair_Cap') if part(p)], ['Head'], .9, rise=True)
    return f, held
def become(T, groups=('Outfit', 'Shoes', 'Hair', 'Ornaments', 'Head', 'Eyes', 'Mouth'), **shape):
    """Gives the body in the scene other sliders and refits all that it wears. T: what figure() got. Returns the Fit: its call moves
    the joints of the rig too."""
    o = part('Skin'); A = skin(); B = A + points(T, **shape) - points(T); f = Fit(A, B, faces()); held = {}
    for n in groups:
        for q in group(n):
            if n in ('Outfit', 'Shoes'): held[q['part']] = f.cloth(q)
            else: place(q, f(verts(q), 30.))         # the head stays as it is: it only moves with the neck
    for q in NAILS:
        if part(q): place(part(q), f(verts(part(q)), 2.))
    for q in o.data.attributes:                      # the other poses of the foot go along
        if q.name.startswith('Tread'): v = np.zeros(B.size, 'f4'); q.data.foreach_get('vector', v); q.data.foreach_set('vector', (v + (B - A).ravel()).astype('f4'))
    o['joints'] = json.dumps(k.knuckles(json.loads(o['joints']), f)); place(o, B); recover(); return f, held
