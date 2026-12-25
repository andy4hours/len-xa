# Tạo assets/body.bin + body.json từ lưới cơ thể MakeHuman (CC0).
# Dùng: python tools/build_body.py <thư mục chứa các tệp MakeHuman> assets
import sys, json, os, re, numpy as np; sys.stdout.reconfigure(encoding='utf8')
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
# --- bàn tay: P = xoè phẳng để chống, G = ngón ôm khít một thanh tròn bán kính RB
RB, FT = .0185, .0098
G = P.copy(); hand = {}
def rotm(ax, a): x, y, z = ax; c, s = np.cos(a), np.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
def segpt(p, a, b): t = np.clip(np.dot(p - a, b - a) / np.dot(b - a, b - a), 0, 1); return np.linalg.norm(a + t * (b - a) - p)
for s in 'RL':
    wr = H('wrist.' + s); idx, mid, pin = (H(f'finger{k}-1.{s}') for k in (2, 3, 5)); d = nrm(mid - wr)
    palm = nrm(np.cross(d, nrm(idx - pin)))
    if np.dot(J[B[f'finger3-3.{s}']['tail']] - mid, palm) < 0: palm = -palm
    side = nrm(np.cross(d, palm)); thumb = np.sign(np.dot(idx - pin, side)); loc = lambda x: np.stack([(x - wr) @ d, (x - wr) @ palm, (x - wr) @ side], -1)
    fv = np.zeros(n)
    for b, (vi, vw) in fing.items():
        if b.endswith(s): fv[vi] += vw
    q = loc(V); pal = (w[:, I['hd' + s]] > .95) & (fv < .3) & (np.abs(q[:, 2]) < .035)
    m3 = loc(mid[None])[0]; cd = m3[0] - .012; cp = np.quantile(q[pal & (np.abs(q[:, 0] - cd) < RB), 1], .97) + RB + .0005; flat = float(np.quantile(q[pal, 1], .96))
    def pose(mode):
        acc, tot, joints = np.zeros_like(P), np.zeros(n), {}
        for k in range(2, 6):
            js = [H(f'finger{k}-{i}.{s}') for i in (1, 2, 3)] + [J[B[f'finger{k}-3.{s}']['tail']]]; M, t = np.eye(3), np.zeros(3); cur = [js[0]]
            for i in range(3):
                a, b0 = cur[i], M @ js[i + 1] + t; fd = nrm(b0 - a); ax = nrm(np.cross(d, palm)); best = 0
                if mode == 'grip':
                    c = wr + cd * d + cp * palm + side * np.dot(a - wr, side); need = RB + FT; best = 0
                    for deg in np.arange(-10, 100, 1.):
                        b1 = a + rotm(ax, np.radians(deg)) @ (b0 - a); pa, pb = loc(a[None])[0][:2], loc(b1[None])[0][:2]; cc = np.array([cd, cp])
                        if segpt(cc, pa, pb) >= need - (.004 if i == 0 else .0015): best = deg
                        elif deg > 5: break
                else:
                    f2 = loc((a + fd)[None])[0] - loc(a[None])[0]; best = np.degrees(-np.arctan2(f2[1], f2[0])) * (1 if i else .85)
                R = rotm(ax, np.radians(best)); t = R @ (t - a) + a; M = R @ M; cur.append(M @ js[i + 1] + t)
                vi, vw = fing[f'finger{k}-{i + 1}.{s}']; acc[vi] += vw[:, None] * (V[vi] @ M.T + t); tot[vi] += vw
            joints[k] = cur
        js = [H(f'finger1-{i}.{s}') for i in (1, 2, 3)] + [J[B[f'finger1-3.{s}']['tail']]]
        def chain(x):
            M, t, cur, out = np.eye(3), np.zeros(3), [js[0]], []
            for i in range(3):
                a = cur[i]; fd = nrm(M @ js[i + 1] + t - a); u = nrm(np.cross(fd, palm) + 1e-6); v = np.cross(u, fd); R = rotm(u, x[2 * i]) @ rotm(v, x[2 * i + 1]) if i == 0 else rotm(nrm(np.cross(fd, wr + cd * d + cp * palm + side * thumb * .02 - a)), x[2 * i])
                t = R @ (t - a) + a; M = R @ M; cur.append(M @ js[i + 1] + t); out.append((M, t))
            return cur, out
        def cost(x):
            cur, _ = chain(x); e = .02 * np.sum(np.square(x)) * .01; L3 = loc(np.array(cur)); o = 0
            if mode == 'grip':
                tgt = np.array([cd + .004, cp + RB + FT + .017, thumb * .020]); o += np.sum((L3[3] - tgt) ** 2) * 6
                for i in range(3):
                    for u in (.25, .5, .75, 1):
                        z = L3[i] * (1 - u) + L3[i + 1] * u; o += max(0, RB + .011 - np.hypot(z[0] - cd, z[1] - cp)) ** 2 * 60
                        for k in (2, 3):
                            for g in range(3): o += max(0, .0205 - segpt(z, *loc(np.array([joints[k][g], joints[k][g + 1]])))) ** 2 * 60
            else:
                for i in (2, 3): o += (L3[i][1] - (flat - .011)) ** 2 * 5
                o += (L3[3][0] - L3[0][0] - .055) ** 2 + (L3[3][2] - thumb * .085) ** 2
            return o * 100 + e
        rng = np.random.default_rng(7); lim = np.array([1.2, 1.2, 1.2, 0, 1.2, 0]); x = np.zeros(6); fx = cost(x)
        for it in range(1400):
            sg = .5 * (1 - it / 1400) ** 2 + .004; y = np.clip(x + rng.normal(size=6) * sg * (rng.random(6) < .6), -lim, lim); fy = cost(y)
            if fy < fx: x, fx = y, fy
        cur, out = chain(x)
        for i, (M, t) in enumerate(out): vi, vw = fing[f'finger1-{i + 1}.{s}']; acc[vi] += vw[:, None] * (V[vi] @ M.T + t); tot[vi] += vw
        if s == 'L': print(mode, 'ngón cái', loc(np.array(cur)).round(3).tolist(), 'chi phí', cost(x))
        return acc - V * tot[:, None]
    dg, dp = pose('grip'), pose('flat'); G += dg; P += dp
    hand[s] = dict(d=d, palm=palm, grip=[cd, cp, 0], flat=[flat, 0, 0]); print(s, 'tâm nắm', cd, cp, 'mặt lòng bàn tay', flat)
# --- đầu trơn dạng mannequin
hw = w[:, I['head']]; hc = np.array([0, .797, .066]); rad = np.array([.076, .122, .098])
def ovoid(d):
    q = d / (np.abs(d / rad) ** 2.4).sum(1, keepdims=True) ** (1 / 2.4); t = np.clip(-q[:, 1] / rad[1], 0, 1)
    q = q.copy(); q[:, 0] *= 1 - .22 * t ** 1.8; q[:, 2] = np.where(q[:, 2] < 0, q[:, 2] * (1 - .35 * t), q[:, 2] * (1 - .12 * t)) + .012 * t; return q
d0 = nrm(V - hc); m = np.clip((hw - .35) / .5, 0, 1); m = m * m * (3 - 2 * m); hq = hc + ovoid(d0)
G += (hq - V) * m[:, None]; P = P + (hq - V) * m[:, None]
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
