import json, sys, os, numpy as np
D = sys.argv[1]
def load():
    V, F, g = [], [], ''
    for l in open(os.path.join(D, 'base.obj')):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f' and g == 'body': F.append([int(x.split('/')[0]) - 1 for x in p[1:]])
    V = np.array(V)
    for f, w in [('caucasian-male-young', 1/3), ('asian-male-young', 1/3), ('african-male-young', 1/3), ('universal-male-young-maxmuscle-averageweight', .85), ('male-young-maxmuscle-averageweight-idealproportions', .8)]:
        for l in open(os.path.join(D, f + '.target')):
            if l[0] != '#' and l.strip():
                p = l.split(); V[int(p[0])] += w * np.array([float(x) for x in p[1:4]])
    V *= .1
    sk = json.load(open(os.path.join(D, 'default.mhskel')))
    J = {k: V[v].mean(0) for k, v in sk['joints'].items()}
    W = json.load(open(os.path.join(D, 'default_weights.mhw')))['weights']
    return V, F, sk['bones'], J, W
if __name__ == '__main__':
    V, F, B, J, W = load()
    body = np.unique(np.concatenate([np.array(f) for f in F])); print(len(body), len(F), V[body].min(0), V[body].max(0))
    h = lambda b: J[B[b]['head']]; n = lambda a, b: round(float(np.linalg.norm(h(a) - h(b))), 3)
    for k in ['root','spine05','spine04','spine03','spine02','spine01','neck01','head','clavicle.L','shoulder01.L','upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','toe1-1.L','finger3-1.L','finger3-2.L','finger1-1.L']: print(k, h(k).round(3))
    print('head tail', J[B['head']['tail']]); print('ua', n('upperarm01.L','lowerarm01.L'), 'fa', n('lowerarm01.L','wrist.L'), 'th', n('upperleg01.L','lowerleg01.L'), 'sh', n('lowerleg01.L','foot.L'))
