"""Usage: python3 tools/athlete/build_athlete.py src/components/athlete/athleteData.ts  (needs numpy)
Build a rigged ITF athlete (body + dobok + belt + hair) from MakeHuman CC0 assets.
Output: src/components/athlete/athleteData.ts (base64 quantised buffers, loaded without GLTFLoader)."""
import json, base64, sys, numpy as np
from mh_load import load_obj, target, D
OUT = sys.argv[1]
V, F, G = load_obj()
F = np.array(F); G = np.array(G)
# ---- shape: young athletic male
for t, w in [('caucasian-male-young', 0.75), ('asian-male-young', 0.25), ('universal-male-young-maxmuscle-averageweight', 0.45),
             ('universal-male-young-averagemuscle-minweight', 0.35), ('torso-vshape-incr', 0.35)]:
    i, d = target(t); V[i] += w * d
sk = json.load(open(D + 'default.mhskel')); W = json.load(open(D + 'default_weights.mhw'))['weights']
JP = {k: V[v].mean(0) for k, v in sk['joints'].items()}
# metres, feet on the floor, height 1.76
body_v = np.unique(F[G == 'body'].ravel())
y0 = V[body_v, 1].min(); s = 1.76 / (V[body_v, 1].max() - y0)
def M(p): p = np.array(p, float); q = (p - [0, y0, 0]) * s; return q
V = M(V); JP = {k: M(v) for k, v in JP.items()}
cx = 0.0
# ---- reduced skeleton
bones = sk['bones']
keep = ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head']
for sd in 'LR':
    keep += [b + '.' + sd for b in ['pelvis', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'clavicle', 'shoulder01',
                                     'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist']]
    keep += ['finger%d-%d.%s' % (f, j, sd) for f in range(1, 6) for j in range(1, 4)]
keepset = set(keep)
def kept_anc(b):
    while b not in keepset: b = bones[b]['parent']
    return b
def kparent(b):
    p = bones[b]['parent']
    return None if p is None else kept_anc(p)
# order parent-first
order = []
def add(b):
    if b in order: return
    p = kparent(b)
    if p: add(p)
    order.append(b)
for b in keep: add(b)
bi = {b: i for i, b in enumerate(order)}
nb = len(order)
# weights
NV = len(V); Wm = np.zeros((NV, nb))
for b, lst in W.items():
    k = bi[kept_anc(b)]
    for v, w in lst: Wm[v, k] += w
# ---- mesh helpers
def tris(quads): return np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
def vnormals(P, T):
    n = np.zeros_like(P); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], fn)
    return n / np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None]
bodyQ = F[G == 'body']
bodyN = vnormals(V, tris(bodyQ))
dom = Wm.argmax(1)
def region_of(bname):
    if bname in ('head', 'neck01', 'neck02', 'neck03'): return 'head'
    if any(bname.startswith(p) for p in ('finger', 'wrist', 'lowerarm', 'upperarm', 'shoulder', 'clavicle')): return 'arms'
    if any(bname.startswith(p) for p in ('foot', 'lowerleg', 'upperleg', 'pelvis')): return 'legs'
    return 'body'
vreg = np.array([region_of(order[d]) for d in dom])
J = lambda b: JP[b + '____head']
ankleY = J('foot.L')[1]; wristL = J('wrist.L'); wristR = J('wrist.R')
mid = V[body_v][np.abs(V[body_v, 0]) < 0.002]; crotchY = mid[:, 1][mid[:, 1] > 0.5].min()
neckY = J('neck01')[1]
waistY = J('spine04')[1] + 0.035
eyeL = V[np.unique(F[G == 'helper-l-eye'].ravel())].mean(0)
print('crotch', crotchY, 'neck', neckY, 'waist', waistY, 'ankle', ankleY, 'eye', eyeL, file=sys.stderr)
P = V
# distance from wrist along forearm (to cut sleeves)
def near_wrist(i):
    for wr, el in ((wristL, J('lowerarm01.L')), (wristR, J('lowerarm01.R'))):
        d = wr - el; d = d / np.linalg.norm(d)
        t = np.dot(P[i] - wr, d)
        if np.linalg.norm(P[i] - wr) < 0.16 and t > -0.035: return True
    return False
NW = np.array([near_wrist(i) for i in range(NV)])
chestZ = J('spine01')[2]
def in_vneck(i):
    p = P[i]
    if p[2] < chestZ + 0.02 or bodyN[i][2] < 0.3: return False
    apex = neckY - 0.20
    return p[1] > apex and abs(p[0]) < (p[1] - apex) * 0.55
VN = np.array([in_vneck(i) for i in range(NV)])
sleeve = (vreg == 'arms') & ~np.array([order[d].startswith(('finger', 'wrist')) for d in dom])
jacketV = ((vreg == 'body') | sleeve | ((vreg == 'legs') & (P[:, 1] > crotchY - 0.02) & (np.abs(P[:, 0]) > 0.0))) & ~NW & ~VN & (P[:, 1] < neckY + 0.035)
jacketV &= (P[:, 1] > crotchY - 0.03)
pantsV = ((vreg == 'legs') | (vreg == 'body')) & (P[:, 1] > ankleY + 0.035) & (P[:, 1] < waistY + 0.03)
def face_sel(mask): return bodyQ[mask[bodyQ].all(1)]
jacketQ = face_sel(jacketV); pantsQ = face_sel(pantsV)
# offsets (loose cloth): grow towards cuffs
def off_jacket(i):
    p = P[i]
    if sleeve[i]:
        sh = J('upperarm01.L') if p[0] > 0 else J('upperarm01.R'); wr = wristL if p[0] > 0 else wristR
        t = np.clip(np.linalg.norm(p - sh) / np.linalg.norm(wr - sh), 0, 1)
        return 0.011 + 0.02 * t
    return 0.014 + 0.012 * np.clip((waistY - p[1]) / 0.2, 0, 1)
def off_pants(i):
    p = P[i]
    t = np.clip((waistY - p[1]) / (waistY - ankleY), 0, 1)
    return 0.013 + 0.028 * t
def shell(Q, offf, smooth=2, snap=None):
    vs = np.unique(Q.ravel()); m = {v: k for k, v in enumerate(vs)}
    T = np.vectorize(m.get)(tris(Q))
    n = vnormals(P[vs], T)
    # smooth normals a bit so offsets are not spiky
    for _ in range(smooth):
        acc = np.zeros_like(n)
        for k in range(3):
            for j in range(3): np.add.at(acc, T[:, k], n[T[:, j]])
        n = acc / np.linalg.norm(acc, axis=1)[:, None]
    off = np.array([offf(v) for v in vs])
    pos = P[vs] + n * off[:, None]
    # rim at open boundaries: connect to the body
    from collections import Counter
    e = Counter()
    for a, b, c in T:
        for x, y in ((a, b), (b, c), (c, a)): e[(min(x, y), max(x, y))] += 1
    edges = [k for k, c in e.items() if c == 1]
    # orientation: find directed edge in triangles
    dirE = {}
    for a, b, c in T:
        for x, y in ((a, b), (b, c), (c, a)): dirE[(x, y)] = True
    if snap is not None:
        bv = set(x for ed in edges for x in ed)
        for z in bv:
            pos[z] = snap(vs[z], pos[z])
    rimP = [];rimSrc = [];rimT = []
    base = len(vs)
    inner = {}
    for x, y in edges:
        if (x, y) not in dirE: x, y = y, x
        for z in (x, y):
            if z not in inner:
                inner[z] = base + len(rimP); rimP.append(pos[z] - n[z] * (offf(vs[z]) - 0.003)); rimSrc.append(vs[z])
        rimT += [[y, x, inner[x]], [y, inner[x], inner[y]]]
    allP = np.concatenate([pos, np.array(rimP).reshape(-1, 3)])
    src = np.concatenate([vs, np.array(rimSrc, int)])
    allT = np.concatenate([T, np.array(rimT, int).reshape(-1, 3)])
    shell.last = dict(pos=pos, src=vs, n=n, edges=edges, dirE=dirE)
    return allP, src, allT
parts = []
def add_part(name, region, mat, pos, src, T, color=None, weights=None):
    parts.append(dict(name=name, region=region, mat=mat, pos=pos, src=src, T=T, color=color, weights=weights))
def snap_jacket(i, q):
    p = P[i]; q = q.copy()
    if sleeve[i]:
        for wr, el in ((wristL, J('lowerarm01.L')), (wristR, J('lowerarm01.R'))):
            if np.linalg.norm(p - wr) < 0.2:
                d = (wr - el) / np.linalg.norm(wr - el); t = np.dot(q - wr, d) + 0.04
                q -= d * t
        return q
    if p[1] < crotchY + 0.06: q[1] = crotchY - 0.03; return q
    if p[2] > chestZ + 0.0 and p[1] > neckY - 0.22:
        apex = neckY - 0.20; w = max(0.0, (q[1] - apex) * 0.55)
        q[0] = np.sign(q[0] if q[0] != 0 else 1) * w; return q
    return q
jp, js, jt = shell(jacketQ, off_jacket, snap=snap_jacket)
def subset(pos, src, T, keepT):
    T = T[keepT]; u = np.unique(T.ravel()); m = np.full(len(pos), -1); m[u] = np.arange(len(u))
    return pos[u], src[u], m[T]
slv = sleeve[js][jt].sum(1) >= 2
# below the belt the jacket is replaced by the longer skirt built further down
lowT = jp[jt][:, :, 1].max(1) < waistY - 0.05
add_part('jacket', 'body', 'cloth', *subset(jp, js, jt, ~slv & ~lowT))
add_part('sleeves', 'arms', 'cloth', *subset(jp, js, jt, slv))
# collar band: smooth folded collar along the neck opening (hides the faceted cut)
L_ = shell.last
from collections import defaultdict
adj = defaultdict(set)
for x, y in L_['edges']:
    if all(P[L_['src'][z]][1] > neckY - 0.26 and not sleeve[L_['src'][z]] for z in (x, y)):
        adj[x].add(y); adj[y].add(x)
seen = set(); comps = []
for v0 in adj:
    if v0 in seen: continue
    st = [v0]; c = []
    while st:
        v = st.pop()
        if v in seen: continue
        seen.add(v); c.append(v); st += list(adj[v])
    comps.append(c)
def walk(c):
    ends = [v for v in c if len(adj[v]) == 1] or [c[0]]
    lp = [ends[0]]; vis = {ends[0]}
    while True:
        nx = [w for w in adj[lp[-1]] if w not in vis]
        if not nx: break
        w = min(nx, key=lambda w: np.linalg.norm(L_['pos'][w] - L_['pos'][lp[-1]])); lp.append(w); vis.add(w)
    return lp
chains = [walk(c) for c in comps if len(c) > 4]
loop = chains.pop(0)
while chains:
    e = L_['pos'][loop[-1]]
    k, rev = min(((k, r) for k in range(len(chains)) for r in (0, 1)), key=lambda kr: np.linalg.norm(L_['pos'][chains[kr[0]][-1 if kr[1] else 0]] - e))
    c = chains.pop(k); loop += c[::-1] if rev else c
nbr = adj
print('collar loop', len(loop), len(nbr), file=sys.stderr)
cp = L_['pos'][loop].copy(); cn = L_['n'][loop].copy(); csrc = L_['src'][loop]
for _ in range(30): cp = 0.5 * cp + 0.25 * (np.roll(cp, 1, 0) + np.roll(cp, -1, 0))
for _ in range(10): cn = 0.5 * cn + 0.25 * (np.roll(cn, 1, 0) + np.roll(cn, -1, 0))
cn /= np.linalg.norm(cn, axis=1)[:, None]
_SP = L_['pos']
def _nd(q): return np.min(np.linalg.norm(_SP - q, axis=1))
WID = 0.042; THK = 0.008
colP = []; colT = []; colS = []
m = len(cp)
for k in range(m):
    t = cp[(k + 1) % m] - cp[k - 1]; t /= np.linalg.norm(t)
    b = np.cross(cn[k], t); b /= np.linalg.norm(b)
    if _nd(cp[k] + b * 0.03) > _nd(cp[k] - b * 0.03): b = -b
    for w, o in ((-0.012, 0.003), (0.012, THK), (WID, 0.002)):
        colP.append(cp[k] + b * w + cn[k] * o); colS.append(csrc[k])
for k in range(m):
    a0 = k * 3; b0 = ((k + 1) % m) * 3
    for j in range(2):
        colT += [[a0 + j, b0 + j, b0 + j + 1], [a0 + j, b0 + j + 1, a0 + j + 1]]
add_part('collar', 'body', 'cloth', np.array(colP), np.array(colS), np.array(colT))
def snap_pants(i, q):
    q = q.copy()
    if P[i][1] < 0.3: q[1] = ankleY + 0.035
    return q
pp, ps, pt = shell(pantsQ, off_pants, snap=snap_pants)
add_part('pants', 'legs', 'cloth', pp, ps, pt)
# split the jacket's sleeves into the "arms" region
# skin: keep faces not fully hidden by clothes
hidden = (jacketV & ~sleeve) | sleeve | pantsV
hiddenDeep = np.zeros(NV, bool)
# a skin face is dropped if all its verts are covered and at least 2.5cm away from any cloth boundary
covered = jacketV | pantsV
skinQ = bodyQ[~covered[bodyQ].all(1)]
# keep a ring of covered skin near the boundaries (avoid gaps)
bnd = np.zeros(NV, bool)
for q in bodyQ:
    c = covered[q]
    if c.any() and not c.all(): bnd[q] = True
for _ in range(2):
    nb_ = bnd.copy()
    for q in bodyQ:
        if bnd[q].any(): nb_[q] = True
    bnd = nb_
skinQ = bodyQ[(~covered[bodyQ].all(1)) | bnd[bodyQ].any(1)]
def plain(Q):
    vs = np.unique(Q.ravel()); m = {v: k for k, v in enumerate(vs)}
    return P[vs].copy(), vs, np.vectorize(m.get)(tris(Q))
# hair: scalp faces of the head, offset
hc = J('head') + np.array([0, 0.09, 0])
def scalp(i):
    p = P[i]
    if vreg[i] != 'head': return False
    dy = p[1] - eyeL[1]
    if p[2] > eyeL[2] - 0.05:  # face side: hairline ~6.5cm above the eyes, lower at the temples
        return dy > (0.065 if abs(p[0]) < 0.045 else 0.035)
    if p[2] > eyeL[2] - 0.09: return dy > 0.02  # above the ears
    return dy > -0.055  # back of the head
    return False
SC = np.array([scalp(i) for i in range(NV)])
def hair_strength(i):
    p = P[i]
    if vreg[i] != 'head': return 0.0
    dy = p[1] - eyeL[1]
    if p[2] > eyeL[2] - 0.05: th = 0.065 if abs(p[0]) < 0.045 else 0.035
    elif p[2] > eyeL[2] - 0.09: th = 0.02
    else: th = -0.055
    return float(np.clip((dy - th) / 0.018 + 0.5, 0, 1))
HS = np.array([hair_strength(i) for i in range(NV)])
SC = HS > 0.98
# skin colours (vertex colours): brows + lips + painted hair
SKIN = np.array([224, 172, 138]); HAIRC = np.array([43, 32, 25]); BROW = np.array([70, 50, 38]); LIP = np.array([196, 128, 112])
for reg in ('head', 'arms', 'legs', 'body'):
    Q = skinQ[np.array([vreg[q].tolist().count(reg) >= 2 for q in skinQ])]
    if reg == 'body':  # small skin bits of the torso (v-neck): head region
        pass
    if len(Q) == 0: continue
    pos, vs, T = plain(Q)
    col = np.tile(SKIN, (len(vs), 1)).astype(float)
    if reg in ('head', 'body'):
        for k, v in enumerate(vs):
            p = P[v]; dx = abs(p[0]); dy = p[1] - eyeL[1]
            if p[2] > eyeL[2] - 0.01 and 0.011 < dy < 0.02 and 0.012 < dx < 0.052 - dy * 0.6: col[k] = col[k] * 0.3 + BROW * 0.7
            if p[2] > eyeL[2] + 0.0 and -0.073 < dy < -0.06 and dx < 0.022: col[k] = col[k] * 0.4 + LIP * 0.6
            col[k] = col[k] * (1 - HS[v]) + HAIRC * HS[v]
    add_part('skin_' + reg, 'head' if reg == 'body' else reg, 'skin', pos, vs, T, color=col.astype(np.uint8))
# eyes
for sd in ('l', 'r'):
    Q = F[G == 'helper-%s-eye' % sd]
    pos, vs, T = plain(Q)
    c = pos.mean(0); col = np.zeros((len(vs), 3))
    for k in range(len(vs)):
        d = pos[k] - c; d /= np.linalg.norm(d)
        col[k] = [25, 20, 18] if d[2] > 0.93 else ([95, 70, 50] if d[2] > 0.82 else [240, 238, 232])
    add_part('eye_' + sd, 'head', 'eye', pos, vs, T, color=col.astype(np.uint8))
SCe = SC.copy()
for q in bodyQ:
    if not SC[q].all(): SCe[q] = False
hairQ = bodyQ[SCe[bodyQ].all(1)]
hoff = lambda i: 0.004 + 0.009 * np.clip((P[i][1] - eyeL[1] - 0.04) / 0.1, 0, 1)
hp, hs, ht = shell(hairQ, hoff, smooth=3, snap=lambda i, q: P[i] + (q - P[i]) * 0.15)
add_part('hair', 'head', 'hair', hp, hs, ht)
# ---- belt: band around the jacket at waist height, knot + tails in front
beltY = waistY - 0.03
JP_ = jp[:len(np.unique(jacketQ.ravel()))]
_src = np.unique(jacketQ.ravel())
ring = JP_[(np.abs(JP_[:, 1] - beltY) < 0.03) & ~sleeve[_src] & (np.abs(JP_[:, 0]) < 0.22)]
ctr = np.array([0, beltY, np.median(ring[:, 2])])
N = 48; rad = []
for a in np.linspace(0, 2 * np.pi, N, endpoint=False):
    d = np.array([np.sin(a), 0, np.cos(a)])
    rel = ring - ctr; proj = rel @ d
    ang = np.abs(np.arctan2(rel[:, 0], rel[:, 2]) - np.arctan2(d[0], d[2]))
    ang = np.minimum(ang, 2 * np.pi - ang)
    sel = ang < 0.25
    rad.append(np.percentile(proj[sel], 85) if sel.any() else 0.15)
rad = np.array(rad)
for _ in range(4): rad = (np.roll(rad, 1) + rad + np.roll(rad, -1)) / 3
rad += 0.004
bp = []; bt = []
H = 0.045; TH = 0.007
def quad(a, b, c, d): bt.extend([[a, b, c], [a, c, d]])
for k, a in enumerate(np.linspace(0, 2 * np.pi, N, endpoint=False)):
    d = np.array([np.sin(a), 0, np.cos(a)])
    for r, y in ((rad[k] + TH, H / 2), (rad[k] + TH, -H / 2), (rad[k], -H / 2), (rad[k], H / 2)):
        bp.append(ctr + d * r + [0, y, 0])
for k in range(N):
    a = k * 4; b = ((k + 1) % N) * 4
    for j in range(4): quad(a + j, b + j, b + (j + 1) % 4, a + (j + 1) % 4)
def box(c, ex, ey, ez, rot=0.0):
    base = len(bp); cr, sr = np.cos(rot), np.sin(rot)
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1):
                v = np.array([x * ex, y * ey, z * ez]); v = np.array([v[0] * cr - v[1] * sr, v[0] * sr + v[1] * cr, v[2]])
                bp.append(c + v)
    I = lambda x, y, z: base + x * 4 + y * 2 + z
    for f in [(I(0,0,0),I(0,0,1),I(0,1,1),I(0,1,0)), (I(1,0,0),I(1,1,0),I(1,1,1),I(1,0,1)), (I(0,0,0),I(1,0,0),I(1,0,1),I(0,0,1)),
              (I(0,1,0),I(0,1,1),I(1,1,1),I(1,1,0)), (I(0,0,0),I(0,1,0),I(1,1,0),I(1,0,0)), (I(0,0,1),I(1,0,1),I(1,1,1),I(0,1,1))]:
        quad(*f)
front = ctr + np.array([0, 0, rad[0] + TH])
box(front + [0, 0, 0.012], 0.03, 0.028, 0.012)
for sgn in (-1, 1):
    box(front + [sgn * 0.035, -0.115, 0.01], 0.021, 0.1, 0.0045, rot=sgn * 0.22)
bp = np.array(bp); bt = np.array(bt)
# belt skin: rigid to root/spine05 blend
bw = np.zeros((len(bp), nb)); bw[:, bi['root']] = 0.7; bw[:, bi['spine05']] = 0.3
add_part('belt', 'body', 'belt', bp, None, bt, weights=bw)
# ---- jacket skirt: the ITF dobok jacket reaches mid-thigh (reference photos), so extend it below the
# shell jacket (which ends at the crotch) with a loose tube around both legs. Its lower band is drawn black
# by the shader in rig.ts (dan dobok hem trim).
skTop = waistY - 0.03; skBot = crotchY - 0.19
legP = P[body_v][~sleeve[body_v] & (vreg[body_v] != 'arms')]; NS = 64; rows = np.linspace(skTop, skBot, 14)
skp = []; skw = []
for r, y in enumerate(rows):
    sl = legP[np.abs(legP[:, 1] - y) < 0.02]
    c = np.array([0, y, np.median(sl[:, 2])])
    t = (skTop - y) / (skTop - skBot)
    rad = []
    for a in np.linspace(0, 2 * np.pi, NS, endpoint=False):
        d = np.array([np.sin(a), 0, np.cos(a)])
        rad.append(np.percentile((sl - c) @ d, 99))
    rad = np.array(rad)
    for _ in range(6): rad = (np.roll(rad, 1) + rad + np.roll(rad, -1)) / 3
    rad += 0.006 + 0.05 * t ** 0.8
    for k, a in enumerate(np.linspace(0, 2 * np.pi, NS, endpoint=False)):
        d = np.array([np.sin(a), 0, np.cos(a)]); q = c + d * rad[k]
        skp.append(q)
        w = np.zeros(nb); sd = 'L' if q[0] > 0 else 'R'
        tl = np.clip((crotchY + 0.02 - y) / (crotchY + 0.02 - skBot), 0, 1)
        lw = tl * 0.75 * np.clip(abs(q[0]) / 0.1, 0, 1)
        w[bi['root']] = 1 - lw; w[bi['upperleg01.' + sd]] = lw * 0.6; w[bi['upperleg02.' + sd]] = lw * 0.4
        skw.append(w)
skt = []
for r in range(len(rows) - 1):
    for k in range(NS):
        a = r * NS + k; b = r * NS + (k + 1) % NS; c_ = a + NS; d_ = b + NS
        skt += [[a, c_, d_], [a, d_, b]]
add_part('skirt', 'body', 'cloth', np.array(skp), None, np.array(skt), weights=np.array(skw))
# ---- normals, weights, pack
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
lo = np.min([p['pos'].min(0) for p in parts], 0) - 0.01; hi = np.max([p['pos'].max(0) for p in parts], 0) + 0.01
out = dict(bounds=[lo.round(4).tolist(), hi.round(4).tolist()], bones=[], parts=[])
for b in order:
    h = JP[bones[b]['head']]; t = JP[bones[b]['tail']]
    out['bones'].append(dict(name=b, parent=bi[kparent(b)] if kparent(b) else -1, head=h.round(5).tolist(), tail=t.round(5).tolist()))
tot = 0
for p in parts:
    pos, T = p['pos'], p['T']
    n = vnormals(pos, T)
    w = p['weights'] if p['weights'] is not None else Wm[p['src']]
    top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1)
    tw = tw / np.maximum(1e-9, tw.sum(1))[:, None]
    q = np.round(tw * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    qp = np.round((pos - lo) / (hi - lo) * 65535).astype(np.uint16)
    qn = np.round(n * 127).astype(np.int8)
    e = dict(name=p['name'], region=p['region'], mat=p['mat'], count=len(pos), pos=b64(qp), nrm=b64(qn), idx=b64(T.astype(np.uint16)),
             ji=b64(top.astype(np.uint8)), jw=b64(q.astype(np.uint8)))
    if p['color'] is not None: e['col'] = b64(p['color'].astype(np.uint8))
    out['parts'].append(e); tot += len(pos)
    print(p['name'], len(pos), len(T), file=sys.stderr)
# dimensions for the pose engine
def dist(a, b): return float(np.linalg.norm(J(a) - J(b)))
hipC = (J('upperleg01.L') + J('upperleg01.R')) / 2
fist = (J('finger3-1.L') + J('finger2-1.L')) / 2
dims = dict(thigh=dist('upperleg01.L', 'lowerleg01.L'), shin=dist('lowerleg01.L', 'foot.L'), ankle=float(J('foot.L')[1]),
            hipHalf=float(J('upperleg01.L')[0]), hipY=float(hipC[1]), neckAboveHip=float(J('neck01')[1] - hipC[1]),
            shoulderHalf=float(J('upperarm01.L')[0]), shoulderBelowNeck=float(J('neck01')[1] - J('upperarm01.L')[1]),
            upperArm=dist('upperarm01.L', 'lowerarm01.L'), foreArm=dist('lowerarm01.L', 'wrist.L'),
            fist=float(np.linalg.norm(fist - J('wrist.L'))) * 0.75, footFwd=float(np.mean(V[body_v][(vreg[body_v] == 'legs') & (V[body_v, 1] < 0.03) & (V[body_v, 0] > 0), 2]) - J('foot.L')[2]),
            headAboveNeck=float(eyeL[1] - J('neck01')[1]))
out['dims'] = {k: round(v, 4) for k, v in dims.items()}
print('total verts', tot, dims, file=sys.stderr)
with open(OUT, 'w') as f:
    f.write('// Generated by tools/build_athlete.py from MakeHuman CC0 assets (base mesh, default rig, weights, targets).\n')
    f.write('// Do not edit by hand. License: CC0 (https://github.com/makehumancommunity/makehuman).\n')
    f.write('/* eslint-disable */\nconst data = ' + json.dumps(out, separators=(',', ':')) + ' as const;\nexport default data;\n')
