"""Import the inspected Drive inventory without duplicating image bytes."""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib
import json

root = Path(__file__).resolve().parents[1]
records = json.loads((root/'output/photo-index.json').read_text('utf-8'))
photos = {item['index']: item for item in records}
destination = root/'assets/catalogue'
destination.mkdir(parents=True, exist_ok=True)
media = {}
for number, item in photos.items():
    source = root/item['path']
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    target = destination/(digest[:16]+'.webp')
    if not target.exists():
        image = ImageOps.exif_transpose(Image.open(source)).convert('RGB')
        image.thumbnail((1440,1800))
        image.save(target,'WEBP',quality=85,method=6)
    media[str(number)] = {'file':target.relative_to(root).as_posix(),'sourceId':item['id'],'sha256':digest,'md5':item['md5'],'sourceName':item['title']}

# shortcut: indexes belong to the inspected Dec 10 inventory; review this map before importing a new batch.
# Each row is one photographed finish; multiple numbers are gallery angles.
definitions = [
 ('timeme','gmt-master-ii','GMT-Master II','unisex','A two-tone bezel gives this round silhouette a distinctive sporting character.','إطار بلونين يمنح هذا التصميم الدائري طابعاً رياضياً مميّزاً.',[
  ('Coke · Black & red','كوك · أسود وأحمر',[70]),('Pepsi · Blue & red','بيبسي · أزرق وأحمر',[67]),('Batman · Blue & black','باتمان · أزرق وأسود',[69]),('Black & green','أسود وأخضر',[65]),('Black & gold','أسود وذهبي',[66]),('Orange & black','برتقالي وأسود',[68])]),
 ('juste','justdate','JustDate','unisex','A fluted bezel, a date window and a spectrum of photographed dial finishes.','إطار محزّز ونافذة تاريخ ومجموعة من ألوان الميناء المصوّرة.',[
  ('Midnight Blue','أزرق ليلي',[86]),('Forest Green','أخضر غامق',[157]),('Charcoal','رمادي فحمي',[89]),('Silver · pale dial','فضّي · ميناء فاتح',[71,73]),('Silver · ice blue','فضّي · أزرق جليدي',[72,74]),('Two-tone · ivory','ثنائي اللون · عاجي',[75]),('Rose tone · champagne','وردي ذهبي · شامبانيا',[76]),('Two-tone · mint','ثنائي اللون · نعناعي',[77]),('Rose tone · ivory','وردي ذهبي · عاجي',[78]),('Gold tone · black','ذهبي · أسود',[79]),('Gold tone · yellow','ذهبي · أصفر',[80]),('Rose tone · ice blue','وردي ذهبي · أزرق جليدي',[81]),('Rose tone · black','وردي ذهبي · أسود',[82]),('Silver · ivory markers','فضّي · علامات عاجية',[83,85]),('Silver · slate','فضّي · رمادي مزرق',[84]),('Silver · blue detail','فضّي · تفاصيل زرقاء',[87]),('Silver · turquoise','فضّي · فيروزي',[88])]),
 ('forma','crash','Crash','women','An asymmetric case and elongated Roman numerals create a sculptural silhouette.','علبة غير متماثلة وأرقام رومانية ممدودة تمنح الساعة شكلاً فنياً.',[
  ('Gold & onyx black','ذهبي وأسود',[120]),('Silver & green','فضّي وأخضر',[121]),('Gold & charcoal','ذهبي ورمادي',[122])]),
 ('rettangolo','tank-francaise','Tank Française','unisex','A rectangular silver-tone silhouette with graphic Roman numerals.','تصميم مستطيل فضّي اللون مع أرقام رومانية واضحة.',[
  ('Silver & ivory','فضّي وعاجي',[135,137]),('Silver & navy','فضّي وكحلي',[136,140]),('Silver & charcoal','فضّي ورمادي',[138]),('Silver & ice blue','فضّي وأزرق جليدي',[139])]),
 ('fleur','sweet-alhambra','Sweet Alhambra','women','A floral outline, a decorative edge and colourful straps.','تصميم زهري وحافة مزخرفة وأحزمة بألوان متنوّعة.',[
  ('Blush & gold','وردي وذهبي',[24]),('Red & ivory','أحمر وعاجي',[25,32]),('Black & ivory · gold tone','أسود وعاجي · ذهبي',[26]),('Green & onyx','أخضر وأسود',[27]),('Black & onyx','أسود',[28]),('Pink & silver tone','وردي وفضّي',[29]),('Green & gold tone','أخضر وذهبي',[30]),('Black & ivory · silver tone','أسود وعاجي · فضّي',[31])]),
 ('cushion-classic','cushion-classic','Cushion Classic','unisex','A softened square dial and linked bracelet for a composed everyday look.','ميناء مربع بحواف ناعمة وسوار بوصلات لإطلالة يومية متوازنة.',[
  ('Two-tone · cream','ثنائي اللون · كريمي',[1]),('Two-tone · ivory','ثنائي اللون · عاجي',[2]),('Two-tone · grey','ثنائي اللون · رمادي',[3]),('Two-tone · blue','ثنائي اللون · أزرق',[4]),('Gold · green','ذهبي · أخضر',[5]),('Silver · green','فضّي · أخضر',[6]),('Two-tone · green','ثنائي اللون · أخضر',[7])]),
 ('sport-square','sport-square','Sport Square','unisex','A structured case and integrated linked bracelet, presented in contrasting tones.','علبة هندسية وسوار بوصلات متّصل بها، بألوان متباينة.',[
  ('Gold · black','ذهبي · أسود',[12,22]),('Two-tone · black','ثنائي اللون · أسود',[13,23]),('Two-tone · white','ثنائي اللون · أبيض',[14,9]),('Two-tone · ice blue','ثنائي اللون · أزرق جليدي',[15]),('Gold · ice blue','ذهبي · أزرق جليدي',[16,10,11]),('Rose · ivory','وردي ذهبي · عاجي',[17,8]),('Rose · ice blue','وردي ذهبي · أزرق جليدي',[18,21]),('Rose · black','وردي ذهبي · أسود',[19,20])]),
 ('tonneau-classic','tonneau-classic','Tonneau Classic','women','A softly curved case with Roman dial details and a linked bracelet.','علبة منحنية برفق وميناء بأرقام رومانية وسوار بوصلات.',[
  ('Silver · black','فضّي · أسود',[33]),('Gold · ivory','ذهبي · عاجي',[34]),('Two-tone · black','ثنائي اللون · أسود',[35]),('Gold · blush','ذهبي · وردي',[36]),('Two-tone · ivory','ثنائي اللون · عاجي',[37]),('Gold · pale green','ذهبي · أخضر فاتح',[38])]),
 ('tonneau-sport','tonneau-sport','Tonneau Sport','unisex','Expressive barrel-shaped designs with colourful straps and detailed dials.','تصاميم جريئة بعلب برميلية وأحزمة ملوّنة وموانئ غنية بالتفاصيل.',[
  ('Pink','وردي',[39]),('Charcoal','رمادي فحمي',[40]),('Brown','بنّي',[41]),('White','أبيض',[42]),('Green','أخضر',[43,44]),('Black · red detail','أسود · تفاصيل حمراء',[45]),('Navy','كحلي',[46,48]),('Black','أسود',[47]),('White · decorative case','أبيض · علبة مزخرفة',[49]),('White · open-work dial','أبيض · ميناء مكشوف التفاصيل',[159]),('Green · open-work dial','أخضر · ميناء مكشوف التفاصيل',[164]),('Navy · open-work dial','كحلي · ميناء مكشوف التفاصيل',[169,174]),('Black · green case','أسود · علبة خضراء',[183]),('Black · decorative case','أسود · علبة مزخرفة',[184]),('Black · red case','أسود · علبة حمراء',[200]),('Brown · detailed dial','بنّي · ميناء مفصّل',[201])]),
 ('cushion-signature','cushion-signature','Cushion Signature','unisex','Concentric case details frame a rounded-square dial.','تفاصيل متدرّجة تحيط بميناء مربع بحواف دائرية.',[
  ('Two-tone · silver dial','ثنائي اللون · ميناء فضّي',[50]),('Two-tone · ice blue','ثنائي اللون · أزرق جليدي',[51]),('Gold · green','ذهبي · أخضر',[52,165]),('Silver · green','فضّي · أخضر',[53]),('Silver · grey','فضّي · رمادي',[54]),('Gold · brown','ذهبي · بنّي',[141,178]),('Gold · pale blue','ذهبي · أزرق فاتح',[142]),('Silver · blue','فضّي · أزرق',[143]),('Gold · pale dial','ذهبي · ميناء فاتح',[180]),('Two-tone · ivory','ثنائي اللون · عاجي',[186]),('Two-tone · blue','ثنائي اللون · أزرق',[198])]),
 ('petite-round','petite-round','Petite Round','women','A small round silhouette and a decorative linked bracelet.','تصميم دائري صغير وسوار بوصلات مزخرفة.',[('Gold tone','ذهبي',[55]),('Silver tone','فضّي',[56])]),
 ('square-elegance','square-elegance','Square Elegance','unisex','Architectural square lines and a bracelet in contrasting metal tones.','خطوط مربعة هندسية وسوار بألوان معدنية متباينة.',[
  ('Silver · ivory','فضّي · عاجي',[57,61]),('Silver · pale blue','فضّي · أزرق فاتح',[58]),('Two-tone · brown','ثنائي اللون · بنّي',[59,63,182]),('Gold · silver dial','ذهبي · ميناء فضّي',[60,62]),('Silver · blue','فضّي · أزرق',[64,156,167]),('Two-tone · pale dial','ثنائي اللون · ميناء فاتح',[162,168,171]),('Silver · grey','فضّي · رمادي',[185]),('Two-tone · black','ثنائي اللون · أسود',[203])]),
 ('serpentine-round','serpentine-round','Serpentine Round','women','A wrap-around bracelet with a round decorative dial.','سوار ملتف مع ميناء دائري مزخرف.',[
  ('Gold · black','ذهبي · أسود',[90,163]),('Gold · ivory','ذهبي · عاجي',[91,97]),('Gold · green','ذهبي · أخضر',[92,98,197]),('Gold · champagne','ذهبي · شامبانيا',[93,188,195]),('Two-tone · ivory','ثنائي اللون · عاجي',[94]),('Silver · ivory','فضّي · عاجي',[95]),('Silver · black','فضّي · أسود',[96])]),
 ('teardrop-cuff','teardrop-cuff','Teardrop Cuff','women','An open cuff and a teardrop-inspired dial create a distinctive outline.','سوار مفتوح وميناء مستوحى من شكل القطرة لتصميم مميّز.',[
  ('Silver · blue','فضّي · أزرق',[99]),('Silver · ivory','فضّي · عاجي',[100]),('Gold · champagne','ذهبي · شامبانيا',[101]),('Gold · ivory','ذهبي · عاجي',[102]),('Silver · charcoal','فضّي · رمادي',[103])]),
 ('petite-roman','petite-roman','Petite Roman','women','A compact round dial with Roman numerals and a linked bracelet.','ميناء دائري صغير بأرقام رومانية وسوار بوصلات.',[
  ('Two-tone · pale blue','ثنائي اللون · أزرق فاتح',[104,118]),('Gold · champagne','ذهبي · شامبانيا',[105,112]),('Silver · ivory','فضّي · عاجي',[106,113]),('Two-tone · grey','ثنائي اللون · رمادي',[107,117]),('Gold · ivory','ذهبي · عاجي',[108,119]),('Gold · blush','ذهبي · وردي',[109,116]),('Silver · blue','فضّي · أزرق',[110,114]),('Silver · black','فضّي · أسود',[111,115])]),
 ('round-classic','round-classic','Round Classic','unisex','A clean round case and simple dial markers, shown in blue and green.','علبة دائرية واضحة وعلامات بسيطة، بألوان زرقاء وخضراء.',[
  ('Two-tone · blue','ثنائي اللون · أزرق',[123]),('Silver · green','فضّي · أخضر',[124]),('Gold · blue','ذهبي · أزرق',[125]),('Silver · blue','فضّي · أزرق',[126]),('Gold · green','ذهبي · أخضر',[127]),('Rose · green','وردي ذهبي · أخضر',[128])]),
 ('oval-classic','oval-classic','Oval Classic','unisex','An elongated oval case with a linked bracelet and Roman numerals.','علبة بيضاوية ممدودة وسوار بوصلات وأرقام رومانية.',[
  ('Two-tone · ivory','ثنائي اللون · عاجي',[129,131]),('Silver · ivory','فضّي · عاجي',[130,132]),('Two-tone · dark dial','ثنائي اللون · ميناء داكن',[133]),('Gold · champagne','ذهبي · شامبانيا',[134])]),
 ('sport-round','sport-round','Sport Round','unisex','A bold round silhouette with decorative bezel and contrasting straps.','تصميم دائري جريء وإطار مزخرف وأحزمة متباينة.',[
  ('Silver · green strap','فضّي · حزام أخضر',[144]),('Silver · brown strap','فضّي · حزام بنّي',[145]),('Silver · navy strap','فضّي · حزام كحلي',[146])]),
 ('serpentine-tonneau','serpentine-tonneau','Serpentine Tonneau','women','A sculpted dial shape and a winding bracelet in warm and cool tones.','ميناء منحوت وسوار ملتف بألوان دافئة وباردة.',[
  ('Brown & rose tone','بنّي ووردي ذهبي',[147]),('Ivory & rose tone','عاجي ووردي ذهبي',[148]),('Pale blue & rose tone','أزرق فاتح ووردي ذهبي',[149])]),
 ('jewel-round','jewel-round','Jewel Round','women','A decorative round bezel with a slender bracelet.','إطار دائري مزخرف مع سوار رفيع.',[
  ('Rose tone · ivory','وردي ذهبي · عاجي',[150]),('Gold tone · ivory','ذهبي · عاجي',[151]),('Silver tone · pale dial','فضّي · ميناء فاتح',[202]),('Gold tone · pale dial','ذهبي · ميناء فاتح',[207])]),
 ('jewel-square','jewel-square','Jewel Square','women','A compact square silhouette with a decorative bezel and bracelet or strap.','تصميم مربع صغير مع إطار مزخرف وسوار أو حزام.',[
  ('Silver · light dial','فضّي · ميناء فاتح',[152]),('Gold · light dial','ذهبي · ميناء فاتح',[153]),('Gold · dark dial','ذهبي · ميناء داكن',[154]),('Silver · blush dial','فضّي · ميناء وردي',[155]),('White strap · light dial','حزام أبيض · ميناء فاتح',[166]),('Silver · pink dial','فضّي · ميناء وردي فاتح',[199]),('Silver · dark dial','فضّي · ميناء داكن',[205])]),
 ('square-sport-strap','square-sport-strap','Square Sport Strap','unisex','A square Roman dial and a broad coloured strap.','ميناء مربع بأرقام رومانية وحزام عريض ملوّن.',[
  ('Navy · gold-tone case','كحلي · علبة ذهبية',[158]),('Green strap · silver-tone case','حزام أخضر · علبة بلون فضي',[160]),('Burgundy · dark case','خمري · علبة داكنة',[187,190]),('Navy · silver case','كحلي · علبة فضيّة',[191]),('Green strap · dark case','حزام أخضر · علبة داكنة',[192])]),
 ('colour-studio','colour-studio','Colour Studio','unisex','A simple round dial, soft colours and a matching strap.','ميناء دائري بسيط وألوان ناعمة وحزام متناسق.',[('Ice white','أبيض جليدي',[161]),('Soft pink','وردي هادئ',[170]),('Pale green','أخضر فاتح',[179])]),
 ('petite-square','petite-square','Petite Square','women','A small dark square dial with a slender gold-tone bracelet.','ميناء مربع داكن صغير مع سوار ذهبي رفيع.',[('Gold & black','ذهبي وأسود',[172])]),
 ('integrated-round','integrated-round','Integrated Round','women','A rounded dial framed by a broad, geometric bracelet.','ميناء دائري يحيط به سوار هندسي عريض.',[('Silver · grey','فضّي · رمادي',[173])]),
 ('sport-octagon','sport-octagon','Sport Octagon','unisex','An angular case and an expressive colour palette.','علبة بزوايا واضحة ومجموعة ألوان جريئة.',[('Black · pale dial','أسود · ميناء فاتح',[175]),('Black · brown dial','أسود · ميناء بنّي',[176]),('Brown · brown dial','بنّي · ميناء بنّي',[177,181]),('Green · green dial','أخضر · ميناء أخضر',[193])]),
 ('linear-round','linear-round','Linear Round','unisex','A slim visual profile with a linear dark dial and integrated bracelet.','مظهر انسيابي وميناء داكن مخطّط وسوار متّصل.',[('Silver & black','فضّي وأسود',[189])]),
 ('roman-classic','roman-classic','Roman Classic','unisex','A fluted round bezel and a finely lined Roman dial.','إطار دائري محزّز وميناء مخطّط بأرقام رومانية.',[('Black','أسود',[194]),('Navy','كحلي',[196]),('Ice blue','أزرق جليدي',[204]),('Grey','رمادي',[206]),('Ivory','عاجي',[208])])
]
products=[]
used=[]
for position,(identifier,slug,name,category,en,ar,variants) in enumerate(definitions,1):
    entries=[]
    for number,(label,arabic,indexes) in enumerate(variants,1):
        used.extend(indexes)
        entries.append({'sku':f'DM-{position:03}-{number:02}','dial':[label,arabic],'images':[str(i) for i in indexes]})
    products.append({'id':identifier,'slug':slug,'name':name,'sku':f'DM-{position:03}','category':category,'description':[en,ar],'finish':entries[0]['dial'],'variants':entries})
assert len(used)==len(set(used)), 'A photograph has been assigned twice'
assert set(used)==set(photos), f'Unassigned photographs: {set(photos)-set(used)}'
catalogue={'sourceFolder':'1n5KRX5auGhbRuJ-GpOqqhKqdwwwkWn1c','images':media,'products':products}
(root/'config/catalogue.json').write_text(json.dumps(catalogue,ensure_ascii=False,indent=2),'utf-8')
print(f'Imported {len(products)} designs, {sum(len(p["variants"]) for p in products)} finishes, {len(media)} unique photographs')
