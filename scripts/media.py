from PIL import Image
import os
o='play-indie/media/slippery-slope/';os.makedirs(o,exist_ok=True)
b=Image.open('.shots/back.png').convert('RGB');logo=Image.open('art/logo.png');logo=logo.crop(logo.getbbox())
b.save(o+'back.webp',quality=86,method=6)
b.crop((560,60,1920,825)).resize((416,234),Image.LANCZOS).save(o+'tile.webp',quality=88,method=6)
logo.save(o+'logo.webp',quality=92,method=6);logo.save('public/logo.webp',quality=92,method=6)
s=b.crop((0,36,1920,1044)).resize((1200,630),Image.LANCZOS).convert('RGBA')
g=Image.new('L',(1200,1));g.putdata([int(max(0,1-x/760)*225) for x in range(1200)]);d=Image.new('RGBA',s.size,(14,9,8,255));d.putalpha(g.resize(s.size));s.alpha_composite(d)
l=logo.copy();l.thumbnail((520,400),Image.LANCZOS);s.alpha_composite(l,(44,(630-l.height)//2));s.convert('RGB').save(o+'share.jpg',quality=88)
b.crop((1010,205,1310,505)).resize((256,256),Image.LANCZOS).save('public/icon.png')
