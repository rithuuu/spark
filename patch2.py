s = open('riso_sticker.py').read()

# constant (backdrop-colour) padding instead of replicate, so edge-touching objects don't smear into the pad
s = s.replace("rgb = cv2.copyMakeBorder(rgb, P0, P0, P0, P0, cv2.BORDER_REPLICATE)",
              "padcol = [int(v) for v in np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]), axis=0)]\n"
              "    rgb = cv2.copyMakeBorder(rgb, P0, P0, P0, P0, cv2.BORDER_CONSTANT, value=padcol)")

# sharpness + warm seeding for the cat (background is blurred bokeh)
s = s.replace("        wm &= box\n",
              "        g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)\n"
              "        sharp = cv2.GaussianBlur(np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=3)), (0, 0), 5)\n"
              "        sharp = sharp > np.percentile(sharp[box], 55)\n"
              "        wm &= box & sharp\n")
open('riso_sticker.py', 'w').write(s)

from PIL import Image
import riso_sticker as r
th = []
for f, p in [('cat', 0), ('lego', 4)]:
    r.make_sticker(f'photos/{f}.jpg', f'out/{f}_sticker.png', p)
    im = Image.open(f'out/{f}_sticker.png')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    bg.thumbnail((500, 500))
    th.append(bg.convert('RGB'))
W = Image.new('RGB', (1000, 500), 'white')
for i, t in enumerate(th):
    W.paste(t, (i * 500, 0))
W.save('out/fix.png')
