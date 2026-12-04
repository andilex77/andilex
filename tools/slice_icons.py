# Découpe une planche 3x3 d'icônes (générée sur Arena, fond blanc) en PNG transparents carrés.
# Usage : python tools/slice_icons.py planche.png icons 192 nom1,nom2,...,nom9
# (repris de drainking/art/slice_sheet.py)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

src, out_dir, size, names = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4].split(',')
os.makedirs(out_dir, exist_ok=True)

img = np.asarray(Image.open(src).convert('RGB')).astype(np.int16)
H, W, _ = img.shape
mx, mn = img.max(2), img.min(2)
whiteish = (mn > 224) & (mx - mn < 24)

# Fond = zones blanchâtres reliées au bord + grandes poches blanc pur enfermées
lab, n = ndi.label(whiteish)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
sizes = ndi.sum(np.ones_like(lab), lab, index=np.arange(1, n + 1))
means = ndi.mean(mn, lab, index=np.arange(1, n + 1))
for k in range(1, n + 1):
    if k not in border and sizes[k - 1] > 2500 and means[k - 1] > 246:
        bg |= lab == k

fg = ndi.binary_opening(~bg, iterations=2)
fg = ndi.binary_erosion(fg, iterations=1)
flab, fn = ndi.label(fg)
objs = ndi.find_objects(flab)
areas = ndi.sum(fg, flab, index=np.arange(1, fn + 1))

cells = {i: [] for i in range(9)}
for k, sl in enumerate(objs, start=1):
    if areas[k - 1] < 120:
        continue
    cy, cx = ndi.center_of_mass(fg, flab, k)
    cells[min(2, int(cy * 3 / H)) * 3 + min(2, int(cx * 3 / W))].append(k)

alpha_full = np.asarray(Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1)))
rgb = img.astype(np.uint8)
for i, name in enumerate(names):
    ks = cells[i]
    if not ks:
        print('!! rien trouvé pour', name); continue
    mask = np.isin(flab, ks)
    ys, xs = np.where(mask)
    pad = 8
    y0, y1 = max(0, ys.min() - pad), min(H, ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(W, xs.max() + 1 + pad)
    m = ndi.binary_dilation(mask, iterations=3)[y0:y1, x0:x1]
    a = np.where(m, alpha_full[y0:y1, x0:x1], 0).astype(np.uint8)
    crop = np.dstack([rgb[y0:y1, x0:x1], a])
    h, w = crop.shape[:2]
    side = int(max(h, w) * 1.04)
    canvas = np.zeros((side, side, 4), np.uint8)
    canvas[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = crop
    Image.fromarray(canvas, 'RGBA').resize((size, size), Image.LANCZOS).save(os.path.join(out_dir, f'{name}.png'), optimize=True)
    print(f'{name:12s} case {i}  {len(ks)} morceau(x)  {w}x{h}px')
