import sys; from PIL import Image
im=[Image.open(f'.shots/{int(f):04d}.png').convert('RGB') for f in sys.argv[1:]]; o=Image.new('RGB',(2000,625*((len(im)+1)//2)))
for i,x in enumerate(im): o.paste(x.resize((1000,625)),((i%2)*1000,(i//2)*625))
o.save('.shots/sheet.png')
