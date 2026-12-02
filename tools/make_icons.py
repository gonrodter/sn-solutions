"""Favicons, logo PNG e imagen para redes a partir del logo vectorizado (rasterizado antes con qlmanage).
Uso: python3 tools/make_icons.py <logo-sn.svg.png> <logo-sn-marca.svg.png>"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
NAVY=(19,79,123); BONE=(244,242,238)
def alpha_logo(path, color):
    im=Image.open(path).convert('L')
    a=im.point(lambda v:255-v)
    bb=a.getbbox(); a=a.crop(bb)
    out=Image.new('RGBA',a.size,color+(0,)); out.putalpha(a); return out
full=alpha_logo(sys.argv[1],NAVY); mark=alpha_logo(sys.argv[2],NAVY)
# logo PNG para schema
l=full.copy(); l.thumbnail((600,600)); bg=Image.new('RGBA',(l.width+80,l.height+80),BONE+(255,)); bg.alpha_composite(l,(40,40)); bg.convert('RGB').save('public/assets/logo-sn.png')
# iconos cuadrados: marca en azul sobre hueso
def square(size, pad=.2, radius=0):
    c=Image.new('RGBA',(size,size),BONE+(255,)); m=mark.copy(); m.thumbnail((int(size*(1-2*pad)),)*2, Image.LANCZOS)
    c.alpha_composite(m,((size-m.width)//2,(size-m.height)//2)); return c
square(180,.16).convert('RGB').save('public/assets/apple-touch-icon.png')
square(192,.16).convert('RGB').save('public/assets/icon-192.png')
square(512,.16).convert('RGB').save('public/assets/icon-512.png')
square(64,.1).save('public/favicon.ico',sizes=[(16,16),(32,32),(48,48),(64,64)])
# imagen para redes 1200x630
ph=Image.open('source-assets/unsplash/salon-luminoso.jpg').convert('RGB')
r=max(1200/ph.width,630/ph.height); ph=ph.resize((int(ph.width*r)+1,int(ph.height*r)+1),Image.LANCZOS)
x=(ph.width-1200)//2; y=int((ph.height-630)*.6); ph=ph.crop((x,y,x+1200,y+630))
ov=Image.new('RGBA',(1200,630),(18,16,13,0)); d=ImageDraw.Draw(ov)
for i in range(630): d.line([(0,i),(1200,i)],fill=(18,16,13,int(70+120*(i/630)**1.4)))
ph=ph.convert('RGBA'); ph.alpha_composite(ov)
w=full.copy(); w.thumbnail((170,170)); white=Image.new('RGBA',w.size,(255,255,255,0)); white.putalpha(w.split()[3]); ph.alpha_composite(white,(64,56))
try: f=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',64)
except Exception: f=ImageFont.load_default()
d=ImageDraw.Draw(ph)
d.text((64,430),'GESTIONAMOS ESPACIOS',font=f,fill='white'); d.text((64,505),'CUIDAMOS ACTIVOS',font=f,fill='white')
ph.convert('RGB').save('public/assets/og-sn-solutions.jpg',quality=84)
print('ok')
