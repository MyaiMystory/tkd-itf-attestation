import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
def cut(src, dst, maxside=640, thr=238):
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int)
    h, w, _ = a.shape
    light = a.min(axis=2) >= thr
    dark = a.min(axis=2) < 200
    seed = np.zeros((h, w), bool)
    for side in ['t','b','l','r']:
        line = {'t':dark[0,:],'b':dark[-1,:],'l':dark[:,0],'r':dark[:,-1]}[side]
        n = len(line); m = np.ones(n, bool)
        idx = np.where(line)[0]
        if len(idx) >= 2 and idx[-1]-idx[0] > 20: m[idx[0]:idx[-1]+1] = False
        if side=='t': seed[0,:]=m
        elif side=='b': seed[-1,:]=m
        elif side=='l': seed[:,0]=m
        else: seed[:,-1]=m
    seed &= light
    lab, _ = ndimage.label(light)
    ids = np.unique(lab[seed]); ids = ids[ids>0]
    bg = np.isin(lab, ids)
    # grow bg slightly into anti-aliased near-white fringe
    fringe = (a.min(axis=2) >= 225) & ndimage.binary_dilation(bg, iterations=2)
    bg |= fringe
    alpha = Image.fromarray(((~bg)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    out = im.convert('RGBA'); out.putalpha(alpha)
    bbox = out.getbbox(); out = out.crop(bbox)
    out.thumbnail((maxside, maxside), Image.LANCZOS)
    out.save(dst, optimize=True)
    print(dst, out.size)
if __name__ == '__main__':
    cut(sys.argv[1], sys.argv[2])
