"""Create product-specific photography briefs from the inspected catalogue."""
from pathlib import Path
import json

root=Path(__file__).resolve().parents[1]
catalogue=json.loads((root/'config/catalogue.json').read_text('utf-8'))
women={'integrated-round','colour-studio','forma','rettangolo','fleur','tonneau-classic','tonneau-sport','cushion-signature','petite-round','square-elegance','serpentine-round','teardrop-cuff','petite-roman','oval-classic','serpentine-tonneau','jewel-round','jewel-square','petite-square'}
construction={
 'teardrop-cuff':'This watch has a rigid OPEN metal cuff and a teardrop-shaped case. Preserve the open cuff, its visible open ends, exact connections to the case, dial outline, numeral positions and crown location. Do not replace the cuff with a leather strap, conventional linked bracelet or a closed bangle.',
 'serpentine-round':'Preserve the winding multi-turn metal bracelet and its actual connection to the round case. It must wrap naturally around the wrist as the same intact watch assembly, with the exact reference finish and dial. Do not add a leather strap or extra unrelated jewellery.',
 'serpentine-tonneau':'Preserve the winding bracelet, its rose-tone end details and the shaped case as one intact construction. Reproduce the bracelet turns and their connection to the case naturally around the wrist; do not substitute a conventional strap.',
}
scenes=['warm ivory stone and soft natural window light','a refined dark stone interior with a soft studio key light','a walnut-and-travertine interior with directional afternoon daylight']
plans=[]
for index,item in enumerate(catalogue['products']):
    source=root/catalogue['images'][item['variants'][0]['images'][0]]['file']
    if item['id']=='rettangolo':source=root/'assets/products/rettangolo.webp'
    female=item['id'] in women
    person='an ADULT FEMALE fashion model' if female else 'an adult male fashion model'
    clothes='a soft ivory blouse or a tailored neutral sleeve' if female else 'a tailored navy or charcoal jacket with a light shirt cuff'
    geometry=construction.get(item['id'],
      'Preserve the case, dial, crown and bracelet/strap as ONE intact physical assembly. Keep the exact case outline, dial colour, hour markers and bezel. The bracelet/strap must attach at the original top and bottom lug positions and wrap naturally around the wrist. Never rotate the dial or case independently of the bracelet. Keep the crown on its ORIGINAL side, in its original relationship to the dial and lugs; do not move it to the top. Do not redesign the numerals or add decorative elements.')
    prompt=(f'Use case: photorealistic-natural. Asset: Diamond Milano product-specific A+ listing and magazine photograph, landscape 3:2. '
      f'The attached photograph is a PRODUCT REFERENCE ONLY. Create a new photograph of {person} wearing the exact watch shown, '
      f'collection {item["name"]}, photographed finish {item["variants"][0]["dial"][0]}. The reference determines all physical details; ignore its packaging, background and any person already in the source. '
      f'{geometry} '
      f'Pose the model with the forearm resting horizontally, entering from the LEFT of the image and the relaxed hand extending towards the RIGHT. '
      f'The TOP/OUTSIDE of the wrist faces the camera and the watch sits centred on that surface, just above the wrist bone. '
      f'Orient the whole intact watch naturally so its face is clearly visible; keep the reference dial/bracelet alignment. '
      f'CLOSE PRODUCT FOCUS: use a realistic macro camera perspective with the watch and wrist sharp in the foreground; show a softly blurred portion of the model\'s face and upper body behind it. '
      f'The watch should be prominent through camera proximity, while retaining its natural {"delicate feminine" if female else "reference"} proportions relative to the wrist, never oversized. '
      f'Wardrobe: {clothes}. Scene: {scenes[index%3]}. Real skin, accurate fingers, believable metal reflections, fine fabric texture, controlled editorial lighting and restrained colours. '
      f'One exact watch only. No other separate jewellery, no source boxes or packaging, no floating product, no overlay text, no watermarks. '
      f'Do not invent mechanical parts, certifications, material grades or performance features. Preserve the photographed watch construction above all styling choices.')
    plans.append({'id':item['id'],'name':item['name'],'casting':'female' if female else 'male','reference':str(source),'prompt':prompt})
(root/'output/model-generation-plan.json').write_text(json.dumps(plans,ensure_ascii=False,indent=2),'utf-8')
print('Prepared',len(plans),'inspected product briefs')
