import os, sys
import numpy as np, cv2
from PIL import Image
import riso_sticker as r

def mask_for(path, target=900):
    stem = os.path.splitext(os.path.basename(path))[0]
    im = Image.open(path).convert('RGB')
    sc = target / max(im.size)
    im = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
    rgb = np.asarray(im)
    P0 = 110
    rect = None
    hh, ww = rgb.shape[:2]
    if stem in r.RECTS:
        fx0, fy0, fx1, fy1 = r.RECTS[stem]
        rect = (int(fx0 * ww) + P0, int(fy0 * hh) + P0, int(fx1 * ww) + P0, int(fy1 * hh) + P0)
    padcol = [int(v) for v in np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]), axis=0)]
    rgb = cv2.copyMakeBorder(rgb, P0, P0, P0, P0, cv2.BORDER_CONSTANT, value=padcol)
    poly = None
    if stem in r.POLYS:
        poly = [(int(px * ww) + P0, int(py * hh) + P0) for px, py in r.POLYS[stem]]
    m = r.cutout_mask(rgb, rect, warm=(stem == 'cat'), poly=poly, **r.THRESH.get(stem, {}))
    return rgb, m

names = sys.argv[1:]
tiles = []
for n in names:
    rgb, m = mask_for(f'photos/{n}')
    o = rgb.astype(np.float32).copy()
    red = np.array([255, 0, 80], np.float32)
    o = o * (1 - 0.55 * m[..., None]) + red * 0.55 * m[..., None]
    t = Image.fromarray(o.astype(np.uint8))
    t.thumbnail((600, 600))
    tiles.append(t)
W = Image.new('RGB', (600 * len(tiles), 600), 'white')
for i, t in enumerate(tiles):
    W.paste(t, (i * 600, 0))
W.save('out/overlay.png')
