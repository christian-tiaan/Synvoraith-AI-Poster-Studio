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
im.save(p)

# A landscape fixture verifies that the editor keeps the uploaded source dimensions.
landscape = Image.new("RGB", (1200, 628), (28, 22, 18))
landscape_draw = ImageDraw.Draw(landscape)
landscape_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 54)
landscape_draw.rounded_rectangle((55, 90, 1145, 300), radius=28, fill=(190, 75, 25))
landscape_draw.text((95, 165), "LANDSCAPE SOURCE RESOLUTION", font=landscape_font, fill=(255, 245, 225))
landscape.save(p.parent / "poster-landscape-e2e.png")
