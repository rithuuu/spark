s = open('riso_sticker.py').read()
a = '"lego", "snorkel", "snorkel2"]'
assert a in s
s = s.replace(a, '"lego", "snorkel", "tennis"]')
b = "'snorkel2': 2}"
assert b in s
s = s.replace(b, "'snorkel2': 2, 'tennis': 3}", 1)
open('riso_sticker.py', 'w').write(s)

import os
from PIL import Image
import riso_sticker as r
os.system('rm -rf out/_stickers')
r.make_sheet('photos', 'out/sheet.png')
Image.open('out/sheet.png').resize((1200, 1200)).save('out/sheet_preview.png')
print(sorted(os.listdir('out/_stickers')))
