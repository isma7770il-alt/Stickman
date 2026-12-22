"""Joins the passes from places.py into one flat, outlined drawing (transparent where the sky shows).
Usage: python ink.py PLACE.png OUT.png SHADE_HEX SHADE_STRENGTH"""
import os, sys, cv2, numpy as np
src, out, hx, amt = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
rd = lambda t: cv2.imread(src.replace('.png', '-%s.png' % t), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
flat, sun, near, far = map(rd, ('flat', 'sun', 'near', 'far')); H, W = flat.shape[:2]; k = max(H, W) / 1920
al = flat[..., 3:]; c = flat[..., :3]
lum = cv2.medianBlur((sun[..., :3].mean(2) * 255).astype(np.uint8), 5 if k < .8 else 7).astype(np.float32) / 255
m = np.clip((cv2.GaussianBlur(lum, (0, 0), 1.2) - .16) * 14, 0, 1)[..., None]  # one hard shadow edge
sh = np.array([int(hx[i:i + 2], 16) / 255 for i in (5, 3, 1)], np.float32)
c = c * m + c * (1 - amt + amt * sh * .75) * (1 - m)
def edges(p, w, t=.085):
    q = cv2.GaussianBlur(np.dstack([p[..., :3], p[..., 3]]), (0, 0), .8 * k + .2); d = max(1, round(1.6 * k))
    e = np.maximum(np.abs(np.roll(q, d, 1) - np.roll(q, -d, 1)).max(2), np.abs(np.roll(q, d, 0) - np.roll(q, -d, 0)).max(2))
    e[:3] = e[-3:] = 0; e[:, :3] = e[:, -3:] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats((e > t).astype(np.uint8), connectivity=8)
    e = (st[:, 4] > 90 * k)[lab] & (lab > 0)  # drop specks
    r = max(1, round(w * k)); e = cv2.dilate(e.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r)))
    return np.clip((cv2.GaussianBlur(e, (0, 0), 2.0 * k) - .5) * 3 + .5, 0, 1)  # smooth pen line
e = np.maximum(edges(near, 3), edges(far, 1) * .85)
if os.path.exists(src.replace('.png', '-leaf.png')):
    a_ = np.zeros((H, W, 4), np.float32); a_[..., 3] = (cv2.GaussianBlur(rd('leaf')[..., 3], (0, 0), 1.5 * k) > .5); e = np.maximum(e, edges(a_, 1) * .9)
e = e[..., None]
ink = np.array([28, 23, 23], np.float32) / 255
a = np.maximum(al, e); c = (c * (1 - e) + ink * e)
cv2.imwrite(out, (np.clip(np.dstack([c, a]), 0, 1) * 255).astype(np.uint8))
