from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
p=Path("tests/fixtures/poster-e2e.png")
p.parent.mkdir(parents=True, exist_ok=True)
im=Image.new("RGB",(768,960),(24,20,18))
d=ImageDraw.Draw(im)
try:
    font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",68)
except OSError:
    font=ImageFont.load_default()
d.rounded_rectangle((52,270,716,460),radius=24,fill=(190,75,25))
d.text((88,320),"SYNVORAITH",font=font,fill=(255,255,255),stroke_width=1)
d.text((90,520),"INTELLIGENT WORKFLOWS",font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",30),fill=(245,180,90))
im.save(p)
