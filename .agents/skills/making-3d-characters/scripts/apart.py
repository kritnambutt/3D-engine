"""Shows how a character is built, for someone who wants to check the modelling. Needs a saved character.

  python apart.py Name.blend out              all pictures: clay, wire, locks, hair, eyes, groups
  python apart.py Name.blend out hair eyes    some of them

clay    the bare sculpt in grey, the whole body, the head and a hand close, each with and without its triangles. The step to judge before any skin is painted
wire    every triangle over grey clay, front, side and back, dressed
locks   the hair, one colour for each loose piece, triangles drawn
hair    the locks pulled away from the head, so the layers can be counted
eyes    the plates of an eye pulled out of their socket, seen from the side and from 3/4, and the empty socket
groups  the clay body with its head, hair, outfit and shoes side by side. The body is one piece from the crown to the toes"""
import sys, os, json, colorsys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np, toon_kit as k, wear
from toon_kit import verts, place, loose, part, unit

def wire(colour=lambda part, i: None, size=.8, line=(40, 36, 48), clay=(200, 200, 203)):
    """Every triangle drawn over clay. colour(part, number of the loose piece) gives a piece its own colour. Pen lines and outlines go."""
    m = k.bpy.data.materials.new('Triangles'); m.use_nodes = True; m.node_tree.nodes.clear(); g = k.G(m); geo = g.n('NewGeometry').outputs; w = g.n('Wireframe'); w.use_pixel_size = True; w.inputs[0].default_value = size; lit = g.M('MULTIPLY_ADD', g.V('DOT_PRODUCT', geo['Normal'], (-.35, -.75, .56)), .40, .60); c = g.mix(1., g.attr('Piece')['Color'], g.comb(lit, lit, lit), 'MULTIPLY'); g.out(g.mix(w.outputs[0], c, (*[float(v) for v in k.lin(line)], 1.))); n = 0
    for o in list(k.SC.objects):
        if o.type != 'MESH': continue
        p = o.get('part', '')
        if p.startswith('Ink_'): o.hide_render = True; continue
        L, _ = loose(o); u, inv = np.unique(L, return_inverse=True); C = np.stack([k.lin(q if (q := colour(p, i)) is not None else clay) for i in range(len(u))])[inv]; a = o.data.attributes.get('Piece') or o.data.attributes.new('Piece', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel())
        for q in list(o.modifiers):
            if q.name == 'Outline': o.modifiers.remove(q)
        for i in range(len(o.data.materials)): o.data.materials[i] = m
def rainbow(only=('Hair_',), skip=('Hair_Skull', 'Hair_Inside')):
    n = [0]; T = {}
    def f(p, i):
        if not p.startswith(tuple(only)) or p in skip: return None
        if (p, i) not in T: T[p, i] = np.array(colorsys.hsv_to_rgb(n[0] * .381966 % 1, .48, .95)) * 255; n[0] += 1
        return T[p, i]
    return f
def explode(far=.55, skip=('Hair_Skull', 'Hair_Inside')):
    """Moves every loose lock away from the middle of the head."""
    c = k.points('Head'); c = np.array([0, (c[:, 1].min() + c[:, 1].max()) / 2, np.percentile(c[:, 2], 70)]); n = 0
    for o in [o for o in k.SC.objects if o.get('part', '').startswith('Hair_') and o['part'] not in skip]:
        v = verts(o); L, _ = loose(o)
        for u in np.unique(L):
            m = L == u; q = v[m].mean(0) - c; tail = 'Tail' in o['part']; d = unit(q * [1, 1, .55]); v[m] += d * (14 + far * np.linalg.norm(q) * (.8 if tail else 1.)); n += 1
        place(o, v)
    return n
def plates(gap=5.):
    """Pulls the layers of the eyes and the eyebrows forward, one after the other. Returns the number of layers of an eye."""
    for nm in ('Brow_L', 'Brow_R', 'Eye_L', 'Eye_R'):
        if not part(nm): continue
        o = part(nm); v = verts(o); L, _ = loose(o); U = np.unique(L)
        for i, u in enumerate(sorted(U, key=lambda u: np.flatnonzero(L == u)[0])): v[L == u, 1] -= gap * i
        place(o, v)
    return len(U)
def row(steps=(('Body', 'Eyes', 'Mouth'), ('Hair', 'Ornaments'), ('Outfit',), ('Shoes',)), wide=(.40, .36, .62, .22)):
    """The groups side by side, each at its own height: the body as it is under the clothes, with its head, the hair, the outfit, the
    shoes. wide: the width of each place in body heights. Returns the width of the row in units."""
    C = {c['group']: c for c in k.SC.collection.children if c.get('group')}; x = 0.; wear.uncover(); wear.show([n for n in ('Body', 'Head', 'Eyes', 'Mouth') if n in C]); k.bake()        # the body alone, without the shadow of the clothes; they keep theirs
    for g, w in zip(steps, wide):
        for n in g:
            for o in [o for o in C[n].objects if o.type == 'MESH'] if n in C else []:
                q = o.copy(); q.data = o.data.copy(); k.SC.collection.objects.link(q); q.location.x += (x + w / 2) * 600 * k.S; q.hide_render = False
                for m in [m for m in q.modifiers if m.type == 'MASK']: q.modifiers.remove(m)        # skin that the clothes hide is there
        x += w
    for c in C.values(): c.hide_render = True
    return x * 600
def only(*names):
    for o in k.SC.objects:
        if o.type == 'MESH': o.hide_render = not any(o.get('part', '').startswith(n) for n in names)
def bust(*names): wear.uncover(); only(*names, 'Skin', 'Head', 'Ears', 'Eye', 'Brow', 'Mouth')      # with the head and the shoulders in clay
def hand(z=300.):
    """The left hand on its own, as a copy that hangs straight down with its back to the front. Returns the copy and the box of its picture."""
    o = part('Skin'); J = json.loads(o['joints']); W = np.array(J['wrist'][0]); J = {f: np.array(P) for f, P in J['L'].items()}; v = verts(o); K = np.mean([J[f][0] for f in ('Index', 'Middle', 'Ring', 'Pinky')], 0); p = unit(K - W); f = J['Index'][0] - J['Pinky'][0]; f = unit(f - p * (f @ p)); n = np.cross(p, f); e = np.sign((J['Middle'][3] - K) @ n); h = np.linalg.norm(J['Middle'][3] - W)
    q = o.copy(); q.data = o.data.copy(); k.SC.collection.objects.link(q); q['part'] = 'Hand_close'; q.shape_key_clear(); d = v - W - p * h / 2; place(q, np.c_[d @ f * -e, d @ n * e, z - d @ p]); sec = np.zeros(len(v), 'i4'); o.data.attributes['Sec'].data.foreach_get('value', sec); a = np.linalg.norm(d, axis=1) > .78 * h
    import bmesh; b = bmesh.new(); b.from_mesh(q.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[i] for i in np.flatnonzero(a | ~((sec == 2) | (sec == 3) | (sec > 9)))], context='VERTS'); b.to_mesh(q.data); b.free(); return q, (-.62 * h, z - .62 * h, .62 * h, z + .62 * h)
def pictures(path, out, do=('clay', 'wire', 'locks', 'hair', 'eyes', 'groups')):
    path, out = os.path.abspath(path), os.path.abspath(out); os.makedirs(out, exist_ok=True); shot = lambda f, az, box, px, **q: k.shoot(os.path.join(out, f + '.png'), az, box, px, 8, **q)
    for d in do:
        k.bpy.ops.wm.open_mainfile(filepath=path); k.use(next(q.name for q in k.bpy.data.scenes if 'unit' in q))
        if d == 'clay':                             # judge the shape here, before the skin is painted
            wear.show(['Body']); k.bake(); views = lambda s: [shot(f'clay_{n}{s}', a, (-150, -8, 150, 612), (900, 1860)) for n, a in (('front', 0), ('q', 35), ('side', 90), ('back', 180))] + [shot(f'face_{n}{s}', a, (-54, 474, 54, 602), (1100, 1304)) for n, a in (('front', 0), ('q', 35), ('side', 90))]
            H, box = hand(); near = lambda s: [only('Hand_close'), *[(setattr(H, 'rotation_euler', (0, 0, np.radians(a))), shot(f'hand_{n}{s}', 0, box, (1000, 1000))) for n, a in (('back', 0), ('thumb', 90), ('palm', 180), ('palm_q', 145))], only('Skin'), setattr(H, 'hide_render', True)]; H.hide_render = True
            views(''); near(''); wire(size=.7); views('_wire'); near('_wire')
        if d == 'wire': wire(rainbow()); [shot(f'wire_{n}', a, (-150, -8, 150, 612), (1200, 2480)) for n, a in (('front', 0), ('side', 90), ('back', 180))]
        if d == 'locks': wire(rainbow()); bust('Hair'); [shot(f'locks_{n}', a, (-85, 470, 85, 615), (1700, 1450)) for n, a in (('front', 0), ('q', 40), ('side', 90))]
        if d == 'hair': n = explode(); print('loose locks', n); wire(rainbow()); bust('Hair'); [shot(f'hair_{n}', a, (-160, 330, 160, 670), (1500, 1594)) for n, a in (('front', 0), ('side', 90), ('q', 40))]
        if d == 'groups': w = row(); shot('groups', 0, (-15, -12, w + 15, 612), (2400, round(2400 * 624 / (w + 30))))
        if d == 'eyes':
            c = verts(part('Eye_L')).mean(0); near = lambda a, r, dx=0.: (lambda u: (u + dx - r, c[2] - r * .82, u + dx + r, c[2] + r * .82))(np.cos(np.radians(a)) * c[0] + np.sin(np.radians(a)) * c[1]); bust(); E = [q for q in map(part, ('Eye_L', 'Eye_R')) if q]
            for f, h in (('eye_whole', False), ('eye_hole', True)): [setattr(q, 'hide_render', h) for q in E]; shot(f, 28, near(28, 19), (1300, 1066))
            E[0].hide_render = False; print('plates', plates()); [shot(f'eye_{n}', a, near(a, 40, dx), (1300, 1066)) for n, a, dx in (('q', 50, -18), ('side', 88, -24))]; wire(lambda p, i: None if p in ('Head', 'Skin', 'Ears', 'Mouth') else np.array(colorsys.hsv_to_rgb(i * .381966 % 1, .45, .97)) * 255); shot('eye_wire', 50, near(50, 40, -18), (1300, 1066))
if __name__ == '__main__': pictures(*sys.argv[1:3], *([sys.argv[3:]] if sys.argv[3:] else []))
