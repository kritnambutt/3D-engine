"""Building blocks for a cartoon character (Japanese anime style) in Blender 5.x. Needs only bpy and numpy, so it runs in the
person's open Blender (through Blender MCP) and headless (`pip install bpy`).

Units as in sheet.py: 0 is the ground, 600 the top of the head. +x is the character's left (right in the front picture), -y is the front.
Call begin() first, then build parts, then finish(). starter.py shows a whole character."""
import bpy, os, json, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
S = .0027; NAME = 'Toon'; MAT = {}; TAG = 'toon_kit'; SC = None
HEAD = dict(z=548., y=2., ring=566.)                # middle of the skull, and the height of the highlight on the hair. begin() scales them. begin(head=) takes two more: tilt, how much higher the band runs at the sides, and fade, how weak it is behind (-.8 nearly gone, 0 as in front)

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
    SC = bpy.data.scenes[name]; S, NAME = SC['unit'], name; MAT.clear(); MAT.update({m.name[len(name) + 1:]: m for m in bpy.data.materials if m.get(TAG) == name}); return SC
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
def place(o, w):
    """Moves the points of a finished mesh to w (units). Its shape keys go along."""
    w = np.asarray(w, float); d = (w - verts(o)).ravel() * S; o.data.vertices.foreach_set('co', (w * S).ravel())
    for b in (o.data.shape_keys.key_blocks if o.data.shape_keys else ()): q = np.zeros(len(d)); b.data.foreach_get('co', q); b.data.foreach_set('co', q + d)
    o.data.update()
def keys():
    """Turns what eyes.py and Face.open() noted about the expressions into shape keys. finish() does it."""
    for o in SC.objects:
        if o.type != 'MESH': continue
        for n in [a.name for a in o.data.attributes if a.name.startswith('Key ')]:
            d = np.zeros(len(o.data.vertices) * 3); o.data.attributes[n].data.foreach_get('vector', d); o.data.attributes.remove(o.data.attributes[n])
            if np.abs(d).max() < 1e-9: continue
            if not o.data.shape_keys: o.shape_key_add(name='Basis', from_mix=False)
            b = o.shape_key_add(name=n[4:], from_mix=False); b.data.foreach_set('co', verts(o).ravel() * S + d); b.value = 0.
            if 'look' in n and n != 'look_out': b.slider_min = -1.
def feel(kind='open', look=(0., 0.), right=None, mouth='smile'):
    """Shows one expression without a rig. right: another one for the right eye."""
    for o in SC.objects:
        for b in (o.data.shape_keys.key_blocks[1:] if o.type == 'MESH' and o.data.shape_keys else ()):
            r = b.name.endswith('_R') or str(o.get('part')).endswith('_R'); b.value = max(0., -look[0] if r else look[0]) if b.name == 'look_out' else look['xy'.index(b.name[-1])] if b.name.startswith('look') else float(b.name == 'mouth ' + mouth) if b.name.startswith('mouth') else float(b.name.split('_')[0] == ((right or kind) if r else kind))
def part(n): return next((o for o in SC.objects if o.get('part') == n), None)
SECTIONS = ('Torso', 'Neck', 'Arms', 'Hands', 'Legs', 'Feet', 'Head', 'Ears')
def section(p):
    """(object, which of its points) for a part, or for a section of the one skin: 'Skin/Arms'. 'Head' is the head on the skin, unless a part has that name."""
    n, _, q = p.partition('/'); o = part(n)
    if o is None and n == 'Head': o, q = part('Skin'), 'Head'
    if o is None: return None, None
    if not q: return o, np.ones(len(o.data.vertices), bool)
    s = read(o, 'Sec'); s = np.where(s > 9, 3, s) == SECTIONS.index(q); return (o, s) if s.any() else (None, None)
def points(p): o, on = section(p); return verts(o)[on] if o else np.zeros((0, 3))
def sections(names):
    """[(object, which of its points)] for some names. Sections of the same skin come together, so the skin between two of them stays whole."""
    D = {}
    for p in names:
        o, on = section(p)
        if o is not None: D[o.name] = (o, D[o.name][1] | on) if o.name in D else (o, on)
    return list(D.values())
def surf(names):
    """Points and faces of some parts or sections together, for a tree."""
    V, F, n = [], [], 0
    for o, on in sections(names): ix = np.cumsum(on) - 1 + n; V.append(verts(o)[on]); F += [[int(ix[a]) for a in q.vertices] for q in o.data.polygons if all(on[a] for a in q.vertices)]; n += len(V[-1])
    return np.concatenate(V) if V else np.zeros((0, 3)), F
def wrap(names): V, F = surf(names); return BVHTree.FromPolygons(V.tolist(), F)
def read(o, n): a = o.data.attributes[n]; v = np.zeros(len(a.data), 'i4' if a.data_type == 'INT' else 'f4'); a.data.foreach_get('value', v); return v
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
def paint(name, shade=(.90, .86, .92), deep=(.88, .84, .90), edge=(.97, .92, .93), at=.52, soft=.03, brush=.03, grain=(6., 16.), gloss=0., kind='cloth', shine=(252, 240, 250), shine_k=.68, shine_w=1., picture=False):
    """Painted cartoon material. The lit colour is the colour you give the mesh. `shade` multiplies it in the shade, `deep` in the
    folds, `edge` is the warm line between light and shade. at: more = more shade. brush: strength of the strokes.
    shade and deep multiply LINEAR colour: get them from two colours of the sheet with ratio(lit, shade).
    shine, shine_k, shine_w: colour, strength and width of the highlight on hair.
    picture: the colour comes from the picture of the skin (skin.py) and not from the points.
    kind: 'cloth', 'hair' (one light over the whole head, zigzag highlight), 'face' (always bright), 'metal' (use gloss=.8)."""
    if picture: paint(name + ' Ink', shade, deep, edge, at, soft, brush, grain, gloss, kind)            # the pen lines on the skin have no picture
    m = MAT[name] = new_mat(name); g = G(m); mul = lambda c: (*[float(v) for v in c], 1.); geo = g.n('NewGeometry').outputs; n = geo['Normal']; f = g.sep(g.attr('Flow')['Vector']); b = g.n('SeparateColor'); bk = g.attr('Bk'); g.L(bk['Color'], b.inputs[0]); cast, ao = b.outputs[0], b.outputs[1]; base = g.attr('Col')['Color']
    if picture: q = g.n('TexImage'); q.label = 'skin'; u = g.n('UVMap'); u.uv_map = 'Skin'; g.L(u.outputs[0], q.inputs[0]); base = g.mix(1., q.outputs[0], g.attr('Wash')['Color'], 'MULTIPLY')
    fine = g.M('SUBTRACT', g.noise(g.comb(g.M('DIVIDE', f[0], grain[0]), g.M('DIVIDE', f[1], grain[1]), g.M('MULTIPLY', f[2], 3.1)), 1., 3.), .5); wash = g.noise(g.comb(g.M('DIVIDE', f[0], grain[0] * 1.6), g.M('DIVIDE', f[1], grain[1] * 3), g.M('MULTIPLY', f[2], 5.3)))
    if kind == 'hair':
        p = g.sep(g.attr('Rest')['Vector']); hx, hy, hz = p[0], g.M('SUBTRACT', p[1], HEAD['y']), p[2]; r = g.V('NORMALIZE', g.comb(hx, hy, g.M('MAXIMUM', g.M('SUBTRACT', hz, HEAD['z']), 0.))); n = g.V('NORMALIZE', g.V('ADD', g.V('SCALE', n, k=.30), g.V('SCALE', r, k=.70)))
    key = KEYFACE if kind == 'face' else KEYHAIR if kind == 'hair' else KEY; hl = g.M('MULTIPLY_ADD', g.V('DOT_PRODUCT', n, tuple(map(float, key))), .5, .5); j = g.M('ADD', hl, g.M('MULTIPLY', fine, .02 if kind == 'face' else .09))
    at = .16 if kind == 'face' else at; lit = g.M('MULTIPLY', g.step(j, at, at + soft), g.step(g.M('ADD', cast, g.M('MULTIPLY', fine, .04 if kind == 'face' else .3)), .42, .54)); band = g.M('MULTIPLY', g.step(j, at - .08, at), g.M('SUBTRACT', 1., lit))
    if kind == 'face': band = g.M('MULTIPLY', band, g.step(cast, .42, .54))      # a shadow that something throws on the face or the neck has no warm edge
    tone = g.M('MULTIPLY_ADD', g.M('SUBTRACT', wash, .5), brush * 4, 1.); base = g.mix(1., base, g.comb(tone, tone, tone), 'MULTIPLY'); s1 = g.mix(1., base, mul(shade), 'MULTIPLY'); fold = g.M('SUBTRACT', 1., g.step(g.M('ADD', ao, g.M('MULTIPLY', fine, .2)), .18, .40)); fold = g.M('MULTIPLY', fold, 0. if kind == 'face' else .9)
    c = g.mix(lit, g.mix(fold, s1, g.mix(1., s1, mul(deep), 'MULTIPLY')), g.mix(g.M('MULTIPLY', fold, .45), base, s1)); c = g.mix(g.M('MULTIPLY', band, .7), c, g.mix(1., base, mul(edge), 'MULTIPLY'))
    if gloss: h = g.V('NORMALIZE', g.V('ADD', geo['Incoming'], tuple(map(float, KEY)))); c = g.mix(g.M('MULTIPLY', g.step(g.V('DOT_PRODUCT', geo['Normal'], h), .93, .95), gloss), c, (1., .95, .85, 1.), 'SCREEN')
    if kind == 'hair':                              # the highlight: a band round the head with a zigzag edge above and below
        an = g.M('ARCTAN2', hx, g.M('MULTIPLY', hy, -1.)); u = g.M('ADD', g.M('MULTIPLY', an, 38.), g.M('MULTIPLY', g.noise(g.comb(g.M('MULTIPLY', an, 5.), 0., 0.)), 7.)); tri = lambda o, q: g.M('DIVIDE', g.M('PINGPONG', g.M('ADD', u, o), q), q); big = g.noise(g.comb(g.M('MULTIPLY', an, 9.), 3., 0.)); k = HEAD['ring'] / 566 * shine_w
        d = g.M('SUBTRACT', hz, HEAD['ring'])
        if HEAD.get('tilt'): sq = g.M('MULTIPLY', hx, hx); d = g.M('SUBTRACT', d, g.M('MULTIPLY', HEAD['tilt'], g.M('DIVIDE', sq, g.M('MAXIMUM', g.M('ADD', sq, g.M('MULTIPLY', hy, hy)), 1.))))
        lo = g.M('ADD', -6.4 * k, g.M('MULTIPLY', tri(0., 2.7), g.M('MULTIPLY_ADD', big, 5.6 * k, 1.6 * k))); up = g.M('ADD', 2.2 * k, g.M('MULTIPLY', tri(1.3, 2.1), g.M('MULTIPLY_ADD', big, 3.2 * k, .6 * k)))
        ring = g.M('MULTIPLY', g.step(g.M('SUBTRACT', d, lo), -.15, .25), g.step(g.M('SUBTRACT', up, d), -.15, .25)); ring = g.M('MULTIPLY', ring, g.step(g.noise(g.comb(g.M('DIVIDE', u, 1.15), 7., g.M('DIVIDE', hz, 34.))), .38, .43)); ring = g.M('MULTIPLY', ring, g.M('MULTIPLY_ADD', g.step(hy, -16., 6.), HEAD.get('fade', -.8), 1.)); c = g.mix(g.M('MULTIPLY', ring, shine_k), c, (*[float(v) for v in lin(shine)], 1.))
    return g.out(c)

# ---------- meshes ----------
class Mesh:
    """Collects grids and tubes into one object. color is the lit colour (0-255), line the colour of the outline, outline its width."""
    def __init__(s, name, mat, color, line=None, outline=.5, group='', shadow=1., thick=0.):
        s.name, s.mat, s.color, s.w, s.group, s.shadow, s.thick = name, mat, np.asarray(color, float), outline, group, shadow, thick; s.line = np.asarray(line if line is not None else s.color * [.52, .40, .48], float); s.V, s.F, s.C, s.W, s.n = [], [], [], [], 0
    def grid(s, P, C=None, close=False, cap=False, flip=False):
        """P: rows x columns x 3. close joins the last column to the first, cap shuts both ends. C: colours that fit P.
        The outside is found by itself: out of the tube, or away from the middle of the body. flip turns it round."""
        P = np.asarray(P, float); a, b = P.shape[:2]; flip = False if flip is None else flip != s.inward(P, close); la = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(1))]; lb = np.c_[np.zeros(a), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=-1), 1)]
        if close: T = lb[:, -1:] + np.linalg.norm(P[:, :1] - P[:, -1:], axis=-1); lb = T / 2 - np.abs(lb - T / 2)
        s.W.append(np.stack([lb, np.broadcast_to(la[:, None], (a, b)), np.full((a, b), float(len(s.W)))], -1).reshape(-1, 3)); s.V.append(P.reshape(-1, 3)); s.C.append(np.broadcast_to(np.asarray(s.color if C is None else C, float), P.shape).reshape(-1, 3)); i0 = s.n; s.n += a * b
        i = np.arange(a * b).reshape(a, b) + i0; j = np.roll(i, -1, 1) if close else i[:, 1:]; i = i if close else i[:, :-1]; F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); s.F += (F[:, ::-1] if flip else F).tolist()
        if cap: r = np.arange(b); s.F += [(i0 + r[::-1]).tolist(), (i0 + (a - 1) * b + r).tolist()] if not flip else [(i0 + r).tolist(), (i0 + (a - 1) * b + r[::-1]).tolist()]
        return s
    def cut(s, on):
        """Cuts a hole: takes away the faces whose corners are all flagged in `on`, one flag for every point so far, like an armhole in a bodice."""
        s.F = [f for f in s.F if not all(on[i] for i in f)]; u = np.unique(np.concatenate(s.F)); new = np.full(s.n, -1); new[u] = np.arange(len(u)); s.F = [[int(new[i]) for i in f] for f in s.F]
        V, C, W = (np.concatenate(x)[u] for x in (s.V, s.C, s.W)); s.V, s.C, s.W, s.n = [V], [C], [W] + [W[:0]] * (len(s.W) - 1), len(u); return s
    def add(s, V, F, C=None, w=None, c=None):
        """Any points and faces. The way round of the faces is found by itself: a closed piece must have a positive volume."""
        V = np.asarray(V, float); o = V.mean(0); vol = sum(np.dot(V[f[0]] - o, np.cross(V[f[i]] - o, V[f[i + 1]] - o)) for f in F for i in range(1, len(f) - 1)); F = [f[::-1] for f in F] if vol < 0 else F
        c = np.linspace(V.min(0), V.max(0), 2) if c is None else np.asarray(c); la = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; i = np.concatenate([np.argmin(((v[:, None] - c[None]) ** 2).sum(-1), 1) for v in np.array_split(V, max(1, len(V) // 2000))]); d = V - c[i]; tn = unit(np.gradient(c, axis=0))[i]; d -= tn * (d * tn).sum(1, keepdims=True)
        s.W.append(np.c_[np.linalg.norm(d, axis=1), la[i], np.full(len(V), float(len(s.W)))]); s.V.append(V); s.C.append(np.broadcast_to(np.asarray(s.color if C is None else C, float), V.shape)); s.F += [[a + s.n for a in f] for f in F]; s.n += len(V); return s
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
        add('Col', 'FLOAT_COLOR', np.c_[lin(C), np.ones(n)]); add('Line', 'FLOAT_COLOR', np.c_[np.broadcast_to(lin(s.line), V.shape) if getattr(s, 'thin', None) is None else np.where(s.thin[:, None] < .4, lin(s.color * [.80, .62, .60]), lin(s.line)), np.ones(n)]); add('Bk', 'FLOAT_COLOR', np.ones((n, 4))); add('Flow', 'FLOAT_VECTOR', np.concatenate(s.W)); add('Rest', 'FLOAT_VECTOR', V)
        for q, d in getattr(s, 'K', {}).items(): add('Key ' + q, 'FLOAT_VECTOR', np.asarray(d, float) * S)
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.materials.append(MAT[s.mat]); me.materials.append(MAT['Outline'])
        if getattr(s, 'also', None):                 # another paint for some of the faces: [(material, which faces), ...]
            ix = np.zeros(len(me.polygons), 'i4')
            for i, (mt, on) in enumerate(s.also if isinstance(s.also, list) else [s.also]): me.materials.append(MAT[mt]); me.materials.append(MAT['Outline']); ix[np.asarray(on, bool)] = 2 * i + 2
            me.polygons.foreach_set('material_index', ix)
        if getattr(s, 'sh', None) is not None: me.attributes.new('Sh', 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(s.sh, 'f4'))       # `shadow`, point by point
        if getattr(s, 'fix', None) is not None: me.attributes.new('Fix', 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(s.fix, 'f4'))    # a shadow that is always there, like the one a chin throws on the neck
        ob = put(bpy.data.objects.new(f'{NAME} {s.name}', me), s.group); ob['part'] = s.name; ob['shadow'] = s.shadow
        if s.thick: m = ob.modifiers.new('Thick', 'SOLIDIFY'); m.thickness = s.thick * S; m.offset = -1
        if s.w: m = ob.modifiers.new('Outline', 'SOLIDIFY'); m.thickness = s.w * S; m.offset = 1; m.use_flip_normals = True; m.material_offset = 1; m.use_rim = False
        if s.w and getattr(s, 'thin', None) is not None:            # a thinner outline there: never 0, or the two skins lie in one place
            g = ob.vertex_groups.new(name='Thin'); [g.add(np.flatnonzero(s.thin == q).tolist(), float(q), 'REPLACE') for q in np.unique(s.thin)]; m.vertex_group = 'Thin'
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
    """The old head, only for characters that were built with it: a smooth shape of its own, eyes and mouth as pictures on it (see sheets()).
    A new one is part of the body, with real hollows for the eyes: T['head'] of wear.figure, see head.py.
    rows: (z, half width, front y, back y) from the chin up. nose: rows (z, front y) of the side view, for the middle line only."""
    def __init__(s, rows, nose, brow):
        s.t = table(rows); s.n = table(nose); s.z0, s.z1 = rows[0][0], max(r[0] for r in rows); s.z0 = min(r[0] for r in rows); s.brow = brow; s.k = (s.z1 - s.z0) / 92
    def y(s, x, z, middle=True):
        """Front of the face at (x, z)."""
        x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); w, f, b = np.moveaxis(s.t(z), -1, 0); c = f + (b - f) * .52; q = np.clip(np.abs(x) / np.maximum(w, .01), 0, 1); u = np.clip((z - s.z0) / (s.brow - s.z0), 0, 1); p = 2.05 + .75 * u; y = c + (f - c) * (1 - q ** p) ** (1 / p); y = y + 2.6 * s.k * (q ** 1.6) * (1 - q ** 8) * sm(.25, .55, u) * (1 - sm(s.brow + 6 * s.k, s.brow + 28 * s.k, z))
        if middle: g = s.k * (2.3 + 3.2 * sm(.45, .2, u)); y = y + (s.n(z)[..., 0] - f) * np.exp(-(x / g) ** 2) * (1 - sm(s.brow, s.brow + 6 * s.k, z))
        return y
    def build(s, color, blush=None, line=None, nz=150, nq=61, group='Head', eyes=None, deep=1.):
        """eyes: an eyes.Eye() cuts the two openings, with clean loops round each and a rim that goes back into the head."""
        z = np.r_[np.linspace(s.z0, s.brow, int(nz * .65)), np.linspace(s.brow, s.z1, int(nz * .35) + 1)[1:]]; z = np.r_[z[:-1], s.z1 - .02]; w, f, b = s.t(z).T; c = f + (b - f) * .52; q = np.sin(np.linspace(-np.pi / 2, np.pi / 2, nq)); X = w[:, None] * q[None]; Y = np.stack([s.y(X[i], np.full(nq, z[i]), False) for i in range(len(z))]); Y = smooth(smooth(Y, 6, 0), 3, 1); Y += np.stack([s.y(X[i], np.full(nq, z[i])) - s.y(X[i], np.full(nq, z[i]), False) for i in range(len(z))]); s.grid = (z, q, Y)
        t = np.linspace(np.pi / 2, 1.5 * np.pi, 44)[1:-1]; e = 2 / 2.2; Xb = w[:, None] * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** e; Yb = c[:, None] + (b - c)[:, None] * np.abs(np.cos(t)) ** e; P = np.concatenate([np.stack([X, Y, np.broadcast_to(z[:, None], X.shape)], -1), np.stack([Xb, Yb, np.broadcast_to(z[:, None], Xb.shape)], -1)], 1); C = np.broadcast_to(np.asarray(color, float), P.shape).copy()
        if blush: (bx, bz, br), bc = blush; d = np.hypot((np.abs(P[..., 0]) - bx) / br, (P[..., 2] - bz) / br / .5); C = mixc(C, bc, np.exp(-d ** 2) * (P[..., 1] < c[:, None]))
        m = Mesh('Head', 'Face', color, line, group=group).grid(P, C, close=True, cap=True)
        if eyes: s.open(m, P, C, eyes, nq, deep)
        s.ob = m.make(); return s.ob
    def open(s, m, P, C, E, nq, deep):
        """Cuts an opening for each eye: a block of the grid becomes rings of faces from the block to the edge of the lids. Every point of the
        rings knows where it goes in every expression, so the skin itself closes the eye."""
        from eyes import KINDS; b = P.shape[1]; z = s.grid[0]; x0, z0, x1, z1 = E.box; q = s.grid[1]; cx, cz = E.E['x'], E.E['z']; w = s.t(cz)[0]; j0, j1 = [int(np.argmin(np.abs(q * w - x))) for x in (x0, x1)]; i0, i1 = [int(np.argmin(np.abs(z - x))) for x in (z0, z1)]
        dead, V, col, F, keys, thin = set(), [], [], [], {}, []; n0 = m.n; K = {}
        for sd, sg in (('L', 1), ('R', -1)):
            J = (lambda j: j) if sg > 0 else (lambda j: nq - 1 - j); loop = [(i0, j) for j in range(j0, j1)] + [(i, j1) for i in range(i0, i1)] + [(i1, j) for j in range(j1, j0, -1)] + [(i, j0) for i in range(i1, i0, -1)]; n = len(loop); X = np.array([(q[j] * s.t(z[i])[0], z[i]) for i, j in loop]); ids = [i * b + J(j) for i, j in loop]
            for i in range(i0, i1):
                for j in range(j0, j1): dead.add(frozenset((i * b + J(j), i * b + J(j + 1), (i + 1) * b + J(j), (i + 1) * b + J(j + 1))))
            t = np.linspace(0, 1, 160); O = np.concatenate([E.rim('open', t, t < 2), E.rim('open', t, t > 2)]); ang = lambda A: np.arctan2((A[:, 1] - cz) / E.E['h'], (A[:, 0] - cx) / E.E['w']); ao, ax = ang(O), ang(X); near = np.array([np.argmin(np.abs((ao - a + np.pi) % (2 * np.pi) - np.pi)) for a in ax]); T, up = np.r_[t, t][near], near < 160
            for c, v in ((0, 0.), (159, 1.)): T[np.argmin(np.abs((ax - ao[c] + np.pi) % (2 * np.pi) - np.pi))] = v
            def rings(kind):
                R = E.rim(kind, T, up); out = unit(np.c_[(R[:, 0] - cx) / E.E['w'], (R[:, 1] - cz) / E.E['h']]); G_ = []
                for f in (.76, .50, .28, .10, 0.): A = R * (1 - f) + X * f; G_.append(np.c_[A[:, 0], s.at(A[:, 0], A[:, 1]), A[:, 1]])
                for d, o in ((.55, .25), (1.35, .5), (2.4, .7)): A = R + out * o; G_.append(np.c_[A[:, 0], s.at(R[:, 0], R[:, 1]) + d * deep, A[:, 1]])
                return np.concatenate(G_) * (sg, 1, 1)
            B = rings('open'); at0 = n0 + sum(map(len, V)); V.append(B); R_ = [ids] + [list(range(at0 + r * n, at0 + r * n + n)) for r in range(8)]; skin = C[[i for i, _ in loop], [J(j) for _, j in loop]]; mid = C[(i0 + i1) // 2, J((j0 + j1) // 2)]
            col += [skin * f + mid * (1 - f) for f in (.76, .50, .28, .10, 0.)] + [np.where(up[:, None], mid * a, mid * c) for a, c in (((.70, .52, .52), (.97, .86, .84)), ((.52, .36, .38), (.86, .70, .70)), ((.40, .28, .32), (.72, .56, .58)))]; thin += [np.full(n, f) for f in (1., .5, .15, .15, .15, .15, .15, .15)]
            for r in range(8): F += [[R_[r][a], R_[r][(a + 1) % n], R_[r + 1][(a + 1) % n], R_[r + 1][a]][::sg] for a in range(n)]
            for kind in KINDS[1:]: K[f'{kind}_{sd}'] = (at0 - n0, rings(kind) - B)
        m.F = [f for f in m.F if frozenset(f) not in dead] + F; nv = sum(map(len, V)); m.V.append(np.concatenate(V)); m.C.append(np.concatenate(col)); m.W.append(np.zeros((nv, 3))); m.n += nv; m.K = {}; m.thin = np.r_[np.ones(n0), np.concatenate(thin)]
        for a, (o, d) in K.items(): e = np.zeros((m.n, 3)); e[n0 + o:n0 + o + len(d)] = d; m.K[a] = e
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
def lock(mesh, P, W, N, th=.32, C=None, n=48, k=18, back=.45, groove=.10, seed=0, strands=0, ink=.30, rim=1.):
    """A lock of hair: P the middle line from root to tip, W half widths (small at the root, 0 at the tip), N the directions away from
    the head at those points. One lock is one soft ridge with a flat back; do not colour locks differently from each other.
    strands: how many thin darker lines are drawn along it, as an artist draws hair; ink is how dark they are. rim: how dark its two edges are."""
    k = max(k, 60) if strands else k
    r = np.random.default_rng(seed); Q = spline(np.c_[np.asarray(P, float), W, unit(N)], n); c, w = Q[:, :3], np.maximum(Q[:, 3], .05); T = unit(np.gradient(c, axis=0)); nn = unit(Q[:, 4:]); nn = unit(nn - T * (nn * T).sum(1, keepdims=True)); B = np.cross(T, nn); a = np.linspace(0, 2 * np.pi, k, endpoint=False); s, h = np.cos(a), np.sin(a)
    prof = np.where(h > 0, np.abs(h) ** .9, -np.abs(h) * back) + np.where(h > .05, groove * np.cos(s * 9 + r.uniform(0, 6)), 0) * np.abs(h); base = mesh.color if C is None else np.asarray(C, float); edge = np.abs(s) ** 4 * (h > -.2); col = base * (1 - rim * np.array([.16, .22, .15]) * edge[None, :, None]); col = np.broadcast_to(col, (n, k, 3)).copy()
    for i in range(strands):                        # each line starts and ends somewhere else and wanders a little
        x0 = -.8 + 1.6 * (i + r.uniform(.25, .75)) / strands; t0, t1 = r.uniform(0, .3), r.uniform(.6, 1.); t = np.linspace(0, 1, n); x = x0 * (1 - .25 * t) + .06 * np.sin(5 * t + r.uniform(0, 6)); e = np.exp(-((s[None] - x[:, None]) / (.055 * (1 + .6 * r.random()))) ** 2) * (h > 0) * (sm(t0 - .02, t0 + .15, t) * sm(t1 + .02, t1 - .2, t))[:, None]; col *= 1 - ink * np.array([1., 1., .8]) * e[..., None]
    return mesh.grid(c[:, None] + w[:, None, None] * (s[None, :, None] * B[:, None] + th * prof[None, :, None] * nn[:, None]), np.broadcast_to(col, (n, k, 3)), close=True, cap=True)
def scalp_lock(mesh, hull, path, W, lift=1.2, **o):
    """A lock that lies on the skull. path: (angle, z) from the crown to the tip on a shell() of the hair."""
    q = np.asarray(path, float); P = hull(q[:, 0], q[:, 1], lift); return lock(mesh, P, W, hull(q[:, 0], q[:, 1], lift + 4) - P, **o)
def clump(mesh, P, W, N, n=4, split=.5, th=.30, C=None, rows=26, m=None, seed=0, bend=0., fan=.35, curl=.25, uneven=.35, ends=.22, ridge=.30, thick=.10, fine=.84, dark=.16, point=.7):
    """A lock of hair the way a modeller builds it: one closed sheet with thickness, cut from the tips up into strands that are really apart.
    P, W, N as in lock(): middle line from root to tip, half widths, directions away from the head.
    n: 1 or 2 for a stray lock, a number for that many strands side by side, a list such as [5, 7, 6] for a thick lock of three smaller
    ones with 5, 7 and 6 strands. split: where along the lock the cuts between the smaller locks begin (0 root, 1 tip), fine: the cuts between
    the strands inside one. fan: how far the tips spread, curl: how far they lift, ends: how much their lengths differ, point: how much a
    small lock narrows to its tip, bend: 1 / radius of the head, so that a wide lock lies round it. Neighbours share their points above a cut."""
    G_ = [n] if np.isscalar(n) and n <= 2 else [1] * n if np.isscalar(n) else list(n); r = np.random.default_rng(seed); ng = len(G_); R_ = rows; m = m or (4 if max(G_) == 1 else 2); D_ = spline(np.c_[np.asarray(P, float), W, unit(N)], 160); c, w = D_[:, :3], np.maximum(D_[:, 3], .02); T = unit(np.gradient(c, axis=0)); nn = unit(D_[:, 4:]); nn = unit(nn - T * (nn * T).sum(1, keepdims=True)); B = np.cross(T, nn); tt = np.linspace(0, 1, 160); at = lambda A, t: np.stack([np.interp(t, tt, A[:, i]) for i in range(A.shape[1])], -1)
    cut = lambda k, a: np.r_[-1., np.cumsum(2 * a / a.sum())[:-1] - 1, 1.]; share_ = np.array(G_, float) ** .7 * (1 + uneven * r.uniform(-1, 1, ng)); gb = cut(ng, share_); row = lambda s: int(np.clip(round(s * R_), 1, R_ - 2)); gs = [row(split * .9)] + [row(split + .16 * r.uniform(-1, 1)) for _ in range(ng - 1)] + [row(split * .9)]; gl = 1 - ends * r.random(ng); gl[int(r.integers(ng))] = 1.
    base = mesh.color if C is None else np.asarray(C, float); V, F, col, key = [], [], [], {}; i_ = np.arange(R_ + 1); idn = lambda K, p, q: key[K] if K in key else (key.__setitem__(K, len(V)), V.append(p), col.append(q), key[K])[-1]; ramp = lambda s: np.clip((i_ - s) / (R_ - s), 0, 1); wide = float(w.max()); mb = 2 if ng * max(G_) <= 2 else 1
    for g in range(ng):
        k = G_[g]; gc, gh = (gb[g] + gb[g + 1]) / 2, (gb[g + 1] - gb[g]) / 2; sb = cut(k, 1 + uneven * r.uniform(-1, 1, k)); ss = [gs[g]] + [row(np.clip(fine + .08 * r.uniform(-1, 1), split + .05, .95)) for _ in range(k - 1)] + [gs[g + 1]]; hg = max(gs[g], gs[g + 1]); t1 = np.where(i_ <= hg, i_ / R_, hg / R_ + (i_ - hg) / (R_ - hg) * (gl[g] - hg / R_)); QL, QR, QG = ramp(gs[g]), ramp(gs[g + 1]), ramp(hg); go, up = fan * (gc * .6 + r.uniform(-.6, .6)) * min(1., gh * 2.2), curl * (.35 + r.uniform(-.5, 1)); lay = .16 * (1 if g % 2 else -.3) * (ng > 1)
        for j in range(k):
            sl, sr = (ss[j] if j else row(max(split, .55))), (ss[j + 1] if j < k - 1 else row(max(split, .55))); hs = max(ss[j] if j else gs[g], ss[j + 1] if j < k - 1 else gs[g + 1], 1); end = t1[-1] * (1 - (.05 + .10 * r.random()) * (k > 1) * (abs(sb[j] + sb[j + 1]) / 2 + .2)); t = np.where(i_ <= hs, t1, t1[hs] + (i_ - hs) / (R_ - hs) * (end - t1[hs])); ql, qr, qj = ramp(sl), ramp(sr), ramp(hs); vc, vh = (sb[j] + sb[j + 1]) / 2, (sb[j + 1] - sb[j]) / 2; fray = (.5 * r.uniform(-1, 1) * (k > 1), .5 * r.uniform(-1, 1) * (k > 1)); c_, w_, b_, n_ = at(c, t), np.interp(t, tt, w), at(B, t), at(nn, t); n_ = unit(n_)
            def X(u, i):                            # across, in half widths of the whole lock, and the height over the middle line
                q = ql[i] if u < 0 else qr[i]; v = vc + vh * u * (1 - q ** 1.7); Q = QL[i] if v < 0 else QR[i]; x = gc + gh * v * (1 - point * Q ** 1.6) + go * QG[i] ** 2 + fray[0] * vh * gh * qj[i] ** 1.5; f = max(0., 1 - q ** 3); vv = np.clip(v, -1, 1); e = min(abs(x), 1.)
                h = th * (1 - e ** 2.4) * (1 - .5 * QG[i] ** 2) + (ridge * gh * (1 - vv ** 2) if ng > 1 or k > 1 else 0) * (1 - .6 * QG[i] ** 2) + ridge * .8 * vh * gh * (1 - u * u) * f + (up * gh * 2) * QG[i] ** 2 + lay * gh * QG[i] * (1 - QG[i]) * 4 + fray[1] * vh * gh * qj[i] ** 1.5
                return x, h
            def pt(u, i, back):
                x, h = X(u, i); y = h * w_[i] - bend * (x * w_[i]) ** 2 / 2 - (back * max(.35, thick * min(w_[i], wide * .6)) * (1 - .75 * qj[i] ** 2) * (1 - .45 * u * u) if back else 0); return c_[i] + b_[i] * x * w_[i] + n_[i] * y
            def ids(i):                             # one row: the front from left to right, then the back from left to right
                if i == R_: q = idn((g, j, 'tip'), pt(0., i, 0), base * (1 - .5 * dark)); return [q] * (m + 1), [q] * (mb + 1)
                L, Rr = (g, j, i, 'l'), (g, j, i, 'r')
                if i <= ss[j] and (j or g): L = ('b', g, j, i)
                if i <= ss[j + 1] and (j < k - 1 or g < ng - 1): Rr = ('b', g, j + 1, i) if j < k - 1 else ('b', g + 1, 0, i)
                sh = lambda u: base * (1 - np.array([1, 1.25, .9]) * dark * (.35 + .65 * (abs(vc + vh * u) > .97)) * abs(u) ** 3)
                f = [idn((L if a == 0 else Rr if a == m else (g, j, i, a)) + ('f',), pt(-1 + 2 * a / m, i, 0), sh(-1 + 2 * a / m)) for a in range(m + 1)]; b = [idn((L if a == 0 else Rr if a == mb else (g, j, i, a)) + ('k',), pt(-1 + 2 * a / mb, i, 1.), base * (1 - dark)) for a in range(mb + 1)]; return f, b
            A = [ids(i) for i in range(R_ + 1)]
            for i in range(R_):
                (f0, b0), (f1, b1) = A[i], A[i + 1]; q = [[f0[a], f0[a + 1], f1[a + 1], f1[a]] for a in range(m)] + [[b0[a + 1], b0[a], b1[a], b1[a + 1]] for a in range(mb)]
                if (j == 0 and g == 0) or i >= ss[j]: q.append([b0[0], f0[0], f1[0], b1[0]])
                if (j == k - 1 and g == ng - 1) or i >= ss[j + 1]: q.append([f0[m], b0[mb], b1[mb], f1[m]])
                F += [list(dict.fromkeys(x)) for x in q]
            F.append(A[0][0][::-1] + A[0][1])
    return mesh.add(V, [f for f in F if len(f) > 2], col, w=w, c=c)
def scalp_clump(mesh, hull, path, W, lift=1.2, **o):
    """clump() on the skull: path is (angle, z) from the root to the tips on a shell() of the hair. lift: one number, or one per point."""
    q = np.asarray(path, float); f = lambda d: hull(q[:, 0], q[:, 1], np.asarray(lift, float) + d); P = f(0.); return clump(mesh, P, W, f(4.) - P, **{'bend': .022, **o})
def crown(hull, x, y, lift=0.):
    """The point of a shell() over (x, y): for hair that is combed over the top of the head, where angles say nothing."""
    lo, hi = hull.z0 + .6 * (hull.z1 - hull.z0), hull.z1
    for _ in range(26): z = (lo + hi) / 2; w, f, b = hull.t(z); m, r = (f + b) / 2, (b - f) / 2; inside = abs(x / w) ** hull.p + abs((y - m) / r) ** hull.p < 1; lo, hi = (z, hi) if inside else (lo, z)
    p = np.array([x, y, lo]); return p + unit(p - (0., HEAD['y'], HEAD['z'])) * lift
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
    off = {c.name for c in SC.collection.children if c.hide_render}; O = [o for o in SC.objects if o.type == 'MESH' and 'Bk' in o.data.attributes and not any(c.name in off for c in o.users_collection)]; V = []; F = []; k = 0      # what is taken off casts no shadow
    for o in O: v = verts(o); V.append(v); F += [[a + k for a in p.vertices] for p in o.data.polygons]; k += len(v)
    T = BVHTree.FromPolygons(np.concatenate(V).tolist(), F); r = np.random.default_rng(3); R = [unit(KEY + .05 * q) for q in r.standard_normal((3, 3))]; D = unit(r.standard_normal((8, 3)))
    N = [normals(o) for o in O]; sh = [0. if o.get('part') == 'Head' else float(o.get('shadow', 1)) for o in O]; own = {i: read(o, 'Sh') for i, o in enumerate(O) if 'Sh' in o.data.attributes}; J = [(i, a, min(a + 4000, len(V[i]))) for i, o in enumerate(O) if o.get('part') != 'Head' for a in range(0, len(V[i]), 4000)]
    def cast(j):
        i, a, b = j; out = np.ones((b - a, 2))
        for m, (p, q) in enumerate(zip(V[i][a:b], N[i][a:b])):
            P = Vector(p + q * 1.2)
            if sh[i] > 0 and q @ KEY > -.2: out[m, 0] = sum(T.ray_cast(P, Vector(d), 260)[0] is None for d in R) / 3
            out[m, 1] = sum(T.ray_cast(P, Vector(unit(d + q * 1.05)), 13)[0] is None for d in D) / 8
        return out
    got = share(cast, J); B = [np.ones((len(v), 4)) for v in V]
    for (i, a, b), g in zip(J, got): B[i][a:b, :2] = g
    for i, o in enumerate(O):
        me = o.data; q = B[i]
        if o.get('part') != 'Head':
            e = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); g = np.bincount(e.ravel(), minlength=len(q)) + 1.
            for _ in range(9 if str(o.get('part')).startswith('Hair') else 3): q[:, :2] = (q[:, :2] + np.stack([np.bincount(e[:, 0], q[e[:, 1], c], len(q)) + np.bincount(e[:, 1], q[e[:, 0], c], len(q)) for c in (0, 1)], 1)) / g[:, None]
            q[:, 0] = 1 - own.get(i, sh[i]) * (1 - q[:, 0])
            if 'Fix' in me.attributes: q[:, 0] = np.minimum(q[:, 0], 1 - read(o, 'Fix'))
        me.attributes['Bk'].data.foreach_set('color', q.astype('f4').ravel())
def normals(o): n = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('normal', n); return n.reshape(-1, 3)
def share(f, jobs):
    """[f(j) for j in jobs], on all cores when headless on Mac or Linux. An open Blender must not be forked, so it works alone there. Nor the
    installed Blender for Mac once it has a file open: every copy dies at once, and the person gets a window about a crash."""
    n = min(8, os.cpu_count() or 1)
    import sys; held = sys.platform == 'darwin' and bpy.app.binary_path and bpy.data.filepath
    if not bpy.app.background or held or not hasattr(os, 'fork') or n < 2 or os.environ.get('TOON_ONE'): return [f(j) for j in jobs]
    import pickle; kids = []
    for c in range(n):
        r, w = os.pipe(); pid = os.fork()
        if not pid:
            os.close(r)
            try:
                with os.fdopen(w, 'wb') as h: pickle.dump([f(j) for j in jobs[c::n]], h)
            finally: os._exit(0)
        os.close(w); kids.append((pid, r))
    out = [None] * len(jobs)
    for c, (pid, r) in enumerate(kids):
        with os.fdopen(r, 'rb') as h: out[c::n] = pickle.load(h)
        os.waitpid(pid, 0)
    return out
def blend3(v, lo, h, n, X):
    """Values X on a lattice, read smoothly at the points v."""
    q = np.clip((v - lo) / h, 0, n - 1.0001); i = q.astype(int); f = q - i; d = np.zeros((len(v), X.shape[1]))
    for b in np.ndindex(2, 2, 2): j = i + b; d += np.prod(np.where(np.array(b), f, 1 - f), 1)[:, None] * X[(j[:, 0] * n[1] + j[:, 1]) * n[2] + j[:, 2]]
    return d
def seen(o):
    """1 for each point that can be seen, falling to 0 within a few rows under the cloth."""
    g = o.vertex_groups.get('Bare'); n = len(o.data.vertices); w = np.ones(n)
    if g:
        w = b = np.array([any(q.group == g.index for q in v.groups) for v in o.data.vertices], float); _, e = loose(o); d = np.maximum(np.bincount(e.ravel(), minlength=n), 1)
        for _ in range(8): w = np.maximum(b, (np.bincount(e[:, 0], w[e[:, 1]], n) + np.bincount(e[:, 1], w[e[:, 0]], n)) / d)
    return w
OWN_COLOUR = ('Eye',)                               # beginnings of the names of parts that wash() leaves alone. Add small things: gold trims, flowers, buttons. The light read off the sheet is too coarse for them and greys them
def wash(step):
    """One step of `fit.py tint`: a slow change of light over the vertex colours of each part. rewash() repeats all of tint.npz.
    Skin under cloth (wear.cover) keeps its own colour: the sheet says nothing about it. So do the eyes: a side light on the sheet would
    give her one bright and one grey eye."""
    for o in SC.objects:
        g = step.get(o.get('part'))
        if not g or o['part'].startswith(tuple(OWN_COLOUR)): continue
        at = lambda g: blend3(verts(o), np.array(g['lo']), g['h'], np.array(g['n']), np.asarray(g['D'], float)); d = at(g) * seen(o)[:, None]
        if o['part'] == 'Skin' and (on := section('Skin/Head')[1]) is not None:     # the head has a light of its own, and the two meet softly at the neck
            w = on | section('Skin/Ears')[1] if section('Skin/Ears')[0] else on; w = ease(o, w.astype(float), 6)[:, None]; d = d * (1 - w) + (at(step['Head']) * w if step.get('Head') else 0)
        for n in ('Col', 'Wash'):
            if n in o.data.attributes: c = np.zeros(len(o.data.vertices) * 4, 'f4'); a = o.data.attributes[n].data; a.foreach_get('color', c); c = c.reshape(-1, 4); c[:, :3] *= np.exp(d); a.foreach_set('color', c.ravel())
        o.data.update()
def rewash(path):
    if os.path.exists(path): [wash(s) for s in np.load(path, allow_pickle=True)['steps']]
def push(step):
    """One step of `fit.py push` on the parts of the scene: a soft push on a lattice per group. refit() repeats all steps in a build.
    A group with 'over' (hair over the head) never sinks into those parts: what lay outside stays outside."""
    tree = wrap; old = {n: tree(g['over']) for n, g in step.items() if g.get('over')}
    for n, g in step.items():
        lo, h, m, X = np.array(g['lo']), g['h'], np.array(g['n']), np.asarray(g['D'], float); new = tree(g['over']) if n in old else None
        for o in SC.objects:
            nm = o.get('part')
            if not nm or not any(nm == q or (q.endswith('*') and nm.startswith(q[:-1])) for q in g['parts']): continue
            v = verts(o); d = blend3(v, lo, h, m, X)
            if g['side']: d *= (v[:, :1] * g['side'] > 0)
            w = v + d
            if new:
                for i in range(len(w)):
                    p, q, _, r = new.find_nearest(Vector(w[i]), 9.)
                    if p is None: continue
                    a, b, _, _ = old[n].find_nearest(Vector(v[i])); was = (Vector(v[i]) - a).dot(b); now = (Vector(w[i]) - p).dot(q); want = min(was, 1.6)
                    if now < want: w[i] += np.array(q) * (want - now)
            place(o, w)
            if 'joints' in o: o['joints'] = json.dumps(knuckles(json.loads(o['joints']), lambda P: P + blend3(P, lo, h, m, X)))     # the finger joints go with the hand
def knuckles(J, f): return {a: knuckles(P, f) if isinstance(P, dict) else f(np.array(P, float)).tolist() for a, P in J.items()}
def moved(P, name, path):
    """Where points of the tables (joints, the middle of a tail) are after the push of the part `name`. For the rig."""
    P = np.array(P, float); Q = P.reshape(-1, 3)
    for step in (np.load(path, allow_pickle=True)['steps'] if os.path.exists(path) else []):
        for g in step.values():
            if any(name == q or (q.endswith('*') and name.startswith(q[:-1])) for q in g['parts']): on = (Q[:, :1] * g['side'] > 0) if g['side'] else 1; Q = Q + on * blend3(Q, np.array(g['lo']), g['h'], np.array(g['n']), np.asarray(g['D'], float))
    return Q.reshape(P.shape)
def outside(names, over, gap=.8, axis=(0., -4.), r=4.):
    """Lifts ornaments (a butterfly, a clip, a crown) out of what they lie on: seen from the upright line `axis` they end up outside of
    the parts in `over`. Neighbours within r move along, so thin things keep their thickness. After the parts are made, and after refit()."""
    T = wrap(over); c = np.array([*axis, 0.])
    for o in [part(n) for n in names]:
        v = verts(o); d = v - c; d[:, 2] = 0; R = np.linalg.norm(d, axis=1); d /= np.maximum(R, 1e-6)[:, None]; need = np.zeros(len(v))
        for i in range(len(v)):
            h = T.ray_cast(Vector(v[i] + d[i] * (260 - R[i])), Vector(-d[i]), 260)[0]
            if h is not None: need[i] = max(0., math.hypot(h[0] - c[0], h[1] - c[1]) + gap - R[i])
        if need.max() <= 0: continue
        t = KDTree(len(v)); [t.insert(Vector(x), i) for i, x in enumerate(v)]; t.balance(); most = np.array([max(need[j] * (1 - .5 * q / r) for _, j, q in t.find_range(Vector(x), r)) for x in v]); place(o, v + d * most[:, None])
def ease(o, a, times=1):
    """Values on the points of a mesh, each the mean of itself and its neighbours."""
    e = np.zeros(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); n = len(a); c = np.bincount(e.ravel(), minlength=n) + 1.
    for _ in range(times): a = (a + np.bincount(e[:, 0], a[e[:, 1]], n) + np.bincount(e[:, 1], a[e[:, 0]], n)) / c
    return a
def loose(o):
    """Which loose piece of the mesh every point belongs to, and the edges."""
    L = np.arange(len(o.data.vertices)); e = np.zeros(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
    while True:
        m = np.minimum(L[e[:, 0]], L[e[:, 1]]); M = L.copy(); np.minimum.at(M, e[:, 0], m); np.minimum.at(M, e[:, 1], m); M = M[M]
        if (M == L).all(): return L, e
        L = M
def apart(names, under=(), gap=.8, rise=False, axis=(0., -4.)):
    """Two layers that lie within a hair's breadth of each other flicker and tear in a close-up, mostly after refit(). This keeps every loose
    piece (lock) of `names` at least gap away from the parts in `under` and from the pieces made before it: above where it mostly lies above,
    below where it mostly lies below, so the two cross in one clean line. rise=True: always above, for hair on skin."""
    c = np.array([*axis, 0.]); low = [wrap([n]) for n in under]
    for o in [part(n) for n in names]:
        v = verts(o); L, e = loose(o); d = v - c; d[:, 2] = 0; R = np.linalg.norm(d, axis=1); d /= np.maximum(R, 1e-6)[:, None]; out = (normals(o) * d).sum(1) > .15; P = np.array([list(p.vertices)[:4] if len(p.vertices) > 3 else [*p.vertices, p.vertices[2]] for p in o.data.polygons]); trees, moved_ = list(low), 0
        for q in np.unique(L):
            I = np.flatnonzero((L == q) & out); E = e[(L[e[:, 0]] == q) & out[e[:, 0]] & out[e[:, 1]]]
            for T in trees:
                s = np.full(len(v), np.nan)
                for i in I:
                    h = T.ray_cast(Vector(v[i] + d[i] * (260 - R[i])), Vector(-d[i]), 260)[0]
                    if h is not None: s[i] = R[i] - math.hypot(h[0] - c[0], h[1] - c[1])
                on = ~np.isnan(s); K = E[on[E[:, 0]] & on[E[:, 1]]]; a = np.where(on, np.clip(np.nan_to_num(s), -3 * gap, 3 * gap), 0.)
                for _ in range(0 if rise else 14): b, n = a.copy(), np.ones(len(a)); np.add.at(b, K[:, 0], a[K[:, 1]]); np.add.at(b, K[:, 1], a[K[:, 0]]); np.add.at(n, K[:, 0], 1); np.add.at(n, K[:, 1], 1); a = b / n
                w = np.where(a >= 0, 1., -1.) if not rise else 1.; go = on & (np.nan_to_num(s) * w < gap) & (np.nan_to_num(s) > (-.5 if rise else -2) * gap) & (np.nan_to_num(s) < 2 * gap); m = np.where(go, gap * w - np.nan_to_num(s), 0.); v += d * m[:, None]; R += m; moved_ += int(go.sum())
            if not rise and len(names) and (L == q).sum() > 40: r = P[L[P[:, 0]] == q]; trees.append(BVHTree.FromPolygons(v.tolist(), r.tolist()))
        place(o, v); print(f"{o['part']}: {moved_} points kept apart")
def stack(names, under=(), gap=.5, mid=(0., -4., 545.), soft=10, most=9.):
    """Lays the locks of `names` on each other like real hair: in the order they were made, every loose piece is lifted until its whole underside lies
    `gap` above the skin and above the locks made before it, and the lift is spread along the piece so that it stays a smooth curve. Make the
    lowest layer first. mid: the middle of the head; hair above it is lifted up, hair below it straight out."""
    mid = np.asarray(mid, float); T, up = [], 0
    def tree(v, F): T.append((v.min(0) - most, v.max(0) + most, BVHTree.FromPolygons(v.tolist(), F), v))
    for n in under: tree(*surf([n]))
    for o in [part(n) for n in names]:
        v = verts(o); L, e = loose(o); N = normals(o); f = np.zeros(len(v) * 3, 'f4'); o.data.attributes['Flow'].data.foreach_get('vector', f); far = f.reshape(-1, 3)[:, 1]; own = {}; [own.setdefault(L[p.vertices[0]], []).append(list(p.vertices)) for p in o.data.polygons]; pos = np.zeros(len(v), int)
        for q in np.unique(L):
            I = np.flatnonzero(L == q); pos[I] = np.arange(len(I)); lo, hi = v[I].min(0), v[I].max(0); near = [b for a, z, b, _ in T if (lo < z).all() and (hi > a).all()]
            for again in range(2 if near else 0):  # the smoothing lets a ridge through here and there: the second time finds it
                c = np.c_[np.full(len(I), mid[0]), np.full(len(I), mid[1]), np.minimum(v[I, 2], mid[2])]; d = unit(v[I] - c); R = np.linalg.norm(v[I] - c, axis=1); J = np.flatnonzero((N[I] * d).sum(1) < .1); need = np.zeros(len(I)); kd = KDTree(max(1, len(J))); [kd.insert(Vector(v[I[j]]), k) for k, j in enumerate(J)]; kd.balance()
                for j in J:
                    p, w = Vector(c[j] + d[j] * 200), Vector(-d[j]); r = min((h for h in (b.ray_cast(p, w, 200)[3] for b in near) if h is not None), default=None)
                    if r is not None: need[j] = np.clip(200 - r + gap - R[j], 0, most)
                if len(J):                          # and the other way round: a ridge below may stand between two points of this piece
                    me = BVHTree.FromPolygons(v[I].tolist(), [[int(pos[a]) for a in f] for f in own[q]])
                    for w in [w[((w > lo - gap) & (w < hi + gap)).all(1)] for a, z, _, w in T if (lo < z).all() and (hi > a).all()]:
                        for x in w: c1 = np.array([mid[0], mid[1], min(x[2], mid[2])]); g = x - c1; r = np.linalg.norm(g); h = me.ray_cast(Vector(c1), Vector(g / r), 300); f1 = h[3] if h[0] is not None else r + gap; k = kd.find(Vector(x))[1] if f1 < r + gap else 0; need[J[k]] = max(need[J[k]], min(r + gap - f1, most) if f1 < r + gap else 0)
                for k in np.setdiff1d(np.arange(len(I)), J) if len(J) else (): need[k] = need[J[kd.find(Vector(v[I[k]]))[1]]]
                need *= sm(.02, .22, far[I] / max(far[I].max(), 1e-6))         # roots may sink into each other, as they do at a parting
                if need.max() > 0:
                    E = pos[e[L[e[:, 0]] == q]]; a = need.copy(); cnt = np.bincount(E.ravel(), minlength=len(I)) + 1.; ease = lambda a: (a + np.bincount(E[:, 0], a[E[:, 1]], len(I)) + np.bincount(E[:, 1], a[E[:, 0]], len(I))) / cnt
                    for _ in range(soft): a = np.maximum(ease(a), need)
                    for _ in range(3 * (1 - again)): a = ease(a)
                    v[I] += d * a[:, None]; up = max(up, a.max())
            tree(v[I], [[int(pos[a]) for a in f] for f in own[q]])
        place(o, v)
    print(f'stack: the highest lift is {up:.1f}')
def _joined(O):
    V, F, n = [], [], 0
    for o in O: v = verts(o); V.append(v); F += [[a + n for a in p.vertices] for p in o.data.polygons]; n += len(v)
    return V, F
def refit(path):
    """Repeats the steps that `fit.py push` found. Call it after the last part and before finish()."""
    if os.path.exists(path): [push(s) for s in np.load(path, allow_pickle=True)['steps']]
def ink(path, parts, lift=.25, least=6.):
    """Draws the pen lines of ink.json (`fit.py ink`) on the finished parts, each where the sheet has it in the view that faces the
    surface. Every part gets its own object Ink_<part>, so it can be rigged with it. parts: names, * at the end for more."""
    if not os.path.exists(path): return
    fits = lambda n: any(n == q or (q.endswith('*') and n.startswith(q[:-1])) for q in parts); O = [o for o in SC.objects if o.type == 'MESH' and o.get('part')]; V, F, own, n = [], [], [], 0
    for i, o in enumerate(O): v = verts(o); V.append(v); f = [list(p.vertices) for p in o.data.polygons]; F += [[a + n for a in p] for p in f]; own += [i] * len(f); n += len(v)
    A = np.concatenate(V); T = BVHTree.FromPolygons(A.tolist(), F); L = json.load(open(path)); az = np.radians(sorted({q['az'] for q in L})); C = {}; M = {}
    for i, o in enumerate(O):
        if 'Col' in o.data.attributes: c = np.zeros(len(o.data.vertices) * 4, 'f4'); o.data.attributes['Col'].data.foreach_get('color', c); C[i] = c.reshape(-1, 4)[:, :3]
    face = {i: (section('Skin/Head')[1]) for i, o in enumerate(O) if o['part'] == 'Skin' and section('Skin/Head')[0]}       # on the face nothing is drawn: it is modelled
    first = np.cumsum([0] + [len(v) for v in V]); inv = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055) * 255
    for q in L:
        a = math.radians(q['az']); r, d = np.array([math.cos(a), math.sin(a), 0]), np.array([-math.sin(a), math.cos(a), 0]); run = []; P = spline(np.c_[np.array(q['p'], float), np.zeros(len(q['p']))], max(4, len(q['p']) * 2))[:, :2]
        def flush():
            if len(run) > 2:
                i = run[0][0]; X = np.array([p[1] for p in run]); N = unit(np.array([p[2] for p in run]))
                if np.linalg.norm(np.diff(X, axis=0), axis=1).sum() >= least:
                    j = O[i]['part']; m = M.get(j) or M.setdefault(j, Mesh('Ink_' + j, (lambda q: q + ' Ink' if q + ' Ink' in MAT else q)(O[i].data.materials[0].name[len(NAME) + 1:]), (0, 0, 0), outline=0, group=O[i].users_collection[0].get('group', ''), shadow=float(O[i].get('shadow', 1)))); c = inv(np.array([p[3] for p in run])) * (1 - q['dark'] * np.array([1.05, 1.1, .85])); t = np.linspace(0, 1, len(X)); w = q['w'] * np.minimum(1, np.minimum(t, 1 - t) * 6 + .15); Tn = unit(np.gradient(X, axis=0)); S_ = unit(np.cross(Tn, N)); m.grid(np.stack([X + N * lift * .3 - S_ * w[:, None], X + N * lift, X + N * lift * .3 + S_ * w[:, None]], 1), np.repeat(c.clip(0, 255)[:, None], 3, 1), flip=None)
            run.clear()
        for x, z in P:
            h = T.ray_cast(Vector(r * x - d * 600 + (0, 0, z)), Vector(d), 1300); i = own[h[2]] if h[0] is not None else -1; ok = i >= 0 and i in C and fits(O[i]['part']) and not (i in face and face[i][F[h[2]][0] - first[i]])
            if ok: nn = np.array(h[1]); nn = nn if nn @ d < 0 else -nn; f = [-nn @ np.array([-math.sin(b), math.cos(b), 0]) for b in az]; ok = -nn @ d > max(f) - .12
            if ok and run and (run[-1][0] != i or np.linalg.norm(np.array(h[0]) - run[-1][1]) > 9): flush()
            if ok: run.append((i, np.array(h[0]), nn, C[i][[k - first[i] for k in F[h[2]]]].mean(0)))
            else: flush()
        flush()
    for m in M.values(): m.make()
    return list(M)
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
    keys(); bake()
    if not SC.camera: SC.camera = camera(0)
    save(path)
    n = sum(len(o.data.polygons) for o in SC.objects if o.type == 'MESH'); print(NAME, len([o for o in SC.objects if o.type == 'MESH']), 'objects,', n, 'faces')
