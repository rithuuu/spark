s = open('riso_sticker.py').read()
s = s.replace("P0 = 40", "P0 = 110")
s = s.replace('''    if rect is not None:
        x0, y0, x1, y1 = rect
        gc[:] = cv2.GC_BGD
        gc[y0:y1, x0:x1] = cv2.GC_PR_FGD''', '''    if rect is not None and warm:
        x0, y0, x1, y1 = rect
        f = rgb.astype(np.float32)
        wm = (f[..., 0] > f[..., 1] * 1.04) & (f[..., 0] > f[..., 2] * 1.15)
        box = np.zeros((h, w), bool)
        box[y0:y1, x0:x1] = True
        wm &= box
        wm = cv2.morphologyEx(wm.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0
        gc[:] = cv2.GC_BGD
        gc[box] = cv2.GC_PR_BGD
        gc[wm] = cv2.GC_PR_FGD
        gc[cv2.erode(wm.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD
    elif rect is not None:
        x0, y0, x1, y1 = rect
        gc[:] = cv2.GC_BGD
        gc[y0:y1, x0:x1] = cv2.GC_PR_FGD''')
s = s.replace("def cutout_mask(rgb, rect=None):", "def cutout_mask(rgb, rect=None, warm=False, t_lo=4.5, t_hi=22):")
s = s.replace("gc[dist > 4.5] = cv2.GC_PR_FGD\n        gc[dist > 22] = cv2.GC_FGD",
              "gc[dist > t_lo] = cv2.GC_PR_FGD\n        gc[dist > t_hi] = cv2.GC_FGD")
s = s.replace("mask = cutout_mask(rgb, rect)",
              "mask = cutout_mask(rgb, rect, warm=(stem == 'cat'), **THRESH.get(stem, {}))")
s = s.replace("RECTS = {", "THRESH = {'snorkel2': dict(t_lo=2.2, t_hi=10)}\nHUE_KEEP = {'lego': 0.65, 'smiley': 0.35, 'snorkel2': 0.45}\n\nRECTS = {", 1)
s = s.replace("photo = np.clip(gm * 0.75 + (rgb.astype(np.float32) / 255) * 0.25, 0, 1)",
              "hk = HUE_KEEP.get(stem, 0.25)\n    photo = np.clip(gm * (1 - hk) + (rgb.astype(np.float32) / 255) * hk, 0, 1)")
open('riso_sticker.py', 'w').write(s)

import subprocess, sys
from PIL import Image
jobs = [('cat', 0), ('lego', 4), ('snorkel2', 2)]
import riso_sticker as r
th = []
for f, p in jobs:
    r.make_sticker(f'photos/{f}.jpg', f'out/{f}_sticker.png', p)
    im = Image.open(f'out/{f}_sticker.png')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    bg.thumbnail((500, 500))
    th.append(bg.convert('RGB'))
W = Image.new('RGB', (1500, 500), 'white')
for i, t in enumerate(th):
    W.paste(t, (i * 500, 0))
W.save('out/fix.png')
