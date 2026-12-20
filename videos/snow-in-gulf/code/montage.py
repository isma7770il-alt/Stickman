# Usage: python3 montage.py out.png img1 img2 ...  (5 per row, scaled to 270x480)
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
cols = 5; w, h = 270, 480; rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (w + 8) + 8, rows * (h + 8) + 8), '#F5F3EE')
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h))
    x, y = 8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)
    sheet.paste(im, (x, y))
    d.rectangle([x, y, x + 120, y + 26], fill='#17171C'); d.text((x + 6, y + 6), f.split('/')[-1], fill='#fff')
sheet.save(out)
