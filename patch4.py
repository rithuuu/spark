s = open('riso_sticker.py').read()
s = s.replace('''    "mic": (0.12, 0.03, 0.78, 1.0),\n''', '')
s = s.replace("THRESH = {'snorkel2': dict(t_lo=2.2, t_hi=10)}",
              "THRESH = {'snorkel2': dict(t_lo=2.2, t_hi=10), 'mic': dict(t_lo=12, t_hi=38)}\n"
              "PAL_FOR = {'cat': 0, 'dog': 1, 'guitar': 2, 'headphones': 3, 'mic': 4, 'smiley': 0, 'lego': 4, 'snorkel': 0, 'snorkel2': 2}")
s = s.replace("make_sticker(f, o, i)", "make_sticker(f, o, PAL_FOR.get(os.path.splitext(os.path.basename(f))[0], i))")
open('riso_sticker.py', 'w').write(s)

from PIL import Image
import riso_sticker as r
r.make_sticker('photos/mic.jpg', 'out/mic_sticker.png', 4)
im = Image.open('out/mic_sticker.png')
bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
bg.alpha_composite(im)
bg.thumbnail((600, 700))
bg.convert('RGB').save('out/fix.png')
