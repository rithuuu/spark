import glob, os
from PIL import Image
fs = sorted(glob.glob('out/_stickers/*_sticker.png'))
th = []
for f in fs:
    im = Image.open(f)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    bg.thumbnail((520, 520))
    th.append(bg.convert('RGB'))
W = Image.new('RGB', (3 * 520, 3 * 520), 'white')
for i, t in enumerate(th):
    W.paste(t, ((i % 3) * 520, (i // 3) * 520))
W.save('out/inspect.png')
print([os.path.basename(f) for f in fs])
