from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
NAVY = (10, 74, 80, 255)
INTER_B = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
INTER_M = "/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf"
JP = "/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf"


def spaced(draw, cx, y, text, font, fill, spacing):
    widths = [draw.textlength(ch, font=font) for ch in text]
    total = sum(widths) + spacing * (len(text) - 1)
    x = cx - total / 2
    for ch, w in zip(text, widths):
        draw.text((x, y), ch, font=font, fill=fill)
        x += w + spacing
    return total


def logo(draw, cx, y, scale, fill=NAVY, sub=True):
    f = ImageFont.truetype(INTER_B, int(120 * scale))
    tw = spaced(draw, cx, y, "AURA", f, fill, int(38 * scale))
    if sub:
        ly = y + int(170 * scale)
        draw.line([(cx - tw / 2, ly), (cx + tw / 2, ly)], fill=fill, width=max(2, int(3 * scale)))
        fs = ImageFont.truetype(INTER_M, int(26 * scale))
        spaced(draw, cx, ly + int(22 * scale), "ONLINE CALISTHENICS SCHOOL", fs, fill, int(4 * scale))


# small watermark (top-left)
im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
f = ImageFont.truetype(INTER_B, 44)
spaced(d, 150, 52, "AURA", f, NAVY, 14)
im.save("ov_logo.png")

# captions
caps = ["道具もジムもいらない。", "才能じゃなくて、順番の問題。", "懸垂ゼロ回からでも、大丈夫。"]
for i, text in enumerate(caps, 1):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fj = ImageFont.truetype(JP, 58)
    tw = d.textlength(text, font=fj)
    padx, y0, h = 48, 1430, 112
    d.rounded_rectangle([W / 2 - tw / 2 - padx, y0, W / 2 + tw / 2 + padx, y0 + h], radius=56, fill=(10, 74, 80, 225))
    d.text((W / 2, y0 + h / 2), text, font=fj, fill=(255, 255, 255, 255), anchor="mm",
           stroke_width=1, stroke_fill=(255, 255, 255, 255))
    im.save(f"ov_cap{i}.png")

# end card
im = Image.new("RGBA", (W, H), (244, 247, 248, 255))
d = ImageDraw.Draw(im)
logo(d, W / 2, 640, 1.6)
fj = ImageFont.truetype(JP, 50)
d.text((W / 2, 1060), "オンラインカリステニクススクール", font=fj, fill=NAVY, anchor="mm", stroke_width=1, stroke_fill=NAVY)
fj2 = ImageFont.truetype(JP, 64)
d.text((W / 2, 1230), "カラダひとつで、倒立まで。", font=fj2, fill=NAVY, anchor="mm", stroke_width=1, stroke_fill=NAVY)
d.rounded_rectangle([W / 2 - 230, 1350, W / 2 + 230, 1450], radius=50, fill=NAVY)
fc = ImageFont.truetype(INTER_B, 44)
spaced(d, W / 2, 1371, "COMING SOON", fc, (255, 255, 255, 255), 6)
im.convert("RGB").save("endcard.png")
