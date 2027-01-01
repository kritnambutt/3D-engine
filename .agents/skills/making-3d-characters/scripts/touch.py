"""What may not pass through what. Solids made from the finished meshes, cloth and hair that stay outside them, and a check that counts
what still passes through and what jumps. swing.py uses the first two. The check is `python touch.py Name-rig.blend Walk Run`, or
touch.check('Walk') and touch.calm('Walk') in a script.

A solid is not a capsule. The body with its clothes is cut into small cells once (inside or outside), and every bone carries its part of
that map along. So hair rests on the real shoulder, whatever the body or the dress looks like."""
import bpy, sys, os, json, numpy as np
import toon_kit as k
from toon_kit import sm, unit, verts, part, loose
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

def tree(V, F): return BVHTree.FromPolygons(np.asarray(V).tolist(), F)
def filled(V, F, cell=2.2, pad=5):
    """Cells that lie inside the surface: rays along x and y count how often they go in and out. Open ends at the top and bottom and holes in one side are fine."""
    V = np.asarray(V, float); lo = V.min(0) - pad * cell; n = np.ceil((V.max(0) - lo) / cell).astype(int) + pad; T = tree(V, F); g = [lo[i] + cell * np.arange(n[i]) for i in range(3)]; hit = np.zeros((*n, 2), bool); hole = np.zeros((*n, 2), bool)
    for ax, ot in ((0, 1), (1, 0)):
        d = Vector(np.eye(3)[ax])
        for i, a in enumerate(g[ot]):
            for j, z in enumerate(g[2]):
                p = np.zeros(3); p[ax], p[ot], p[2] = lo[ax] - 1, a + .013, z + .017; X, S = [], []; q = Vector(p)
                while True:
                    h = T.ray_cast(q, d)
                    if h[0] is None: break
                    X.append(h[0][ax]); S.append(1 if h[1][ax] < 0 else -1); q = h[0] + d * 1e-3
                if X: c = np.cumsum(S)[np.clip(np.searchsorted(X, g[ax]) - 1, 0, None)] * (g[ax] > X[0]) * (g[ax] < X[-1]) > 0; ix = [slice(None), slice(None), j, 0 if ax == 0 else 1]; ix[ot] = i; hit[tuple(ix)] = c; hole[tuple(ix)] = sum(S) != 0        # a line through an opening (an eye) tells nothing
    return (hit | hole).all(-1) & hit.any(-1), lo, cell
class Solid:
    """The part of a filled shape that one bone carries: signed distance (below 0 inside) and the way out, on a grid in the rest pose."""
    def __init__(s, bone, In, lo, cell, own):
        from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
        A = In & own; ix = np.argwhere(A); a, b = np.maximum(ix.min(0) - 6, 0), np.minimum(ix.max(0) + 7, A.shape); A = A[tuple(slice(*q) for q in zip(a, b))]; D = gf((edt(~A) - edt(A)) * cell, .8); G = np.stack(np.gradient(D, cell), -1); G /= np.maximum(np.linalg.norm(G, axis=-1, keepdims=True), 1e-6); s.bone, s.lo, s.cell, s.n, s.T = bone, lo + a * cell, cell, np.array(A.shape), np.concatenate([D[..., None], G], -1).reshape(-1, 4).astype('f4')
    def __call__(s, x, R, t):
        """(which points are near, distance, way out)."""
        u = ((x - t) @ R - s.lo) / s.cell; near = np.flatnonzero(((u > 0) & (u < s.n - 1.001)).all(1))
        if not len(near): return near, np.zeros(0), np.zeros((0, 3))
        u = u[near]; i = u.astype(int); f = u - i; ny, nz = s.n[1], s.n[2]; o = (i[:, 0] * ny + i[:, 1]) * nz + i[:, 2]; v = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): v = v + (np.abs(1 - a - f[:, 0]) * np.abs(1 - b - f[:, 1]) * np.abs(1 - c - f[:, 2]))[:, None] * s.T[o + (a * ny + b) * nz + c]
        return near, v[:, 0], v[:, 1:] @ R.T
def solids(parts, skins, share=.12, above=None, **o):
    """One Solid per bone for the shape that the parts (or sections of the skin) make together. skins: part -> (bones, weights), from Rig.bind. above: leaves out what lies
    lower and belongs to no arm."""
    L = k.sections(parts); v, F = k.surf(parts); A = v; L = [(skins[o['part']][0], skins[o['part']][1][on]) for o, on in L]
    if above is not None:
        arm = np.concatenate([Q[:, [i for i, b in enumerate(K) if 'Arm' in b or 'Hand' in b]].sum(1) for K, Q in L]) > .1; keep = arm | (v[:, 2] > above); F = [f for f in F if all(keep[i] for i in f)]; u = np.unique(np.concatenate([np.asarray(f) for f in F])); at = np.zeros(len(v), int); at[u] = np.arange(len(u)); F = [[int(at[i]) for i in f] for f in F]; A = v[u]
    In, lo, cell = filled(A, F, **o); ix = np.argwhere(In); names = sorted({b for K, _ in L for b in K}); W = np.zeros((len(v), len(names))); i = 0
    for K, Q in L: W[i:i + len(Q), [names.index(b) for b in K]] = Q; i += len(Q)
    t = KDTree(len(v)); [t.insert(Vector(q), m) for m, q in enumerate(v)]; t.balance(); w = np.stack([W[t.find(Vector(lo + q * cell))[1]] for q in ix]); out = []
    for j, b in enumerate(names):
        if above is not None and b.endswith(('Leg', 'Foot', 'ToeBase')): continue
        own = np.zeros(In.shape, bool); own[tuple(ix[w[:, j] > share].T)] = True
        if own.sum() > 30: out.append(Solid(b, In, lo, cell, own))
    return out
class Hull:
    """How far a set of points reaches in every direction round an upright line: the legs inside a skirt, or the skirt beside the arms.
    Made again for every frame, in the frame of the hips."""
    NA, DZ = 64, 5.
    def __init__(s, centre, z0, z1): s.c, s.z0, s.z1, s.nz = np.asarray(centre, float), z0, z1, int((z1 - z0) / s.DZ) + 2
    def read(s, x, fill=False, soft=1.):
        from scipy.ndimage import gaussian_filter1d as g1, maximum_filter as mx
        q = x[:, :2] - s.c; r = np.linalg.norm(q, axis=1); a = np.arctan2(q[:, 0], -q[:, 1]) / (2 * np.pi) * s.NA % s.NA; h = (x[:, 2] - s.z0) / s.DZ; H = np.zeros((s.NA, s.nz))
        for da in (0, 1):
            for dz in (0, 1): i, j = (a.astype(int) + da) % s.NA, np.floor(h).astype(int) + dz; m = (j >= 0) & (j < s.nz); np.maximum.at(H, (i[m], j[m]), r[m])
        if fill:                                    # a closed skirt: empty cells take the value beside them
            for _ in range(4): e = H == 0; H[e] = mx(H, 3, mode=('wrap', 'nearest'))[e]
        else:                                       # legs: above its highest point a leg fades out slowly, or the edge would throw the cloth up
            H = mx(H, (3, 3), mode=('wrap', 'nearest'))
            for i in range(1, s.nz): H[:, i] = np.maximum(H[:, i], H[:, i - 1] * .94)
        return g1(g1(H, soft, axis=0, mode='wrap'), .8, axis=1, mode='nearest') if soft else H
    def __call__(s, x, H, reach=1.):
        """Distance outside the hull (below 0 inside) and the way out. reach: the least radius that counts."""
        q = x[:, :2] - s.c; r = np.maximum(np.linalg.norm(q, axis=1), 1e-6); a = np.arctan2(q[:, 0], -q[:, 1]) / (2 * np.pi) * s.NA % s.NA; h = np.clip((x[:, 2] - s.z0) / s.DZ, 0, s.nz - 1.001); i, j = a.astype(int) % s.NA, h.astype(int); f, g = a - a.astype(int), h - j; i1 = (i + 1) % s.NA
        lo, hi = H[i, j] * (1 - f) + H[i1, j] * f, H[i, j + 1] * (1 - f) + H[i1, j + 1] * f; R = lo * (1 - g) + hi * g; sl = np.clip((hi - lo) / s.DZ, -.8, .8); c = 1 / np.sqrt(1 + sl * sl); inz = (x[:, 2] > s.z0 - 3) & (R > reach)
        return np.where(inz, np.maximum((r - R) * c, x[:, 2] - s.z1), 99.), np.c_[q / r[:, None], -sl] * c[:, None]
class Cloth:
    """Sample points of parts that hang on chains, and how a push on them moves the joints of the chains."""
    def __init__(s, C, M, parts, skins, bones, most=2200, seed=2, joints=0, grip=2.):
        import scipy.sparse as sp
        r = np.random.default_rng(seed); at = {f"{c['n']}_{m}": (i, m) for i, c in enumerate(C) for m in range(len(c['P']) - 1)}; s.v, s.B, s.W, s.part = [], [], [], []; base = {b: len(C) * M + i for i, b in enumerate(bones)}
        for p in parts:
            v = verts(part(p)); K, Q = skins[p]; hang = Q[:, [i for i, b in enumerate(K) if b in at]].sum(1) if any(b in at for b in K) else np.zeros(len(v)); ix = np.flatnonzero(hang > .3)
            if not len(ix): continue
            ix = ix[r.permutation(len(ix))[:most]]; o = np.argsort(-Q[ix], 1)[:, :4]; w = np.take_along_axis(Q[ix], o, 1); w = np.pad(w, ((0, 0), (0, 4 - w.shape[1]))); o = np.pad(o, ((0, 0), (0, 4 - o.shape[1]))); id_ = np.array([at[b][0] * M + at[b][1] if b in at else base[b] for b in K]); s.v.append(v[ix]); s.B.append(id_[o]); s.W.append(w / w.sum(1, keepdims=True)); s.part += [p] * len(ix)
        for i, c in enumerate(C):                   # the joints themselves count too: cloth that is folded up finds its way out faster
            for m in range(1, len(c['P'])):
                for t in np.arange(joints) / max(joints, 1): s.v.append((c['P'][m] * (1 - t) + c['P'][m - 1] * t)[None]); s.B.append(np.array([[i * M + m - 1] * 4])); s.W.append(np.array([[1., 0, 0, 0]])); s.part.append('joint')
        s.v, s.B, s.W, s.part = np.concatenate(s.v), np.concatenate(s.B), np.concatenate(s.W), np.array(s.part); I, J, X = [], [], []; n = len(s.v); s.lim = np.full(n, 99.)
        for q in range(4):
            m = np.flatnonzero((s.B[:, q] < len(C) * M) & (s.W[:, q] > 0)); c, j = s.B[m, q] // M, s.B[m, q] % M
            if not len(m): continue
            a = np.array([C[i]['P'][h] for i, h in zip(c, j)]); b = np.array([C[i]['P'][h + 1] for i, h in zip(c, j)]); e = b - a; t = np.clip(((s.v[m] - a) * e).sum(1) / (e * e).sum(1), 0, 1.); I += [m, m]; J += [c * M + j, c * M + j + 1]; X += [np.where(j > 0, s.W[m, q] * (1 - t), 0), s.W[m, q] * t]
        s.S = sp.csr_matrix((np.concatenate(X), (np.concatenate(I), np.concatenate(J))), (n, len(C) * M)); s.St = s.S.T.tocsr(); s.free = np.clip(np.asarray(s.S.sum(1))[:, 0], 0, 1); s.g = s.free ** grip * np.minimum(1 / np.maximum(np.asarray(s.S.multiply(s.S).sum(1))[:, 0], 1e-3), 2)      # a point near the root hardly moves with the joints, so it asks for little
    def at(s, R, T):                                # where the points are, for turns R and shifts T of all bones (chains first)
        return (s.W[:, :, None] * (np.einsum('nqij,nj->nqi', R[s.B], s.v) + T[s.B])).sum(1)
    def pull(s, d):                                 # the joints' share of the pushes d on the points: the deepest count most
        h = np.linalg.norm(d, axis=1); w = s.St @ h; return (s.St @ (d * (s.g * h)[:, None])) / np.maximum(w, 1e-6)[:, None]

# ---------- the check ----------
def inside(T, x, most=60., rays=np.array([unit(q) for q in np.ndindex(3, 3, 3) if q != (1, 1, 1) for q in [np.array(q) - 1.]])):
    """How deep the point x lies inside the surface T, 0 when outside. Most rays that leave it must meet the surface from behind."""
    q, n, _, d = T.find_nearest(Vector(x), most)
    if q is None or (Vector(x) - q) @ n > -1e-4: return 0.
    b = sum(1 for r in rays[::2] if (h := T.ray_cast(Vector(x), Vector(r)))[0] is not None and h[1] @ Vector(r) > 0); return d if b >= 8 else 0.
def shape(o, dg):
    """The part as it stands in this frame, without its outline and thickness."""
    keep = [(m, m.show_viewport) for m in o.modifiers if m.type in ('SOLIDIFY', 'MASK')]
    e = o.evaluated_get(dg); me = e.to_mesh(); v = np.zeros(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); e.to_mesh_clear(); return v.reshape(-1, 3) / k.S
def face_out(v, o):
    """The normals of the points v of a part."""
    o.data.calc_loop_triangles(); t = np.zeros(len(o.data.loop_triangles) * 3, int); o.data.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3); a = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v, float); [np.add.at(n, t[:, i], a) for i in range(3)]; return unit(n)
def check(action, frames=None, deep=1., most=1500, pairs=None):
    """For every frame, what lies deeper than `deep` units inside something else: {pair: (share of frames, deepest, mean number of points)}.
    pairs: name -> (parts that must stay out, parts they must stay out of); 'Skin/Arms' is a section of the skin. swing.py writes them when it binds.
    What already lies inside in the rest pose (roots of hair, the top of a skirt under the belt) is left out."""
    pairs = pairs or json.loads(k.SC.get('touch', '{}')); A = bpy.data.actions[f'{k.NAME} {action}']; rig = next(o for o in k.SC.objects if o.type == 'ARMATURE'); rig.animation_data.action = A; N = int(A.frame_end); frames = list(range(0, N, max(1, N // 32))) if frames is None else frames; part = lambda p: k.part(p.split('/')[0]); use = sorted({p for a, b in pairs.values() for p in a + b if part(p)}); r = np.random.default_rng(1); mods = [m for p in use for m in part(p).modifiers if m.type != 'ARMATURE']; [setattr(m, 'show_viewport', False) for m in mods]
    def drawn(o):                                   # skin that cover() hides cannot be seen, so it cannot come through
        g = o.vertex_groups.get('Bare') if o.modifiers.get('Under') else None; b = np.ones(len(o.data.vertices), bool)
        if g: b = np.array([any(q.group == g.index for q in v.groups) for v in o.data.vertices])
        return b
    seen = {p: drawn(part(p)) for p in use}; D = {p: seen[p] & k.section(p)[1] for p in use}; F = {p: [list(q.vertices) for q in part(p).data.polygons if all(seen[p][i] for i in q.vertices) and any(D[p][i] for i in q.vertices)] for p in use}
    def stand(names, dg): S = {o.name: shape(o, dg) for o in {part(p).name: part(p) for p in names}.values()}; return {p: S[part(p).name] for p in names}
    def test(V, pick=None):
        out = {}
        for n, (a, b) in pairs.items():
            a, b = [p for p in a if p in use], [p for p in b if p in use]
            if not a or not b: continue
            off = np.cumsum([0] + [len(V[p]) for p in b]); T = tree(np.concatenate([V[p] for p in b]), [[i + int(o) for i in f] for p, o in zip(b, off) for f in F[p]]); out[n] = {p: np.array([inside(T, x) for x in V[p][S[p] if pick is None else pick[n][p]]]) for p in a}
        return out
    over = {p: [c for c in L if part(c)] for p, L in json.loads(k.SC.get('cover', '{}')).items() if part(p) and part(p).modifiers.get('Under')}; over = {p: L for p, L in over.items() if L}; more = {*over, *sum(over.values(), [])}; mine = {p: np.flatnonzero(drawn(part(p)) & k.section(p)[1]) for p in over}
    mods += [m for p in more - set(use) for m in part(p).modifiers if m.type != 'ARMATURE']; [setattr(m, 'show_viewport', False) for m in mods]; FC = {c: [list(q.vertices) for q in part(c).data.polygons] for c in more}
    def through(V, NV, U=None, reach=11.):          # skin that shows, against the cloth on it: how far it stands out of the cloth
        out = {}
        for p, L in over.items():
            off = np.cumsum([0] + [len(V[c]) for c in L]); T = tree(np.concatenate([V[c] for c in L]), [[i + int(o) for i in f] for c, o in zip(L, off) for f in FC[c]]); ray = lambda i, q: T.ray_cast(Vector(V[p][i] + NV[p][i] * .05), Vector(NV[p][i] * q), reach)
            deep = lambda i: h[3] if ray(i, 1)[0] is None and (h := ray(i, -1))[0] is not None and h[1] @ Vector(NV[p][i]) > 0 else 0.
            out[p] = np.array([i for i in mine[p] if ray(i, 1)[0] is not None or 0 < deep(i) < 5], int) if U is None else np.array([deep(i) for i in U[p]])
        return out if U is None else np.concatenate(list(out.values()))
    at0 = ({p: verts(part(p)) for p in more}, {p: k.normals(part(p)) for p in over}); U = through(*at0) if over else {}; rest = through(*at0, U) if over else 0      # a hem may go into the skin where it was made that way: only what comes out further counts
    S = {p: r.permutation(np.flatnonzero(D[p]))[:most] for p in use}; base = test({p: verts(part(p)) for p in use}); pick = {n: {p: S[p][q < .4] for p, q in d.items()} for n, d in base.items()}
    def one(f): k.SC.frame_set(int(f)); dg = bpy.context.evaluated_depsgraph_get(); V = stand({*use, *more}, dg); g = test(V, pick); return g, through(V, {p: face_out(V[p], part(p)) for p in over}, U) if over else np.zeros(0)
    got = k.share(one, frames); res = {}
    for n in base: D = [np.concatenate(list(g[n].values())) for g, _ in got]; bad = [d[d > deep] for d in D]; res[n] = (np.mean([len(b) > 0 for b in bad]), max([b.max() if len(b) else 0. for b in bad]), float(np.mean([len(b) for b in bad])), int(frames[int(np.argmax([b.max() if len(b) else 0. for b in bad]))]), sum(map(len, pick[n].values())))
    if over: bad = [d[(d > .3) & (d > rest + .5)] for _, d in got]; top = [b.max() if len(b) else 0. for b in bad]; res['skin through the cloth'] = (np.mean([len(b) > 0 for b in bad]), max(top), float(np.mean([len(b) for b in bad])), int(frames[int(np.argmax(top))]), sum(map(len, U.values())))
    [setattr(m, 'show_viewport', True) for m in mods]; return res
def calm(action):
    """How evenly hair and cloth move, seen from the hips: {chain: (largest step between two frames, jolt)}, in units. The jolt is the change of
    the step: a swing has a small one, a twitch a large one. Pictures of single frames don't show it."""
    rig = next(o for o in k.SC.objects if o.type == 'ARMATURE'); A = bpy.data.actions[f'{k.NAME} {action}']; rig.animation_data.action = A; G = {}
    for b in rig.data.bones:
        if '_' in b.name: G.setdefault(b.name.rstrip('0123456789').rstrip('_').rstrip('0123456789'), []).append(b.name)
    X = {g: [] for g in G}
    for f in range(int(A.frame_end)):
        k.SC.frame_set(f); m = np.linalg.inv(np.array(rig.pose.bones['Hips'].matrix))
        for g, n in G.items(): X[g].append([(m @ np.r_[np.array(rig.pose.bones[b].tail), 1])[:3] / k.S for b in n])
    return {g: (float(np.linalg.norm(x - np.roll(x, 1, 0), axis=2).max()), float(np.percentile(np.linalg.norm(np.roll(x, -1, 0) - 2 * x + np.roll(x, 1, 0), axis=2), 99))) for g, x in ((g, np.array(x)) for g, x in X.items())}
def report(action, res, how=None):
    print(f'{k.NAME} {action}'); [print(f'  {n:24s} {a * 100:5.0f}% of frames, deepest {d:5.1f} units (frame {f}), {c:6.1f} of {m} points') for n, (a, d, c, f, m) in res.items()]; [print(f'  {g:24s} largest step {a:5.1f}, jolt {b:5.1f}') for g, (a, b) in (how or {}).items()]
if __name__ == '__main__':
    p = os.path.abspath(sys.argv[1]); k.use(os.path.basename(p).split('-')[0].split('.')[0], p); [report(a, check(a), calm(a)) for a in sys.argv[2:] or ['Walk', 'Run', 'Idle']]
