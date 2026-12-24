import glob, os
from PIL import Image

os.makedirs('out/stickers', exist_ok=True)
names = {'cat': '1_cat', 'dog': '2_dog', 'guitar': '3_guitar', 'headphones': '4_headphones', 'mic': '5_mic',
         'smiley': '6_smiley', 'lego': '7_lego', 'snorkel': '8_snorkel', 'snorkel2': '9_snorkel2'}
for f in sorted(glob.glob('out/_stickers/*_sticker.png')):
    stem = os.path.basename(f).replace('_sticker.png', '')
    im = Image.open(f).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    dst = f'out/stickers/{names.get(stem, stem)}.png'
    im.save(dst)
    print(dst, im.size)
