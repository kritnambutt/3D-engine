"""A body under the clothes, and clothes that fit any body.

  J = wear.figure(T, bust=1.6, hips=1.1)       the bare body in a plain inner suit, from the tables T, with sliders. Every body made here has
                                               the same points in the same order, whatever the sliders say: that is what makes clothes fit
  wear.wear(group, to)                         refits the finished parts of a group (outfit, shoes, hair...) from the body they were made on
  wear.cover(clothes)                          hides the skin that lies under cloth, so it can never come through while she moves
  wear.save(folder)                            one .blend per group: Outfit, Shoes, Hair, Eyes..., each with the body it was made on
  wear.take(path)                              puts a saved group on the body that is in the scene, fitted

A garment is not scaled. Each of its points follows the skin nearest to it, so a skirt widens with the hips and a bodice with the chest,
and then it is pushed out until it is as far from the new skin as it was from the old one."""
import bpy, os, json, numpy as np
import toon_kit as k
from toon_kit import sm, unit, spline, shell, Mesh, verts, part, place, loose, normals
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
SKIN = ('Torso', 'Arms', 'Legs', 'Neck', 'Hand_L', 'Hand_R', 'Feet')
SHAPE = dict(bust=1., waist=1., hips=1., shoulders=1., arms=1., legs=1., tall=1.)

# ---------- the body ----------
def grow(P, shape):
    """The sliders, as one smooth change of space: every point of a body, and every joint, goes through it."""
    s = {**SHAPE, **shape}; P = np.array(P, float); x, z = P[..., 0].copy(), P[..., 2].copy(); up = z.copy(); near = np.abs(x) < 47; w = np.ones(z.shape)
    for q, c, d in ((s['waist'], 396, 22), (s['hips'], 338, 30)): w += (q - 1) * np.exp(-((z - c) / d) ** 2) * (np.abs(x) < 60) * (1 - sm(40, 60, np.abs(x)))
    P[..., 0] *= w; P[..., 1] = -14 + (P[..., 1] + 14) * w; P[..., 0] += np.sign(x) * 38 * (s['shoulders'] - 1) * sm(24, 42, np.abs(x)) * sm(404, 440, z)
    leg = s['tall'] - 1; P[..., 2] = z + leg * (np.clip(z, 60, 330) - 60); return P
def figure(T, color, suit, line, group='Body', make=True, **shape):
    """T: dict(torso=rows of a shell from the crotch to the neck, bust=(x, z, width, height, depth), arm=[((x, y, z), r)...], leg=[...],
    neck=[...], wrist, knuckle, hand={...}, lean=x shift of the legs). Returns the parts as Mesh objects, or makes them."""
    s = {**SHAPE, **shape}; out = {}; g = lambda A: grow(A, s); h = shell(T['torso'], 2.15); z = np.linspace(h.z0, h.z1, 78); a = np.linspace(0, 2 * np.pi, 72, endpoint=False); P = np.stack([h(a, q) for q in z]); bx, bz, bw, bh, bd = T['bust']
    b = np.exp(-((np.abs(P[..., 0]) - bx) / bw) ** 2 - ((P[..., 2] - bz) / bh) ** 2) * np.clip(-P[..., 1] / 25, 0, 1); P[..., 1] -= bd * s['bust'] * b; P[..., 2] -= .25 * bd * max(0, s['bust'] - 1) * b; c = lambda v, lo, hi: np.where(((v > lo) & (v < hi))[..., None], np.asarray(suit, float), np.asarray(color, float)); lean = T.get('lean', 0)
    out['Torso'] = Mesh('Torso', 'Skin', color, line, group=group, shadow=.5).grid(g(P), np.broadcast_to(c(z[:, None], -99, T.get('top', 446)), P.shape), close=True, cap=True); n = Mesh('Neck', 'Skin', color, line, group=group, shadow=.7); n.tube([p for p, _ in T['neck']], [r for _, r in T['neck']], k=30, n=24, flat=.9); out['Neck'] = n
    A, L = Mesh('Arms', 'Skin', color, line, group=group, shadow=.35), Mesh('Legs', 'Leg' if 'Leg' in k.MAT else 'Skin', color, line, group=group, shadow=.35); m = lambda p, q: np.array(p, float) * (q, 1, 1)
    for q in (-1, 1):
        A.tube([m(p, q) for p, _ in T['arm']], [r * s['arms'] for _, r in T['arm']], k=28, n=70); L.tube([m(p, q) + (T.get('lean', 0), 0, 0) for p, _ in T['leg']], [r * s['legs'] for _, r in T['leg']], k=28, n=80, up=(1, 0, 0)); L.C[-1] = c(L.V[-1][:, 2], T.get('suit', 306), 999)
        H = Mesh('Hand_' + 'RL'[q > 0], 'Skin', color, line, group=group, outline=.4, shadow=.3); H.J = k.hand(H, m(T['wrist'], q), m(T['knuckle'], q), **T.get('hand', (lambda q: {}))(q)); out[H.name] = H
    F = Mesh('Feet', 'Skin', color, line, group=group, shadow=.3)
    for q in (-1, 1):                                # wider than high: rings across the path, each with a half width and a half height
        P = np.array([(*(m(p, q) + (lean, 0, 0)), b, e) for p, b, e in T['foot']]); P = np.c_[spline(P[:, :4], 54), spline(np.c_[P[:, :3], P[:, 4]], 54)[:, 3]]; t = unit(np.gradient(P[:, :3], axis=0)); u = unit(np.cross(t, [1., 0, 0])); o = np.linspace(0, 2 * np.pi, 26, endpoint=False)
        F.grid(P[:, None, :3] + P[:, 3, None, None] * np.cos(o)[None, :, None] * np.array([1., 0, 0]) + P[:, 4, None, None] * np.sin(o)[None, :, None] * u[:, None], close=True, cap=True)
    out.update(Arms=A, Legs=L, Feet=F)
    for nm, M in out.items():
        if nm != 'Torso': M.V = [g(v) for v in M.V]
    if make:
        for nm, M in out.items():
            ob = M.make()
            if hasattr(M, 'J'): ob['joints'] = json.dumps({f: g(p).tolist() for f, p in M.J.items()})
    return out
def points(body): return np.concatenate([np.concatenate(body[n].V) for n in SKIN])
def skin(names=SKIN): return np.concatenate([verts(part(n)) for n in names])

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
    def cloth(s, o, least=.7, near=12.):
        """Fits one finished part: follows the field, then stands as far from the new skin as it stood from the old."""
        v = verts(o); w = s(v); need = np.zeros(len(v)); dr = np.zeros_like(v); held = 0
        for _ in range(2):
            need[:] = 0
            for i in range(len(v)):
                c0, _ = s.off(s.TA, v[i], near)
                if c0 >= near or c0 < -4: continue
                c1, nn = s.off(s.TB, w[i], near)
                if nn is not None and c1 < (g := max(least, min(c0, 3.))): need[i] = g - c1; dr[i] = nn
            if need.max() < .05: break
            held += int((need > .05).sum()); L, e = loose(o); cnt = np.bincount(e.ravel(), minlength=len(v)) + 1.; M = dr * need[:, None]; ease = lambda A: np.stack([(A[:, j] + np.bincount(e[:, 0], A[e[:, 1], j], len(A)) + np.bincount(e[:, 1], A[e[:, 0], j], len(A))) / cnt for j in range(3)], 1)
            S = M.copy()
            for _ in range(6): S = ease(S); q = np.einsum('ij,ij->i', S, dr); short = need - q; S = np.where((need > 0)[:, None] & (short > 0)[:, None], S + dr * short[:, None], S)
            w = w + S
        place(o, w); 
        if 'joints' in o: o['joints'] = json.dumps({a: s(P).tolist() for a, P in json.loads(o['joints']).items()})
        return held
def faces(body): F, n = [], 0; [(F.extend([[a + i for a in f] for f in body[m].F]), None) for i, m in zip(np.cumsum([0] + [body[m].n for m in SKIN[:-1]]).tolist(), SKIN)]; return F

# ---------- a wardrobe ----------
def cover(clothes, names=('Torso', 'Arms', 'Legs', 'Neck', 'Feet'), reach=11., rows=2):
    """Hides the skin under cloth with a mask, so it cannot come through while she moves. rows: how many
    rows of skin go on under the edge of the cloth. Where the skin shows inside a wide opening, a boot for example, give it more, but only there:
    cover(clothes, ['Legs'], rows=5). Take the clothes off: uncover()."""
    k.SC['cover'] = json.dumps({**json.loads(k.SC.get('cover', '{}')), **{n: [c for c in clothes if part(c)] for n in names}})
    V, F = k._joined([part(n) for n in clothes if part(n)]); T = BVHTree.FromPolygons(np.concatenate(V).tolist(), F); hid = 0
    for nm in names:
        o = part(nm); v, n = verts(o), normals(o); peek = lambda p, q: (h := T.ray_cast(Vector(p), Vector(-q), 3.))[0] is not None and h[1] @ Vector(q) > 0        # skin that already stands out of the cloth a little
        under = np.array([T.ray_cast(Vector(p + q * .05), Vector(q), reach)[0] is not None or T.ray_cast(Vector(p + q * reach), Vector(-q), reach)[0] is not None or peek(p, q) for p, q in zip(v, n)]); L, e = loose(o); bare = ~under
        for _ in range(rows): b = bare.copy(); b[e[:, 0]] |= bare[e[:, 1]]; b[e[:, 1]] |= bare[e[:, 0]]; bare = b          # some rows of faces go on under the edge of the cloth
        g = o.vertex_groups.get('Bare') or o.vertex_groups.new(name='Bare'); g.remove(list(range(len(v)))); g.add(np.flatnonzero(bare).tolist(), 1., 'REPLACE'); m = o.modifiers.get('Under') or o.modifiers.new('Under', 'MASK'); m.vertex_group = 'Bare'; m.show_viewport = m.show_render = True; o.modifiers.move(o.modifiers.find('Under'), 0); hid += int((~bare).sum())
    return hid
def uncover(names=('Torso', 'Arms', 'Legs', 'Neck', 'Feet')):
    for nm in names:
        m = part(nm).modifiers.get('Under') if part(nm) else None
        if m: m.show_viewport = m.show_render = False
def group(n): c = next((c for c in k.SC.collection.children if c.get('group') == n), None); return [o for o in c.objects if o.type == 'MESH'] if c else []
def show(names):
    """Only these groups are seen: wear.show(['Body', 'Head', 'Eyes', 'Hair']) takes the outfit and the shoes off."""
    for c in k.SC.collection.children:
        if c.get('group'): c.hide_render = c.hide_viewport = c['group'] not in names
def note():
    """Writes the body and the head that the parts were made on into the scene. save() sends them along."""
    k.SC['body'] = json.dumps({n: np.round(verts(part(n)), 2).tolist() for n in (*SKIN, 'Head') if part(n)})
def save(folder, names):
    os.makedirs(folder, exist_ok=True); t = bpy.data.texts.new('made on'); t.write(k.SC['body']); keep = []
    for n in names:
        O = set(group(n))
        for o in O: o['group'] = n
        p = os.path.join(folder, f'{k.NAME}-{n}.blend'); bpy.data.libraries.write(p, O | {t}, fake_user=True, compress=True); keep.append(p)
    bpy.data.texts.remove(t); return keep
def take(path):
    """Brings a saved group into the scene and fits it to the character that stands there: clothes and shoes to the body, hair, ornaments and
    eyes to the head. Any two characters made with figure() and toon_kit.Face can swap. What was there of that group goes out."""
    with bpy.data.libraries.load(path) as (src, dst): dst.objects = src.objects; dst.texts = [t for t in src.texts if t.startswith('made on')]
    O = [o for o in dst.objects if o]; n = O[0]['group']; [bpy.data.objects.remove(o) for o in group(n)]; old = {m: np.array(v, float) for m, v in json.loads(dst.texts[0].as_string()).items()}; bpy.data.texts.remove(dst.texts[0]); on = SKIN if n in ('Outfit', 'Shoes') else ('Head',); F = []; i = 0
    if on is SKIN:
        if any(len(part(m).data.vertices) != len(old[m]) for m in SKIN): raise SystemExit('this body was not made with figure()')
        if n == 'Shoes':                            # a shoe shapes the foot: a high heel stands on its toes, whoever wears it. The legs stay
            o = part('Feet'); v = verts(o); w = old['Feet'].copy()
            for q in (-1, 1): a, b = [(u[:, 0] * q > 0) & (u[:, 2] > u[:, 2].max() - 6) for u in (v, w)]; w[w[:, 0] * q > 0, :2] += (v[a].mean(0) - w[b].mean(0))[:2]
            place(o, w)
        for m in SKIN: o = part(m); F += [[a + i for a in p.vertices] for p in o.data.polygons]; i += len(o.data.vertices)
        f = Fit(np.concatenate([old[m] for m in SKIN]), skin(), F)
    else:                                           # heads have no points in common: the same direction from the middle is the same place
        A = old['Head'][::3]; v = verts(part('Head')); c0, c1 = [np.array([0, (q[:, 1].min() + q[:, 1].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2]) for q in (old['Head'], v)]; sc = np.ptp(v[:, 2]) / np.ptp(old['Head'][:, 2]); T = BVHTree.FromPolygons(v.tolist(), [list(p.vertices) for p in part('Head').data.polygons]); B = []
        for a in A: d = unit((a - c0) * (1, 1, 1)); h = T.ray_cast(Vector(c1 + d * 200), Vector(-d)); B.append(h[0] if h[0] is not None else c1 + (a - c0) * sc)
        f = Fit(A, np.array(B, float), [[0, 1, 2]])
    held = {}
    for o in O:
        k.put(o, n)
        for m in o.data.materials:
            if m: m[k.TAG] = k.NAME
        if on is SKIN: held[o['part']] = f.cloth(o)
        else: place(o, f(verts(o), 10.))
    if n == 'Hair' and part('Head'): k.apart([p for p in ('Hair_Skull', 'Hair_Cap') if part(p)], ['Head'], .9, rise=True)
    return f, held
def become(T, look=None, groups=('Outfit', 'Shoes', 'Hair', 'Ornaments', 'Head', 'Eyes'), **shape):
    """Gives the body in the scene other sliders and refits all that it wears. T and look: what figure() got. Returns the Fit: its call moves
    the joints of the rig too."""
    P, Q = [figure(T, (0, 0, 0), (0, 0, 0), None, make=False, **s) for s in ({}, shape)]; A = skin(); B = A + points(Q) - points(P); f = Fit(A, B, faces(P)); i = 0; held = {}
    for n in groups:
        for o in group(n):
            if n in ('Outfit', 'Shoes'): held[o['part']] = f.cloth(o)
            else: place(o, f(verts(o), 30.))         # the head stays as it is: it only moves with the neck
    for m in SKIN:
        o = part(m); c = len(o.data.vertices)
        if 'joints' in o: o['joints'] = json.dumps({a: f(p).tolist() for a, p in json.loads(o['joints']).items()})
        place(o, B[i:i + c]); i += c
    return f, held
