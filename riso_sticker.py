#!/usr/bin/env python3
"""Turn a product/object photo into a Risograph-style die-cut sticker (RGBA PNG).

Usage:
  riso_sticker.py sticker  photo.png  out.png  [--palette N]
  riso_sticker.py sheet    photos_dir out_sheet.png          # 3x3 sheet from every photo in dir
"""
import sys, glob, os
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

PAPER = np.array([250, 247, 240], np.float32) / 255

# (shadow ink, mid ink, light ink, border colour, misregistered edge colour) -- all fluorescent-ish
PALETTES = [
    dict(deep=(10, 60, 255), mid=(255, 20, 160), light=(255, 240, 0), border=(255, 225, 0), edge=(0, 225, 255)),
    dict(deep=(60, 30, 255), mid=(0, 170, 255), light=(255, 50, 170), border=(255, 40, 160), edge=(255, 230, 0)),
    dict(deep=(20, 60, 255), mid=(255, 20, 160), light=(0, 235, 255), border=(255, 230, 0), edge=(255, 40, 160)),
    dict(deep=(110, 20, 230), mid=(255, 70, 20), light=(255, 240, 0), border=(0, 215, 255), edge=(255, 40, 160)),
    dict(deep=(10, 60, 255), mid=(255, 30, 150), light=(255, 160, 10), border=(255, 120, 0), edge=(0, 215, 255)),
]


def rng_noise(shape, scale, seed):
    r = np.random.default_rng(seed)
    n = r.random((max(2, shape[0] // scale), max(2, shape[1] // scale))).astype(np.float32)
    return cv2.resize(n, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC)


THRESH = {'snorkel2': dict(t_lo=2.2, t_hi=10, open_k=19), }
POLYS = {'mic': [(0.30, 0.07), (0.45, 0.035), (0.62, 0.04), (0.73, 0.10), (0.75, 0.30), (0.74, 0.55), (0.66, 0.625), (0.63, 0.67), (0.62, 1.0), (0.37, 1.0), (0.38, 0.68), (0.28, 0.61), (0.21, 0.52), (0.20, 0.30), (0.22, 0.15)]}
PAL_FOR = {'cat': 0, 'dog': 1, 'guitar': 2, 'headphones': 3, 'mic': 4, 'smiley': 0, 'lego': 4, 'snorkel': 0, 'snorkel2': 2, 'tennis': 3}
HUE_KEEP = {'lego': 0.75, 'smiley': 0.5, 'snorkel2': 0.6}

RECTS = {  # fractional (x0,y0,x1,y1) hints for photos without a plain backdrop
    "cat": (0.12, 0.17, 0.94, 0.80),
}


def cutout_mask(rgb, rect=None, warm=False, t_lo=4.5, t_hi=22, poly=None, open_k=5):
    """GrabCut background removal, seeded from the backdrop colour (or a rect hint)."""
    h, w = rgb.shape[:2]
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    gc = np.zeros((h, w), np.uint8)
    if poly is not None:
        pm = np.zeros((h, w), np.uint8)
        cv2.fillPoly(pm, [np.array(poly, np.int32)], 1)
        gc[:] = cv2.GC_BGD
        gc[pm > 0] = cv2.GC_PR_FGD
        gc[cv2.erode(pm, np.ones((41, 41), np.uint8)) > 0] = cv2.GC_FGD
    elif rect is not None and warm:
        x0, y0, x1, y1 = rect
        f = rgb.astype(np.float32)
        wm = (f[..., 0] > f[..., 1] * 1.04) & (f[..., 0] > f[..., 2] * 1.15)
        box = np.zeros((h, w), bool)
        box[y0:y1, x0:x1] = True
        g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
        sharp = cv2.GaussianBlur(np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=3)), (0, 0), 5)
        sharp = sharp > np.percentile(sharp[box], 68)
        wm &= box & sharp
        wm = cv2.morphologyEx(wm.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) > 0
        gc[:] = cv2.GC_BGD
        gc[box] = cv2.GC_PR_BGD
        core = cv2.erode(wm.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
        near = cv2.dilate(core.astype(np.uint8), np.ones((41, 41), np.uint8)) > 0
        gc[near] = cv2.GC_PR_FGD
        gc[core] = cv2.GC_FGD
    elif rect is not None:
        x0, y0, x1, y1 = rect
        gc[:] = cv2.GC_BGD
        gc[y0:y1, x0:x1] = cv2.GC_PR_FGD
        cx0, cy0, cx1, cy1 = (int(x0 + (x1 - x0) * .25), int(y0 + (y1 - y0) * .25),
                              int(x1 - (x1 - x0) * .25), int(y1 - (y1 - y0) * .25))
        gc[cy0:cy1, cx0:cx1] = cv2.GC_FGD
    else:
        lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
        border = np.concatenate([lab[:6].reshape(-1, 3), lab[-6:].reshape(-1, 3),
                                 lab[:, :6].reshape(-1, 3), lab[:, -6:].reshape(-1, 3)])
        bgc = np.median(border, axis=0)
        dist = np.linalg.norm(lab - bgc, axis=2)
        gc[:] = cv2.GC_PR_BGD
        gc[dist > t_lo] = cv2.GC_PR_FGD
        gc[dist > t_hi] = cv2.GC_FGD
        gc[:5] = gc[-5:] = cv2.GC_BGD
        gc[:, :5] = gc[:, -5:] = cv2.GC_BGD
    bgm = np.zeros((1, 65), np.float64); fgm = np.zeros((1, 65), np.float64)
    small = 700 / max(h, w)
    sb = cv2.resize(bgr, None, fx=small, fy=small, interpolation=cv2.INTER_AREA)
    sg = cv2.resize(gc, (sb.shape[1], sb.shape[0]), interpolation=cv2.INTER_NEAREST)
    cv2.grabCut(sb, sg, None, bgm, fgm, 6, cv2.GC_INIT_WITH_MASK)
    fg = cv2.resize(((sg == cv2.GC_FGD) | (sg == cv2.GC_PR_FGD)).astype(np.uint8), (w, h),
                    interpolation=cv2.INTER_LINEAR) > 0
    fg = cv2.morphologyEx(fg.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    fg = ndi.binary_fill_holes(fg)
    lbl, n = ndi.label(fg)
    if n > 1:
        sizes = ndi.sum(fg, lbl, range(1, n + 1))
        keep = [i + 1 for i, sz in enumerate(sizes) if sz > 0.02 * sizes.max()]
        fg = np.isin(lbl, keep)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (open_k, open_k))
    fg = cv2.morphologyEx(fg.astype(np.uint8), cv2.MORPH_OPEN, k)
    # drop leftover specks, then round off jaggies: blur + re-threshold
    lbl, n = ndi.label(fg)
    if n > 1:
        sizes = ndi.sum(fg, lbl, range(1, n + 1))
        fg = np.isin(lbl, [i + 1 for i, sz in enumerate(sizes) if sz > 0.05 * sizes.max()]).astype(np.uint8)
    sm = cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 3.5) > 0.5
    fg = ndi.binary_fill_holes(sm)
    return cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 1.2)


def halftone(cov, angle_deg, cell, shift=(0, 0)):
    """cov in [0,1] -> binary-ish dot screen (soft edges)."""
    h, w = cov.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xx += shift[0]; yy += shift[1]
    a = np.deg2rad(angle_deg)
    u = xx * np.cos(a) + yy * np.sin(a)
    v = -xx * np.sin(a) + yy * np.cos(a)
    s = (np.cos(2 * np.pi * u / cell) + np.cos(2 * np.pi * v / cell)) * 0.25 + 0.5  # 0..1 (1 = dot centre)
    # coverage c -> dot where s > 1-c (area approx)
    d = cov - (1 - s)
    return np.clip(d * 6.0 + 0.5, 0, 1)


def make_sticker(path, out, palette_idx=0, target=1500, seed=7):
    pal = PALETTES[palette_idx % len(PALETTES)]
    im = Image.open(path).convert("RGB")
    scale = target / max(im.size)
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    rgb = np.asarray(im)
    P0 = 110
    stem = os.path.splitext(os.path.basename(path))[0]
    rect = None
    if stem in RECTS:
        fx0, fy0, fx1, fy1 = RECTS[stem]
        hh, ww = rgb.shape[:2]
        rect = (int(fx0 * ww) + P0, int(fy0 * hh) + P0, int(fx1 * ww) + P0, int(fy1 * hh) + P0)
    padcol = [int(v) for v in np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]), axis=0)]
    rgb = cv2.copyMakeBorder(rgb, P0, P0, P0, P0, cv2.BORDER_CONSTANT, value=padcol)
    h, w = rgb.shape[:2]

    poly = None
    if stem in POLYS:
        hh, ww = rgb.shape[:2]
        poly = [(int(px * (ww - 2 * P0)) + P0, int(py * (hh - 2 * P0)) + P0) for px, py in POLYS[stem]]
    mask = cutout_mask(rgb, rect, warm=(stem == 'cat'), poly=poly, **THRESH.get(stem, {}))

    # --- tone map: keep photographic shading ---
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    inside = mask > 0.5
    lo, hi = np.percentile(gray[inside], [2, 98])
    L = np.clip((gray - lo) / (hi - lo + 1e-6), 0, 1)
    clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
    L = clahe.apply((L * 255).astype(np.uint8)).astype(np.float32) / 255
    L = cv2.bilateralFilter(L, 7, 0.08, 7)
    Lg = np.clip(L ** 0.85, 0, 1)

    cell = max(4.0, w / 185)
    grain = rng_noise((h, w), 2, seed) * 0.5 + rng_noise((h, w), 1, seed + 1) * 0.5

    # --- ink layers (each slightly misregistered, own screen angle) ---
    cov_deep = np.clip((1 - Lg) * 1.15 - 0.2, 0, 1)
    cov_mid = np.clip(1.05 - np.abs(Lg - 0.45) * 1.7, 0, 1) * 0.95 + 0.1 * (1 - Lg)
    cov_light = np.clip(0.15 + 0.6 * Lg, 0, 1)

    layers = [
        (cov_light, pal["light"], 75, (-6, 5), 1.0),
        (cov_mid, pal["mid"], 15, (7, -4), 1.0),
        (cov_deep, pal["deep"], 45, (-2, 2), 1.0),
    ]
    img = np.ones((h, w, 3), np.float32) * PAPER
    for cov, col, ang, sh, strength in layers:
        cov = np.roll(np.roll(cov, sh[1], 0), sh[0], 1)
        ht = halftone(cov, ang, cell, sh)
        # rough ink: pinholes + uneven density
        ink = ht * np.clip(1.15 - 0.55 * (grain > 0.82) - 0.25 * grain, 0, 1)
        c = np.array(col, np.float32) / 255
        img *= 1 - ink[..., None] * (1 - c) * strength  # multiply-style overprint

    # --- photographic base: gradient-mapped photo keeps real shading, highlights, specular detail ---
    detail = cv2.addWeighted(gray, 1.6, cv2.GaussianBlur(gray, (0, 0), 3), -0.6, 0)
    t = np.clip((detail - lo) / (hi - lo + 1e-6), 0, 1)[..., None]
    cd, cm, cl = (np.array(pal[k], np.float32) / 255 for k in ("deep", "mid", "light"))
    gm = np.where(t < 0.5, cd + (cm - cd) * (t * 2), cm + (cl - cm) * ((t - 0.5) * 2))
    hk = HUE_KEEP.get(stem, 0.45)
    photo = np.clip(gm * (1 - hk) + (rgb.astype(np.float32) / 255) * hk, 0, 1)
    photo = photo * (0.55 + 0.45 * t)  # keep tonal depth
    img = img * 0.4 + photo * 0.6
    # fluorescent punch: push saturation and vibrance, keep photo luminance structure
    hsv = cv2.cvtColor(np.clip(img, 0, 1).astype(np.float32), cv2.COLOR_RGB2HSV)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.3 + 0.06, 0, 1)
    hsv[..., 2] = np.clip(hsv[..., 2] * 1.12, 0, 1)
    img = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)

    img = np.clip(img, 0, 1)
    img = img * img * (3 - 2 * img) * 0.45 + img * 0.55

    # screen-print texture: paper tooth + mottling
    tooth = rng_noise((h, w), 1, seed + 3)
    mott = rng_noise((h, w), 40, seed + 4)
    img *= (0.94 + 0.08 * tooth)[..., None] * (0.96 + 0.06 * mott)[..., None]
    img = np.clip(img, 0, 1)

    # --- die-cut border: irregular, contrasting, with offset misregistered edge ---
    r = int(w * 0.04)
    m_bin = (mask > 0.5).astype(np.uint8)
    dist = cv2.distanceTransform(1 - m_bin, cv2.DIST_L2, 5)
    wob = rng_noise((h, w), 70, seed + 5) * 2 - 1
    wob2 = rng_noise((h, w), 22, seed + 6) * 2 - 1
    border_r = r * (1 + 0.55 * wob + 0.18 * wob2)
    border = (dist <= border_r).astype(np.float32)
    border = cv2.GaussianBlur(border, (0, 0), 1.4)
    # second, offset edge ink (cyan etc.) peeking out one side
    dx, dy = int(r * 0.45), int(r * 0.35)
    edge = np.roll(np.roll(border, dy, 0), dx, 1)
    edge = cv2.GaussianBlur(cv2.dilate(edge, np.ones((5, 5), np.uint8)), (0, 0), 1.4)

    pad = int(r * 2.2)
    canvas_h, canvas_w = h + 2 * pad, w + 2 * pad

    def P(a, v=0.0):
        return np.pad(a, [(pad, pad), (pad, pad)] + [(0, 0)] * (a.ndim - 2), constant_values=v)

    ring = cv2.GaussianBlur((dist <= max(6, w * 0.006)).astype(np.float32), (0, 0), 1.2)
    ring_p = P(ring)
    mask_p, border_p, edge_p, img_p = P(mask), P(border), P(edge), P(img, 1.0)

    bcol = np.array(pal["border"], np.float32) / 255
    ecol = np.array(pal["edge"], np.float32) / 255
    border_tex = (0.9 + 0.1 * P(tooth)[..., None]) * (0.95 + 0.05 * P(mott)[..., None])
    border_rgb = np.ones((canvas_h, canvas_w, 3), np.float32) * (bcol * border_tex)
    # sparse halftone speckle in border for ink feel
    speck = halftone(np.full((canvas_h, canvas_w), 0.12, np.float32), 30, cell * 0.8)
    border_rgb *= 1 - speck[..., None] * 0.12

    out_rgb = np.zeros((canvas_h, canvas_w, 3), np.float32)
    out_a = np.maximum(edge_p, border_p)
    # layering: edge ink, border, then object
    out_rgb = ecol[None, None, :] * edge_p[..., None]
    out_rgb = out_rgb * (1 - border_p[..., None]) + border_rgb * border_p[..., None]
    paper = np.array([1.0, 0.99, 0.96], np.float32)
    out_rgb = out_rgb * (1 - ring_p[..., None]) + paper * ring_p[..., None]
    out_rgb = out_rgb * (1 - mask_p[..., None]) + img_p * mask_p[..., None]

    rgba = np.dstack([np.clip(out_rgb, 0, 1), np.clip(out_a, 0, 1)])
    Image.fromarray((rgba * 255).astype(np.uint8), "RGBA").save(out)
    return out


def make_sheet(photo_dir, out, cell=1000, gap=50):
    files = sorted(sum([glob.glob(os.path.join(photo_dir, e)) for e in ("*.png", "*.jpg", "*.jpeg", "*.webp")], []))
    order = ["cat", "dog", "guitar", "headphones", "mic", "smiley", "lego", "snorkel", "tennis"]
    key = lambda f: order.index(os.path.splitext(os.path.basename(f))[0]) if os.path.splitext(os.path.basename(f))[0] in order else 99
    files = sorted(files, key=key)[:9]
    stickers = []
    tmp = os.path.join(os.path.dirname(out) or ".", "_stickers")
    os.makedirs(tmp, exist_ok=True)
    for i, f in enumerate(files):
        o = os.path.join(tmp, os.path.splitext(os.path.basename(f))[0] + "_sticker.png")
        make_sticker(f, o, PAL_FOR.get(os.path.splitext(os.path.basename(f))[0], i))
        st = Image.open(o)
        stickers.append(st.crop(st.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()))
    W = 3 * cell + 4 * gap
    sheet = Image.new("RGBA", (W, W), (255, 255, 255, 255))
    for i, s in enumerate(stickers):
        s.thumbnail((cell, cell), Image.LANCZOS)
        cx = gap + (i % 3) * (cell + gap) + cell // 2
        cy = gap + (i // 3) * (cell + gap) + cell // 2
        sheet.alpha_composite(s, (cx - s.width // 2, cy - s.height // 2))
    sheet.convert("RGB").save(out)


if __name__ == "__main__":
    a = sys.argv
    if len(a) >= 4 and a[1] == "sticker":
        pi = int(a[a.index("--palette") + 1]) if "--palette" in a else 0
        make_sticker(a[2], a[3], pi)
    elif len(a) >= 4 and a[1] == "sheet":
        make_sheet(a[2], a[3])
    else:
        print(__doc__)
