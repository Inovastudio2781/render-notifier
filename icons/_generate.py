"""Generate placeholder icons for Axis Render Notifier.

Produces icon-24.png, icon-48.png, icon-96.png in this directory. The mark
is a minimalist axis cross (horizontal + vertical lines) with a single
accent dot at the intersection — the same visual concept the panel header
uses, scaled down. Replace with a final logo when the brand is finalized.
"""
from PIL import Image, ImageDraw

BG = (11, 11, 12, 255)          # --bg
LINE = (244, 244, 245, 255)     # --text-primary
ACCENT = (229, 56, 59, 255)     # --accent (MXM-style red)

def make(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), BG)
    d = ImageDraw.Draw(img)
    # rounded corners by drawing a slightly inset rounded rect mask
    radius = max(2, size // 6)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=BG)
    # axis lines
    pad = max(3, size // 5)
    line_w = max(1, size // 24)
    cx = size // 2
    cy = size // 2
    d.line([(pad, cy), (size - pad, cy)], fill=LINE, width=line_w)
    d.line([(cx, pad), (cx, size - pad)], fill=LINE, width=line_w)
    # accent dot at intersection
    dot_r = max(2, size // 8)
    d.ellipse(
        (cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r),
        fill=ACCENT,
    )
    return img

if __name__ == "__main__":
    import os
    here = os.path.dirname(os.path.abspath(__file__))
    for s in (24, 48, 96):
        img = make(s)
        img.save(os.path.join(here, f"icon-{s}.png"), format="PNG")
        # also write @2x for retina
        img2 = make(s * 2)
        img2.save(os.path.join(here, f"icon-{s}@2x.png"), format="PNG")
    print("ok")
