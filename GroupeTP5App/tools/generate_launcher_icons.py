from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android" / "app" / "src" / "main" / "res"
OUTPUT = ROOT / "assets" / "icon-source.png"

SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def create_base_icon() -> Image.Image:
    size = 1024
    image = Image.new("RGBA", (size, size), "#08111f")
    draw = ImageDraw.Draw(image)

    for y in range(size):
      ratio = y / (size - 1)
      r = int(8 + (18 - 8) * ratio)
      g = int(17 + (88 - 17) * ratio)
      b = int(31 + (125 - 31) * ratio)
      draw.line((0, y, size, y), fill=(r, g, b, 255))

    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse((100, 80, 660, 640), fill=(56, 189, 248, 110))
    glow_draw.ellipse((420, 430, 920, 930), fill=(20, 184, 166, 95))
    glow = glow.filter(ImageFilter.GaussianBlur(42))
    image = Image.alpha_composite(image, glow)
    draw = ImageDraw.Draw(image)

    card = (146, 146, 878, 878)
    draw.rounded_rectangle(card, radius=220, fill=(10, 22, 40, 245))

    lock_body = (335, 400, 690, 730)
    draw.rounded_rectangle(lock_body, radius=90, fill=(226, 232, 240, 255))
    draw.rounded_rectangle((390, 265, 635, 520), radius=120, outline=(125, 211, 252, 255), width=34)
    draw.rounded_rectangle((438, 330, 587, 485), radius=75, fill=(10, 22, 40, 255))
    draw.rectangle((490, 540, 533, 655), fill=(10, 22, 40, 255))
    draw.ellipse((465, 495, 560, 590), fill=(10, 22, 40, 255))

    for index, start_y in enumerate((470, 560, 650)):
        color = (56, 189, 248, 255) if index != 1 else (125, 211, 252, 255)
        draw.rounded_rectangle((210, start_y, 300, start_y + 24), radius=12, fill=color)
        draw.rounded_rectangle((725, start_y, 815, start_y + 24), radius=12, fill=color)

    badge = (662, 182, 852, 332)
    draw.rounded_rectangle(badge, radius=60, fill=(20, 184, 166, 255))

    try:
        font = ImageFont.truetype("arialbd.ttf", 88)
    except OSError:
        font = ImageFont.load_default()

    draw.text((705, 209), "TP5", font=font, fill=(8, 17, 31, 255))
    return image


def save_icons(image: Image.Image) -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUTPUT)

    for folder, size in SIZES.items():
        target_dir = RES / folder
        target_dir.mkdir(parents=True, exist_ok=True)
        resized = image.resize((size, size), Image.LANCZOS)
        resized.save(target_dir / "ic_launcher.png")
        resized.save(target_dir / "ic_launcher_round.png")


if __name__ == "__main__":
    save_icons(create_base_icon())
