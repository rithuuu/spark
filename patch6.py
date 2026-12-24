s = open('riso_sticker.py').read()
a = s.index("POLYS = {")
b = s.index("\n", a)
s = s[:a] + ("POLYS = {'mic': [(0.30, 0.07), (0.45, 0.035), (0.62, 0.04), (0.73, 0.10), (0.75, 0.30), (0.74, 0.55), "
             "(0.66, 0.625), (0.63, 0.67), (0.62, 1.0), (0.37, 1.0), (0.38, 0.68), (0.28, 0.61), (0.21, 0.52), "
             "(0.20, 0.30), (0.22, 0.15)]}") + s[b:]
open('riso_sticker.py', 'w').write(s)

import os, glob
from PIL import Image
import riso_sticker as r
os.system('rm -rf out/_stickers')
r.make_sheet('photos', 'out/sheet.png')
Image.open('out/sheet.png').resize((1200, 1200)).save('out/sheet_preview.png')
