s = open('riso_sticker.py').read()
s = s.replace("'mic': dict(t_lo=12, t_hi=38)}", "}\nPOLYS = {'mic': [(0.19, 0.05), (0.76, 0.05), (0.77, 0.62), (0.63, 0.67), (0.62, 1.0), (0.36, 1.0), (0.37, 0.68), (0.19, 0.62)]}")
s = s.replace("def cutout_mask(rgb, rect=None, warm=False, t_lo=4.5, t_hi=22):",
              "def cutout_mask(rgb, rect=None, warm=False, t_lo=4.5, t_hi=22, poly=None):")
s = s.replace("    if rect is not None and warm:",
              "    if poly is not None:\n"
              "        pm = np.zeros((h, w), np.uint8)\n"
              "        cv2.fillPoly(pm, [np.array(poly, np.int32)], 1)\n"
              "        gc[:] = cv2.GC_BGD\n"
              "        gc[pm > 0] = cv2.GC_PR_FGD\n"
              "        gc[cv2.erode(pm, np.ones((41, 41), np.uint8)) > 0] = cv2.GC_FGD\n"
              "    elif rect is not None and warm:", 1)
s = s.replace("mask = cutout_mask(rgb, rect, warm=(stem == 'cat'), **THRESH.get(stem, {}))",
              "poly = None\n"
              "    if stem in POLYS:\n"
              "        hh, ww = rgb.shape[:2]\n"
              "        poly = [(int(px * (ww - 2 * P0)) + P0, int(py * (hh - 2 * P0)) + P0) for px, py in POLYS[stem]]\n"
              "    mask = cutout_mask(rgb, rect, warm=(stem == 'cat'), poly=poly, **THRESH.get(stem, {}))")
open('riso_sticker.py', 'w').write(s)

from PIL import Image
import riso_sticker as r
r.make_sticker('photos/mic.jpg', 'out/mic_sticker.png', 4)
im = Image.open('out/mic_sticker.png')
bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
bg.alpha_composite(im)
bg.thumbnail((600, 700))
bg.convert('RGB').save('out/fix.png')
