"""Fetch + parse MakeHuman CC0 assets (base mesh, targets, default rig) used by build_athlete.py."""
import os, urllib.request, numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache') + '/'
RAW = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'
FILES = {
    'base.obj': '3dobjs/base.obj', 'default.mhskel': 'rigs/default.mhskel', 'default_weights.mhw': 'rigs/default_weights.mhw',
    **{f'{n}.target': f'targets/macrodetails/{n}.target' for n in (
        'caucasian-male-young', 'asian-male-young', 'universal-male-young-maxmuscle-averageweight', 'universal-male-young-averagemuscle-minweight')},
    'torso-vshape-incr.target': 'targets/torso/torso-vshape-incr.target',
}
os.makedirs(D, exist_ok=True)
for name, rel in FILES.items():
    if not os.path.exists(D + name):
        print('download', rel)
        urllib.request.urlretrieve(RAW + rel, D + name)

def load_obj():
    V = []; F = []; G = []; g = None
    for line in open(D + 'base.obj'):
        if line.startswith('v '): V.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('g '): g = line.split()[1]
        elif line.startswith('f '):
            F.append([int(t.split('/')[0]) - 1 for t in line.split()[1:]]); G.append(g)
    return np.array(V), F, G

def target(name):
    idx = []; d = []
    for line in open(D + name + '.target'):
        if line[0] in '#\n': continue
        p = line.split(); idx.append(int(p[0])); d.append([float(x) for x in p[1:4]])
    return np.array(idx), np.array(d)
