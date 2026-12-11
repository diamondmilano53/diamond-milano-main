"""Save reviewed model images in the project and keep their generation briefs."""
from pathlib import Path
from PIL import Image, ImageDraw
import json

root=Path(__file__).resolve().parents[1]
catalogue=json.loads((root/'config/catalogue.json').read_text('utf-8'))
products={item['id']:item for item in catalogue['products']}
records=[]
for path in (root/'output/model-results').glob('*.json'):
    record=json.loads(path.read_text('utf-8-sig'))
    source=Path(record['source'])
    target=root/'assets/editorial'/('model-'+record['id']+'.webp')
    if not target.exists() or target.stat().st_mtime<source.stat().st_mtime:
        image=Image.open(source).convert('RGB')
        image.thumbnail((1536,1024))
        image.save(target,'WEBP',quality=86,method=6)
    records.append({**{key:value for key,value in record.items() if key!='source'},'file':target.name,'name':products[record['id']]['name']})
records.sort(key=lambda item:list(products).index(item['id']))
(root/'assets/editorial/model-generation.json').write_text(json.dumps({'tool':'Built-in ImageGen','images':records},ensure_ascii=False,indent=2),'utf-8')
sheet=Image.new('RGB',(1200,((len(records)+3)//4)*225),'#f4f2e9')
draw=ImageDraw.Draw(sheet)
for position,item in enumerate(records):
    image=Image.open(root/'assets/editorial'/item['file']);image.thumbnail((295,195))
    x=(position%4)*300;y=(position//4)*225
    sheet.paste(image,(x+(300-image.width)//2,y))
    draw.text((x+5,y+199),item['name'],fill='black')
sheet.save(root/'output/model-review.jpg',quality=90)
print(f'{len(records)} of {len(products)} model images saved in the project')
