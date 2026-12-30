# วัดตัวละครเทียบกับภาพอ้างอิงด้วย OpenCV   python3 tools/match/measure.py <งาน.json> <โฟลเดอร์ผล>   (match.mjs เรียกให้หลังถ่ายภาพ)
#   ต้องมี pip install opencv-python-headless numpy   ใส่ "net" ในงาน (ไฟล์ .onnx ของโครงข่ายอ่านความลึกจากภาพเดียว) แล้วต้องมี onnxruntime ด้วย
#   เงา: IoU กับระยะเส้นขอบแบบมีเครื่องหมาย (+ = ของเราล้น − = ขาด) แยกตามทิศรอบหัว · ความลึก: อ่านทั้งสองภาพด้วยตาเดียวกันแล้วเทียบสี
#   ผล: sheet.png ภาพเดียวครบทุกมุม · worst.png จุดที่ต่างที่สุดขยายใหญ่ · score.json ตัวเลข · rounds.json ประวัติทุกรอบ
import cv2, json, os, sys, time
import numpy as np

IDS = dict(skin=20, neck=40, white=60, iris=80, line=100, mouth=120, hair=160)      # ตรงกับ PARTS ใน scene.js
FACE, EYE = (20, 40, 60, 80, 100, 120), (60, 80)
HEAD = .275                                                                          # คางถึงกระหม่อม หน่วยหัว
job_file, out = sys.argv[1:3]; J = json.load(open(job_file)); here = os.path.dirname(os.path.abspath(job_file)); CAM = json.load(open(f'{out}/cameras.json'))
ell = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
lab = lambda im: cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
smooth = lambda im: cv2.medianBlur(cv2.morphologyEx(im, cv2.MORPH_CLOSE, ell(5)), 5)  # ลบเส้นตาข่ายก่อนอ่านสี
refs = {v['name']: cv2.imread(os.path.join(here, v['ref'])) for v in J['views'] if v.get('ref')}

# ---------- แยกชิ้นในภาพอ้างอิงจากสีที่จิ้มไว้ ----------
def palette():
    C = {}
    for part, pts in J['seeds'].items():
        for name, x, y in pts: C.setdefault(part, []).append(lab(smooth(refs[name]))[max(0, y - 2):y + 3, max(0, x - 2):x + 3].reshape(-1, 3).mean(0))
    return {p: np.array(c) for p, c in C.items()}
def tidy(m, n=9, least=60):                                                           # ตัดเศษเล็ก ตัดเส้นบาง อุดรูเล็ก
    m = cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, ell(5)), cv2.MORPH_OPEN, ell(n)); k, l, s, _ = cv2.connectedComponentsWithStats(m)
    for i in range(1, k):
        if s[i, 4] < least: m[l == i] = 0
    return m > 0
def split(im, C):
    L = lab(smooth(im)) * [.55, 1, 1]; D = np.stack([np.min([np.linalg.norm(L - c * [.55, 1, 1], axis=2) for c in C[p]], axis=0) for p in C]); near = D.argmin(0); P = list(C); at = lambda *n: np.isin(near, [P.index(q) for q in n if q in P])
    return dict(all=tidy(~at('back')), hair=tidy(at('hair')), face=tidy(at('skin', 'white', 'line')), eye=tidy(at('white'), 3, 20))
def ours(name, size):
    m = cv2.resize(cv2.imread(f'{out}/{name}.parts.png', 0), size, interpolation=cv2.INTER_NEAREST); near = np.full_like(m, 0); ids = np.array([0, *IDS.values(), *range(200, 256, 6)]); near = ids[np.abs(m.astype(int)[..., None] - ids).argmin(-1)]
    return dict(all=tidy((near > 0) & (near < 200)), hair=tidy(near == 160), face=tidy(np.isin(near, FACE)), eye=tidy(np.isin(near, EYE), 3, 20))

# ---------- เงาและเส้นขอบ ----------
iou = lambda a, b: float((a & b).sum() / max(1, (a | b).sum()))
def signed(ref, our):                                                                 # ระยะจากเส้นขอบของภาพอ้างอิง ณ ทุกจุดบนเส้นขอบของเรา
    d = lambda m: cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5); f = d(~ref) - d(ref); c, _ = cv2.findContours(our.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    p = np.concatenate([q[:, 0] for q in c]) if c else np.zeros((0, 2), int); h, w = ref.shape; p = p[(p[:, 0] > 2) & (p[:, 0] < w - 3) & (p[:, 1] > 2) & (p[:, 1] < h - 3)]; return p, f[p[:, 1], p[:, 0]]
SIDES = ['บน', 'บนขวา', 'ขวา', 'ล่างขวา', 'ล่าง', 'ล่างซ้าย', 'ซ้าย', 'บนซ้าย']
def around(p, d, mid): a = np.degrees(np.arctan2(p[:, 0] - mid[0], mid[1] - p[:, 1])) % 360; return {n: round(float(d[k].mean()), 2) for i, n in enumerate(SIDES) if (k := (np.abs((a - i * 45 + 180) % 360 - 180) < 22.5)).sum() > 8}

# ---------- ความลึก: โครงข่ายเดียวกันอ่านทั้งสองภาพ ----------
NET = None
if J.get('net'):
    import onnxruntime as ort; o = ort.SessionOptions(); o.intra_op_num_threads = os.cpu_count() or 4; NET = ort.InferenceSession(os.path.join(here, J['net']), o, providers=['CPUExecutionProvider'])
def relief(im):
    i = NET.get_inputs()[0]; s = i.shape[2]; h, w = im.shape[:2]; n = max(h, w); t, l = (n - h) // 2, (n - w) // 2; q = cv2.copyMakeBorder(im, t, n - h - t, l, n - w - l, cv2.BORDER_REPLICATE)
    x = (cv2.cvtColor(cv2.resize(q, (s, s), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB).astype(np.float32) / 255 - [.485, .456, .406]) / [.229, .224, .225]
    return cv2.resize(np.squeeze(NET.run(None, {i.name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0]), (n, n), interpolation=cv2.INTER_CUBIC)[t:t + h, l:l + w]
def level(a, b, m):                                                                   # ความลึกจากภาพเดียวไม่มีหน่วย จึงยืดและเลื่อน b ให้เข้ากับ a บนส่วนที่ทับกัน (ถ่วงจุดที่ต่างมากให้น้อยลง)
    x, y = b[m], a[m]; w = np.ones_like(x)
    for _ in range(12): X = np.stack([x, np.ones_like(x)], 1); k = np.linalg.lstsq(X * w[:, None], y * w, rcond=None)[0]; r = np.abs(X @ k - y); w = 1 / np.sqrt(1 + (r / (1.5 * np.median(r) + 1e-6)) ** 2)
    return b * k[0] + k[1]
turbo = lambda x: cv2.applyColorMap((np.clip(x, 0, 1) * 255).astype(np.uint8), cv2.COLORMAP_TURBO)

# ---------- ทุกมุม ----------
WIDE = max(int(r.shape[1] * 340 / r.shape[0]) for r in refs.values())
def cell(c): h, w = c.shape[:2]; c = cv2.resize(c, (int(w * 340 / h), 340), interpolation=cv2.INTER_AREA); g = WIDE - c.shape[1]; return cv2.copyMakeBorder(c, 0, 0, g // 2, g - g // 2, cv2.BORDER_REPLICATE)
C, rows, score, worst = palette(), [], {}, []
for v in J['views']:
    n = v['name']
    if n not in refs: continue
    im = refs[n]; h, w = im.shape[:2]; A, B = split(im, C), ours(n, (w, h)); px = CAM[n]['px'] * w / v['camera'].get('W', J['camera'].get('W', 700)) * HEAD / 100   # พิกเซลต่อ 1% ของความสูงหัว
    clay, look = (cv2.resize(cv2.imread(f'{out}/{n}.{k}.png'), (w, h), interpolation=cv2.INTER_AREA) for k in ('clay', 'look'))
    s = score[n] = dict(hold=bool(v.get('hold')), iou={k: round(iou(A[k], B[k]), 3) for k in A}); mid = np.array(np.nonzero(A['all'])[::-1]).mean(1); line = im.copy() // 3 + 20
    for k, tone in (('all', 1), ('face', .8)):
        p, d = signed(A[k], B[k]); d = d / px; s[k] = dict(mean=round(float(np.abs(d).mean()), 2), worst=round(float(np.abs(d).max()), 2), sides=around(p, d, mid if k == 'all' else np.array(np.nonzero(A['face'])[::-1]).mean(1)))
        cv2.drawContours(line, cv2.findContours(A[k].astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], -1, (235, 235, 235), 1, cv2.LINE_AA)
        for (x, y), e in zip(p, d): cv2.circle(line, (int(x), int(y)), 1, tuple(float(c) for c in turbo(np.array([[.5 + e / 12]]))[0, 0]), -1)
    cells = [im, look, clay, line]
    if NET:
        m = A['all'] & B['all']; a, b = relief(im), relief(clay); b = level(a, b, m); lo, hi = np.percentile(a[A['all']], [2, 99.7]); a, b = (a - lo) / (hi - lo), (b - lo) / (hi - lo); g = np.where(m, np.abs(a - b), 0); g = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 2)
        f = A['face'] & B['face']; s['depth'] = dict(all=round(float(np.abs(a - b)[m].mean()), 3), face=round(float(np.abs(a - b)[f].mean()), 3), face_lift=round(float((b - a)[f].mean()), 3), hair_lift=round(float((b - a)[A['hair'] & B['hair']].mean()), 3))
        ca, cb = turbo(a), turbo(b); ca[~A['all']] = cb[~B['all']] = (46, 18, 30); cells += [ca, cb, turbo(g / .35)]; np.savez_compressed(f'{out}/{n}.relief.npz', ref=a.astype(np.float32), our=b.astype(np.float32), face=f, both=m)
        if not v.get('hold'):
            q = g.copy()
            for _ in range(2): y, x = np.unravel_index(q.argmax(), q.shape); r = w // 7; x0, y0 = min(max(0, x - r), w - 2 * r), min(max(0, y - r), h - 2 * r); worst.append((float(q[y, x]), n, [c[y0:y0 + 2 * r, x0:x0 + 2 * r] for c in (im, clay, ca, cb)])); cv2.circle(q, (int(x), int(y)), r, 0, -1); cv2.rectangle(cells[-1], (x0, y0), (x0 + 2 * r, y0 + 2 * r), (255, 255, 255), 1)
    rows.append(np.hstack([cell(c) for c in cells])); cv2.putText(rows[-1], n + (' (hold-out)' if v.get('hold') else ''), (8, 330), 0, .55, (255, 255, 255), 1, cv2.LINE_AA)
cv2.imwrite(f'{out}/sheet.png', np.vstack(rows))
if worst: cv2.imwrite(f'{out}/worst.png', np.vstack([np.hstack([cv2.resize(c, (300, 300), interpolation=cv2.INTER_CUBIC) for c in q[2]]) for q in sorted(worst, key=lambda q: -q[0])[:4]]))
def mean(k): L = [s for s in score.values() if not s['hold']]; return round(float(np.mean([k(s) for s in L])), 3)
total = dict(silhouette=mean(lambda s: s['iou']['all']), hair=mean(lambda s: s['iou']['hair']), face=mean(lambda s: s['iou']['face']), eye=mean(lambda s: s['iou']['eye']), edge=mean(lambda s: s['all']['mean']), face_edge=mean(lambda s: s['face']['mean']), **({'depth': mean(lambda s: s['depth']['all']), 'face_depth': mean(lambda s: s['depth']['face'])} if NET else {}))
json.dump(dict(total=total, views=score), open(f'{out}/score.json', 'w'), indent=1, ensure_ascii=False); log = f'{out}/../rounds.json'; R = json.load(open(log)) if os.path.exists(log) else []; R.append(dict(at=time.strftime('%F %T'), out=os.path.basename(os.path.normpath(out)), **total)); json.dump(R, open(log, 'w'), indent=1)
print('รวม', total)
for n, s in score.items(): print(f"{n}{'*' if s['hold'] else ' '} IoU {s['iou']}  ขอบ {s['all']['mean']}% {s['all']['sides']}\n      หน้า {s['face']['mean']}% {s['face']['sides']}" + (f"  ลึก {s['depth']}" if NET else ''))
