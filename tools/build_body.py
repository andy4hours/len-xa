# Tạo assets/body.bin + body.json từ lưới cơ thể MakeHuman (CC0).
# Dùng: python tools/build_body.py <thư mục chứa các tệp MakeHuman> assets
import sys, json, os, re, numpy as np
from mh import load
V, F, B, J, W = load(); out = sys.argv[2]
H = lambda b: J[B[b]['head']]; nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
NAMES = ['pelvis', 'abd', 'chest', 'neck', 'head', 'clavR', 'clavL', 'uaR', 'uaL', 'faR', 'faL', 'hdR', 'hdL', 'thR', 'thL', 'shR', 'shL', 'ftR', 'ftL', 'toR', 'toL', 'twR', 'twL', 'usR', 'usL']
I = {n: i for i, n in enumerate(NAMES)}
def owner(b):
    s = 'L' if b.endswith('.L') else 'R'; r = lambda p: b.startswith(p)
    if r('root') or r('pelvis'): return 'pelvis'
    if r('spine05') or r('spine04') or r('spine03'): return 'abd'
    if r('spine') or r('breast'): return 'chest'
    if r('neck'): return 'neck'
    if r('clavicle') or r('shoulder'): return 'clav' + s
    if r('upperarm01'): return 'us' + s
    if r('upperarm02'): return 'ua' + s
    if r('lowerarm01'): return 'fa' + s
    if r('lowerarm02'): return 'tw' + s
    if r('wrist') or r('finger') or r('metacarpal'): return 'hd' + s
    if r('upperleg'): return 'th' + s
    if r('lowerleg'): return 'sh' + s
    if r('foot'): return 'ft' + s
    if r('toe'): return 'to' + s
    return 'head'
n = len(V); w = np.zeros((n, len(NAMES))); fing = {}
for b, l in W.items():
    if not l: continue
    a = np.array(l); np.add.at(w[:, I[owner(b)]], a[:, 0].astype(int), a[:, 1])
    if b.startswith('finger'): fing[b] = (a[:, 0].astype(int), a[:, 1])
w /= w.sum(1, keepdims=True) + 1e-9
P = V.copy(); N2 = None
heads = {'pelvis': (H('upperleg01.L') + H('upperleg01.R')) / 2, 'abd': H('spine04'), 'chest': H('spine02'), 'neck': H('neck01'), 'head': H('head')}
for s in 'RL':
    heads |= {'clav' + s: H('clavicle.' + s), 'us' + s: H('upperarm01.' + s), 'ua' + s: H('upperarm01.' + s), 'fa' + s: H('lowerarm01.' + s), 'tw' + s: H('lowerarm01.' + s), 'hd' + s: H('wrist.' + s), 'th' + s: H('upperleg01.' + s), 'sh' + s: H('lowerleg01.' + s), 'ft' + s: H('foot.' + s), 'to' + s: H('toe1-1.' + s) * [1, 1, 1] + [0, 0, 0]}
# --- nắm tay: gập ngón quanh trục vuông góc với hướng ngón, về phía lòng bàn tay
G = P.copy(); hand = {}
def rotm(ax, a): x, y, z = ax; c, s = np.cos(a), np.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
for s in 'RL':
    wr = H('wrist.' + s); idx, mid, pin = (H(f'finger{k}-1.{s}') for k in (2, 3, 5)); d = nrm(mid - wr); side = nrm(idx - pin)
    palm = nrm(np.cross(d, side)) * (1 if s == 'L' else -1)
    tip = J[B[f'finger3-3.{s}']['tail']]
    if np.dot(tip - mid, palm) < 0: palm = -palm
    hand[s] = dict(d=d, palm=palm, k=(idx + pin) / 2)
    acc = np.zeros_like(P); tot = np.zeros(n)
    for k in range(1, 6):
        js = [H(f'finger{k}-{q}.{s}') for q in (1, 2, 3)]; M, t = np.eye(3), np.zeros(3)
        for q in (1, 2, 3):
            fd = nrm((js[q] if q < 3 else J[B[f'finger{k}-3.{s}']['tail']]) - js[q - 1])
            ax = nrm(np.cross(fd, palm)) if k > 1 else nrm(np.cross(fd, nrm(palm * .6 - side * .8)))
            R = rotm(ax, np.radians([(25, 35, 40), (62, 78, 45)][k > 1][q - 1])); c = js[q - 1]
            t = M @ (c - R @ c) + t; M = M @ R
            vi, vw = fing[f'finger{k}-{q}.{s}']; acc[vi] += vw[:, None] * (V[vi] @ M.T + t); tot[vi] += vw
    G += acc - V * tot[:, None]
# --- đầu trơn dạng mannequin
hw = w[:, I['head']]; hc = np.array([0, .797, .066]); rad = np.array([.076, .122, .098])
def ovoid(d):
    q = d / (np.abs(d / rad) ** 2.4).sum(1, keepdims=True) ** (1 / 2.4); t = np.clip(-q[:, 1] / rad[1], 0, 1)
    q = q.copy(); q[:, 0] *= 1 - .22 * t ** 1.8; q[:, 2] = np.where(q[:, 2] < 0, q[:, 2] * (1 - .35 * t), q[:, 2] * (1 - .12 * t)) + .012 * t; return q
d0 = nrm(P - hc); m = np.clip((hw - .35) / .5, 0, 1); m = m * m * (3 - 2 * m); hq = hc + ovoid(d0)
G += (hq - P) * m[:, None]; P = P + (hq - P) * m[:, None]
# --- chỉnh tỉ lệ khớp cho trùng khung xương 2D
L = dict(th=.44, sh=.42, to=.50, ua=.29, fa=.26); hip = heads['pelvis']; k = L['to'] / (H('upperarm01.L')[1] - hip[1])
nh, S = {}, {}
def seg(b, a, c, ln): u = nrm(heads[c] - heads[a]); S[b] = np.eye(3) + (ln / np.linalg.norm(heads[c] - heads[a]) - 1) * np.outer(u, u)
Y = np.diag([1, k, 1]); 
for b in ('pelvis', 'abd', 'chest'): S[b] = Y; nh[b] = hip + Y @ (heads[b] - hip)
for b in ('neck', 'head', 'clavR', 'clavL'): S[b] = np.eye(3)
nh['neck'] = nh['chest'] + Y @ (heads['neck'] - heads['chest']); nh['head'] = nh['neck'] + heads['head'] - heads['neck']
for s in 'RL':
    c = 'clav' + s; nh[c] = nh['chest'] + Y @ (heads[c] - heads['chest'])
    for a, b, e, ln in (('ua', 'ua', 'fa', L['ua']), ('fa', 'fa', 'hd', L['fa']), ('th', 'th', 'sh', L['th']), ('sh', 'sh', 'ft', L['sh'])): seg(a + s, b + s, e + s, ln)
    S['us' + s] = S['ua' + s]; S['tw' + s] = S['fa' + s]; S['hd' + s] = S['ft' + s] = S['to' + s] = np.eye(3)
    nh['ua' + s] = nh['us' + s] = nh[c] + heads['ua' + s] - heads[c] + [0, (hip + Y @ (heads['ua' + s] - hip))[1] - (nh[c] + heads['ua' + s] - heads[c])[1], 0]
    S[c] = np.diag([1, 1, 1]); nh['th' + s] = heads['th' + s]
    for a, b in (('ua', 'fa'), ('fa', 'hd'), ('th', 'sh'), ('sh', 'ft')): nh[b + s] = nh[a + s] + S[a + s] @ (heads[b + s] - heads[a + s])
    nh['tw' + s] = nh['fa' + s]; nh['to' + s] = nh['ft' + s] + heads['to' + s] - heads['ft' + s]
def bake(X): return sum(w[:, [i]] * (nh[b] + (X - heads[b]) @ S[b].T) for b, i in I.items())
P, G = bake(P), bake(G)
body = np.unique(np.concatenate([np.array(f) for f in F])); mp = -np.ones(n, int); mp[body] = np.arange(len(body))
T = np.array([t for f in F for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])]) if all(len(f) == 4 for f in F) else np.array([t for f in F for t in [[f[0], f[i], f[i + 1]] for i in range(1, len(f) - 1)]])
# bỏ các mặt suy biến bên trong miệng, mắt sau khi làm trơn đầu
def normals(X):
    N = np.zeros_like(X); a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; f = np.cross(b - a, c - a)
    for i in range(3): np.add.at(N, T[:, i], f)
    return nrm(N)
e = 1e-3; hn = nrm(np.sign(d0) * np.abs(d0 / rad) ** 1.4 / rad); hmask = m[:, None]
Np = nrm(normals(P) * (1 - hmask) + hn * hmask); Ng = nrm(normals(G) * (1 - hmask) + hn * hmask)
P, G, Np, Ng, w = P[body], G[body], Np[body], Ng[body], w[body]; T = mp[T]
top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True); tq = np.round(tw * 255).astype(int); tq[:, 0] += 255 - tq.sum(1)
q = lambda X: np.round(X / 1.2 * 32767).astype('<i2'); pad = lambda A, c: np.hstack([A, np.full((len(A), c), 0, A.dtype)])
nq = lambda X: pad(np.round(X * 127).astype('i1'), 1)
blob = b''.join(x.tobytes() for x in (pad(q(P), 1), pad(q(G), 1), nq(Np), nq(Ng), top.astype('u1'), tq.astype('u1'), T.astype('<u2')))
os.makedirs(out, exist_ok=True); open(os.path.join(out, 'body.bin'), 'wb').write(blob)
r = lambda v: [round(float(x), 4) for x in v]
json.dump(dict(nv=len(P), ni=T.size, scale=1.2, bones=NAMES, heads=[r(nh[b]) for b in NAMES], hand={s: {k: r(v) for k, v in h.items()} for s, h in hand.items()}), open(os.path.join(out, 'body.json'), 'w'))
print(len(P), T.size // 3, len(blob), {b: r(nh[b]) for b in ('pelvis','neck','head','uaL','faL','hdL','thL','shL','ftL','toL')}, {s: {k: r(v) for k, v in h.items()} for s, h in hand.items()}, P.min(0), P.max(0))
