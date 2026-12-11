"""Record source dimensions and individually reviewed A+ crop positions."""
from pathlib import Path
from PIL import Image
import csv
import json

ROOT=Path(__file__).resolve().parents[1]
source=json.loads((ROOT/'config/catalogue.json').read_text('utf-8'))
with (ROOT/'config/photo-foci.csv').open(newline='') as file:
    foci={row['image']:row for row in csv.DictReader(file)}
assert set(foci)==set(source['images']),'Every source photograph needs reviewed focal points.'
details={}
for key,entry in source['images'].items():
    point=foci[key];image=Image.open(ROOT/entry['file']);zoom=float(point['zoom'])
    details[key]={'width':image.width,'height':image.height,
        'dialCrop':[float(point['dial_x']),float(point['dial_y']),zoom],
        'braceletCrop':[float(point['bracelet_x']),float(point['bracelet_y']),min(6,zoom+.5)],'view':'front'}
(ROOT/'config/product-details.json').write_text(json.dumps(details,separators=(',',':')),'utf-8')
print('Recorded reviewed A+ details for',len(details),'unique photographs')
