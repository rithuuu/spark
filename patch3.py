s = open('riso_sticker.py').read()
s = s.replace('"cat": (0.10, 0.15, 0.94, 0.85)', '"cat": (0.12, 0.17, 0.94, 0.80)')
s = s.replace("np.percentile(sharp[box], 55)", "np.percentile(sharp[box], 68)")
s = s.replace("        gc[wm] = cv2.GC_PR_FGD\n        gc[cv2.erode(wm.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD",
              "        core = cv2.erode(wm.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0\n"
              "        near = cv2.dilate(core.astype(np.uint8), np.ones((41, 41), np.uint8)) > 0\n"
              "        gc[near] = cv2.GC_PR_FGD\n        gc[core] = cv2.GC_FGD")
open('riso_sticker.py', 'w').write(s)

from PIL import Image
import riso_sticker as r
r.make_sticker('photos/cat.jpg', 'out/cat_sticker.png', 0)
im = Image.open('out/cat_sticker.png')
bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
bg.alpha_composite(im)
bg.thumbnail((700, 700))
bg.convert('RGB').save('out/fix.png')
