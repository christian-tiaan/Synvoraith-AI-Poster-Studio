from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

p = Path("tests/fixtures/poster-e2e.png")
p.parent.mkdir(parents=True, exist_ok=True)
im = Image.new("RGB", (768, 960), (24, 20, 18))
draw = ImageDraw.Draw(im)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 42)

# Two deliberately separated, high-contrast text blocks. Keeping them far
# apart makes OCR return distinct lines so region switching is testable.
draw.rounded_rectangle((48, 130, 720, 300), radius=22, fill=(190, 75, 25))
draw.text((76, 190), "INTELLIGENT WORKFLOWS", font=font, fill=(255, 255, 255))
draw.rounded_rectangle((48, 650, 720, 820), radius=22, fill=(105, 48, 25))
draw.text((76, 710), "AUTOMATE BUSINESS TASKS", font=font, fill=(255, 230, 190))

# A separate, high-contrast illustration gives the visual-region detector
# a real non-text object to identify and crop in the browser test.
draw.rounded_rectangle((260, 390, 535, 590), radius=28, fill=(238, 142, 48), outline=(255, 238, 205), width=10)
draw.ellipse((315, 420, 480, 565), fill=(42, 32, 27), outline=(255, 245, 220), width=9)
draw.ellipse((360, 450, 435, 525), fill=(245, 190, 95))
draw.line((280, 490, 515, 490), fill=(255, 248, 230), width=8)
im.save(p)

# A landscape fixture verifies that the editor keeps the uploaded source dimensions.
landscape = Image.new("RGB", (1200, 628), (28, 22, 18))
landscape_draw = ImageDraw.Draw(landscape)
landscape_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54)
landscape_draw.rounded_rectangle((55, 90, 1145, 300), radius=28, fill=(190, 75, 25))
landscape_draw.text((95, 165), "LANDSCAPE SOURCE RESOLUTION", font=landscape_font, fill=(255, 245, 225))
landscape.save(p.parent / "poster-landscape-e2e.png")

# Square and story fixtures cover common social-media poster ratios.
for filename, size, label in [
    ("poster-square-e2e.png", (1080, 1080), "SQUARE SOURCE RESOLUTION"),
    ("poster-story-e2e.png", (640, 1136), "STORY SOURCE RESOLUTION"),
]:
    social = Image.new("RGB", size, (26, 21, 18))
    social_draw = ImageDraw.Draw(social)
    social_font = ImageFont.truetype(
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        max(28, min(size) // 18),
    )
    margin = max(32, min(size) // 16)
    box_height = max(110, min(size) // 4)
    social_draw.rounded_rectangle(
        (margin, margin, size[0] - margin, margin + box_height),
        radius=max(16, margin // 2),
        fill=(190, 75, 25),
    )
    social_draw.text(
        (margin + 18, margin + box_height // 3),
        label,
        font=social_font,
        fill=(255, 245, 225),
    )
    social.save(p.parent / filename)
