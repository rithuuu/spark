s = open('riso_sticker.py').read()

def rep(a, b):
    global s
    assert a in s, a
    s = s.replace(a, b, 1)

rep("img = img * 0.6 + photo * 0.4", "img = img * 0.4 + photo * 0.6")
rep("hsv[..., 1] * 1.55 + 0.08", "hsv[..., 1] * 1.3 + 0.06")
rep("HUE_KEEP.get(stem, 0.25)", "HUE_KEEP.get(stem, 0.45)")
rep("HUE_KEEP = {'lego': 0.65, 'smiley': 0.35, 'snorkel2': 0.45}", "HUE_KEEP = {'lego': 0.75, 'smiley': 0.5, 'snorkel2': 0.6}")
rep("cell = max(5.0, w / 150)", "cell = max(4.0, w / 185)")
# contrast curve for punchier, more visible detail
rep("    # screen-print texture: paper tooth + mottling",
    "    img = np.clip(img, 0, 1)\n    img = img * img * (3 - 2 * img) * 0.45 + img * 0.55\n\n    # screen-print texture: paper tooth + mottling")
# thicker border + white keyline separating object from border
rep("r = int(w * 0.028)", "r = int(w * 0.04)")
rep("    mask_p, border_p, edge_p, img_p = P(mask), P(border), P(edge), P(img, 1.0)",
    "    ring = cv2.GaussianBlur((dist <= max(6, w * 0.006)).astype(np.float32), (0, 0), 1.2)\n"
    "    ring_p = P(ring)\n"
    "    mask_p, border_p, edge_p, img_p = P(mask), P(border), P(edge), P(img, 1.0)")
rep("    out_rgb = out_rgb * (1 - mask_p[..., None]) + img_p * mask_p[..., None]",
    "    paper = np.array([1.0, 0.99, 0.96], np.float32)\n"
    "    out_rgb = out_rgb * (1 - ring_p[..., None]) + paper * ring_p[..., None]\n"
    "    out_rgb = out_rgb * (1 - mask_p[..., None]) + img_p * mask_p[..., None]")
rep("def make_sheet(photo_dir, out, cell=900, gap=120):", "def make_sheet(photo_dir, out, cell=1000, gap=50):")
open('riso_sticker.py', 'w').write(s)

import os
from PIL import Image
import riso_sticker as r
os.system('rm -rf out/_stickers')
r.make_sheet('photos', 'out/sheet.png')
Image.open('out/sheet.png').resize((1200, 1200)).save('out/sheet_preview.png')
