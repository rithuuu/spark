import os, zipfile
from PIL import Image

names = {'cat': '1_cat', 'dog': '2_dog', 'guitar': '3_guitar', 'headphones': '4_headphones', 'mic': '5_mic',
         'smiley': '6_smiley', 'lego': '7_lego', 'snorkel': '8_snorkel', 'tennis': '9_tennis'}
os.makedirs('out/stickers_final', exist_ok=True)
for f in os.listdir('out/stickers_final'):
    os.remove(os.path.join('out/stickers_final', f))
for stem, name in names.items():
    im = Image.open(f'out/_stickers/{stem}_sticker.png').convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    im.save(f'out/stickers_final/{name}.png')

with zipfile.ZipFile('out/riso_stickers.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for name in names.values():
        z.write(f'out/stickers_final/{name}.png', f'{name}.png')
    z.write('out/sheet.png', 'sheet_3x3.png')
print(zipfile.ZipFile('out/riso_stickers.zip').namelist(), os.path.getsize('out/riso_stickers.zip') // 1024, 'KB')
