"""Generate the installer background image (resources/background.png).

macOS productbuild renders this on the left side of the installer chrome,
behind the step indicator. The image should feel branded but recede behind
the install content. We render a subtle dark gradient with the AXIS
wordmark in the bottom-left, a soft red glow at top-right, and the
section label "RENDER NOTIFIER · INSTALLER" in mono caps.
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 620, 418
BG_TOP = (15, 15, 18, 255)
BG_BOT = (8, 8, 10, 255)
ACCENT = (229, 56, 59, 255)
ACCENT_GLOW = (229, 56, 59, 60)
TEXT_PRIMARY = (244, 244, 245, 255)
TEXT_TERTIARY = (90, 90, 96, 255)


def gradient():
    img = Image.new("RGBA", (W, H), BG_TOP)
    px = img.load()
    for y in range(H):
        t = y / (H - 1)
        r = int(BG_TOP[0] + (BG_BOT[0] - BG_TOP[0]) * t)
        g = int(BG_TOP[1] + (BG_BOT[1] - BG_TOP[1]) * t)
        b = int(BG_TOP[2] + (BG_BOT[2] - BG_TOP[2]) * t)
        for x in range(W):
            px[x, y] = (r, g, b, 255)
    return img


def soft_glow(img, cx, cy, radius, color):
    """Draw a radial soft glow at (cx, cy)."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for r in range(radius, 0, -2):
        alpha = int(color[3] * (1 - r / radius) ** 2)
        d.ellipse(
            (cx - r, cy - r, cx + r, cy + r),
            fill=(color[0], color[1], color[2], alpha),
        )
    layer = layer.filter(ImageFilter.GaussianBlur(8))
    img.alpha_composite(layer)


def best_font(candidates, size):
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def draw():
    img = gradient()
    # The installer chrome shows the left ~30% prominently behind the step
    # sidebar; the rest sits behind the install content. Keep branding on
    # the left, decorative glow on the right.
    soft_glow(img, W - 60, H // 2, 280, ACCENT_GLOW)
    soft_glow(img, 30, H - 30, 220, (229, 56, 59, 32))

    d = ImageDraw.Draw(img)

    tag_font = best_font([
        "/System/Library/Fonts/SFNSMono.ttf",
        "/Library/Fonts/Menlo.ttc",
        "/System/Library/Fonts/Courier.dfont",
    ], 11)

    # Top-left: tiny tag row
    d.ellipse((36, 38, 41, 43), fill=ACCENT)
    d.text((50, 34), "AXIS · 01", font=tag_font, fill=TEXT_TERTIARY)

    # Center-left: large AXIS wordmark, vertical rhythm:
    #   subtitle (mono caps) just above
    #   wordmark below
    sub_font = best_font([
        "/System/Library/Fonts/SFNSMono.ttf",
        "/Library/Fonts/Menlo.ttc",
        "/System/Library/Fonts/Courier.dfont",
    ], 10)
    wordmark_font = best_font([
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/Library/Fonts/Arial Bold.ttf",
    ], 64)

    base_y = int(H * 0.55)
    d.text((42, base_y - 22), "RENDER NOTIFIER", font=sub_font, fill=TEXT_TERTIARY)
    d.text((40, base_y), "AXIS", font=wordmark_font, fill=ACCENT)

    # Hairline rule below
    d.line([(40, base_y + 78), (180, base_y + 78)], fill=(255, 255, 255, 30), width=1)

    # Footer micro-tag
    d.text((40, H - 28), "INSTALLER · 1.0", font=sub_font, fill=TEXT_TERTIARY)

    return img


if __name__ == "__main__":
    import os
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "background.png")
    img = draw()
    img.convert("RGB").save(out, format="PNG", optimize=True)
    print(f"wrote {out}  ({img.size[0]}x{img.size[1]})")
