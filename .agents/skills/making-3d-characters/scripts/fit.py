"""Brings a finished build closer to the sheet in all views at once. Needs bpy, numpy, scipy and opencv in one Python (the venv).

  python fit.py all  job.json 2 "what I changed"     the whole round: plain build, 2 pushes, pen lines, light, full build, score
  python fit.py push job.json Name.blend renders     one push -> a step in push.npz, Name-fit.blend
  python fit.py ink  job.json Name.blend renders     pen lines of the sheet that the model misses -> ink.json
  python fit.py tint job.json Name.blend renders     soft light and shade of the sheet -> a step in tint.npz
  python fit.py draw job.json Name.blend renders front q     pictures of a saved character

It measures only. The camera, the cut and the sheet stay as they are, and no pixel of the sheet lands on the model: `push` moves the shape on
a soft lattice, `ink` draws strokes of its own, `tint` is a slow change of the vertex colours. build.py repeats them (`after()` in
starter.py), so tables can still be changed afterwards: run `all` again. RAW=1 python build.py builds without them.
groups.json (optional) says which parts move together: {"set": {...}, "groups": {"armL": {"parts": ["Arms", "Hand_L"], "side": 1, "h": 16},
"hair": {"parts": ["Hair_*"], "over": ["Head"]}}, "tint": {"Hair_Tail": {"h": 13}, "Ears": {"skip": true}}}. Without it every group of parts
is one lattice. h: width of a cell in units, stiff: how much it resists, layers: how firmly things that lie on top of each other move together,
views: how much a view counts for the group, such as {"q": 0} for legs that the 3/4 view draws in another pose."""
import sys, os, json, subprocess, shutil, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import toon_kit as k, sheet
import scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.spatial import cKDTree
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def features(a, m, u):
    """What a point looks like: soft colour, and how far the outside is. The outside gets a colour no design has."""
    L = sheet.lab(cv2.bilateralFilter(a, 7, 22, 4)) * [.7, 1.2, 1.2]; L[m == 0] = (60, -90, 70); g = cv2.GaussianBlur(L.astype('f4'), (0, 0), .7 * u); l = cv2.GaussianBlur(sheet.lines(a, m, u).astype('f4'), (0, 0), .8 * u) * 60
    return np.dstack([g, l]).astype('f4')
def visible(O, F, step):
    """For every view a net of points that are seen: (part, point, u, z)."""
    V, P, own, n = [], [], [], 0
    for i, o in enumerate(O): v = k.verts(o); V.append(v); f = [[a + n for a in p.vertices] for p in o.data.polygons]; P += f; own += [i] * len(f); n += len(v)
    T = BVHTree.FromPolygons(np.concatenate(V).tolist(), P); out = {}
    for v, c in F['views'].items():
        a = np.radians(c['az']); r = np.array([np.cos(a), np.sin(a), 0]); d = np.array([-np.sin(a), np.cos(a), 0]); R = []
        for z in np.arange(2, F['top'] + 12, step):
            for x in np.arange(-F['W'] / 2 + 2, F['W'] / 2 - 2, step):
                h = T.ray_cast(Vector(r * x - d * 600 + (0, 0, z)), Vector(d), 1300)
                if h[0] is not None: R.append((own[h[2]], *h[0], x, z, abs(float(np.dot(h[1], d)))))
        out[v] = np.array(R)
    return out
def match(A, B, pts, u, F, reach, patch):
    """Where each point of the model is on the sheet: du, dz in units and how sure of each."""
    p, s = int(patch * u), int(reach * u); pad = p + s + 2; A, B = [cv2.copyMakeBorder(q, pad, pad, pad, pad, cv2.BORDER_REPLICATE) for q in (A, B)]; out = np.zeros((len(pts), 4)); g = np.arange(-s, s + 1); D2 = (g[None] ** 2 + g[:, None] ** 2) / u ** 2
    for i, (x, z) in enumerate(pts):
        c, r = int((x + F['W'] / 2) * u) + pad, int((F['z1'] - z) * u) + pad; t = B[r - p:r + p + 1, c - p:c + p + 1]; w = A[r - p - s:r + p + s + 1, c - p - s:c + p + s + 1]
        if t.shape[0] != 2 * p + 1 or t.shape[1] != 2 * p + 1 or w.shape[0] != 2 * (p + s) + 1 or w.shape[1] != 2 * (p + s) + 1: continue
        e = cv2.matchTemplate(w, t, cv2.TM_SQDIFF) / t[..., 0].size; var = float(t.reshape(-1, 4).var(0).sum()); e2 = e + .035 * var * D2 / reach ** 2 * 4 + .25 * D2; j = np.unravel_index(e2.argmin(), e2.shape); best = e[j]
        # sure when the patch has something to hold on to, fits well, and fits clearly worse a little further on
        # asked for across and up apart, because a point on a straight edge is sure across it and not along it
        if not (3 <= j[0] < 2 * s - 2 and 3 <= j[1] < 2 * s - 2): continue
        q = np.exp(-best / (.6 * var + 60)); out[i] = (j[1] - s) / u, -(j[0] - s) / u, np.clip((min(e2[j[0], j[1] - 3], e2[j[0], j[1] + 3]) - e2[j]) / 14, 0, 1) * q, np.clip((min(e2[j[0] - 3, j[1]], e2[j[0] + 3, j[1]]) - e2[j]) / 14, 0, 1) * q
    return out
class Lattice:
    def __init__(s, lo, hi, h): s.lo = np.asarray(lo, float) - h * .5; s.h = float(h); s.n = np.maximum(np.ceil((np.asarray(hi) + h * .5 - s.lo) / h).astype(int) + 1, 2)
    def weights(s, P):
        q = np.clip((P - s.lo) / s.h, 0, s.n - 1.0001); i = q.astype(int); f = q - i; R, C, W = [], [], []
        for b in np.ndindex(2, 2, 2): j = i + b; R.append(np.arange(len(P))); C.append((j[:, 0] * s.n[1] + j[:, 1]) * s.n[2] + j[:, 2]); W.append(np.prod(np.where(np.array(b), f, 1 - f), 1))
        return sp.csr_matrix((np.concatenate(W), (np.concatenate(R), np.concatenate(C))), shape=(len(P), int(np.prod(s.n))))
    def edges(s):
        I = np.arange(int(np.prod(s.n))).reshape(s.n); E = [np.stack([np.moveaxis(I, a, 0)[:-1].ravel(), np.moveaxis(I, a, 0)[1:].ravel()], 1) for a in range(3)]; E = np.concatenate(E); m = len(E); return sp.csr_matrix((np.r_[np.ones(m), -np.ones(m)], (np.r_[np.arange(m), np.arange(m)], np.r_[E[:, 0], E[:, 1]])), shape=(m, I.size))
def rim(F, u, ma, mb, pts, own, step=3., reach=14.):
    """Points on the outline of the model with the way to the outline of the sheet: (number of the nearest seen point, u-part, z-part of the outward direction, how far). The nearest outline that faces the same way counts."""
    def edge(m):
        g = cv2.GaussianBlur(m.astype('f4'), (0, 0), 1.2 * u); gx, gz = cv2.Sobel(g, cv2.CV_32F, 1, 0), -cv2.Sobel(g, cv2.CV_32F, 0, 1); C = [c[:, 0] for c in cv2.findContours(m, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)[0] if len(c) > 25 * u]; c = np.concatenate(C); n = -np.stack([gx[c[:, 1], c[:, 0]], gz[c[:, 1], c[:, 0]]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; return np.stack([c[:, 0] / u - F['W'] / 2, F['z1'] - c[:, 1] / u], 1), n
    (a, na), (b, nb) = edge(ma), edge(mb); b, nb = b[::max(1, int(step * u))], nb[::max(1, int(step * u))]; d = a[None] - b[:, None]; D = np.linalg.norm(d, axis=2) + (1 - nb @ na.T) * 9; k_ = D.argmin(1); t = (d[np.arange(len(b)), k_] * nb).sum(1); near = np.linalg.norm(pts[None] - b[:, None], axis=2); p = near.argmin(1); ok = (D.min(1) < reach) & (near.min(1) < 6)
    return p[ok], nb[ok], t[ok]
def solve(L, P, G, t, w, stiff, hold, c=3., keep=None, layers=0.):
    """The softest push on the lattice that agrees with all views. G: the direction each measure speaks about (right, up, or out of the outline), t: how far to go along it."""
    M = L.weights(P); E = L.edges(); n = M.shape[1]; B = E.T @ E * stiff + sp.identity(n) * hold
    if keep is not None: K = L.weights(keep[0] + keep[1] * 5) - L.weights(keep[0] - keep[1] * 5); B = B + K.T @ K * layers      # what lies on top of each other moves together
    S = sp.block_diag([B] * 3); A = sp.hstack([sp.diags(G[:, i]) @ M for i in range(3)]).tocsr(); W = w.copy()
    for it in range(6): q = sl.spsolve((A.T @ sp.diags(W) @ A + S).tocsc(), A.T @ (W * t)); e = A @ q - t; W = w / (1 + (e / c) ** 2) ** 2
    return q.reshape(3, n).T, np.abs(e)
def plan(O):
    """The groups when there is no groups.json: every collection of parts moves on its own lattice. The skin goes stiffly, with the eyes and the mouth that
    sit in it: a face is matched by its table, not by bending it. The hair stays outside of the head."""
    G = {}
    for o in O: g = o.users_collection[0].get('group', 'Rest'); G.setdefault(g, dict(parts=[]))['parts'].append(o['part'])
    if k.section('Skin/Head')[0]: G['Body'] = dict(parts=sum((G.pop(g)['parts'] for g in ('Body', 'Eyes', 'Mouth') if g in G), []), h=60, stiff=60.)
    if 'Head' in G: G['Head'].update(h=60, stiff=60.)
    if 'Hair' in G and k.section('Head')[0]: G['Hair'].update(over=['Head'], layers=.8)
    return G
def push(job, blend, renders, groups=None, out='push.npz', reach=11., patch=9., h=18., stiff=.3, hold=.02, front=1.4, edge=5., soft=8., layers=1.5):
    """One step: match, solve, move. front: how much more the front counts. edge: the pull on the outline. soft: distance in units after which a measure is doubted."""
    J = sheet.load(job); F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); k.use(J['name'], blend); O = [o for o in k.SC.objects if o.type == 'MESH' and (o.get('part'))]; names = [o['part'] for o in O]; vis = visible(O, F, 4. * F['top'] / 600); Q = []; groups = groups or plan(O)
    for v, q in vis.items():
        A, B = cv2.imread(f"{J['work']}/ref_{v}.png"), sheet.read(f'{renders}/{v}.png'); ma, mb = (cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0).astype('u1'), (np.abs(B.astype(int) - sheet.BG).max(2) > 10).astype('u1'); g = match(features(A, ma, u), features(B, mb, u), q[:, 4:6], u, F, reach, patch); a = np.radians(F['views'][v]['az']); r = np.array([np.cos(a), np.sin(a), 0]); f = front if v == 'front' else 1.
        p, n, t = rim(F, u, ma, mb, q[:, 4:6], q[:, 0]); print(v, len(q), 'points, sure', round(float(g[:, 2:].mean()), 2), 'mean step', round(float(np.average(np.abs(g[:, 0]), weights=g[:, 2] + 1e-6)), 2), '| outline', len(p), 'off by', round(float(np.abs(t).mean()), 2))
        # what a row is: part, x, y, z of the point, direction, how far, how sure, view
        row = lambda i, G, t, w: np.c_[q[i, :4], G, t, w * f, np.full(len(t), list(vis).index(v))]
        N = len(q); I = np.arange(N); Q += [row(I, np.tile(r, (N, 1)), g[:, 0], g[:, 2]), row(I, np.tile([0, 0, 1.], (N, 1)), g[:, 1], g[:, 3]), row(p, n[:, :1] * r + n[:, 1:] * [0, 0, 1.], t, np.full(len(t), edge))]
    Q = np.concatenate(Q); step = {}
    for g, cfg in groups.items():
        ids = [i for i, n in enumerate(names) if any(n == q or (q.endswith('*') and n.startswith(q[:-1])) for q in cfg['parts'])]
        if not ids: continue
        side = cfg.get('side', 0); V, N = np.concatenate([k.verts(O[i]) for i in ids]), np.concatenate([k.normals(O[i]) for i in ids]); s_ = np.random.default_rng(1).permutation(np.flatnonzero(V[:, 0] * side > 0) if side else len(V)); V, N = V[s_], N[s_]; q = Q[np.isin(Q[:, 0], ids) & ((Q[:, 1] * side > 0) if side else True)].copy(); f = np.array([cfg.get('views', {}).get(v, 1.) for v in vis]); q[:, 8] *= f[q[:, 9].astype(int)]; q = q[q[:, 8] > .01]
        L = Lattice(V.min(0), V.max(0), cfg.get('h', h)); X, e = solve(L, q[:, 1:4], q[:, 4:7], q[:, 7], q[:, 8], cfg.get('stiff', stiff), cfg.get('hold', hold), soft, (V[:3000], N[:3000]), cfg.get('layers', layers)); X = np.clip(X, -9, 9); step[g] = dict(parts=cfg['parts'], side=side, over=cfg.get('over', []), lo=L.lo.tolist(), h=L.h, n=L.n.tolist(), D=X); cfg.get('quiet') or print(f'{g:10s} {len(q):5d} measures, lattice {tuple(int(i) for i in L.n)}, push {np.abs(L.weights(V) @ X).mean(0).round(1)}, rest {np.average(e, weights=q[:, 8]):.1f}')
    old = np.load(out, allow_pickle=True)['steps'].tolist() if os.path.exists(out) else []; k.push(step); np.savez_compressed(out, steps=np.array(old + [step], object)); k.save(blend.replace('.blend', '') .replace('-fit', '') + '-fit.blend')
def tint(job, blend, renders, cfg={}, out='tint.npz', h=22., stiff=.35, hold=.02, reach=34.):
    """The soft light and shade of the sheet as a slow change of the vertex colours, one lattice for each part, all views together."""
    J = sheet.load(job); F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); k.use(J['name'], blend); O = [o for o in k.SC.objects if o.type == 'MESH' and o.get('part')]; names = [o['part'] for o in O]; vis = visible(O, F, 2.5); hs, hm = k.section('Skin/Head')
    if hs: names.append('Head'); O.append(hs); face = cKDTree(k.verts(hs)); hm = hm | k.section('Skin/Ears')[1]; si = names.index('Skin')      # the head on the skin gets a light of its own
    D = {n: [] for n in names}
    for v, q in vis.items():
        if hs: i = np.flatnonzero(q[:, 0] == si); i = i[hm[face.query(q[i, 1:4])[1]]]; q = q.copy(); q[i, 0] = len(names) - 1
        A, B = cv2.imread(f"{J['work']}/ref_{v}.png"), sheet.read(f'{renders}/{v}.png'); m = ((cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0) & (np.abs(B.astype(int) - sheet.BG).max(2) > 10)); m = cv2.erode(m.astype('u1'), np.ones((3, 3), 'u1')) > 0
        sf = lambda a: cv2.GaussianBlur(cv2.bilateralFilter(a, 9, 30, 6), (0, 0), 1.1 * u); a, b = sf(A), sf(B); r, c = ((F['z1'] - q[:, 5]) * u).astype(int), ((q[:, 4] + F['W'] / 2) * u).astype(int); d = np.linalg.norm((sheet.lab(a)[r, c] - sheet.lab(b)[r, c]) * [.7, 1, 1], axis=1); la, lb = k.lin(a[r, c][:, ::-1]), k.lin(b[r, c][:, ::-1]); g = np.log(np.maximum(la, .004) / np.maximum(lb, .004)); w = m[r, c] * np.clip(1.4 - d / reach, 0, 1) * q[:, 6] * (.5 if F['views'][v]['az'] % 90 else 1.)
        for i, n in enumerate(names): s = q[:, 0] == i; D[n].append(np.c_[q[s, 1:4], g[s], w[s]])
    step = {}
    for i, n in enumerate(names):
        X = np.concatenate(D[n]) if D[n] else np.zeros((0, 7)); c = {**cfg.get('*', {}), **cfg.get(n, {})}
        if c.get('skip') or 'Col' not in O[i].data.attributes or X[:, 6].sum() < 8: continue
        V = k.verts(O[i]); L = Lattice(V.min(0), V.max(0), c.get('h', h)); M = L.weights(X[:, :3]); E = L.edges(); W = X[:, 6].copy(); S = E.T @ E * c.get('stiff', stiff) + sp.identity(M.shape[1]) * hold
        for it in range(4): G = sl.spsolve((M.T @ sp.diags(W) @ M + S).tocsc(), M.T @ (W[:, None] * X[:, 3:6])); e = np.linalg.norm(M @ G - X[:, 3:6], axis=1); W = X[:, 6] / (1 + (e / .35) ** 2) ** 2
        step[n] = dict(lo=L.lo.tolist(), h=L.h, n=L.n.tolist(), D=np.clip(G, -.7, .7)); print(f'{n:18s} {len(X):5d} points, change {np.abs(L.weights(V) @ G).mean():.2f}')
    old = np.load(out, allow_pickle=True)['steps'].tolist() if os.path.exists(out) else []; k.wash(step); np.savez_compressed(out, steps=np.array(old + [step], object)); k.save(blend)
# ---------- pen lines ----------
def thin(m):                                        # Zhang-Suen
    m = m.astype('u1').copy()
    while True:
        gone = 0
        for s in (0, 1):
            p = np.pad(m, 1); q = [p[:-2, 1:-1], p[:-2, 2:], p[1:-1, 2:], p[2:, 2:], p[2:, 1:-1], p[2:, :-2], p[1:-1, :-2], p[:-2, :-2]]; n = sum(a.astype(int) for a in q); t = sum(((q[i] == 0) & (q[(i + 1) % 8] == 1)).astype(int) for i in range(8)); a, b, c, d = q[0], q[2], q[4], q[6]
            k = (m == 1) & (n >= 2) & (n <= 6) & (t == 1) & ((a * b * c == 0) & (b * c * d == 0) if s == 0 else (a * b * d == 0) & (a * c * d == 0)); gone += k.sum(); m[k] = 0
        if not gone: return m
def paths(s):                                       # polylines of a skeleton, cut at crossings
    s = s > 0; P = set(map(tuple, np.argwhere(s))); nb = lambda p: [(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (p[0] + a, p[1] + b) in P]; deg = {p: len(nb(p)) for p in P}; cross = {p for p in P if deg[p] > 2}; free = P - cross; out = []
    while free:
        st = next((p for p in free if sum(q in free for q in nb(p)) <= 1), None) or next(iter(free)); L = [st]; free.discard(st)
        while True:
            c = [q for q in nb(L[-1]) if q in free]
            if not c: break
            if len(L) > 2: d = np.subtract(L[-1], L[-3]); c.sort(key=lambda q: -np.dot(np.subtract(q, L[-1]), d))
            L.append(c[0]); free.discard(c[0])
        out.append(L)
    return out
def join(L, gap):                                   # pieces that go on in the same direction become one line
    L = [np.array(p, float) for p in L if len(p) > 2]; done = False
    while not done:
        done = True; E = [(p[0], p[min(5, len(p) - 1)], i, 0) for i, p in enumerate(L)] + [(p[-1], p[-min(6, len(p))], i, 1) for i, p in enumerate(L)]; X = np.array([e[0] for e in E]); best = None
        for a, (p, p2, i, si) in enumerate(E):
            for b in np.flatnonzero(np.linalg.norm(X - p, axis=1) < gap):
                q, q2, j, sj = E[b]
                if j == i: continue
                u, v = p - p2, q2 - q; c = float(u @ v / (np.linalg.norm(u) * np.linalg.norm(v) + 1e-6)); d = float(np.linalg.norm(p - q)); w = q - p; f = 1 if d < 2.5 else float(u @ w / (np.linalg.norm(u) * d + 1e-6))
                if c > .8 and f > .7 and (best is None or c - d * .05 > best[0]): best = (c - d * .05, i, si, j, sj)
        if best: _, i, si, j, sj = best; a = L[i] if si else L[i][::-1]; b = L[j][::-1] if sj else L[j]; L = [p for m, p in enumerate(L) if m not in (i, j)] + [np.vstack([a, b])]; done = False
    return L
def ink(job, blend, D, out='ink.json', least=9., off=3.5):
    """Pen lines of the sheet that the model doesn't have yet, from the straight views -> ink.json. toon_kit.ink() draws them on the surface.
    A line that another view also sees, and does not have there, is left out: it would be a scratch in that view."""
    J = sheet.load(job); F = json.load(open(f"{J['work']}/frame.json")); P = sheet.palette(J); k.use(J['name'], blend); T = BVHTree.FromPolygons(*(lambda V, Q: (np.concatenate(V).tolist(), Q))(*k._joined([o for o in k.SC.objects if o.type == 'MESH' and o.get('part')]))); far_ = {}; way = lambda az: (np.array([np.cos(np.radians(az)), np.sin(np.radians(az)), 0]), np.array([-np.sin(np.radians(az)), np.cos(np.radians(az)), 0]))
    for v in F['views']: far_[v] = sheet.near(sheet.lines(cv2.imread(f"{J['work']}/ref_{v}.png"), (cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0).astype('u1'), F['px'][1] / (F['z1'] - F['z0'])))
    def scratch(v, S):                              # share of a line that another view sees without having it
        u = F['px'][1] / (F['z1'] - F['z0']); r, d = way(F['views'][v]['az']); bad = seen = 0
        for x, z in S:
            h = T.ray_cast(Vector(r * x - d * 600 + (0, 0, z)), Vector(d), 1300)
            if h[0] is None: continue
            X, n = np.array(h[0]), np.array(h[1]); n = -n if n @ d > 0 else n; seen += 1
            for w, c in F['views'].items():
                e, b = way(c['az']); i, j = int((F['z1'] - X[2]) * u), int((X @ e + F['W'] / 2) * u)
                if w == v or -n @ b < .5 or not (0 <= i < F['px'][1] and 0 <= j < F['px'][0]): continue
                g = T.ray_cast(Vector(X - b * 600), Vector(b), 598.5)
                if g[0] is None and far_[w][i, j] / u > off: bad += 1; break
        return bad / max(1, seen)
    u = F['px'][1] / (F['z1'] - F['z0']); L = []
    for v in [q for q in F['views'] if F['views'][q]['az'] % 90 == 0]:
        A, B = cv2.imread(f"{J['work']}/ref_{v}.png"), sheet.read(f'{D}/{v}.png'); ma, mb = (cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0).astype('u1'), (np.abs(B.astype(int) - sheet.BG).max(2) > 10).astype('u1'); l = sheet.lines(A, ma, u); near = sheet.near(sheet.lines(B, mb, u)) / u; rim = cv2.distanceTransform(ma, cv2.DIST_L2, 5) / u
        q = lambda a: cv2.GaussianBlur(sheet.lab(a), (0, 0), 1.6 * u) * [.7, 1, 1]; far = np.linalg.norm(q(A) - q(B), axis=2); g = cv2.cvtColor(A, cv2.COLOR_BGR2GRAY).astype(float); dark = np.clip(1 - cv2.GaussianBlur(g, (0, 0), .5) / np.maximum(cv2.GaussianBlur(g, (0, 0), 2.6 * u), 1), 0, 1); wide = cv2.distanceTransform(l, cv2.DIST_L2, 5) / u; n0 = len(L); ca, cb = sheet.classes(A, ma, P), sheet.classes(B, mb, P); same = cv2.blur((ca == cb).astype('f4'), (int(5 * u), int(5 * u)))
        for p in join(paths(thin(l)), 5 * u):
            if len(p) < least * u: continue
            i = p.astype(int); r, c = i[:, 0], i[:, 1]; ok = (far[r, c] < 18) & (same[r, c] > .55) & (rim[r, c] > 2.2) & (mb[r, c] > 0)
            if ok.mean() < .6 or (near[r, c] < 1.6).mean() > .6: continue
            s = cv2.GaussianBlur(p.astype('f4').reshape(-1, 1, 2), (1, 9), 0.01, None, 1.8, cv2.BORDER_REPLICATE).reshape(-1, 2); s = s[np.unique(np.linspace(0, len(s) - 1, max(4, int(len(s) / (3 * u)))).astype(int))]
            L.append(dict(view=v, az=F['views'][v]['az'], w=round(float(np.clip(np.median(wide[r, c]), .35, 1.1)), 2), dark=round(float(np.clip(np.median(dark[r, c]) * 1.25, .08, .42)), 2), p=[[round(float(x / u - F['W'] / 2), 1), round(float(F['z1'] - y / u), 1)] for y, x in s]))
        print(v, len(L) - n0, 'lines')
    keep = [q for q in L if scratch(q['view'], q['p']) < .4]; print(len(L) - len(keep), 'left out: another view sees the place without a line'); L = keep
    json.dump(L, open(out, 'w'))
# ---------- one round ----------
def every(job, n=2, note=''):
    """Plain build, n pushes, pen lines, light, full build, score."""
    J = sheet.load(job); name, V = J['name'], list(json.load(open(f"{J['work']}/frame.json"))['views']) + (['face'] if J.get('face') else []); G = json.load(open('groups.json')) if os.path.exists('groups.json') else {}; py = sys.executable
    for f in ('push.npz', 'tint.npz', 'ink.json'): os.path.exists(f) and os.remove(f)
    def run(*a, **e):
        r = subprocess.run([py, *a], env={**os.environ, **e}, capture_output=True, text=True)
        if r.returncode: sys.exit(r.stdout[-1500:] + r.stderr[-3000:])
        return r.stdout
    def draw(b, d): W = [subprocess.Popen([py, __file__, 'draw', job, b, d, *V[i::3]], stdout=subprocess.DEVNULL) for i in range(min(3, len(V)))]; return any([w.wait() for w in W]) and sys.exit('drawing failed')
    def say(what, d): keep = open(f"{J['work']}/rounds.json").read() if os.path.exists(f"{J['work']}/rounds.json") else '[]'; T = run('sheet.py', 'score', job, d, what); open(f"{J['work']}/rounds.json", 'w').write(keep); print(f'{what:8s}', '  '.join(' '.join(l.split()[:2]) for l in T.splitlines() if l.split() and l.split()[0] in [*V, 'eyes']), flush=True)
    run('build.py', 'none', RAW='1'); draw(name + '.blend', 'renders'); say('plain', 'renders'); b, d = name + '.blend', 'renders'
    for i in range(n): print(''.join(l + '\n' for l in run(__file__, 'push', job, b, d).splitlines() if 'off by' in l), end=''); b, d = name + '-fit.blend', 'work/fit'; draw(b, d); say(f'push {i + 1}', d)
    run(__file__, 'ink', job, b, d)
    for i in range(2):                              # the second pass of light sees what the first one left
        shutil.copy(b, 'work/tint.blend'); run(__file__, 'tint', job, 'work/tint.blend', d); run('build.py', 'none'); b, d = name + '.blend', 'renders'; draw(b, d); i or say('light 1', d)
    print(run('sheet.py', 'score', job, 'renders', note))
def draw_views(frame, out, V):
    """The sheet may show another face in every view. A pose.py beside build.py with face(view) sets it, with toon_kit.feel or the shape keys."""
    try: import pose
    except ImportError: return k.views(frame, out, V)
    for v in V: pose.face(v); k.views(frame, out, [v])
if __name__ == '__main__':
    a = sys.argv; G = json.load(open('groups.json')) if os.path.exists('groups.json') else {}
    if len(a) < 5 and a[1:2] != ['all']: sys.exit(__doc__)
    if a[1] == 'all': every(a[2], int(a[3]) if len(a) > 3 else 2, a[4] if len(a) > 4 else '')
    elif a[1] == 'push': push(a[2], a[3], a[4], G.get('groups'), **G.get('set', {}))
    elif a[1] == 'ink': ink(a[2], a[3], a[4])
    elif a[1] == 'tint': tint(a[2], a[3], a[4], G.get('tint', {}))
    elif a[1] == 'draw': k.use(sheet.load(a[2])['name'], a[3]); draw_views(f"{sheet.load(a[2])['work']}/frame.json", a[4], a[5:])
    else: sys.exit(__doc__)
