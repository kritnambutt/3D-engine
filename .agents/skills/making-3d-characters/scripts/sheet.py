"""Measure a Blender character against its design sheet. Needs: pip install opencv-python-headless numpy

  python sheet.py cut   job.json              cut the sheet into views at one scale  -> work/ref_*.png, work/cut.png (LOOK at it)
  python sheet.py sizes job.json              widths by height and the colours, in units, to type into the build script
  python sheet.py grid  job.json front -60 440 60 610   a part enlarged with a grid in units, sheet beside render -> work/grid_front.png
  python sheet.py pick  job.json front 12 480 the colour at x 12, z 480 of a view (add more pairs), sheet and render
  python sheet.py trace job.json front hair   outlines of one colour of the palette in one view, in units
  python sheet.py unroll job.json build.py SKIRT        the sheet peeled off a shell of build.py: angle and height of every petal -> work/unroll.png
  python sheet.py heat  job.json renders      where the model is lighter (blue), darker (red) or another colour (green) -> work/heat.png
  python sheet.py score job.json renders/     compare renders/<view>.png with the sheet -> table, what to fix next, work/compare.png
  python sheet.py loss  job.json renders      points lost at every height by outline, colour and lines -> work/masks.png (red missing, blue too much)
  python sheet.py limit job.json              about how far one solid body can follow the outlines of all views at once

Units: 0 is the ground, `top` (600) is the top of the head. x is right in the picture, from the middle line of the body.
"low": 494 in a job: nothing below that height is cut, drawn or scored. For a second job that holds only the head, from the largest picture of it: see blender.md, The face from its largest picture.
"renders": the folder that grid and pick take the last render from, if it isn't renders/."""
import cv2, sys, os, json, hashlib, numpy as np
BG = (70, 52, 40)                                   # BGR behind every picture. toon_kit.views draws the same colour
lab = lambda a: cv2.cvtColor(a.astype('f4') / 255, cv2.COLOR_BGR2LAB)

# ---------- cutting ----------
def figure(a, holes=True, tol=16):
    """Mask of the figure. The background is what joins the border and has its colour, so white cloth on a white sheet survives."""
    h, w = a.shape[:2]; edge = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
    d = np.linalg.norm(lab(a) - np.median(lab(edge[None]), 1)[:, None], axis=2); near = (d < tol).astype('u1')
    n, L, S, _ = cv2.connectedComponentsWithStats(near, connectivity=4); rim = np.unique(np.r_[L[0], L[-1], L[:, 0], L[:, -1]]); bg = np.isin(L, rim) & (near > 0)
    if holes:                                       # gaps between an arm and the body: flat areas of exactly the background colour
        for i in range(1, n):
            if i not in rim and S[i, 4] > 2e-4 * h * w and np.median(d[L == i]) < tol * .35: bg |= L == i
    m = cv2.morphologyEx((~bg).astype('u1'), cv2.MORPH_OPEN, np.ones((3, 3), 'u1')); n, L, S, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    keep = [i for i in range(1, n) if S[i, 4] > .004 * S[1:, 4].max()]; return np.isin(L, keep).astype('u1')
def solid(a, m):                                    # a dark navy cloth can have the very colour of the background: inside the figure it is kept a step away from it, so it is not read as a hole
    a[(np.abs(a.astype(int) - BG).max(2) <= 10) & (m > 0)] = (BG[0] + 12, BG[1], BG[2]); return a
def read(p):                                        # a render: see-through pixels take the background colour
    a = cv2.imread(p, cv2.IMREAD_UNCHANGED)
    if a is not None and a.shape[2] == 4: m = a[..., 3] > 127; k = a[..., 3:] / 255.; a = solid((a[..., :3] * k + np.array(BG) * (1 - k)).round().astype('u1'), m)
    return a
def model(p, F):                                    # a render, without what lies below the lowest height that counts
    a = read(p)
    if a is not None and F.get('low'): a[int((F['z1'] - F['low']) * F['px'][1] / (F['z1'] - F['z0'])):] = BG
    return a
reach = lambda F: F['top'] / (600 if F.get('low') else 200)      # how many units off still counts as in place: 3 for a whole figure, 1 for a head
def mirror_mid(m):                                  # the column about which a front or back view is most symmetric
    ys, xs = np.nonzero(m); c = int(np.median(xs)); r = max(4, (xs.max() - xs.min()) // 6); best = (-1, c)
    for x in range(c - r, c + r + 1):
        k = min(x, m.shape[1] - 1 - x); a, b = m[:, x - k:x], m[:, x + 1:x + 1 + k][:, ::-1]; best = max(best, ((a & b).sum() / max(1, (a | b).sum()), x))
    return best[1]
def load(path):
    J = json.load(open(path)); J['dir'] = os.path.dirname(os.path.abspath(path)); J['work'] = os.path.join(J['dir'], J.get('work', 'work')); J.setdefault('top', 600); os.makedirs(J['work'], exist_ok=True); return J
def cut(J):
    top, U = J['top'], J.get('px', 1.4); got = {}; half = 0
    for v, q in J['views'].items():
        im = cv2.imread(os.path.join(J['dir'], q.get('image', J.get('sheet', ''))), cv2.IMREAD_UNCHANGED); assert im is not None, f'cannot read the picture of view {v}'
        im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR) if im.ndim == 2 else im; x0, y0, x1, y1 = q.get('box', (0, 0, im.shape[1], im.shape[0])); a = im[y0:y1, x0:x1]
        if a.shape[2] == 4 and (a[..., 3] < 128).mean() > .05: K = a[..., 3:] / 255.; m = (a[..., 3] > 127).astype('u1'); a = (a[..., :3] * K + np.array(BG) * (1 - K)).round().astype('u1')      # a see-through sheet brings its own mask
        else: a = a[..., :3].copy(); m = figure(a, q.get('holes', True), q.get('tol', 16))
        ys, xs = np.nonzero(m); az = q.get('az', 0)
        g = q['ground'] - y0 if 'ground' in q else ys.max(); t = q['head'] - y0 if 'head' in q else ys.min(); k = top / (g - t)
        if 'mid' in q: c = q['mid'] - x0
        elif az % 180 == 0: c = mirror_mid(m)
        else: s = (ys > g - .25 * (g - t)) & (ys < g - .06 * (g - t)); c = int((xs[s].min() + xs[s].max()) / 2)   # a turned view: the middle of the legs
        print(f'{v}: middle {c + x0:.0f}, head {t + y0:.0f}, ground {g + y0:.0f} (pixels of the sheet), {k:.3f} units a pixel'); got[v] = (a, m, c, g, k, az); half = max(half, (xs.max() - c) * k, (c - xs.min()) * k)
    W = J.get('width') or float(np.ceil((half + 12) / 10) * 20); low = float(J.get('low', 0)); z0, z1 = low - 15., top + 15.; w, h = int(W * U), int((z1 - z0) * U); F = dict(W=W, z0=z0, z1=z1, px=[w, h], top=top, views={}, height=J.get('height', 1.6), **({'low': low} if low else {})); T = []
    def warp(a, c, g, k, x, z, w, h, u, f=cv2.INTER_AREA, b=0): s = u * k; return cv2.warpAffine(a, np.float32([[s, 0, -c * s - x * u], [0, s, h - g * s + z * u]]), (w, h), flags=cv2.INTER_CUBIC if s > 1 and f != 0 else f, borderValue=b)
    for v, (a, m, c, g, k, az) in got.items():
        A = warp(a, c, g, k, -W / 2, z0, w, h, U, b=BG); M = (warp(m * 255, c, g, k, -W / 2, z0, w, h, U) > 127).astype('u1'); M[int((z1 - low) * U):] *= low == 0; A[M == 0] = BG; solid(A, M); cv2.imwrite(f"{J['work']}/ref_{v}.png", A); cv2.imwrite(f"{J['work']}/mask_{v}.png", M * 255); F['views'][v] = dict(az=az)
        o = A.copy(); o[M == 0] = (o[M == 0] * .6).astype('u1'); cv2.line(o, (w // 2, 0), (w // 2, h), (60, 60, 255), 1)
        for z in range(0, int(top) + 1, 50): y = int((z1 - z) * U); cv2.line(o, (0, y), (w, y), (190, 170, 60), 1); cv2.putText(o, str(z), (3, y - 3), 0, .42, (255, 255, 255), 1, cv2.LINE_AA)
        cv2.putText(o, f'{v}  az {az}', (8, 22), 0, .6, (255, 255, 255), 2, cv2.LINE_AA); T.append(o)
    if 'face' in J:
        q = J['face']; v = q.get('view', next(iter(got))); a, m, c, g, k, az = got[v]; x0, zz0, x1, zz1 = q['box']; u = 840 / (zz1 - zz0); w2, h2 = int((x1 - x0) * u), 840
        A = warp(a, c, g, k, x0, zz0, w2, h2, u, b=BG); M = warp(m * 255, c, g, k, x0, zz0, w2, h2, u) > 127; A[~M] = BG; solid(A, M); cv2.imwrite(f"{J['work']}/ref_face.png", A); F['face'] = dict(az=az, box=q['box'], px=[w2, h2])
    json.dump(F, open(f"{J['work']}/frame.json", 'w'), indent=1); cv2.imwrite(f"{J['work']}/cut.png", np.hstack(T)); print('wrote', f"{J['work']}/cut.png", '- look at it: is the red line the middle of the body, the soles on 0, the top of the head on', top, 'and no part of the figure darkened?')
    pal = palette(J); return F, pal

# ---------- colours ----------
def palette(J):
    """The colours of the sheet. Name them in job.json under "palette" and every report uses the names."""
    if J.get('palette'): return {k: np.array(c, float) for k, c in J['palette'].items()}
    X = []
    for v in J['views']:
        a, m = cv2.imread(f"{J['work']}/ref_{v}.png"), cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0; q = lab(cv2.bilateralFilter(a, 7, 22, 4)); X.append(q[cv2.erode(m.astype('u1'), np.ones((5, 5))) > 0])
    X = np.concatenate(X); X = X[X[:, 0] > 22]; X = X[np.random.default_rng(0).permutation(len(X))[:40000]] * [.6, 1, 1]
    _, L, C = cv2.kmeans(X.astype('f4'), 12, None, (3, 60, .1), 3, cv2.KMEANS_PP_CENTERS); L = L.ravel(); n = np.bincount(L, minlength=12).astype(float); C = [list(c) for c in C]; n = list(n)
    while len(C) > 1:                               # join shades of one colour
        D = np.linalg.norm(np.array(C)[:, None] - np.array(C)[None], axis=2) + np.eye(len(C)) * 99; i, j = np.unravel_index(D.argmin(), D.shape)
        if D[i, j] > 7 and len(C) <= 10: break
        C[i] = list((np.array(C[i]) * n[i] + np.array(C[j]) * n[j]) / (n[i] + n[j])); n[i] += n[j]; del C[j], n[j]
    P = {}
    for i in np.argsort(n)[::-1]:
        c = cv2.cvtColor(np.float32([[[C[i][0] / .6, C[i][1], C[i][2]]]]), cv2.COLOR_LAB2BGR)[0, 0] * 255; P[f'c{len(P)}'] = c[::-1].round()
    return P
def classes(a, m, P):
    q = lab(cv2.bilateralFilter(a, 7, 22, 4)) * [.6, 1, 1]; C = np.concatenate([lab(np.array(c, float)[::-1].reshape(1, 1, 3)).reshape(1, 3) for c in P.values()]) * [.6, 1, 1]
    o = np.linalg.norm(q[:, :, None] - C[None, None], axis=3).argmin(2).astype('u1'); o = cv2.medianBlur(o, 7); return np.where(m > 0, o.astype(int), -1)

# ---------- lines ----------
def lines(a, m, u):
    g = cv2.cvtColor(cv2.bilateralFilter(a, 9, 28, 5), cv2.COLOR_BGR2GRAY).astype('f4') / 255; s = max(.55 * u, .8); d = cv2.GaussianBlur(g, (0, 0), s) - cv2.GaussianBlur(g, (0, 0), s * 1.7); l = (d < -.012).astype('u1')
    _, L, S, _ = cv2.connectedComponentsWithStats(l, connectivity=8); return (np.r_[False, S[1:, 4] >= int(3 * u)][L] & (m > 0)).astype('u1')
near = lambda l: cv2.distanceTransform((1 - l).astype('u1'), cv2.DIST_L2, 5)

# ---------- reports ----------
def spans(m, F, u):
    h, w = m.shape; R = []
    for z in range(int(F['top']) - 5, int(F.get('low', 0)), -(2 if F.get('low') else max(5, int(F['top'] // 60)))):
        r = np.flatnonzero(m[int((F['z1'] - z) * u)]); R.append((z, (r[0] - w / 2) / u, (r[-1] - w / 2) / u) if len(r) else (z, np.nan, np.nan))
    return np.array(R)
def sizes(J):
    F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); P = palette(J); V = list(J['views'])
    print('Colours (R G B), share of the figure, lit tone and shade tone:'); A = [(cv2.imread(f"{J['work']}/ref_{v}.png"), cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0) for v in V]; K = [classes(a, m, P) for a, m in A]; X = np.concatenate([a[k >= 0] for (a, _), k in zip(A, K)]); Y = np.concatenate([k[k >= 0] for k in K])
    for i, (n, c) in enumerate(P.items()):
        q = X[Y == i].astype(float)
        if len(q) > 50: g = q @ [.114, .587, .299]; t = lambda a, b: tuple(int(x) for x in np.median(q[(g >= np.quantile(g, a)) & (g <= np.quantile(g, b))], 0)[::-1]); print(f'  {n:10s} {tuple(int(x) for x in c)}  {len(q) / len(X) * 100:4.0f}%  lit {t(.6, .9)}  shade {t(.1, .3)}')
    S = [spans(m, F, u) for _, m in A]; print('\nOutline, left and right edge by height:\n   z ' + ''.join(f'{v:>16s}' for v in V))
    for r in zip(*S): print(f'{r[0][0]:4.0f} ' + ''.join('               -' if np.isnan(q[1]) else f'{q[1]:9.1f}{q[2]:7.1f}' for q in r))
def pick(J, v, q):
    F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); a = cv2.imread(f"{J['work']}/ref_{v}.png"); b = os.path.join(J['dir'], J.get('renders', 'renders'), f'{v}.png'); b = read(b) if os.path.exists(b) else None
    for x, z in zip(q[::2], q[1::2]):
        X, Y = int((x + F['W'] / 2) * u), int((F['z1'] - z) * u); c, d = [np.median(i[max(0, Y - 2):Y + 3, max(0, X - 2):X + 3].reshape(-1, 3), 0)[::-1].astype(int) if i is not None else None for i in (a, b)]; print((x, z), 'sheet', c.tolist(), '' if d is None else f'model {d.tolist()}' + ('   <<<' if np.abs(c - d).max() > 22 else ''))
def grid(J, v, box, out=None):
    """The sheet and, beside it, the last render, enlarged with a grid in units. Read tables and paths off this picture."""
    F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); x0, z0, x1, z1 = box; s = min(900 / (x1 - x0), 1000 / (z1 - z0)); st = next(q for q in (1, 2, 5, 10, 20, 50) if q * s >= 34); T = []; b = os.path.join(J['dir'], J.get('renders', 'renders'), f'{v}.png')
    for a in [cv2.imread(f"{J['work']}/ref_{v}.png")] + ([read(b)] if os.path.exists(b) else []):
        o = cv2.warpAffine(a, np.float32([[s / u, 0, -(x0 + F['W'] / 2) * s], [0, s / u, -(F['z1'] - z1) * s]]), (int((x1 - x0) * s), int((z1 - z0) * s)), flags=cv2.INTER_CUBIC, borderValue=BG); g = o.copy()
        for x in range(int(np.ceil(x0 / st) * st), int(x1) + 1, st): X = int((x - x0) * s); cv2.line(g, (X, 0), (X, o.shape[0]), (255, 200, 0) if x else (0, 0, 255), 1)
        for z in range(int(np.ceil(z0 / st) * st), int(z1) + 1, st): Y = int((z1 - z) * s); cv2.line(g, (0, Y), (o.shape[1], Y), (255, 200, 0), 1)
        o = cv2.addWeighted(o, .55, g, .45, 0)
        for x in range(int(np.ceil(x0 / st) * st), int(x1) + 1, st): cv2.putText(o, str(x), (int((x - x0) * s) + 2, 11), 0, .4, (0, 255, 255), 1, cv2.LINE_AA)
        for z in range(int(np.ceil(z0 / st) * st), int(z1) + 1, st): cv2.putText(o, str(z), (2, int((z1 - z) * s) - 2), 0, .4, (0, 255, 255), 1, cv2.LINE_AA)
        T += [o, np.full((o.shape[0], 8, 3), 255, 'u1')]
    out = f"{J['work']}/grid_{v}.png"; cv2.imwrite(out, np.hstack(T[:-1])); print('wrote', out, '(sheet left, model right)' if len(T) > 2 else '(the sheet)')
def trace(J, v, name):
    F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); P = palette(J); a, m = cv2.imread(f"{J['work']}/ref_{v}.png"), cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0
    k = (classes(a, m, P) == list(P).index(name)).astype('u1'); C, _ = cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); C = sorted(C, key=cv2.contourArea, reverse=True)[:12]
    for c in C:
        s = cv2.contourArea(c) / u / u
        if s > 40: q = cv2.approxPolyDP(c, 1.3 * u, True)[:, 0]; print(f'area {s:.0f}:', [(round(float(x / u - F['W'] / 2), 1), round(float(F['z1'] - y / u), 1)) for x, y in q])
def same_colour(A, B, ca, cb, n, u, tol):
    """Where the two read as the same colour in the same place: the tones are close, or the same colour of the palette is within tol units."""
    s = max(1., .9 * u); q = lambda a: cv2.GaussianBlur(lab(a), (0, 0), s) * [.6, 1, 1]; ok = np.linalg.norm(q(A) - q(B), axis=2) < 9; r = [np.zeros(ca.shape, bool), np.zeros(ca.shape, bool)]
    for k in range(n):
        for i, (a, b) in enumerate(((ca, cb), (cb, ca))):
            if (b == k).any(): r[i] |= (a == k) & (near((b == k).astype('u1')) <= tol * u)
    return (r[0] | ok).astype(float) / 2 + (r[1] | ok) / 2
def view_score(A, ma, B, P, u, tol):
    mb = (np.abs(B.astype(int) - BG).max(2) > 10).astype('u1'); ma = (ma > 0).astype('u1'); ca, cb = classes(A, ma, P), classes(B, mb, P); la, lb = lines(A, ma, u), lines(B, mb, u); da, db = near(la) / u, near(lb) / u
    both = (ma & mb) > 0; r = dict(outline=both.sum() / max(1, ((ma | mb) > 0).sum()), colour=same_colour(A, B, ca, cb, len(P), u, tol)[both].mean() if both.any() else 0, lines=(db[la > 0] <= tol).mean() if la.any() else 1, extra=(da[lb > 0] <= tol).mean() if lb.any() else 0)
    r = {k: float(v) * 100 for k, v in r.items()}; f = 2 * r['lines'] * r['extra'] / max(1e-6, r['lines'] + r['extra']); r['match'] = .5 * r['outline'] + .3 * r['colour'] + .2 * f; return r, mb, ca, cb, la, lb
def tone(A, B, m, u):
    """Light and shade: how close the soft tones are. A flat fill, or shade in other places, loses points here and nowhere else."""
    q = lambda a: cv2.GaussianBlur(lab(a), (0, 0), max(1., 1.2 * u)); d = np.linalg.norm((q(A) - q(B)) * [.8, 1, 1], axis=2); return float(np.clip(1.5 - d / 12, 0, 1)[m].mean() * 100) if m.any() else 0.
def eyes_score(J, A, B, P, b, u):
    """The eyes and the mouth alone: colour and lines inside their boxes in the close-up. The rest of the face would hide a wrong eye."""
    E, M = J['face']['eye'], J['face']['mouth']; m = np.zeros(A.shape[:2], bool); X = lambda x: int(np.clip((x - b[0]) * u, 0, A.shape[1])); Y = lambda z: int(np.clip((b[3] - z) * u, 0, A.shape[0]))
    for x0, x1, z0, z1 in ((E['x'] - .7 * E['w'], E['x'] + .75 * E['w'], E['z'] - .75 * E['h'], E['z'] + .9 * E['h']), (-E['x'] - .75 * E['w'], -E['x'] + .7 * E['w'], E['z'] - .75 * E['h'], E['z'] + .9 * E['h']), (-.75 * M['w'], .75 * M['w'], M['z'] - .5 * M['w'], M['z'] + .4 * M['w'])): m[Y(z1):Y(z0), X(x0):X(x1)] = True
    A, B = [np.where(m[..., None], q, 255).astype('u1') for q in (A, B)]; r = view_score(A, m, B, P, u, J['top'] / 500)[0]; f = 2 * r['lines'] * r['extra'] / max(1e-6, r['lines'] + r['extra']); return dict(match=.5 * r['colour'] + .5 * f, outline=np.nan, colour=r['colour'], lines=r['lines'], extra=r['extra'], tone=tone(A, B, m, u / 2.4))
def score(J, D, goal=90., note=''):
    out = []; say = lambda *a: out.append(' '.join(map(str, a)))
    F = json.load(open(f"{J['work']}/frame.json")); P = palette(J); names = list(P); u = F['px'][1] / (F['z1'] - F['z0']); R = {}; W = []; T = []; top = F['top']; lens = json.dumps([F['views'], F['W'], F['px'], J.get('palette')], default=str)
    for v in F['views']:
        A, ma, B = cv2.imread(f"{J['work']}/ref_{v}.png"), cv2.imread(f"{J['work']}/mask_{v}.png", 0), model(f'{D}/{v}.png', F)
        if B is None: say('no picture', f'{D}/{v}.png'); continue
        if B.shape != A.shape: raise SystemExit(f'{D}/{v}.png is {B.shape[1]}x{B.shape[0]}, the sheet view is {A.shape[1]}x{A.shape[0]}. Render with toon_kit.views and work/frame.json')
        R[v], mb, ca, cb, la, lb = view_score(A, ma, B, P, u, reach(F)); R[v]['tone'] = tone(A, B, (ma > 0) & (mb > 0), u); h, w = mb.shape; o = np.full(A.shape, 250, 'u1'); ed = lambda m: cv2.morphologyEx((m > 0).astype('u1'), cv2.MORPH_GRADIENT, np.ones((3, 3), 'u1')); a, b = (la | ed(ma)) > 0, (lb | ed(mb)) > 0; o[a] = (60, 60, 230); o[b] = (210, 120, 20); o[a & b] = (30, 30, 30)
        n = 12; ids = lambda k: names[k] if k >= 0 else 'nothing'
        for i in range(n):                          # where it differs most, in words
            z1, z0 = F['z1'] - i * (F['z1'] - F['z0']) / n, F['z1'] - (i + 1) * (F['z1'] - F['z0']) / n; y0, y1 = int(i * h / n), int((i + 1) * h / n)
            for s, (x0, x1) in dict(left=(0, .5), right=(.5, 1)).items():
                q = np.s_[y0:y1, int(x0 * w):int(x1 * w)]; bad = ca[q] != cb[q]; e = bad.sum() / u / u
                if e < top * top * 4e-4: continue
                rows = [(np.flatnonzero(ma[y]), np.flatnonzero(mb[y])) for y in range(y0, y1, 3)]; k = 0 if s == 'left' else -1; g = [((p[k] - r[k]) if k == 0 else (r[k] - p[k])) / u for p, r in rows if len(p) and len(r)]; g = float(np.median(g)) if g else 0
                pair = np.stack([ca[q][bad], cb[q][bad]]); c, m_ = np.unique(pair, axis=1, return_counts=True); d_, b_ = c[:, m_.argmax()]
                W.append((e, f'{v:6s} z {z0:4.0f}-{z1:4.0f} {s:5s} ' + (f'edge {abs(g):.0f} units too {"wide" if g > 0 else "narrow"}; ' if abs(g) > 1.5 else '') + f'most: sheet has {ids(d_)}, model has {ids(b_)}', (len(T), x0, y0, x1, y1)))
        T.append((A, B, o))
    if 'face' in F and os.path.exists(f'{D}/face.png'):
        A, B = cv2.imread(f"{J['work']}/ref_face.png"), read(f'{D}/face.png'); b = F['face']['box']; uf = A.shape[0] / (b[3] - b[1]); fa = (np.abs(A.astype(int) - BG).max(2) > 10).astype('u1'); R['face'], fb = view_score(A, fa, B, P, uf, top / 600)[:2]; R['face']['tone'] = tone(A, B, (fa > 0) & (fb > 0), uf / 2.4); R['eyes'] = eyes_score(J, A, B, P, b, uf); cv2.imwrite(f"{J['work']}/face.png", np.hstack([A, B]))
    hist = f"{J['work']}/rounds.json"; H = json.load(open(hist)) if os.path.exists(hist) else []; prev = H[-1]['match'] if H else {}
    if H and H[0]['lens'] != lens: say('WARNING: the cut, the scale or the palette changed since round 1. A better number may only come from that.')
    say(f'{"view":8s}{"match":>7s}{"outline":>9s}{"colour":>8s}{"lines":>7s}{"extra":>7s}{"tone":>7s}   change')
    for v, r in R.items(): say(f'{v:8s}{r["match"]:7.1f}{r["outline"]:9.1f}{r["colour"]:8.1f}{r["lines"]:7.1f}{r["extra"]:7.1f}{r["tone"]:7.1f}   ' + (f'{r["match"] - prev[v]:+.1f}' if v in prev else ''))
    vs = [v for v in F['views'] if v in R]
    if not vs: sys.exit(f'no pictures in {D}: run build.py first')
    pics = hashlib.md5(b''.join(open(f'{D}/{v}.png', 'rb').read() for v in vs)).hexdigest(); old = H and H[-1].get('pics') == pics
    if old: H.pop(); say('WARNING: these are the same pictures as last time, so this is the score of the model before your change. `build.py look`, `clay`, `none` and `rig` do not draw them: run build.py without a word behind it, then score again.')
    mean = float(np.mean([R[v]['match'] for v in vs])); low = min(vs, key=lambda v: R[v]['match']); H.append(dict(round=len(H) + 1, mean=mean, match={k: r['match'] for k, r in R.items()}, outline={k: r['outline'] for k, r in R.items()}, note=note, lens=lens, pics=pics)); json.dump(H, open(hist, 'w'), indent=1)
    B = [v for v in vs if F['views'][v]['az'] % 360 == 0], [v for v in vs if F['views'][v]['az'] % 360 == 180]
    if B[0] and B[1]: f, b = [cv2.imread(f"{J['work']}/mask_{q[0]}.png", 0) > 0 for q in B]; b = b[:, ::-1]; say(f'The sheet against itself: front and mirrored back outlines agree {(f & b).sum() / (f | b).sum() * 100:.0f}%. Where they disagree, follow the front.')
    say('\nFix next, largest first:'); W.sort(key=lambda q: -q[0]); [say(f'  {i + 1}. {q[1]}') for i, q in enumerate(W[:8])]
    for i, (_, _, (t, x0, y0, x1, y1)) in enumerate(W[:8]): o = T[t][2]; w = o.shape[1]; cv2.rectangle(o, (int(x0 * w) + 2, y0 + 2), (int(x1 * w) - 3, y1 - 3), (0, 150, 255), 2); cv2.putText(o, str(i + 1), (int(x0 * w) + 8, y0 + 24), 0, .7, (0, 110, 255), 2, cv2.LINE_AA)
    C = np.hstack([np.vstack(t) for t in T]); k = min(1, 1900 / C.shape[1], 2300 / C.shape[0]); cv2.imwrite(f"{J['work']}/compare.png", cv2.resize(C, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)); say('\nwrote', f"{J['work']}/compare.png", '(sheet, model, lines: red = only in the sheet, blue = only in the model)')
    body = [v for v in vs if R[v]['match'] < goal or R[v]['outline'] < goal]; fine = [v for v in ('face', 'eyes') if v in R and R[v]['match'] < goal]; light = float(np.mean([R[v]['tone'] for v in vs])); left = body + fine + (['tone'] if light < goal - 20 else []); done = not left; stall = len(H) > 4 and max(h['mean'] for h in H[-3:]) - max(h['mean'] for h in H[:-3]) < .5
    if fine: say(f'  and {" and ".join(fine)}: open work/face.png. Colour {R[fine[-1]]["colour"]:.0f}, lines {R[fine[-1]]["lines"]:.0f}: shape, place and colour of the iris, the lid, the mouth.')
    if 'tone' in left: say(f'  and light and shade: tone {light:.0f}, needs {goal - 20:.0f}. See the shade and at of the materials, `pick` compares the colours.')
    say(f'\nRound {len(H)}, mean {mean:.1f}. ' + (f'GOAL MET in numbers. Now the look-by-eye list: a wrong hand, a hole or a cut mouth does not show in any number.' if done else ('STALLED: under 0.5 gained in 3 rounds. Change the method, or stop and say what is still below the goal' if stall else 'KEEP GOING') + f': below {goal:.0f}: ' + ', '.join(f'{v} {R[v]["match"] if v in R else light:.1f}' + (f' (outline {R[v]["outline"]:.0f})' if v in R and R[v]['outline'] < goal else '') for v in left) + '.'))
    try: print('\n'.join(out))
    except BrokenPipeError: pass
    return done
def loss(J, D, step=50):
    """Where the points go: how many points of `match` every view loses at every height, for outline, colour and lines. Also work/masks.png: red = the model misses it, blue = too much."""
    F = json.load(open(f"{J['work']}/frame.json")); P = palette(J); u = F['px'][1] / (F['z1'] - F['z0']); top = F['top']; T = {}; O = []
    for v in F['views']:
        A, ma, B = cv2.imread(f"{J['work']}/ref_{v}.png"), cv2.imread(f"{J['work']}/mask_{v}.png", 0), model(f'{D}/{v}.png', F)
        if B is None: continue
        r, mb, ca, cb, la, lb = view_score(A, ma, B, P, u, reach(F)); ma = (ma > 0).astype('u1'); both = (ma & mb) > 0; diff = ma != mb; same = same_colour(A, B, ca, cb, len(P), u, reach(F)); da, db = near(la) / u, near(lb) / u; al, bl = la > 0, lb > 0; W = [50 * diff / max(1, ((ma | mb) > 0).sum()), 30 * (1 - same) * both / max(1, both.sum()), 10 * (al & (db > top / 200)) / max(1, al.sum()) + 10 * (bl & (da > top / 200)) / max(1, bl.sum())]
        T[v] = [[w[int((F['z1'] - z - step) * u):int((F['z1'] - z) * u)].sum() for w in W] for z in range(0, int(top), step)]; o = np.full((*ma.shape, 3), 255, 'u1'); o[both] = (210, 210, 210); o[(ma > 0) & (mb == 0)] = (60, 60, 230); o[(mb > 0) & (ma == 0)] = (210, 120, 20); cv2.putText(o, f'{v} {r["match"]:.1f}', (8, 18), 0, .55, (0, 0, 0), 1, cv2.LINE_AA); [cv2.putText(o, str(z), (2, int((F['z1'] - z) * u)), 0, .38, (0, 0, 0), 1, cv2.LINE_AA) for z in range(0, int(top) + 1, 50)]; O.append(o)
    print('Points lost: outline / colour / lines\n   height ' + ''.join(f'{v:>20s}' for v in T))
    for i, z in reversed(list(enumerate(range(0, int(top), step)))): print(f'{z:4d}-{z + step:4d} ' + ''.join(f'{T[v][i][0]:8.1f}{T[v][i][1]:6.1f}{T[v][i][2]:6.1f}' for v in T))
    print('      all ' + ''.join(''.join(f'{sum(r[k] for r in T[v]):{8 if k == 0 else 6}.1f}' for k in range(3)) for v in T)); cv2.imwrite(f"{J['work']}/masks.png", np.hstack(O))
def limit(J, b=2., step=3.):
    """One solid cannot fill drawings that contradict each other. Fills the best body, slice by slice, and measures its outlines. An estimate: a view can go past it by a point or two when others pay."""
    F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); n = int(F['W'] / b); V = F['views']; a = {v: np.radians(q['az']) for v, q in V.items()}; g = (np.arange(n) + .5) * b - F['W'] / 2; X, Y = [q.ravel() for q in np.meshgrid(g, g)]; I = {v: np.floor((X * np.cos(t) + Y * np.sin(t) + F['W'] / 2) / b).astype(int) for v, t in a.items()}; ok = np.all([(i >= 0) & (i < n) for i in I.values()], 0); I = {v: i[ok] for v, i in I.items()}; M = {v: cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0 for v in V}; hit = dict.fromkeys(V, 0); all_ = dict.fromkeys(V, 0)
    for z in np.arange(F.get('low', 0) + step / 2, F['top'] * 1.02, step):
        row = {v: M[v][int((F['z1'] - z) * u), ((np.arange(n) + .5) * b * u).astype(int)] for v in V}; cov = {v: np.zeros(n, bool) for v in V}
        while True:                                 # the point of the slice that adds the most right pixels and the fewest wrong ones
            gain = sum(np.where(cov[v][I[v]], 0, np.where(row[v][I[v]], 1., -1.)) for v in V); j = int(gain.argmax())
            if gain[j] <= 0: break
            for v in V: cov[v][I[v][j]] = True
        for v in V: hit[v] += (cov[v] & row[v]).sum(); all_[v] += (cov[v] | row[v]).sum()
    print('Outline one body can reach: ' + ', '.join(f'{v} {100 * hit[v] / max(1, all_[v]):.0f}' for v in V) + '. `match` ends lower than that: 2 points in a view the sheet is sure of, up to 6 where the views disagree.')
def heat(J, D):
    """Light and colour against the sheet, side by side for every view: blue = the model is lighter, red = darker, green = another colour."""
    F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); out = []
    for v in F['views']:
        A, m, B = cv2.imread(f"{J['work']}/ref_{v}.png"), cv2.imread(f"{J['work']}/mask_{v}.png", 0) > 0, model(f'{D}/{v}.png', F)
        if B is None: continue
        both = m & (np.abs(B.astype(int) - BG).max(2) > 10); a, b = [cv2.GaussianBlur(cv2.cvtColor(q, cv2.COLOR_BGR2LAB).astype('f4'), (0, 0), 1.5 * u * F['top'] / 600) for q in (A, B)]; d = b - a; L = d[..., 0] / 2.55; g = cv2.cvtColor(cv2.cvtColor(A, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR) * .35 + 140; on = both[..., None]
        e = np.clip(np.abs(L) / 18, 0, 1)[..., None] * on; h = g * (1 - e) + e * np.where(L[..., None] > 0, (255., 120., 0.), (0., 0., 235.)); e = np.clip((np.linalg.norm(d[..., 1:], axis=2) - 6) / 14, 0, 1)[..., None] * on; out.append(np.hstack([h, g * (1 - e) + e * np.array([0., 170., 0.])]).astype('u1')); print(f'{v:8s}{abs(L[both].mean()):5.1f} {"lighter" if L[both].mean() > 0 else "darker"} than the sheet on average')
    if not out: sys.exit(f'no pictures in {D}: run build.py first')
    o = np.hstack(out); k = min(1, 2400 / o.shape[1]); cv2.imwrite(f"{J['work']}/heat.png", cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)); print('wrote', f"{J['work']}/heat.png")
def unroll(J, src, name, p=2.1):
    """The sheet peeled off a shell of build.py: angle to the side (0 front, + her left), height up, one strip per view, one below the other."""
    import ast
    rows = next((ast.literal_eval(n.value) for n in ast.parse(open(src).read()).body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == name), None)
    if rows is None: sys.exit(f'no table {name} = [...] with plain numbers in {src}')
    r = np.array(sorted(rows), float); F = json.load(open(f"{J['work']}/frame.json")); u = F['px'][1] / (F['z1'] - F['z0']); q = 600 / F['top']; z = np.arange(r[-1, 0], r[0, 0], -.5 / q); a = np.arange(-200, 200, .5); A, Z = np.meshgrid(a, z); t = np.radians(A); w, f, b = [np.interp(Z, r[:, 0], r[:, i]) for i in (1, 2, 3)]; e = 2 / p; sn, cs = np.sin(t), np.cos(t); X = w * np.sign(sn) * np.abs(sn) ** e; Y = (f + b) / 2 - (b - f) / 2 * np.sign(cs) * np.abs(cs) ** e; out = []
    for v, c in F['views'].items():
        az = np.radians(c['az']); im = cv2.remap(cv2.imread(f"{J['work']}/ref_{v}.png"), ((X * np.cos(az) + Y * np.sin(az) + F['W'] / 2) * u).astype('f4'), ((F['z1'] - Z) * u).astype('f4'), cv2.INTER_CUBIC, borderValue=BG); im[np.cos(t - az) < .28] = (60, 50, 40); im = cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        for d in range(-195, 200, 15): x = int((d + 200) * 4); cv2.line(im, (x, 0), (x, im.shape[0]), (170, 140, 20), 1); cv2.putText(im, str(d), (x + 2, 10), 0, .35, (0, 255, 255), 1)
        for h in range(int(np.ceil(r[0, 0] / 10)) * 10, int(r[-1, 0]) + 1, 10): y = int((r[-1, 0] - h) * 4 * q); cv2.line(im, (0, y), (im.shape[1], y), (170, 140, 20), 1); cv2.putText(im, str(h), (2, y - 1), 0, .35, (0, 255, 255), 1)
        cv2.putText(im, v, (40, 30), 0, .8, (255, 255, 255), 2); out.append(im)
    cv2.imwrite(f"{J['work']}/unroll.png", np.vstack(out)); print('wrote', f"{J['work']}/unroll.png")
def agree(J):
    """How well the sheet agrees with itself: a view against the mirror of the opposite one. No symmetric model can beat this in both."""
    F = json.load(open(f"{J['work']}/frame.json")); P = palette(J); u = F['px'][1] / (F['z1'] - F['z0']); V = list(F['views'].items()); get = lambda v: (cv2.imread(f"{J['work']}/ref_{v}.png"), cv2.imread(f"{J['work']}/mask_{v}.png", 0))
    for i, (v, c) in enumerate(V):
        for w, d in V[i + 1:]:
            two = (c['az'] + d['az']) % 360 == 0; fb = (c['az'] - d['az']) % 360 == 180 and c['az'] % 180 == 0
            if not (two or fb): continue
            A, ma = get(v); B, mb = get(w); B = B.copy(); B[mb == 0] = BG; r = max((view_score(A, ma, np.roll(B[:, ::-1], x, 1).copy(), P, u, F['top'] / 200)[0] for x in (-5, 0, 5)), key=lambda q: q['outline']); print(f'The sheet against itself: {v} and mirrored {w} agree {r["outline"]:.0f} in outline' + (f', {r["match"]:.0f} in match.' if two else '.'))
if __name__ == '__main__':
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    c, J = sys.argv[1], load(sys.argv[2])
    if c == 'cut': _, P = cut(J); print('palette:', json.dumps({k: [int(x) for x in v] for k, v in P.items()})); agree(J)
    elif c == 'sizes': sizes(J)
    elif c == 'pick': pick(J, sys.argv[3], [float(q) for q in sys.argv[4:]])
    elif c == 'grid': grid(J, sys.argv[3], [float(q) for q in sys.argv[4:8]] if len(sys.argv) > 7 else [-J.get('width', 300) / 2, -5, J.get('width', 300) / 2, J['top'] + 5])
    elif c == 'heat': heat(J, sys.argv[3])
    elif c == 'loss': loss(J, sys.argv[3])
    elif c == 'limit': limit(J)
    elif c == 'unroll': unroll(J, sys.argv[3], sys.argv[4])
    elif c == 'trace': trace(J, sys.argv[3], sys.argv[4])
    elif c == 'score': score(J, sys.argv[3], float(J.get('goal', 90)), ' '.join(sys.argv[4:]))
    else: raise SystemExit(__doc__)
