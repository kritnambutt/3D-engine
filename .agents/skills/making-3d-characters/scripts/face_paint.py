"""A quick drawing of the eyes and the mouth from their numbers, to compare with the sheet before the first build. On the model eyes.py and
mouth.py make them as shapes. Nothing of this goes on it. Needs: pip install opencv-python-headless numpy

  python face_paint.py job.json     reads job.json "face", writes face/eye_sheet.png, iris.png, mouth_sheet.png, face.json and preview.png

"face": {"box": [-32, 495, 32, 560],                                      the close-up that sheet.py scores
         "skin": [252, 226, 213],
         "eye":  {"x": 16, "z": 531.7, "w": 15.5, "h": 11,                 middle, width and height of the opening of the character's left eye
                  "iris": [56, 150, 98], "lash": [32, 17, 23], "brow": [150, 92, 90],
                  "iris_w": 10.4, "iris_x": 0, "iris_z": 0, "tilt": 0, "thick": 1, "tail": 1,
                  "brow_up": 0, "brow_in": 0, "brow_w": 1, "crease": [206, 134, 122]},      brow_in moves the brow to the nose, brow_w makes it thicker
         "nose": 519.7,                                                   height of the small shadow under the nose
         "mouth": {"z": 512.5, "w": 11.4, "line": [150, 82, 80]}}
Only x, z, w, h, iris and mouth z, w are needed. "iris" may be three colours: [bottom, middle, top].
Eyes: 0 open, 1 half, 2 closed, 3 happy, 4 angry, 5 sad, 6 surprised.  Mouths: 0 soft smile, 1 happy open, 2 a, 3 o, 4 i, 5 frown, 6 wide closed smile, 7 surprised."""
import cv2, sys, os, json, numpy as np
FILL = [(150, 48, 56), (112, 30, 42)]; K = 30; X0, X1, Z0, Z1 = 4., 31.6, 520.6, 557.; CX, CZ, CW, CH = 16.25, 531.7, 15.5, 11.   # one drawing space; the opening is CW x CH round (CX, CZ)
UP = [(8.5, 531.4), (9.5, 533.7), (11.6, 535.9), (15.2, 537.2), (19.2, 536.9), (22.2, 535.2), (24.0, 533.0)]; LO = [(22.9, 530.2), (21.3, 528.5), (18.9, 526.9), (15.6, 526.15), (12.3, 526.8), (10.2, 528.6), (9.0, 530.2)]
LASH = [(7.2, 531.7, .05), (8.4, 533.4, .75), (10.4, 535.4, 1.4), (13.2, 537.1, 2.05), (17.0, 538.0, 2.5), (20.8, 537.3, 2.8), (23.8, 535.5, 2.7), (26.2, 533.9, 1.7), (28.0, 533.1, .0)]; COR = [(26.7, 533.4, 1.5), (25.0, 531.9, 2.1), (23.5, 530.1, 1.1), (22.6, 528.7, .0)]
CRE = [(9.6, 537.8, 0), (12.4, 540.1, .22), (16.6, 541.2, .30), (21.0, 540.6, .28), (25.0, 538.2, 0)]; BROW = [(8.6, 542.7, .15), (11.6, 544.5, .66), (15.6, 545.6, .66), (19.8, 545.1, .48), (23.6, 543.2, .05)]
def curve(P, n=160):
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, :2], axis=0), axis=1) + 1e-6)]; d /= d[-1]; t = np.linspace(0, 1, n); m = np.gradient(P, d, axis=0); i = np.clip(np.searchsorted(d, t, side='right') - 1, 0, len(d) - 2); h = (d[i + 1] - d[i])[:, None]; q = ((t - d[i])[:, None]) / h
    return (2 * q ** 3 - 3 * q ** 2 + 1) * P[i] + (q ** 3 - 2 * q ** 2 + q) * h * m[i] + (3 * q ** 2 - 2 * q ** 3) * P[i + 1] + (q ** 3 - q ** 2) * h * m[i + 1]
def stroke(P, k=1.):
    Q = curve(P, 220); T = np.gradient(Q[:, :2], axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; n = np.c_[-T[:, 1], T[:, 0]]; r = np.maximum(Q[:, 2:3], 0) * k / 2; return np.r_[Q[:, :2] + n * r, (Q[:, :2] - n * r)[::-1]]
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), max(s, .3)) if s else a
def ramp(t, st): return np.stack([np.interp(t, [a for a, _ in st], [c[i] for _, c in st]) for i in range(3)], -1)
class Page:
    def __init__(s, x0, z0, x1, z1, bg): s.x0, s.z1, s.w, s.h = x0, z1, int(round((x1 - x0) * K)), int(round((z1 - z0) * K)); s.rgb = np.zeros((s.h, s.w, 3)) + bg; s.A = np.zeros((s.h, s.w)); s.X = x0 + (np.arange(s.w) + .5) / K; s.gx, s.gz = np.meshgrid(s.X, z1 - (np.arange(s.h) + .5) / K)
    def m(s, Q, b=0): a = np.zeros((s.h * 2, s.w * 2), 'u1'); q = np.c_[(Q[:, 0] - s.x0) * K * 2, (s.z1 - Q[:, 1]) * K * 2]; cv2.fillPoly(a, [np.round(q * 16).astype('i4')], 255, cv2.LINE_AA, 4); return blur(cv2.resize(a, (s.w, s.h), interpolation=cv2.INTER_AREA).astype(float) / 255, b * K)
    def ell(s, x, z, p, q, b=0, rot=0): a = np.linspace(0, 2 * np.pi, 160); u, v = p * np.cos(a), q * np.sin(a); return s.m(np.c_[x + u * np.cos(rot) - v * np.sin(rot), z + u * np.sin(rot) + v * np.cos(rot)], b)
    def put(s, c, m, a=1.): m = m * a; n = m + s.A * (1 - m); s.rgb = np.where(n[..., None] > 1e-4, (np.asarray(c, float) * m[..., None] + s.rgb * (s.A * (1 - m))[..., None]) / np.maximum(n, 1e-4)[..., None], s.rgb); s.A = n
    def tint(s, c, m, a=1.): s.rgb = s.rgb * (1 - (m * a)[..., None]) + np.asarray(c, float) * (m * a)[..., None]
    def im(s): return np.dstack([s.rgb[..., ::-1], s.A * 255]).round().clip(0, 255).astype('u1')
def wob(r, h, w, sx, sz): n = cv2.GaussianBlur(r.standard_normal((h, w)), (0, 0), sigmaX=sx, sigmaY=sz); return n / n.std()
def tones(c):                                       # bottom, middle and top of the iris from one colour
    c = np.array(c, float)
    if c.ndim == 2: return c
    g = c.mean(); return np.array([c * .30 + np.array([255, 255, 246]) * .70 - (g - c) * .25, c, c * .30 + np.array([4, 4, 12])]).clip(0, 255)
def iris(E, rx, rz, fx, fz):
    """Wide at the top, where it runs under the lid, narrower at the bottom. The pupil is a clear upright oval that melts into the dark top."""
    r = np.random.default_rng(4); p = Page(-fx / 2, -fz / 2, fx / 2, fz / 2, (60, 60, 60)); a = np.linspace(0, 2 * np.pi, 240); c, d = np.cos(a), np.sin(a); e = np.where(d < 0, 2 / 1.95, 2 / 2.35); M = p.m(np.c_[rx * np.sign(c) * np.abs(c) ** e, np.where(d < 0, rz, rz * 1.02) * np.sign(d) * np.abs(d) ** e]); x, z = p.gx / rx, p.gz / rz
    lo, mid, top = tones(E['iris']); t = (z + 1) / 2 + .05 * x ** 2 + .006 * wob(r, p.h, p.w, .5 * K, .35 * K); p.put(0, M); mx = lambda a, b, q: tuple(a * (1 - q) + b * q); p.rgb = ramp(t, [(0, tuple(lo)), (.12, mx(lo, mid, .28)), (.24, mx(lo, mid, .66)), (.38, tuple(mid)), (.52, mx(mid, top, .30)), (.66, mx(mid, top, .62)), (.80, tuple(top)), (1, tuple(top * .7))])
    edge = np.clip(1 - blur(M, .34 * K), 0, 1) * 2; p.tint(mx(mid, top, .5), np.clip(edge * 1.1, 0, 1) * (.45 + .4 * np.clip((z + 1) / 1.4, 0, 1)), .85); L = lambda X, Z, a, b, s=0, q=0: p.ell(X * rx, Z * rz, a * rx, b * rz, s, q)
    p.tint(mx(mid, top, .45), L(0, .08, .50, .52, .55), .45); p.tint(mx(mid, top, .92), L(0, .13, .28, .40, .15), .92); p.tint(mx(lo, mid, .35), L(.52, -.2, .2, .32, .5, .25), .5); p.tint(mx(lo, np.array([255, 255, 255.]), .3), L(-.03, -.74, .56, .16, .42), .6)
    p.tint(mx(lo, np.array([255, 255, 255.]), .2), L(-.34, .34, .34, .24, .4), .35); p.put((253, 253, 250), L(-.34, .35, .22, .145, .06, -.25)); p.put(mx(lo, np.array([255, 255, 255.]), .5), L(.45, -.33, .09, .075, .08) * M, .7); p.A = M; return p.im()
def eye(E, kind, sy, sx):
    b, t = Page(X0, Z0, X1, Z1, (246, 246, 251)), Page(X0, Z0, X1, Z1, (52, 20, 38)); r = np.random.default_rng(9); L = lambda P: [list(p) for p in P]; lash, up, lo, cor, cre, brow = map(L, (LASH, UP, LO, COR, CRE, BROW)); a0, a1 = lash[0][0], lash[6][0]; U = lambda x: np.clip((x - a0) / (a1 - a0), 0, 1); lk = np.array(E.get('lash', (32, 17, 23)), float); bk = E.get('thick', 1.) * sx / sy
    for p in lash[7:]: p[0] = 23.8 + (p[0] - 23.8) * E.get('tail', 1.); p[1] += (E.get('tail', 1.) - 1) * .6
    for p in brow: p[0] += E.get('brow_in', 0.) / -sx; p[1] += E.get('brow_up', 0.) / sy
    if kind == 'happy':
        lash[:] = [[8.6, 529.6, .0], [10.4, 531.6, 1.1], [13.2, 533.6, 1.75], [17.0, 534.6, 2.05], [20.8, 533.8, 2.0], [24.0, 531.4, 1.6], [26.6, 528.6, .0]]; cre[:] = [[11.2, 537.0, 0], [14.6, 538.8, .24], [18.6, 538.9, .24], [22.6, 537.0, 0]]
        for p in brow: p[1] += 1.
    if kind == 'angry':
        for p in lash + up + cre: p[1] -= 3. * (1 - U(p[0])) ** 1.2 + .7
        for p in brow: q = np.clip((p[0] - 8.6) / 15, 0, 1); p[1] -= 6. * (1 - q) - .6 * q + .6; p[2] *= 1.5
    if kind == 'sad':
        for p in lash + up + cre: p[1] -= .6 + 1.7 * U(p[0]) ** 1.3
        for p in cor: p[1] -= 1.2
        for p in brow: q = np.clip((p[0] - 8.6) / 15, 0, 1); p[1] += 1.9 * (1 - q) - 2.6 * q
    if kind == 'surprised':
        for p in lash + up + cre: p[1] += 1.25 * np.sin(np.pi * np.clip((p[0] - 7) / 21, 0, 1)) ** .7
        for p in lo: p[1] -= .45
        for p in brow: p[1] += 2.3
    shut = dict(half=.42, closed=1.).get(kind, 0)
    if shut:
        g = lambda x: 530.4 - 3.1 * np.sin(np.pi * U(x)) ** .8 + 1. * U(x)
        for i, p in enumerate(lash): p[1] = p[1] * (1 - shut) + (g(p[0]) if i < 7 else p[1] - 3.1) * shut; p[2] *= 1 - .25 * shut
        for p in up: p[1] = min(p[1], p[1] * (1 - shut) + g(p[0]) * shut)
        for p in cre: p[1] -= 2.6 * shut
        for p in cor: p[1] -= 1.6 * shut; p[2] *= 1 - shut
    for P in (lash, cor, cre, brow):
        for p in P: p[2] *= bk * (E.get('brow_w', 1.) if P is brow else 1.)
    if kind not in ('closed', 'happy'):
        C = curve(up, 120); e = b.m(np.r_[C[:, :2], curve([up[-1][:2]] + [q[:2] for q in lo] + [up[0][:2]], 120)]); b.put((253, 251, 249), e); d = np.interp(b.X, C[:, 0], C[:, 1])[None] - b.gz; w = wob(r, b.h, b.w, K, .6 * K) * .1; b.tint((222, 212, 220), np.clip((2.15 + .5 * np.sin(b.gx * 1.1) + w * 2 - d) * 9, 0, 1), .45); b.tint((246, 206, 204), np.clip((b.gx - 22.2) / 1.6, 0, 1) + np.clip((9.4 - b.gx), 0, 1), .4); b.A = blur(e, .1 * K); t.put(lk * .9, e * np.clip((1.75 + .35 * np.sin(b.gx * 1.1) + w * 2 - d) * 9, 0, 1), .30); t.put(lk * 1.3 + 8, t.m(stroke(cor)))
    q = np.clip((t.gx - 9) / 20, 0, 1); m = t.m(stroke(lash)); c = ramp(q, [(0, tuple(lk * .5 + np.array([106, 52, 48]))), (.12, tuple(lk * 1.4 + 16)), (.26, tuple(lk)), (1, tuple(lk * 1.4 + 10))]); n = m + t.A * (1 - m); t.rgb = np.where(n[..., None] > 1e-4, (c * m[..., None] + t.rgb * (t.A * (1 - m))[..., None]) / np.maximum(n, 1e-4)[..., None], t.rgb); t.A = n
    t.put(E.get('crease', (206, 134, 122)), t.m(stroke(cre), .05), .5 if 'crease' not in E else .85); t.put(E.get('brow', (150, 92, 90)), t.m(stroke(brow), .04), .9); return b.im(), t.im()
def mouth(k, LN, nose=7.2):
    p = Page(-13., 506.5, 13., 523.5, (255, 232, 222)); line = lambda P, b=.1, a=.95: p.put(LN, p.m(stroke(P), b), a)
    def opened(top, teeth=0., tongue=None, w=.36, bot=()):
        U, D = curve(top, 100), curve([top[-1]] + list(bot) + [top[0]], 100); m = p.m(np.r_[U, D], .03); p.put(FILL[0], m); up = np.interp(p.X, U[:, 0], U[:, 1])[None]; p.tint(FILL[1], m * np.clip((p.gz - up + 2.2) / 1.4, 0, 1), .55)
        if tongue: p.tint((238, 128, 122), m * p.ell(*tongue, .1))
        if teeth: p.tint((255, 252, 248), m * blur(((up - p.gz) < teeth).astype(float), .06 * K))
        j = np.linspace(0, 1, 100); line(np.c_[U, np.interp(j, [0, .12, .88, 1], [.1, w * 1.3, w * 1.3, .1])][::5], .05); line(np.c_[D, np.interp(j, [0, .2, .8, 1], [.1, w * .8, w * .8, .1])][::5], .06, .8)
    p.put((226, 168, 156), p.m(stroke([(.1, 517.4 + nose, .0), (.3, 515.6 + nose - 1, .7), (.1, 513.9 + nose, .0)]), .45), .35); p.put(np.array(LN) * .6 + 90, p.m(stroke([(.5, 513.2 + nose, .0), (.3, 512.5 + nose, .85), (-.3, 512.0 + nose, .0)]), .28), .85)   # the nose: one small shadow
    if k == 0: line([(-5.7, 513.6, .0), (-4.4, 512.85, .44), (-2.6, 512.45, .46), (-.9, 512.45, .18), (0, 512.5, .10), (.9, 512.45, .18), (2.6, 512.45, .46), (4.4, 512.85, .44), (5.7, 513.6, .0)], .12, .9)
    if k == 1: opened([(-5.3, 513.9), (-2.8, 513.15), (0, 512.95), (2.8, 513.15), (5.3, 513.9)], 1.05, (0, 508.5, 2.9, 1.9), bot=[(4.3, 510.6), (2.1, 508.3), (0, 507.8), (-2.1, 508.3), (-4.3, 510.6)])
    if k == 2: opened([(-3.4, 513.2), (-1.7, 512.95), (0, 512.9), (1.7, 512.95), (3.4, 513.2)], .6, (0, 509.7, 1.9, 1.15), bot=[(2.7, 511), (1.4, 509.5), (0, 509.2), (-1.4, 509.5), (-2.7, 511)])
    if k == 3: opened([(-1.6, 511.8), (-1.05, 512.9), (0, 513.25), (1.05, 512.9), (1.6, 511.8)], 0, (0, 510.4, 1., .6), .22, bot=[(1.15, 510.5), (0, 509.95), (-1.15, 510.5)])
    if k == 4: opened([(-4.8, 513.6), (-2.4, 512.95), (0, 512.8), (2.4, 512.95), (4.8, 513.6)], 1.5, (0, 510.4, 2.2, .6), bot=[(3.4, 511.5), (1.6, 510.6), (0, 510.4), (-1.6, 510.6), (-3.4, 511.5)])
    if k == 5: line([(-3.6, 511.5, .0), (-2.2, 512.35, .42), (0, 512.7, .40), (2.2, 512.35, .42), (3.6, 511.5, .0)])
    if k == 6: line([(-6.3, 514.3, .0), (-4.9, 512.9, .50), (-2.6, 511.95, .50), (0, 511.7, .36), (2.6, 511.95, .50), (4.9, 512.9, .50), (6.3, 514.3, .0)])
    if k == 7: opened([(-2.2, 511.6), (-1.5, 513.1), (0, 513.7), (1.5, 513.1), (2.2, 511.6)], .5, (0, 509.5, 1.5, .9), .24, bot=[(1.7, 509.7), (0, 508.8), (-1.7, 509.7)])
    return p.im()
def over(a, b): k = b[..., 3:] / 255.; return a * (1 - k) + b[..., :3] * k
def main(path):
    J = json.load(open(path)); F = J['face']; E, M = F['eye'], F['mouth']; FILL[:] = M.get('fill', FILL); D = os.path.join(os.path.dirname(os.path.abspath(path)), 'face'); os.makedirs(D, exist_ok=True); sx, sy = E['w'] / CW, E['h'] / CH; iw = E.get('iris_w', .67 * E['w']); rx, rz = iw / 2 / sx, iw / 2 * E.get('iris_tall', 1.32) / sy; low = CZ - CH / 2 - .75; fx, fz = rx * 2.12, rz * 2.12; ix, iz = CX - .85 + E.get('iris_x', 0.) / sx, low + rz + .2 + E.get('iris_z', 0.) / sy
    I = iris(E, rx, rz, fx, fz); KD = ('open', 'half', 'closed', 'happy', 'angry', 'sad', 'surprised'); f = [eye(E, k, sy, sx) for k in KD]; ti = np.tan(np.radians(E.get('tilt', 0.))) * sx / sy
    if ti: h, w = f[0][0].shape[:2]; A = np.float32([[1, 0, 0], [-ti, 1, ti * (CX - X0) * K]]); f = [tuple(cv2.warpAffine(q, A, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for q in p) for p in f]
    cv2.imwrite(f'{D}/eye_sheet.png', np.vstack([np.hstack([p[0] for p in f]), np.hstack([p[1] for p in f])])); cv2.imwrite(f'{D}/iris.png', I); k = M['w'] / 11.4; mo = [mouth(q, M.get('line', (150, 82, 80)), min(9., (F.get('nose', M['z'] + 7.2 * k) - M['z']) / k)) for q in range(8)]; cv2.imwrite(f'{D}/mouth_sheet.png', np.hstack(mo)); X = lambda x: E['x'] + (x - CX) * sx; Z = lambda z: E['z'] + (z - CZ) * sy
    json.dump(dict(eyes=7, mouths=8, eye_box=[X(X0), Z(Z0), X(X1), Z(Z1)], mouth_box=[-13 * k, M['z'] - 6. * k, 13 * k, M['z'] + 11. * k], iris_at=[(ix - X0) / (X1 - X0), (iz - Z0) / (Z1 - Z0)], iris_size=[fx / (X1 - X0), fz / (Z1 - Z0)]), open(f'{D}/face.json', 'w'), indent=1); T = []; sk = np.array(F.get('skin', (252, 226, 213)), float)[::-1]
    for b, t in f:                                  # preview: what the material shows
        a = over(np.zeros(b.shape[:2] + (3,)) + sk, b); y0, x0 = int((Z1 - iz - fz / 2) * K), int((ix - fx / 2 - X0) * K); q = np.zeros(b.shape); ya, xa = max(0, y0), max(0, x0); ye, xe = min(b.shape[0], y0 + I.shape[0]), min(b.shape[1], x0 + I.shape[1]); q[ya:ye, xa:xe] = I[ya - y0:ye - y0, xa - x0:xe - x0]; q[..., 3] *= b[..., 3] / 255.; T.append(cv2.resize(over(over(a, q), t), (int(230 * sx / max(sx, sy)), int(253 * sy / max(sx, sy))), interpolation=cv2.INTER_AREA))
    A = np.hstack(T); B = np.hstack([cv2.resize(over(np.zeros(m.shape[:2] + (3,)) + sk, m), (200, 130), interpolation=cv2.INTER_AREA) for m in mo]); w = max(A.shape[1], B.shape[1]); cv2.imwrite(f'{D}/preview.png', np.vstack([cv2.copyMakeBorder(q, 0, 0, 0, w - q.shape[1], cv2.BORDER_CONSTANT, value=tuple(sk)) for q in (A, B)]).round().clip(0, 255).astype('u1')); print('wrote', D)
if __name__ == '__main__': main(sys.argv[1]) if len(sys.argv) > 1 else print(__doc__)
