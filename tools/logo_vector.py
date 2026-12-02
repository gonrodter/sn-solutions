"""Vectoriza el logo de SN Solutions a partir de la captura ampliada del avatar de Instagram.
Uso: python3 tools/logo_vector.py source-assets/logo/logo-ig-zoom.png public/assets
Genera logo-sn.svg (completo) y logo-sn-marca.svg (solo «SN» y la casita), en currentColor."""
import sys, subprocess, re, os, tempfile
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
# máscara: azul de marca (R bajo, B alto)
mask = Image.new('L', (W, H), 255)
px, mp = im.load(), mask.load()
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]
        # fondo crema ~ (243,242,238), azul ~ (19,79,123): mezcla suave por el canal rojo
        t = (r - 19) / (243 - 19)
        mp[x, y] = max(0, min(255, int(t * 255)))
bbox = Image.eval(mask, lambda v: 255 if v < 128 else 0).getbbox()
def trace(region, name):
    m = mask.crop(region)
    m = m.resize((m.width * 6, m.height * 6), Image.BICUBIC).point(lambda v: 0 if v < 128 else 255).convert('1')
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'm.bmp'); m.save(p)
        svg = subprocess.run(['potrace', p, '-s', '-o', '-', '--turdsize', '8', '--alphamax', '1.0', '--opttolerance', '0.4'], capture_output=True, text=True).stdout
    svg = re.sub(r'<\?xml.*?\?>\s*|<!DOCTYPE.*?>\s*|<metadata>.*?</metadata>\s*', '', svg, flags=re.S)
    svg = svg.replace('fill="#000000"', 'fill="currentColor"')
    svg = re.sub(r'width="[^"]+" height="[^"]+"', '', svg, count=1)
    svg = svg.replace('<svg ', '<svg role="img" aria-label="SN Solutions" ', 1)
    open(os.path.join(out, name), 'w').write(svg)
pad = 4
trace((bbox[0]-pad, bbox[1]-pad, bbox[2]+pad, bbox[3]+pad), 'logo-sn.svg')
# la marca: hasta el hueco entre la casita y «SOLUTIONS»
rows = [any(mp[x, y] == 0 for x in range(bbox[0], bbox[2])) for y in range(bbox[1], bbox[3])]
gap = next(i for i in range(len(rows)//3, len(rows)) if not rows[i])
trace((bbox[0]-pad, bbox[1]-pad, bbox[2]+pad, bbox[1]+gap+pad), 'logo-sn-marca.svg')
print(bbox, gap)
