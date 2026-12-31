"""Building blocks for a cartoon character (Japanese anime style) in Blender 5.x. Needs only bpy and numpy, so it runs in the
person's open Blender (through Blender MCP) and headless (`pip install bpy`).

Units as in sheet.py: 0 is the ground, 600 the top of the head. +x is the character's left (right in the front picture), -y is the front.
Call begin() first, then build parts, then finish(). starter.py shows a whole character."""
import bpy, os, json, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
S = .0027; NAME = 'Toon'; MAT = {}; TAG = 'toon_kit'; SC = None
HEAD = dict(z=548., y=2., ring=566.)                # middle of the skull, and the height of the highlight on the hair. begin() scales them

# ---------- numbers ----------
def sm(a, b, t): q = np.clip((np.asarray(t, float) - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
def unit(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def lin(c): c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4)
def mixc(a, b, t): t = np.asarray(t, float)[..., None]; return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
class table:
    """Smooth curve through rows (key, v1, v2, ...) that never overshoots. table(rows)(key) -> values. Use it for every profile."""
    def __init__(s, rows):
        t = np.array(sorted(map(tuple, rows)), float); s.x, y = t[:, 0], t[:, 1:]; h = np.diff(s.x)[:, None]; m = np.diff(y, axis=0) / h; d = np.zeros_like(y)
        if len(y) > 2:
            w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]; ok = m[:-1] * m[1:] > 0; d[1:-1] = np.where(ok, (w1 + w2) / (w1 / np.where(ok, m[:-1], 1) + w2 / np.where(ok, m[1:], 1)), 0)
        d[0], d[-1] = m[0], m[-1]; s.y, s.d, s.h, s.m = y, d, h, m
    def __call__(s, q):
        q = np.clip(np.asarray(q, float), s.x[0], s.x[-1]); i = np.clip(np.searchsorted(s.x, q, side='right') - 1, 0, len(s.x) - 2); e = lambda a: a[i]; t = (q - s.x[i])[..., None]; h, m, a, b = e(s.h), e(s.m), e(s.d), e(s.d[1:]) if len(s.d) > 1 else 0
        return s.y[i] + t * (a + t * ((3 * m - 2 * a - b) / h + t * (a + b - 2 * m) / h ** 2))
def spline(P, n):
    """n points on a smooth curve through P. Extra columns (width, thickness) are carried along."""
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(P[:, :3], axis=0), axis=1), 1e-3) ** .6)]; d /= d[-1]; t = np.linspace(0, 1, n)
    if len(P) == 2: return P[0] + (P[1] - P[0]) * t[:, None]
    h = np.diff(d); m = np.diff(P, axis=0) / h[:, None]; T = np.zeros_like(P); T[1:-1] = (h[1:, None] * m[:-1] + h[:-1, None] * m[1:]) / (h[1:] + h[:-1])[:, None]; T[0], T[-1] = 1.5 * m[0] - .5 * T[1], 1.5 * m[-1] - .5 * T[-2]
    i = np.clip(np.searchsorted(d, t, side='right') - 1, 0, len(h) - 1); q = ((t - d[i]) / h[i])[:, None]; H = h[i][:, None]
    return (2 * q ** 3 - 3 * q ** 2 + 1) * P[i] + (q ** 3 - 2 * q ** 2 + q) * H * T[i] + (3 * q ** 2 - 2 * q ** 3) * P[i + 1] + (q ** 3 - q ** 2) * H * T[i + 1]
def smooth(a, n, axis=0, wrap=False):
    for _ in range(n): p, q = np.roll(a, 1, axis), np.roll(a, -1, axis); b = (p + 2 * a + q) / 4; b = b if wrap else np.concatenate([np.take(a, [0], axis), np.take(b, range(1, a.shape[axis] - 1), axis), np.take(a, [-1], axis)], axis); a = b
    return a

# ---------- scene ----------
def begin(name, height=1.6, top=600, head=None):
    """A scene of its own. In an open Blender it only ever replaces what this kit made under the same name."""
    global S, NAME, SC
    S, NAME = height / top, name; k = top / 600; HEAD.update({a: b * k for a, b in dict(z=548., y=2., ring=566.).items()}); HEAD.update(head or {}); MAT.clear(); old = bpy.data.scenes.get(name)
    if old:
        if any(o.get(TAG) != name for o in old.objects): raise RuntimeError(f'the scene "{name}" holds objects this kit did not make: choose another name')
        for o in list(old.objects): bpy.data.objects.remove(o)
        [bpy.data.collections.remove(c) for c in list(old.collection.children)]
    SC = old or bpy.data.scenes.new(name)
    SC['unit'] = S
    if bpy.context.window: bpy.context.window.scene = SC
    SC.view_settings.view_transform = 'Standard'; SC.view_settings.look = 'None'; SC.render.fps = 24
    if not SC.world: SC.world = bpy.data.worlds.new(name)
    m = MAT['Outline'] = new_mat('Outline'); m.use_backface_culling = True; g = G(m); e = g.n('Emission'); g.L(g.attr('Line')['Color'], e.inputs[0]); x = g.n('MixShader'); g.L(g.n('NewGeometry').outputs['Backfacing'], x.inputs[0]); g.L(e.outputs[0], x.inputs[1]); g.L(g.n('BsdfTransparent').outputs[0], x.inputs[2]); g.L(x.outputs[0], g.n('OutputMaterial').inputs[0])
    return SC
def use(name, path=None):
    """Go on with a character that begin() made earlier: in the open Blender, or from path when headless."""
    global S, NAME, SC
    if path: bpy.ops.wm.open_mainfile(filepath=os.path.abspath(path))
    SC = bpy.data.scenes[name]; S, NAME = SC['unit'], name; return SC
def new_mat(n):
    old = bpy.data.materials.get(f'{NAME} {n}')
    if old and old.get(TAG) == NAME: bpy.data.materials.remove(old)
    m = bpy.data.materials.new(f'{NAME} {n}'); m[TAG] = NAME; m.use_nodes = True; m.node_tree.nodes.clear(); return m
def put(ob, group=''):
    ob[TAG] = NAME; c = SC.collection
    if group:
        c = next((q for q in SC.collection.children if q.get('group') == group), None)
        if not c: c = bpy.data.collections.new(f'{NAME} {group}'); c['group'] = group; SC.collection.children.link(c)
    c.objects.link(ob); return ob
def part(n): return next((o for o in SC.objects if o.get('part') == n), None)
def verts(ob): v = np.zeros(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', v); return v.reshape(-1, 3) / S

# ---------- materials: painted light. The light belongs to the character, so it never follows the view ----------
class G:                                            # short names for shader nodes
    def __init__(s, m): s.m = m; s.N = m.node_tree.nodes; s.L = m.node_tree.links.new
    def n(s, t): return s.N.new('ShaderNode' + t)
    def put(s, v, i): s.L(v, i) if isinstance(v, bpy.types.NodeSocket) else setattr(i, 'default_value', v)
    def M(s, op, *a):
        n = s.n('Math'); n.operation = op; [s.put(v, n.inputs[i]) for i, v in enumerate(a)]; return n.outputs[0]
    def V(s, op, a, b=None, k=None):
        n = s.n('VectorMath'); n.operation = op; s.put(a, n.inputs[0])
        if b is not None: s.put(b, n.inputs[1])
        if k is not None: s.put(k, n.inputs['Scale'])
        return n.outputs['Value'] if op == 'DOT_PRODUCT' else n.outputs['Vector']
    def step(s, v, a, b): n = s.n('MapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.put(v, n.inputs['Value']); n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b; return n.outputs['Result']
    def mix(s, f, a, b, how='MIX'):
        n = s.n('Mix'); n.data_type = 'RGBA'; n.blend_type = how; s.put(f, n.inputs[0]); q = [i for i in n.inputs if i.type == 'RGBA']; s.put(a, q[0]); s.put(b, q[1]); return next(o for o in n.outputs if o.type == 'RGBA')
    def attr(s, a, t='GEOMETRY'): n = s.n('Attribute'); n.attribute_type = t; n.attribute_name = a; return n.outputs
    def sep(s, v): n = s.n('SeparateXYZ'); s.put(v, n.inputs[0]); return n.outputs
    def comb(s, *v): n = s.n('CombineXYZ'); [s.put(q, n.inputs[i]) for i, q in enumerate(v)]; return n.outputs[0]
    def noise(s, v, k=1., d=2.): n = s.n('TexNoise'); s.put(v, n.inputs['Vector']); n.inputs['Scale'].default_value = k; n.inputs['Detail'].default_value = d; return n.outputs[0]
    def out(s, c, a=None):
        e = s.n('Emission'); s.L(c, e.inputs[0]); r = e.outputs[0]
        if a is not None: x = s.n('MixShader'); s.L(a, x.inputs[0]); s.L(s.n('BsdfTransparent').outputs[0], x.inputs[1]); s.L(r, x.inputs[2]); r = x.outputs[0]
        s.L(r, s.n('OutputMaterial').inputs[0]); return s.m
def ratio(lit, shade):
    """What to give paint() as shade= so that a mesh of colour `lit` has the colour `shade` in the shade. Both 0-255 from `sheet.py sizes`."""
    return tuple(float(v) for v in lin(shade) / np.maximum(lin(lit), 1e-3))
KEY = unit([-.50, -.62, .60]); KEYFACE = unit([-.35, -.80, .48]); KEYHAIR = unit([-.22, -.50, .84])
def paint(name, shade=(.90, .86, .92), deep=(.88, .84, .90), edge=(.97, .92, .93), at=.52, soft=.03, brush=.03, grain=(6., 16.), gloss=0., kind='cloth', shine=(252, 240, 250), shine_k=.68, shine_w=1.):
    """Painted cartoon material. The lit colour is the colour you give the mesh. `shade` multiplies it in the shade, `deep` in the
    folds, `edge` is the warm line between light and shade. at: more = more shade. brush: strength of the strokes.
    shade and deep multiply LINEAR colour: get them from two colours of the sheet with ratio(lit, shade).
    shine, shine_k, shine_w: colour, strength and width of the highlight on hair.
    kind: 'cloth', 'hair' (one light over the whole head, zigzag highlight), 'face' (always bright), 'metal' (use gloss=.8)."""
    m = MAT[name] = new_mat(name); g = G(m); mul = lambda c: (*[float(v) for v in c], 1.); geo = g.n('NewGeometry').outputs; n = geo['Normal']; f = g.sep(g.attr('Flow')['Vector']); b = g.n('SeparateColor'); bk = g.attr('Bk'); g.L(bk['Color'], b.inputs[0]); cast, ao = b.outputs[0], b.outputs[1]; base = g.attr('Col')['Color']
    fine = g.M('SUBTRACT', g.noise(g.comb(g.M('DIVIDE', f[0], grain[0]), g.M('DIVIDE', f[1], grain[1]), g.M('MULTIPLY', f[2], 3.1)), 1., 3.), .5); wash = g.noise(g.comb(g.M('DIVIDE', f[0], grain[0] * 1.6), g.M('DIVIDE', f[1], grain[1] * 3), g.M('MULTIPLY', f[2], 5.3)))
    if kind == 'hair':
        p = g.sep(g.attr('Rest')['Vector']); hx, hy, hz = p[0], g.M('SUBTRACT', p[1], HEAD['y']), p[2]; r = g.V('NORMALIZE', g.comb(hx, hy, g.M('MAXIMUM', g.M('SUBTRACT', hz, HEAD['z']), 0.))); n = g.V('NORMALIZE', g.V('ADD', g.V('SCALE', n, k=.30), g.V('SCALE', r, k=.70)))
    key = KEYFACE if kind == 'face' else KEYHAIR if kind == 'hair' else KEY; hl = g.M('MULTIPLY_ADD', g.V('DOT_PRODUCT', n, tuple(map(float, key))), .5, .5); j = g.M('ADD', hl, g.M('MULTIPLY', fine, .02 if kind == 'face' else .09))
    at = .16 if kind == 'face' else at; lit = g.M('MULTIPLY', g.step(j, at, at + soft), g.step(g.M('ADD', cast, g.M('MULTIPLY', fine, .3)), .42, .54)); band = g.M('MULTIPLY', g.step(j, at - .08, at), g.M('SUBTRACT', 1., lit))
    tone = g.M('MULTIPLY_ADD', g.M('SUBTRACT', wash, .5), brush * 4, 1.); base = g.mix(1., base, g.comb(tone, tone, tone), 'MULTIPLY'); s1 = g.mix(1., base, mul(shade), 'MULTIPLY'); fold = g.M('SUBTRACT', 1., g.step(g.M('ADD', ao, g.M('MULTIPLY', fine, .2)), .18, .40)); fold = g.M('MULTIPLY', fold, 0. if kind == 'face' else .9)
    c = g.mix(lit, g.mix(fold, s1, g.mix(1., s1, mul(deep), 'MULTIPLY')), g.mix(g.M('MULTIPLY', fold, .45), base, s1)); c = g.mix(g.M('MULTIPLY', band, .7), c, g.mix(1., base, mul(edge), 'MULTIPLY'))
    if gloss: h = g.V('NORMALIZE', g.V('ADD', geo['Incoming'], tuple(map(float, KEY)))); c = g.mix(g.M('MULTIPLY', g.step(g.V('DOT_PRODUCT', geo['Normal'], h), .93, .95), gloss), c, (1., .95, .85, 1.), 'SCREEN')
    if kind == 'hair':                              # the highlight: a band round the head with a zigzag edge above and below
        an = g.M('ARCTAN2', hx, g.M('MULTIPLY', hy, -1.)); u = g.M('ADD', g.M('MULTIPLY', an, 38.), g.M('MULTIPLY', g.noise(g.comb(g.M('MULTIPLY', an, 5.), 0., 0.)), 7.)); tri = lambda o, q: g.M('DIVIDE', g.M('PINGPONG', g.M('ADD', u, o), q), q); big = g.noise(g.comb(g.M('MULTIPLY', an, 9.), 3., 0.)); k = HEAD['ring'] / 566 * shine_w
        d = g.M('SUBTRACT', hz, HEAD['ring']); lo = g.M('ADD', -6.4 * k, g.M('MULTIPLY', tri(0., 2.7), g.M('MULTIPLY_ADD', big, 5.6 * k, 1.6 * k))); up = g.M('ADD', 2.2 * k, g.M('MULTIPLY', tri(1.3, 2.1), g.M('MULTIPLY_ADD', big, 3.2 * k, .6 * k)))
        ring = g.M('MULTIPLY', g.step(g.M('SUBTRACT', d, lo), -.15, .25), g.step(g.M('SUBTRACT', up, d), -.15, .25)); ring = g.M('MULTIPLY', ring, g.step(g.noise(g.comb(g.M('DIVIDE', u, 1.15), 7., g.M('DIVIDE', hz, 34.))), .38, .43)); ring = g.M('MULTIPLY', ring, g.M('MULTIPLY_ADD', g.step(hy, -16., 6.), -.8, 1.)); c = g.mix(g.M('MULTIPLY', ring, shine_k), c, (*[float(v) for v in lin(shine)], 1.))
    return g.out(c)

# ---------- meshes ----------
class Mesh:
    """Collects grids and tubes into one object. color is the lit colour (0-255), line the colour of the outline, outline its width."""
    def __init__(s, name, mat, color, line=None, outline=.5, group='', shadow=1., thick=0.):
        s.name, s.mat, s.color, s.w, s.group, s.shadow, s.thick = name, mat, np.asarray(color, float), outline, group, shadow, thick; s.line = np.asarray(line if line is not None else s.color * [.52, .40, .48], float); s.V, s.F, s.C, s.W, s.n = [], [], [], [], 0
    def grid(s, P, C=None, close=False, cap=False, flip=False):
        """P: rows x columns x 3. close joins the last column to the first, cap shuts both ends. C: colours that fit P.
        The outside is found by itself: out of the tube, or away from the middle of the body. flip turns it round."""
        P = np.asarray(P, float); a, b = P.shape[:2]; flip = flip != s.inward(P, close); la = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))]; lb = np.c_[np.zeros(a), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=-1), 1)]
        if close: T = lb[:, -1:] + np.linalg.norm(P[:, :1] - P[:, -1:], axis=-1); lb = T / 2 - np.abs(lb - T / 2)
        s.W.append(np.stack([lb, np.broadcast_to(la[:, None], (a, b)), np.full((a, b), float(len(s.W)))], -1).reshape(-1, 3)); s.V.append(P.reshape(-1, 3)); s.C.append(np.broadcast_to(np.asarray(s.color if C is None else C, float), P.shape).reshape(-1, 3)); i0 = s.n; s.n += a * b
        i = np.arange(a * b).reshape(a, b) + i0; j = np.roll(i, -1, 1) if close else i[:, 1:]; i = i if close else i[:, :-1]; F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); s.F += (F[:, ::-1] if flip else F).tolist()
        if cap: r = np.arange(b); s.F += [(i0 + r[::-1]).tolist(), (i0 + (a - 1) * b + r).tolist()] if not flip else [(i0 + r).tolist(), (i0 + (a - 1) * b + r[::-1]).tolist()]
        return s
    @staticmethod
    def inward(P, close):
        """True when the grid as given faces into the tube, or for an open piece of cloth towards the middle of the body."""
        f = lambda A, ax: np.roll(A, -1, ax) - np.roll(A, 1, ax) if close and ax else np.gradient(A, axis=ax); n = np.cross(f(P, 1), f(P, 0)); o = P - P.mean(1, keepdims=True) if close else P * [1, 1, 0]; return bool((n * o).sum() < 0)
    def tube(s, P, R, C=None, k=12, n=None, flat=1., up=(0, -1, 0), cap=True):
        """A round tube along P, radius R (one, or one per point). flat < 1 makes it flat towards `up`."""
        n = n or max(10, len(P) * 7); Q = spline(np.c_[np.asarray(P, float), np.broadcast_to(np.asarray(R, float), (len(P),))], n); T = unit(np.gradient(Q[:, :3], axis=0)); A = unit(np.cross(T, np.broadcast_to(np.asarray(up, float), T.shape))); B = np.cross(A, T); t = np.linspace(0, 2 * np.pi, k, endpoint=False)
        return s.grid(Q[:, None, :3] + np.maximum(Q[:, 3], .03)[:, None, None] * (np.cos(t)[None, :, None] * A[:, None] + flat * np.sin(t)[None, :, None] * B[:, None]), C if C is None or np.ndim(C) == 1 else np.asarray(C)[:, None], close=True, cap=cap)
    def make(s):
        me = bpy.data.meshes.new(f'{NAME} {s.name}'); V, C = np.concatenate(s.V), np.concatenate(s.C); me.from_pydata((V * S).tolist(), [], s.F); n = len(V); add = lambda k, t, d: me.attributes.new(k, t, 'POINT').data.foreach_set('color' if 'COLOR' in t else 'vector', d.astype('f4').ravel())
        add('Col', 'FLOAT_COLOR', np.c_[lin(C), np.ones(n)]); add('Line', 'FLOAT_COLOR', np.c_[np.broadcast_to(lin(s.line), V.shape), np.ones(n)]); add('Bk', 'FLOAT_COLOR', np.ones((n, 4))); add('Flow', 'FLOAT_VECTOR', np.concatenate(s.W)); add('Rest', 'FLOAT_VECTOR', V)
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.materials.append(MAT[s.mat]); me.materials.append(MAT['Outline']); ob = put(bpy.data.objects.new(f'{NAME} {s.name}', me), s.group); ob['part'] = s.name; ob['shadow'] = s.shadow
        if s.thick: m = ob.modifiers.new('Thick', 'SOLIDIFY'); m.thickness = s.thick * S; m.offset = -1
        if s.w: m = ob.modifiers.new('Outline', 'SOLIDIFY'); m.thickness = s.w * S; m.offset = 1; m.use_flip_normals = True; m.material_offset = 1; m.use_rim = False
        return ob
def ring(half, front, back, z, n=64, p=2.1, x=0.):
    """One closed ring: half width, front y (negative), back y. p: 2 is an ellipse, more is squarer. Starts at the front."""
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); s, c = np.sin(t), np.cos(t); e = 2 / p; m = (front + back) / 2; return np.stack([x + half * np.sign(s) * np.abs(s) ** e, m - (back - front) / 2 * np.sign(c) * np.abs(c) ** e, np.full(n, float(z))], -1)
def rings(rows, n=40, k=56, p=2.1):
    """A grid from rows (z, left x, right x, front y, back y): any limb, sleeve or shoe read straight off the front and the side view."""
    t = table(rows); z = np.linspace(min(r[0] for r in rows), max(r[0] for r in rows), n); return np.stack([ring((b - a) / 2, f, g, q, k, p, (a + b) / 2) for q, (a, b, f, g) in zip(z, t(z))])
class shell:
    """A body or skirt surface from rows (z, half width, front y, back y). shell(angle, z, lift) gives points: angle 0 is the front,
    + is the character's left, pi the back. Build the skirt, its panels, the trim and the sash on one shell and they always fit."""
    def __init__(s, rows, p=2.1): s.t, s.p, s.z0, s.z1 = table(rows), p, min(r[0] for r in rows), max(r[0] for r in rows)
    def __call__(s, a, z, lift=0.):
        a, z = np.broadcast_arrays(np.asarray(a, float), np.asarray(z, float)); w, f, b = np.moveaxis(s.t(z), -1, 0); e = 2 / s.p; q, c = np.sin(a), np.cos(a); m = (f + b) / 2; return np.stack([(w + lift) * np.sign(q) * np.abs(q) ** e, m - ((b - f) / 2 + lift) * np.sign(c) * np.abs(c) ** e, z], -1)
    def angle(s, x, z): return np.arcsin(np.clip(np.abs(x) / s.t(z)[..., 0], 0, 1) ** (s.p / 2)) * np.sign(x)
    def rows(s, n=40, k=96, lift=0., z0=None, z1=None, wave=None):
        """The whole surface as a grid from bottom to top. wave(angle, u) adds lift, u is 0 at the hem and 1 at the top (pleats)."""
        a = np.linspace(0, 2 * np.pi, k, endpoint=False); u = np.linspace(0, 1, n); z = (s.z0 if z0 is None else z0) + ((s.z1 if z1 is None else z1) - (s.z0 if z0 is None else z0)) * u; return np.stack([s(a, q, lift + (wave(a, v) if wave else 0.)) for q, v in zip(z, u)])
    def panel(s, left, right, lift=1.5, n=40, k=16, puff=0.):
        """A piece of cloth on the surface between two edges, each a list of (x or angle, z). Edges in x for |x| < half width."""
        L, R = spline(np.c_[np.asarray(left, float), np.zeros(len(left))], n), spline(np.c_[np.asarray(right, float), np.zeros(len(right))], n); t = np.linspace(0, 1, k)[None]; a = L[:, :1] * (1 - t) + R[:, :1] * t; z = L[:, 1:2] * (1 - t) + R[:, 1:2] * t; return s(a, z, lift + puff * np.sin(np.pi * t))

# ---------- head and face ----------
class Face:
    """The head: one smooth skin with no eye sockets. The eyes and the mouth are pictures that lie on it (see sheets()).
    rows: (z, half width, front y, back y) from the chin up. nose: rows (z, front y) of the side view, for the middle line only."""
    def __init__(s, rows, nose, brow):
        s.t = table(rows); s.n = table(nose); s.z0, s.z1 = rows[0][0], max(r[0] for r in rows); s.z0 = min(r[0] for r in rows); s.brow = brow; s.k = (s.z1 - s.z0) / 92
    def y(s, x, z, middle=True):
        """Front of the face at (x, z)."""
        x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); w, f, b = np.moveaxis(s.t(z), -1, 0); c = f + (b - f) * .52; q = np.clip(np.abs(x) / np.maximum(w, .01), 0, 1); u = np.clip((z - s.z0) / (s.brow - s.z0), 0, 1); p = 2.05 + .75 * u; y = c + (f - c) * (1 - q ** p) ** (1 / p); y = y + 2.6 * s.k * (q ** 1.6) * (1 - q ** 8) * sm(.25, .55, u) * (1 - sm(s.brow + 6 * s.k, s.brow + 28 * s.k, z))
        if middle: g = s.k * (2.3 + 3.2 * sm(.45, .2, u)); y = y + (s.n(z)[..., 0] - f) * np.exp(-(x / g) ** 2) * (1 - sm(s.brow, s.brow + 6 * s.k, z))
        return y
    def build(s, color, blush=None, line=None, nz=150, nq=61, group='Head'):
        z = np.r_[np.linspace(s.z0, s.brow, int(nz * .65)), np.linspace(s.brow, s.z1, int(nz * .35) + 1)[1:]]; z = np.r_[z[:-1], s.z1 - .02]; w, f, b = s.t(z).T; c = f + (b - f) * .52; q = np.sin(np.linspace(-np.pi / 2, np.pi / 2, nq)); X = w[:, None] * q[None]; Y = np.stack([s.y(X[i], np.full(nq, z[i]), False) for i in range(len(z))]); Y = smooth(smooth(Y, 6, 0), 3, 1); Y += np.stack([s.y(X[i], np.full(nq, z[i])) - s.y(X[i], np.full(nq, z[i]), False) for i in range(len(z))]); s.grid = (z, q, Y)
        t = np.linspace(np.pi / 2, 1.5 * np.pi, 44)[1:-1]; e = 2 / 2.2; Xb = w[:, None] * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** e; Yb = c[:, None] + (b - c)[:, None] * np.abs(np.cos(t)) ** e; P = np.concatenate([np.stack([X, Y, np.broadcast_to(z[:, None], X.shape)], -1), np.stack([Xb, Yb, np.broadcast_to(z[:, None], Xb.shape)], -1)], 1); C = np.broadcast_to(np.asarray(color, float), P.shape).copy()
        if blush: (bx, bz, br), bc = blush; d = np.hypot((np.abs(P[..., 0]) - bx) / br, (P[..., 2] - bz) / br / .5); C = mixc(C, bc, np.exp(-d ** 2) * (P[..., 1] < c[:, None]))
        s.ob = Mesh('Head', 'Face', color, line, group=group).grid(P, C, close=True, cap=True).make(); return s.ob
    def at(s, x, z):                                # the surface that was built, smooth between its points
        gz, gq, Y = s.grid; w = s.t(z)[..., 0]; q = np.clip(x / w, -.999, .999); j = np.interp(q, gq, np.arange(len(gq))); i = np.interp(z, gz, np.arange(len(gz))); a, b = np.minimum(i.astype(int), len(gz) - 2), np.minimum(j.astype(int), len(gq) - 2); u, v = i - a, j - b; return Y[a, b] * (1 - u) * (1 - v) + Y[a + 1, b] * u * (1 - v) + Y[a, b + 1] * (1 - u) * v + Y[a + 1, b + 1] * u * v
    def patch(s, name, mat, box, gap=.3, mirror=False, nx=40, nz=32, group='Head'):
        """A picture on the face: box (x0, z0, x1, z1). It bends with the cheek, so it shows from the side, and it never turns to the viewer."""
        x0, z0, x1, z1 = box; X, Z = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz)); Y = smooth(smooth(s.at(X, Z), 4, 0), 4, 1); P = np.stack([X, Y, Z], -1); N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); P = P + N * gap; sg = -1. if mirror else 1.; P[..., 0] *= sg
        i = np.arange(nx * nz).reshape(nz, nx); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); F = F[:, ::-1] if mirror else F; me = bpy.data.meshes.new(f'{NAME} {name}'); me.from_pydata((P.reshape(-1, 3) * S).tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); U, V = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, nz)); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.stack([U, V], -1).reshape(-1, 2)[F.ravel()].ravel()); me.materials.append(MAT[mat])
        ob = put(bpy.data.objects.new(f'{NAME} {name}', me), group); ob['part'] = name; ob['expr'] = 0; return ob
def image(path):
    im = bpy.data.images.load(path, check_existing=False); im.alpha_mode = 'CHANNEL_PACKED'; im.pack(); im[TAG] = NAME; return im
def sheets(folder):
    """Materials 'EyeL', 'EyeR', 'Mouth' from face_paint.py. Objects read the custom properties expr, look_x and look_y."""
    I = json.load(open(os.path.join(folder, 'face.json'))); eye, iris, mouth = [image(os.path.join(folder, f)) for f in ('eye_sheet.png', 'iris.png', 'mouth_sheet.png')]
    def cell(g, n):
        u = g.n('UVMap'); u.uv_map = 'UVMap'; uv = g.sep(u.outputs[0]); e = g.M('MINIMUM', g.M('MAXIMUM', g.M('ROUND', g.attr('expr', 'OBJECT')['Fac']), 0.), n - 1.); return uv, g.M('DIVIDE', g.M('ADD', e, g.M('MINIMUM', g.M('MAXIMUM', uv[0], .004), .996)), float(n)), g.M('MINIMUM', g.M('MAXIMUM', uv[1], .004), .996)
    def tex(g, im, v, ext='EXTEND'): t = g.n('TexImage'); t.image = im; t.extension = ext; g.L(v, t.inputs[0]); return t.outputs
    for nm, sg in (('EyeL', 1.), ('EyeR', -1.)):
        m = MAT[nm] = new_mat(nm); m.use_backface_culling = True; m.surface_render_method = 'BLENDED'; g = G(m); uv, u, v = cell(g, I['eyes']); A, T = tex(g, eye, g.comb(u, g.M('MULTIPLY_ADD', v, .5, .5), 0.)), tex(g, eye, g.comb(u, g.M('MULTIPLY', v, .5), 0.)); look = lambda k, w: g.M('MULTIPLY', g.attr(k, 'OBJECT')['Fac'], w)
        ix = g.M('ADD', g.M('DIVIDE', g.M('SUBTRACT', g.M('SUBTRACT', uv[0], I['iris_at'][0]), look('look_x', .09 * sg)), I['iris_size'][0]), .5); iz = g.M('ADD', g.M('DIVIDE', g.M('SUBTRACT', g.M('SUBTRACT', uv[1], I['iris_at'][1]), look('look_y', .05)), I['iris_size'][1]), .5); Q = tex(g, iris, g.comb(ix, iz, 0.), 'CLIP')
        c = g.mix(Q['Alpha'], A['Color'], Q['Color']); a = g.M('SUBTRACT', 1., g.M('MULTIPLY', g.M('SUBTRACT', 1., A['Alpha']), g.M('SUBTRACT', 1., T['Alpha']))); c = g.mix(g.M('MINIMUM', g.M('DIVIDE', T['Alpha'], g.M('MAXIMUM', a, .0001)), 1.), c, T['Color']); g.out(c, a)
    m = MAT['Mouth'] = new_mat('Mouth'); m.use_backface_culling = True; m.surface_render_method = 'BLENDED'; g = G(m); _, u, v = cell(g, I['mouths']); t = tex(g, mouth, g.comb(u, v, 0.)); g.out(t['Color'], t['Alpha']); return I

# ---------- hair ----------
def resting(names, box, gap=1.4, r=3.):
    """For a flat ornament that lies on hair or cloth: reads the finished parts and returns f(x, z) -> y just in front of them.
    box: x0, z0, x1, z1 in units, on one side of the head or the whole front. Make the parts first."""
    V = np.concatenate([verts(part(n)) for n in names]); x0, z0, x1, z1 = box; V = V[(V[:, 0] > x0 - r) & (V[:, 0] < x1 + r) & (V[:, 2] > z0 - r) & (V[:, 2] < z1 + r)]; X, Z = np.arange(x0, x1 + 2, 2.), np.arange(z0, z1 + 2, 2.)
    G_ = np.array([[V[m, 1].min() if (m := (np.abs(V[:, 0] - x) < r) & (np.abs(V[:, 2] - z) < r)).any() else np.nan for z in Z] for x in X]); G_ = np.where(np.isnan(G_), np.nanmax(G_), G_)
    for _ in range(2): q = np.pad(G_, 1, mode='edge'); G_ = np.minimum(G_, (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4)
    def f(x, z): u, v = np.clip((np.asarray(x, float) - x0) / 2, 0, len(X) - 1.001), np.clip((np.asarray(z, float) - z0) / 2, 0, len(Z) - 1.001); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j; return G_[i, j] * (1 - a) * (1 - b) + G_[i + 1, j] * a * (1 - b) + G_[i, j + 1] * (1 - a) * b + G_[i + 1, j + 1] * a * b - gap
    return f
def lock(mesh, P, W, N, th=.32, C=None, n=48, k=18, back=.45, groove=.10, seed=0, strands=0, ink=.30):
    """A lock of hair: P the middle line from root to tip, W half widths (small at the root, 0 at the tip), N the directions away from
    the head at those points. One lock is one soft ridge with a flat back; do not colour locks differently from each other.
    strands: how many thin darker lines are drawn along it, as an artist draws hair; ink is how dark they are."""
    k = max(k, 60) if strands else k
    r = np.random.default_rng(seed); Q = spline(np.c_[np.asarray(P, float), W, unit(N)], n); c, w = Q[:, :3], np.maximum(Q[:, 3], .05); T = unit(np.gradient(c, axis=0)); nn = unit(Q[:, 4:]); nn = unit(nn - T * (nn * T).sum(1, keepdims=True)); B = np.cross(T, nn); a = np.linspace(0, 2 * np.pi, k, endpoint=False); s, h = np.cos(a), np.sin(a)
    prof = np.where(h > 0, np.abs(h) ** .9, -np.abs(h) * back) + np.where(h > .05, groove * np.cos(s * 9 + r.uniform(0, 6)), 0) * np.abs(h); base = mesh.color if C is None else np.asarray(C, float); edge = np.abs(s) ** 4 * (h > -.2); col = base * (1 - np.array([.16, .22, .15]) * edge[None, :, None]); col = np.broadcast_to(col, (n, k, 3)).copy()
    for i in range(strands):                        # each line starts and ends somewhere else and wanders a little
        x0 = -.8 + 1.6 * (i + r.uniform(.25, .75)) / strands; t0, t1 = r.uniform(0, .3), r.uniform(.6, 1.); t = np.linspace(0, 1, n); x = x0 * (1 - .25 * t) + .06 * np.sin(5 * t + r.uniform(0, 6)); e = np.exp(-((s[None] - x[:, None]) / (.055 * (1 + .6 * r.random()))) ** 2) * (h > 0) * (sm(t0 - .02, t0 + .15, t) * sm(t1 + .02, t1 - .2, t))[:, None]; col *= 1 - ink * np.array([1., 1., .8]) * e[..., None]
    return mesh.grid(c[:, None] + w[:, None, None] * (s[None, :, None] * B[:, None] + th * prof[None, :, None] * nn[:, None]), np.broadcast_to(col, (n, k, 3)), close=True, cap=True)
def scalp_lock(mesh, hull, path, W, lift=1.2, **o):
    """A lock that lies on the skull. path: (angle, z) from the crown to the tip on a shell() of the hair."""
    q = np.asarray(path, float); P = hull(q[:, 0], q[:, 1], lift); return lock(mesh, P, W, hull(q[:, 0], q[:, 1], lift + 4) - P, **o)
def braid(mesh, path, N, width=5., turns=6, closed=False, n=None):
    """A three-strand braid along path (points), lying on directions N. closed: a crown all round the head."""
    m = n or turns * 40; P = np.asarray(path, float); N = unit(N)
    if closed: P, N = np.r_[P, P[:1]], np.r_[N, N[:1]]
    Q = spline(np.c_[P, N], m + 1); c, nn = Q[:, :3], unit(Q[:, 3:]); T = unit(np.gradient(c, axis=0)); B = np.cross(T, nn); t = np.linspace(0, turns * 2 * np.pi, m + 1)
    for i in range(3):
        f = t + i * 2 * np.pi / 3; mid = c + B * (np.sin(f) * width * .62)[:, None] + nn * (np.sin(2 * f) * width * .30 + width * .3)[:, None]; tt = unit(np.gradient(mid, axis=0)); nk = unit(nn - tt * (nn * tt).sum(1, keepdims=True)); bb = np.cross(tt, nk); a = np.linspace(0, 2 * np.pi, 14, endpoint=False); G_ = mid[:, None] + width * .60 * np.cos(a)[None, :, None] * bb[:, None] + width * .42 * np.sin(a)[None, :, None] * nk[:, None]; up = np.sin(2 * f)[:, None]; col = mesh.color * (1 - np.array([.20, .27, .18]) * (np.clip(.25 - up, 0, 1) * .8 + .5 * np.abs(np.cos(a)[None]) ** 5)[..., None]); mesh.grid(G_, col, close=True, cap=not closed)
    return mesh

# ---------- hands ----------
def hand(mesh, wrist, knuckles, front=(0, -1, 0), size=1., curl=(8, 16, 28, 38), arm=(), radius=5.5):
    """A relaxed hand hanging from the wrist: a palm, a thumb in front, four slim fingers that taper and curl a little more towards
    the little finger. `front` points from the little finger to the index finger. arm: more points above the wrist, to hide in a sleeve."""
    W, K = np.asarray(wrist, float), np.asarray(knuckles, float); p = unit(K - W); f = np.asarray(front, float); f = unit(f - p * (f @ p)); s = np.sign(W[0]) or 1.; n = np.cross(p, f); n = n * (np.sign(n[0]) * -s or 1.); L = np.linalg.norm(K - W) / 34 * size; a = np.linspace(0, 2 * np.pi, 22, endpoint=False)   # n: towards the body
    line = [tuple(q) for q in arm] + [tuple(W + p * q * L) for q in (0, 8, 17, 26, 32, 35)]; hw = [radius * 1.02] * len(arm) + [q * L for q in (5.6, 6.3, 8.3, 9.6, 9.3, 7.4)]; ht = [radius] * len(arm) + [q * L for q in (4.8, 4.7, 4.5, 3.8, 3.0, 1.8)]; Q = spline(np.c_[line, hw, ht], 50); T = unit(np.gradient(Q[:, :3], axis=0)); F = unit(f - T * (T @ f)[:, None]); N = np.cross(T, F); mesh.grid(Q[:, None, :3] + Q[:, 3, None, None] * np.cos(a)[None, :, None] * F[:, None] + Q[:, 4, None, None] * np.sin(a)[None, :, None] * N[:, None], close=True, cap=True); J = {}
    def finger(B, length, r, c, tilt=0.):
        q = B - p * 6 * L; P = [q, B]; q = B
        for g, u in zip((c * .4, c, c * 1.5), (.45, .30, .25)): g = np.radians(g); d = unit(np.cos(g) * p + np.sin(g) * n + f * tilt); P.append(q + d * length * L * u * .5); q = q + d * length * L * u; P.append(q)
        mesh.tube(P, r * L * np.array([.8, 1., .97, .92, .94, .84, .72, .22]), n=34, k=12, up=n); return [P[1], P[3], P[5], P[7]]
    for nm, o, ln, r, c, t in (('Index', 6.7, 25, 2.5, curl[0], .05), ('Middle', 2.2, 27.5, 2.55, curl[1], .01), ('Ring', -2.3, 25.5, 2.45, curl[2], -.02), ('Pinky', -6.3, 20.5, 2.1, curl[3], -.06)): J[nm] = finger(K + f * o * L - p * (abs(o) * .3) * L, ln, r, c, t)
    B = W + p * 9 * L + f * 4 * L; P = [B - (p + f * 3) * L, B + (p * 6 + f * 5) * L, B + (p * 14 + f * 8.6) * L, B + (p * 22 + f * 10) * L, B + (p * 27.5 + f * 10.2) * L]; mesh.tube(P, np.array([1.0, 3.9, 3.0, 2.3, .6]) * L, n=30, k=12, up=n); J['Thumb'] = [P[1], P[2], P[3], P[4]]; return J

# ---------- shadows, views, saving ----------
def bake():
    """Cast shadows and folds, kept in the mesh, so every view and every display mode shows the same picture. Run after the last shape
    change. ob['shadow'] (0..1) says how much of the cast shadow an object takes: keep fringe 0, skin about .4, skirts about .5."""
    O = [o for o in SC.objects if o.type == 'MESH' and 'Bk' in o.data.attributes]; V = []; F = []; k = 0
    for o in O: v = verts(o); V.append(v); F += [[a + k for a in p.vertices] for p in o.data.polygons]; k += len(v)
    T = BVHTree.FromPolygons(np.concatenate(V).tolist(), F); r = np.random.default_rng(3); R = [unit(KEY + .05 * q) for q in r.standard_normal((3, 3))]; D = unit(r.standard_normal((8, 3)))
    for o, v in zip(O, V):
        me = o.data; n = np.zeros(len(v) * 3); me.vertices.foreach_get('normal', n); n = n.reshape(-1, 3); sh = float(o.get('shadow', 1)); B = np.ones((len(v), 4)); skip = o.get('part') == 'Head'
        if not skip:
            for i, (p, q) in enumerate(zip(v, n)):
                P = Vector(p + q * 1.2)
                if sh > 0 and q @ KEY > -.2: B[i, 0] = sum(T.ray_cast(P, Vector(d), 260)[0] is None for d in R) / 3
                B[i, 1] = sum(T.ray_cast(P, Vector(unit(d + q * 1.05)), 13)[0] is None for d in D) / 8
            e = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); g = np.bincount(e.ravel(), minlength=len(v)) + 1.
            for _ in range(3): B[:, :2] = (B[:, :2] + np.stack([np.bincount(e[:, 0], B[e[:, 1], c], len(v)) + np.bincount(e[:, 1], B[e[:, 0], c], len(v)) for c in (0, 1)], 1)) / g[:, None]
            B[:, 0] = 1 - sh * (1 - B[:, 0])
        me.attributes['Bk'].data.foreach_set('color', B.astype('f4').ravel())
def camera(az, x=0., z=300., tall=630., name='cam'):
    c = bpy.data.cameras.new(name); c.type = 'ORTHO'; c.ortho_scale = tall * S; c.clip_end = 100; o = put(bpy.data.objects.new(name, c)); a = math.radians(az); o.location = ((math.cos(a) * x + math.sin(a) * 1500) * S, (math.sin(a) * x - math.cos(a) * 1500) * S, z * S); o.rotation_euler = (math.pi / 2, 0, a); return o
def shoot(path, az, box, px, samples=None):
    """One picture: box (x0, z0, x1, z1) in units, px (width, height). Puts the scene's settings back."""
    r = SC.render; keep = (SC.camera, r.resolution_x, r.resolution_y, r.resolution_percentage, r.filepath, r.engine, r.film_transparent, r.image_settings.file_format); x0, z0, x1, z1 = box; o = camera(az, (x0 + x1) / 2, (z0 + z1) / 2, max(x1 - x0, z1 - z0), 'tmp_cam'); d = o.data
    try:
        SC.camera = o; r.resolution_x, r.resolution_y = px; r.resolution_percentage = 100; r.film_transparent = True; r.filepath = path; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
        if bpy.app.background: r.engine = 'CYCLES'; SC.cycles.samples = samples or 6; SC.cycles.max_bounces = 0; SC.cycles.transparent_max_bounces = 24; SC.cycles.use_denoising = False; SC.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
        bpy.ops.render.render(write_still=True, scene=SC.name)
    finally: SC.camera, r.resolution_x, r.resolution_y, r.resolution_percentage, r.filepath, r.engine, r.film_transparent, r.image_settings.file_format = keep; bpy.data.objects.remove(o); bpy.data.cameras.remove(d)
def roll(names, degrees, dx=0., z=531.):
    """Leans finished parts (the head with its hair and face) to the side, for a sheet where the head is not upright. + is towards her right."""
    from mathutils import Matrix; M = Matrix.Translation((dx * S, 0, z * S)) @ Matrix.Rotation(math.radians(-degrees), 4, 'Y') @ Matrix.Translation((0, 0, -z * S))
    for n in names: part(n).data.transform(M); part(n).data.update()
def look(out, box=(-140, -15, 140, 615), azs=(35, 90, 145, 0), px=(560, 1260)):
    """For the eye, not for the score: angles the sheet does not show, and the last one in grey clay. Writes one picture per angle."""
    os.makedirs(out, exist_ok=True); [shoot(f'{out}/look_{a}.png', a, box, px, 4) for a in azs]; keep = []; clay = paint('Clay', shade=(.50, .50, .56), deep=(.62, .62, .68), edge=(.8, .8, .84), at=.55, soft=.22, brush=0.)
    for o in SC.objects:
        if o.type == 'MESH' and 'Col' in o.data.attributes: c = o.data.attributes['Col'].data; q = np.zeros(len(c) * 4, 'f4'); c.foreach_get('color', q); keep.append((o.data, q, o.data.materials[0])); c.foreach_set('color', np.tile(np.array([.55, .55, .55, 1], 'f4'), len(c))); o.data.materials[0] = clay
    try: [shoot(f'{out}/look_clay_{a}.png', a, box, px, 4) for a in azs[-1:] + (90,)]
    finally:
        for m, q, t in keep: m.attributes['Col'].data.foreach_set('color', q); m.materials[0] = t
        bpy.data.materials.remove(clay)
def views(frame, out, only=None):
    """Pictures at the scale of the sheet, for sheet.py score. frame is work/frame.json."""
    F = json.load(open(frame)); os.makedirs(out, exist_ok=True)
    for v, q in F['views'].items():
        if not only or v in only: shoot(f'{out}/{v}.png', q['az'], (-F['W'] / 2, F['z0'], F['W'] / 2, F['z1']), F['px'])
    if 'face' in F and (not only or 'face' in only): shoot(f'{out}/face.png', F['face']['az'], F['face']['box'], F['face']['px'])
def save(path):
    if path and bpy.app.background: bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(path), compress=True)
def finish(path=None):
    """Bakes the shadows, adds a camera, and saves to path when headless. In an open Blender it saves nothing: that file is the person's."""
    bake()
    if not SC.camera: SC.camera = camera(0)
    save(path)
    n = sum(len(o.data.polygons) for o in SC.objects if o.type == 'MESH'); print(NAME, len([o for o in SC.objects if o.type == 'MESH']), 'objects,', n, 'faces')
