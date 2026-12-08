import cv2, numpy as np, sys
from PIL import Image
def toon(src, k=7, line=(70,40,30), edge_lo=18, edge_hi=50, outline=5, sat=1.1):
    im = np.array(Image.open(src).convert('RGBA')); rgb = im[:, :, :3].copy(); a = im[:, :, 3]
    m = a > 20
    # fill transparent area with nearest colour so filters do not bleed white into the edges
    bg = rgb.copy(); bg[~m] = rgb[m].mean(0)
    sm = bg
    for _ in range(4): sm = cv2.bilateralFilter(sm, 9, 40, 9)
    hsv = cv2.cvtColor(sm, cv2.COLOR_RGB2HSV).astype(np.float32); hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255); sm = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
    px = sm[m].reshape(-1, 3).astype(np.float32)
    _, lab, cen = cv2.kmeans(px, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3, cv2.KMEANS_PP_CENTERS)
    q = sm.copy(); q[m] = cen[lab.ravel()].astype(np.uint8)
    q = cv2.medianBlur(q, 5)
    # soft blend with the smooth image keeps some realism
    out = (0.55 * q + 0.45 * sm).astype(np.uint8)
    g = cv2.cvtColor(sm, cv2.COLOR_RGB2GRAY)
    e = cv2.Canny(g, edge_lo, edge_hi); e[~m] = 0
    e = cv2.dilate(e, np.ones((2, 2), np.uint8))
    ol = cv2.morphologyEx(m.astype(np.uint8) * 255, cv2.MORPH_GRADIENT, np.ones((outline, outline), np.uint8))
    ink = np.maximum(e, ol) > 0
    out[ink] = (0.25 * out[ink] + 0.75 * np.array(line)).astype(np.uint8)
    alpha = np.maximum(a, ol)
    return Image.fromarray(np.dstack([out, alpha]))
if __name__ == '__main__':
    toon(sys.argv[1]).save(sys.argv[2])
