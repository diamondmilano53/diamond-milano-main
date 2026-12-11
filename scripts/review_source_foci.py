"""Internal contact sheets with source-coordinate guides for crop review."""
from pathlib import Path
from PIL import Image,ImageDraw
import json
root=Path(__file__).resolve().parents[1]
c=json.loads((root/'config/catalogue.json').read_text('utf8'))
entries=list(c['images'].items())
for start in range(0,len(entries),26):
 sheet=Image.new('RGB',(1000,2100),'#eaeae2');draw=ImageDraw.Draw(sheet)
 for i,(key,value) in enumerate(entries[start:start+26]):
  image=Image.open(root/value['file']);image.thumbnail((230,260))
  x=(i%4)*250+(250-image.width)//2;y=(i//4)*300+15
  sheet.paste(image,(x,y));draw.rectangle((x,y,x+image.width,y+image.height),outline='#111111')
  for ratio in [.25,.5,.75]:
   draw.line((x+ratio*image.width,y,x+ratio*image.width,y+image.height),fill='#009f9944',width=1)
   draw.line((x,y+ratio*image.height,x+image.width,y+ratio*image.height),fill='#009f9944',width=1)
  draw.text((i%4*250+8,i//4*300+280),key,fill='black')
 sheet.save(root/'output'/f'foci-{start//26+1:02}.jpg',quality=94)
