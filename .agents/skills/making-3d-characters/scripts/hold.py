"""Poses from a picture as movements: hands that hold a thing, a foot that is planted or pivots, a seat, and things with bones of their own. On top of swing.py.

  r = swing.Rig(...); r.fall(...); r.bind(...)          as always
  hold.bones(r, [('Bag', (0, 0, 0), (0, 0, 20))])        a bone without a parent for every thing: model the thing round the origin, its bone puts it in place
  hold.hang(r, k.part('Bag'), {'Bag': np.ones(n)})       ties the finished mesh to it
  F = []
  for f in range(N):
      Q, _ = r.breathe(f / 24, N / 24, .3); root = ...   turns of the bones, and the shift of the hips
      hold.leg(r, Q, root, 'Right', ankle, R, toe=up)    the foot stands where you say
      hold.hands(r, Q, 14, 5); hold.arm(r, Q, root, 'Left', grip, f=(...), p=(...), side=(...))      the hand closes round the place `grip`
      F.append((Q, root, face, dict(Bag=dict(loc=B, R=Rb, s=1))))
  hold.write(r, 'Count', F)                              skirt and hair swing by themselves, then body and things go into one action
  hold.depth(r, 'Bag', F[40])                            how deep each hand lies in the thing in that frame. Look at this BEFORE write(): it takes a second

Set the hips and the spine first, then legs, then hands: each solves for where the one before it ended."""
import numpy as np, bpy
import toon_kit as k
from swing import arc, rx, I3
from toon_kit import unit, spline
from mathutils import Matrix, Vector
SIDE = dict(Left=1, Right=-1)

# ---------- things with their own bones ----------
def bones(r, B):
    """B: [(name, head, tail)] in units, for things that no part of the body carries all the time."""
    vl = k.SC.view_layers[0]; w = bpy.context.window or (bpy.context.window_manager.windows[0] if len(bpy.context.window_manager.windows) else None)
    if w: w.scene = k.SC
    with bpy.context.temp_override(**(dict(window=w) if w else {}), scene=k.SC, view_layer=vl):
        vl.objects.active = r.rig; bpy.ops.object.mode_set(mode='EDIT')
        for n, h, t in B: b = r.rig.data.edit_bones.new(n); b.head, b.tail = [np.array(p, float) * k.S for p in (h, t)]
        bpy.ops.object.mode_set(mode='OBJECT')
    C = r.rig.data.collections; c = C.get('Props') or C.new('Props')
    for n, *_ in B: c.assign(r.rig.data.bones[n]); r.rig.pose.bones[n].rotation_mode = 'QUATERNION'
def hang(r, o, W):
    """Ties a finished mesh to bones: {bone: one weight per point}."""
    for n, w in W.items(): g = o.vertex_groups.new(name=n); [g.add([int(i)], float(w[i]), 'REPLACE') for i in np.flatnonzero(w > .004)]
    o.parent = r.rig; m = o.modifiers.new('Rig', 'ARMATURE'); m.object = r.rig; o.modifiers.move(len(o.modifiers) - 1, 0)
def away(z=300.): return dict(loc=(0, 0, z), R=I3, s=.001)      # a thing that this action doesn't use: too small to see, inside the body
def cord(r, o, name, n, step=10.):
    """A thread or a rope: a tube modelled straight up from the origin, n * step long. Gives it n bones, laid() puts them along a curve."""
    bones(r, [(f'{name}_{i}', (0, 0, step * i), (0, 0, step * (i + 1))) for i in range(n)]); u = k.verts(o)[:, 2] / step; W = np.stack([np.clip(1 - np.abs(u - i - .5), 0, 1) for i in range(n)]); W /= np.maximum(W.sum(0), 1e-6); hang(r, o, {f'{name}_{i}': w for i, w in enumerate(W)})
def laid(name, n, P, step=10.):
    """Where the bones of a cord are when it runs through the points P: goes into the dict of things of a frame."""
    Q = spline(np.array(P, float), 200); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; X = np.stack([np.interp(np.linspace(0, d[-1], n + 1), d, Q[:, i]) for i in range(3)], -1); out = {}; R = I3
    for i in range(n): e = X[i + 1] - X[i]; R = arc(R @ np.array([0, 0, 1.]), e)[0] @ R; out[f'{name}_{i}'] = dict(loc=X[i], R=R, s=(1, np.linalg.norm(e) / step, 1))
    return out

# ---------- arms and legs that reach a place ----------
def turn(a, deg): a = unit(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); t = np.radians(deg); return I3 + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def twist(R, a):
    """How far R turns about the axis a, in degrees."""
    a = unit(a); w = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); q = np.sqrt(max(0, 1 + np.trace(R))) / 2; return float(np.degrees(2 * np.arctan2(w / max(4 * q, 1e-6) @ a, q)))
def two(a0, b0, S, T, side):
    """Two bones (at rest a0 and b0) from S to T, the joint between them towards `side`."""
    l1, l2 = np.linalg.norm(a0), np.linalg.norm(b0); d = T - S; L = np.clip(np.linalg.norm(d), abs(l1 - l2) + 1, (l1 + l2) * .9995); u = unit(d); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); s = unit(side - u * (side @ u)); K = S + u * x + s * np.sqrt(max(l1 * l1 - x * x, 0)); R1 = arc(a0, K - S)[0]; return R1, arc(R1 @ b0, S + u * L - K)[0] @ R1
def axes(f, p): f = unit(f); p = unit(p - f * (p @ f)); return np.stack([f, p, np.cross(f, p)], 1)
def arm(r, Q, root, sd, grip, f, p, side, reach=34., off=4., front=(-.25, -.97, 0)):
    """The hand with its fingers along f and its palm towards p, so that the place `grip` lies under the fingers: `reach` from the wrist, `off` in front of the
    middle of the palm. side: where the elbow goes. front: the one of FIGURE['hand']. Half of the turn of the hand is given to the forearm, or the wrist wrings."""
    q = SIDE[sd]; m = np.array([q, 1, 1.]); j = r.J; f, p = np.array(f, float), np.array(p, float); D = r.fk(Q, root); Rs, Ts = D[sd + 'Shoulder']; S = Rs @ (j['shoulder'] * m) + Ts; a0, b0, f0 = (j['elbow'] - j['shoulder']) * m, (j['wrist'] - j['elbow']) * m, (j['knuckle'] - j['wrist']) * m
    G = axes(f, p); R = G @ axes(f0, np.cross(unit(f0), np.array(front, float) * m) * q).T; R1, R2 = two(a0, b0, S, np.array(grip, float) - G[:, 0] * reach - G[:, 1] * off, np.array(side, float)); t = np.clip(twist(R2.T @ R, b0), -150, 150); R2 = R2 @ turn(b0, t * .55); R1 = R1 @ turn(a0, t * .12); Q[sd + 'Arm'] = Rs.T @ R1; Q[sd + 'ForeArm'] = R1.T @ R2; Q[sd + 'Hand'] = R2.T @ R
def leg(r, Q, root, sd, ankle, R=I3, side=(0, -1, 0), toe=0.):
    """The foot with its ankle at a place, turned by R. side: where the knee goes. toe: degrees the heel is up, the toes stay flat. On tiptoe, or for a pivot, with
    b the ball of the foot: ankle = b + rx(up) @ (r.J['ankle'] * m - b), R = rx(up), toe = up."""
    q = SIDE[sd]; m = np.array([q, 1, 1.]); j = r.J; Rh, Th = r.fk(Q, root)['Hips']; R1, R2 = two((j['knee'] - j['hip']) * m, (j['ankle'] - j['knee']) * m, Rh @ (j['hip'] * m) + Th, np.array(ankle, float), np.array(side, float)); Q[sd + 'UpLeg'] = Rh.T @ R1; Q[sd + 'Leg'] = R1.T @ R2; Q[sd + 'Foot'] = R2.T @ R; Q[sd + 'ToeBase'] = rx(-toe)
def hands(r, Q, left, right):
    """Closes the fingers of each hand, in degrees a joint: 5 lies flat on a thing, 12 to 15 holds it, 30 pinches."""
    for sd, a in (('Left', left), ('Right', right)): T = {}; r.fingers(T, a); Q.update({n: R for n, R in T.items() if n.startswith(sd)})
def spot(f, *P):
    """A value, or several, that goes softly from stop to stop: spot(f, (0, 0), (40, 1), (120, 1), (156, 0))."""
    P = np.array(P, float); i = int(np.clip(np.searchsorted(P[:, 0], f, side='right') - 1, 0, len(P) - 2)); t = np.clip((f - P[i, 0]) / (P[i + 1, 0] - P[i, 0]), 0, 1); v = P[i, 1:] + (P[i + 1, 1:] - P[i, 1:]) * t * t * t * (t * (6 * t - 15) + 10); return v if len(v) > 1 else float(v[0])

# ---------- is it held, or does the hand sink in ----------
def depth(r, part, frame, key=None):
    """{side: (deepest, % of the hand inside, % within 3 units)} for one frame, before any cloth is worked out. part: the thing, its bone has the same name.
    key: a shape key of it that is on. Try other `off` and curls until the deepest is about -1 to -2 and the last number 15 or more: then the hand lies on the thing."""
    from mathutils.bvhtree import BVHTree
    Q, root, _, P = frame; o = k.part(part); v = k.verts(o)
    if key: q = np.zeros(v.size); o.data.shape_keys.key_blocks[key].data.foreach_get('co', q); v = q.reshape(-1, 3) / k.S
    T = BVHTree.FromPolygons(v.tolist(), [list(p.vertices) for p in o.data.polygons]); K, W = r.skins['Skin']; V = k.verts(k.part('Skin')); H = k.section('Skin/Hands')[1]; B = r.fk(Q, root); out = {}
    for sd, q in SIDE.items():
        I = np.flatnonzero(H & (V[:, 0] * q > 0))[::4]; X = sum(W[I, i:i + 1] * (V[I] @ B[b][0].T + B[b][1]) for i, b in enumerate(K) if b in B); D = []
        for x in (X - P[part]['loc']) @ P[part]['R']: c, n, _, d = T.find_nearest(Vector(x)); D.append(d if (Vector(x) - c) @ n > 0 else -d)
        D = np.array(D); out[sd] = round(float(D.min()), 1), round(float((D < -1).mean() * 100), 1), round(float((np.abs(D) < 3).mean() * 100), 1)
    return out

# ---------- into an action ----------
def write(r, name, F, wind=.22, calm=None):
    """F: frames of (turns, shift of the hips, face, {thing or 'property': where}). A thing is dict(loc, R, s), anything else a number for a property of the rig.
    calm: {kind of chain: numbers of swing.KIND to change for this action}, for a turn on one foot: dict(skirt=dict(k=3.3, drag=.2, cap=30), hair=dict(k=3., drag=.24, cap=30)).
    Without it a skirt flies up to the waist in a fast turn. The arms hold something, so they are not lifted aside."""
    G = [x[:3] for x in F]; N = len(F); keep = [dict(c) for c in r.C]; clear = r.__dict__.get('clear')
    for c in r.C: c.update((calm or {}).get(c['grp'], {}))
    r.clear = lambda *a, **q: {'Left': np.zeros(N), 'Right': np.zeros(N)}
    try: A = r.act(name, G, running=True, done=r.swing(G, r.air(wind, False), 3, gentle=True))
    finally:
        [c.update(q) for c, q in zip(r.C, keep)]; r.__dict__.pop('clear')
        if clear: r.clear = clear
    rig = r.rig; t = np.arange(N + 1)
    def curve(path, ix, v): c = A.fcurve_ensure_for_datablock(rig, path, index=ix, group_name='Props'); c.keyframe_points.add(len(t)); c.keyframe_points.foreach_set('co', np.c_[t, v].astype(float).ravel()); c.keyframe_points.foreach_set('interpolation', np.full(len(t), 1, 'i4')); c.update()
    for b, x0 in F[0][3].items():
        X = [F[f % N][3][b] for f in t]
        if not isinstance(x0, dict): curve(f'["{b}"]', 0, X); continue
        m = np.array(rig.data.bones[b].matrix_local.to_3x3()); h = np.array(rig.data.bones[b].head_local) / k.S; q = np.array([Matrix((m.T @ x['R'] @ m).tolist()).to_quaternion() for x in X]); loc = np.array([m.T @ (np.array(x['loc'], float) - h) for x in X]) * k.S
        for i in range(1, len(q)): q[i] *= 1 if q[i] @ q[i - 1] >= 0 else -1
        [curve(f'pose.bones["{b}"].rotation_quaternion', i, q[:, i]) for i in range(4)]; [curve(f'pose.bones["{b}"].location', i, loc[:, i]) for i in range(3)]; [curve(f'pose.bones["{b}"].scale', i, [float(np.broadcast_to(x['s'], 3)[i]) for x in X]) for i in range(3)]
    return A
