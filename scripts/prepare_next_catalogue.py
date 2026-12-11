"""Create the single editable Next.js catalogue and copy owned static assets."""
from pathlib import Path
import json
import shutil
root=Path(__file__).resolve().parents[1]
target=root/'web/src/data/products.json';target.parent.mkdir(parents=True,exist_ok=True)
source=json.loads((root/'config/catalogue.json').read_text('utf8'))
source['details']=json.loads((root/'config/product-details.json').read_text('utf8'))
sport={'timeme','sport-square','tonneau-sport','sport-round','square-sport-strap','sport-octagon'}
sculptural={'forma','fleur','cushion-signature','serpentine-round','teardrop-cuff','serpentine-tonneau','integrated-round'}
heritage={'rettangolo','tonneau-classic','petite-roman','oval-classic','roman-classic'}
straps={'fleur','tonneau-sport','sport-round','square-sport-strap','colour-studio','sport-octagon'}
women={'tonneau-sport', 'square-elegance', 'jewel-square', 'petite-round', 'tonneau-classic', 'petite-roman', 'teardrop-cuff', 'integrated-round', 'rettangolo', 'jewel-round', 'fleur', 'serpentine-round', 'serpentine-tonneau', 'colour-studio', 'cushion-signature', 'petite-square', 'oval-classic', 'forma'}
for p in source['products']:
 p['category']='women' if p['id'] in women else 'men'
 p['collection']='Sculptural Forms' if p['id'] in sculptural else 'After Hours' if p['id'] in heritage else 'Everyday Icons'
 p['styleCategories']=['Sport' if p['id'] in sport else 'Heritage' if p['id'] in heritage else 'Classic']
 if any('gold' in v['dial'][0].lower() for v in p['variants']):p['styleCategories'].append('Gold')
 p['specs']={'movement':'Quartz' if p['id']=='sport-octagon' else None,'strapMaterial':None,'caseSizeMm':None,'bandStyle':'Cuff' if p['id']=='teardrop-cuff' else 'Strap' if p['id'] in straps else 'Bracelet'}
 p['featured']=p['id'] in {'juste','forma','fleur','cushion-signature','timeme','integrated-round','rettangolo','square-sport-strap'}
 p['isNew']=p['id'] in {'integrated-round','linear-round','colour-studio','petite-square'}
 p['published']=True;p['modelImage']='model-'+p['id']
 for v in p['variants']:v.update(price=None,stock=None,active=True)
if not target.exists():target.write_text(json.dumps(source,ensure_ascii=False,indent=2),'utf8')
for directory in ['catalogue','editorial','fonts']:(root/'web/public'/directory).mkdir(parents=True,exist_ok=True)
for photo in source['images'].values():shutil.copy2(root/photo['file'],root/'web/public/catalogue'/Path(photo['file']).name)
for photo in (root/'assets/editorial').glob('*.webp'):shutil.copy2(photo,root/'web/public/editorial'/photo.name)
for font in (root/'assets/fonts').iterdir():shutil.copy2(font,root/'web/public/fonts'/font.name)
art=(root/'src/logo-art.svgpart').read_text('utf8')
(root/'web/public/brand.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 39 143 58" fill="none" color="#203c2c">'+art+'</svg>','utf8')
print('Next.js catalogue:',len(source['products']),'designs;',sum(len(p['variants']) for p in source['products']),'finishes')
