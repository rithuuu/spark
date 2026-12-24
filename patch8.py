s = open('riso_sticker.py').read()

def rep(a, b):
    global s
    assert a in s, a
    s = s.replace(a, b, 1)

rep("t_lo=4.5, t_hi=22, poly=None):", "t_lo=4.5, t_hi=22, poly=None, open_k=5):")
rep("    fg = cv2.morphologyEx(fg.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))\n    return cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 1.4)",
    "    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (open_k, open_k))\n"
    "    fg = cv2.morphologyEx(fg.astype(np.uint8), cv2.MORPH_OPEN, k)\n"
    "    # drop leftover specks, then round off jaggies: blur + re-threshold\n"
    "    lbl, n = ndi.label(fg)\n"
    "    if n > 1:\n"
    "        sizes = ndi.sum(fg, lbl, range(1, n + 1))\n"
    "        fg = np.isin(lbl, [i + 1 for i, sz in enumerate(sizes) if sz > 0.05 * sizes.max()]).astype(np.uint8)\n"
    "    sm = cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 3.5) > 0.5\n"
    "    fg = ndi.binary_fill_holes(sm)\n"
    "    return cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 1.2)")
rep("THRESH = {'snorkel2': dict(t_lo=2.2, t_hi=10),", "THRESH = {'snorkel2': dict(t_lo=2.2, t_hi=10, open_k=19),")
open('riso_sticker.py', 'w').write(s)

import os
from PIL import Image
import riso_sticker as r
os.system('rm -rf out/_stickers')
r.make_sheet('photos', 'out/sheet.png')
Image.open('out/sheet.png').resize((1200, 1200)).save('out/sheet_preview.png')
