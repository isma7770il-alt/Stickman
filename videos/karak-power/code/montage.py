# Contact sheet of test frames (copied from videos/snow-in-gulf/code/montage.py).
# Usage: python3 montage.py out.png img1 img2 ...
# Tall frames: 5 per row at 270x480. Wide frames: 3 per row at 480x270.
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
wide = Image.open(files[0]).width > Image.open(files[0]).height
cols, w, h = (3, 480, 270) if wide else (5, 270, 480)
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (w + 8) + 8, rows * (h + 8) + 8), '#F5F3EE')
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h))
    x, y = 8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)
    sheet.paste(im, (x, y))
    d.rectangle([x, y, x + 120, y + 26], fill='#17171C'); d.text((x + 6, y + 6), f.split('/')[-1], fill='#fff')
sheet.save(out)
