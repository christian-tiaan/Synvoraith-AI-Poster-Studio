from PIL import Image, ImageDraw, ImageFont
import argparse, json, os, random, re

SIZES = {"portrait": (768, 960), "square": (900, 900), "landscape": (1200, 628), "story": (640, 1136)}
ORANGE = "#ff7a24"
DARK = "#101316"
LIGHT = "#f5f0e9"

def font(size, bold=False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()

def wrap(draw, text, fnt, width):
    lines, current = [], ""
    for word in re.sub(r"\\s+", " ", text).split():
        trial = f"{current} {word}".strip()
        if current and draw.textbbox((0, 0), trial, font=fnt)[2] > width:
            lines.append(current); current = word
        else:
            current = trial
    if current: lines.append(current)
    return lines

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--prompt", default="Intelligent automation for modern businesses")
    p.add_argument("--format", choices=SIZES, default="portrait")
    p.add_argument("--headline", default="IDEAS INTO IMPACT")
    p.add_argument("--support", default="")
    p.add_argument("--output", default="outputs/generated-poster.png")
    args = p.parse_args()
    w, h = SIZES[args.format]
    img = Image.new("RGB", (w, h), DARK)
    draw = ImageDraw.Draw(img, "RGBA")
    # Atmospheric orange geometry; deterministic layout from prompt hash.
    seed = sum(ord(c) for c in args.prompt)
    rng = random.Random(seed)
    cx, cy, radius = int(w*.77), int(h*.34), int(min(w,h)*.27)
    for i in range(8):
        r = int(radius*(.38+i*.13))
        draw.arc((cx-r, cy-r, cx+r, cy+r), 15+i*9, 300+i*9, fill=(255,122,36,75), width=max(2,w//420))
    for i in range(22):
        angle = (i/22)*6.28318
        x, y = int(cx+__import__("math").cos(angle)*radius), int(cy+__import__("math").sin(angle)*radius)
        draw.ellipse((x-4,y-4,x+4,y+4), fill=(255,122,36,150))
    for _ in range(14):
        x1, y1 = rng.randint(int(w*.52),w), rng.randint(int(h*.08),int(h*.66))
        x2, y2 = x1+rng.randint(-90,90), y1+rng.randint(-90,90)
        draw.line((x1,y1,x2,y2), fill=(255,122,36,28), width=2)
    margin = int(w*.075)
    draw.rounded_rectangle((margin,int(h*.075),margin+int(w*.12),int(h*.075)+7), radius=3, fill=ORANGE)
    draw.text((margin,int(h*.12)), "SYNVORAITH  /  IDEAS INTO IMPACT", font=font(max(12,int(w*.018)),True), fill="#b9b9b9")
    draw.text((margin,int(h*.17)), args.prompt[:90].upper(), font=font(max(10,int(w*.014))), fill="#ffad79")
    headline_font = font(max(24,int(w*.078)),True)
    lines=[]
    for paragraph in args.headline.split("\\n"):
        lines.extend(wrap(draw, paragraph, headline_font, int(w*.82)))
    while len(lines)>5 and headline_font.size>22:
        headline_font=font(headline_font.size-2,True); lines=[]
        for paragraph in args.headline.split("\\n"):
            lines.extend(wrap(draw,paragraph,headline_font,int(w*.82)))
    y = int(h*(.48 if args.format=="landscape" else .43))
    for line in lines[:5]:
        draw.text((margin,y),line,font=headline_font,fill=LIGHT,stroke_width=0)
        y += int(headline_font.size*1.13)
    if args.support:
        sf=font(max(14,int(w*.027)))
        for line in wrap(draw,args.support,sf,int(w*.78))[:4]:
            y += int(sf.size*.5)
            draw.text((margin,y),line,font=sf,fill="#c4c0bb")
            y += int(sf.size*1.35)
    footer_y=int(h*.89)
    draw.line((margin,footer_y,w-margin,footer_y),fill=(255,122,36,210),width=2)
    draw.text((margin,footer_y+int(h*.025)),"SYNVORAITH AI  ·  INTELLIGENT AUTOMATION",font=font(max(11,int(w*.018)),True),fill=LIGHT)
    os.makedirs(os.path.dirname(args.output) or ".",exist_ok=True)
    img.save(args.output,optimize=True)
    with open(os.path.splitext(args.output)[0]+".json","w",encoding="utf-8") as f:
        json.dump({"prompt":args.prompt,"format":args.format,"headline":args.headline,"support":args.support,"generator":"Pillow template compositor (not a trained text-to-image model)"},f,indent=2)
    print(f"Created {args.output} ({w}x{h})")

if __name__=="__main__":
    main()
