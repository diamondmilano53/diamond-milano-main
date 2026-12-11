from pathlib import Path
import base64
import hashlib
import html
import json
import math
import re
import struct

import argparse
project = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description='Build the Diamond Milano storefront.')
parser.add_argument('--output', type=Path, default=project/'dist')
parser.add_argument('--standalone-output', type=Path, default=project/'exports/Diamond Milano - Five Watches.html')
options = parser.parse_args()
work = project/'src'
resources = project/'assets'
site = project/'vendor'
public = options.output.resolve()
asset_dir = public / 'assets'
asset_dir.mkdir(parents=True, exist_ok=True)

def uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()

def save_asset(stem, content, suffix):
    raw = content.encode('utf-8') if isinstance(content, str) else content
    digest = hashlib.sha256(raw).hexdigest()[:12]
    name = stem + '-' + digest + suffix
    (asset_dir / name).write_bytes(raw)
    return '/assets/' + name

def write_page(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(content, 'utf-8')
    temporary.replace(path)

assets = {path.stem: uri(path, 'image/webp') for path in (resources/'products').glob('*.webp')}
assets['photographic'] = json.loads((resources/'photographic-data.json').read_text('utf-8'))
assets['justeModel'] = json.loads((resources/'juste-model.json').read_text('utf-8'))
assets['store'] = json.loads((project/'config/store.json').read_text('utf-8'))
viewer = {
    'library': base64.b64encode((site/'model-viewer.min.js').read_bytes()).decode(),
    'environment': base64.b64encode((site/'light-studio.hdr').read_bytes()).decode()
}
raw = (site/'timeme.glb').read_bytes()
size = struct.unpack_from('<I', raw, 12)[0]
model = json.loads(raw[20:20+size])
root = model['nodes'][model['scenes'][model.get('scene',0)]['nodes'][0]]
assert root['name'] == 'TimeMe | Black and red'
root['rotation'] = [math.sqrt(.5), 0, 0, math.sqrt(.5)]
metadata = json.dumps(model, separators=(',',':')).encode()
metadata += b' ' * (-len(metadata) % 4)
chunks = struct.pack('<I4s', len(metadata), b'JSON') + metadata + raw[20+size:]
viewer['mesh'] = base64.b64encode(struct.pack('<4sII', b'glTF', 2, 12+len(chunks)) + chunks).decode()

legacy_css = (work/'style.css').read_text('utf-8').split('\n',1)[1]
css = '\n'.join([legacy_css] + [(work/name).read_text('utf-8') for name in
    ['mobile-hero.css','opening.css','photo-hero.css','multipage.css','information-pages.css','editorial.css','commerce.css']])
fonts = {'ITALIANA':resources/'fonts/italiana.ttf','MANROPE':resources/'fonts/manrope.ttf'}
external_css = css
inline_css = css
for token, path in fonts.items():
    external_css = external_css.replace('%%'+token+'%%',save_asset(path.stem,path.read_bytes(),'.ttf'))
    inline_css = inline_css.replace('%%'+token+'%%',uri(path,'font/ttf'))

art = (work/'logo-art.svgpart').read_text('utf-8')
logo = '<svg xmlns="http://www.w3.org/2000/svg" class="dm-brand" viewBox="3 39 143 58" aria-hidden="true" focusable="false">' + art + '</svg>'
licenses = (site/'licenses.txt').read_text('utf-8')
for path in (resources/'fonts').glob('*-OFL.txt'):
    text = path.read_text('utf-8')
    licenses += '\n\n' + path.name + '\n' + text
    (asset_dir/path.name).write_text(text,'utf-8')
template = (work/'layout.html').read_text('utf-8')
template = template.replace('%%DM_LOGO%%',logo).replace('%%DM_LOGO_ART%%',art).replace('%%LICENSE%%',html.escape(licenses))
watch_script = (work/'watch-hero.js').read_text('utf-8')
app_script = (work/'main.js').read_text('utf-8')
information_script = (work/'information-pages.js').read_text('utf-8')
opening_script = (work/'opening.js').read_text('utf-8')
editorial_script = (work/'editorial.js').read_text('utf-8')
model_editorial_script = (work/'model-editorial.js').read_text('utf-8')
commerce_script = (work/'commerce.js').read_text('utf-8')
catalogue = json.loads((project/'config/catalogue.json').read_text('utf-8'))
catalogue_external = {}
catalogue_inline = {}
for key, entry in catalogue['images'].items():
    photo_path = project/entry['file']
    catalogue_external[key] = save_asset('watch-'+key,photo_path.read_bytes(),'.webp')
    catalogue_inline[key] = uri(photo_path,'image/webp')
def product_catalogue(photos):
    return {**catalogue, 'images':photos,'details':json.loads((project/'config/product-details.json').read_text('utf-8'))}
editorial = {path.stem:path for path in (resources/'editorial').glob('*.webp')}
editorial_external = {name:save_asset(name,path.read_bytes(),'.webp') for name,path in editorial.items()}
editorial_inline = {name:uri(path,'image/webp') for name,path in editorial.items()}

viewer_path = save_asset('viewer-data','export default '+json.dumps(viewer,separators=(',',':'))+';', '.js')
core = {**assets, 'editorial':editorial_external, 'catalogue':product_catalogue(catalogue_external), 'viewerFile':viewer_path}
data_path = save_asset('catalogue-data','window.dmAssets='+json.dumps(core,separators=(',',':'))+';', '.js')
css_path = save_asset('storefront', external_css, '.css')
script_paths = [data_path,
    save_asset('watch-hero',watch_script,'.js'),
    save_asset('editorial',editorial_script,'.js'),
    save_asset('model-editorial',model_editorial_script,'.js'),
    save_asset('information-pages',information_script,'.js'),
    save_asset('commerce',commerce_script,'.js'),
    save_asset('finish-aplus',(work/'finish-aplus.js').read_text('utf-8'),'.js'),
    save_asset('storefront',app_script,'.js'),
    save_asset('opening',opening_script,'.js')]
external_scripts = ''.join('<script defer src="'+path+'"></script>' for path in script_paths)
external = template.replace('<style>%%CSS%%</style>','<link rel="stylesheet" href="'+css_path+'">')
external = external.replace('%%DATA_SCRIPT%%','').replace('%%SCRIPTS%%',external_scripts)
pages = {
    'index.html':('home',''),
    'collection/index.html':('collection',''),
    'cart/index.html':('cart','')
}
slugs = {'justdate':'juste','gmt-master-ii':'timeme','crash':'forma','tank-francaise':'rettangolo','sweet-alhambra':'fleur'}
for slug, product in slugs.items():
    pages['watches/'+slug+'/index.html'] = ('watch',product)
for item in catalogue['products']:
    pages['watches/'+item['slug']+'/index.html'] = ('watch',item['id'])
    pages['magazine/watch-'+item['slug']+'/index.html'] = ('magazine/watch-'+item['slug'],'')
for route in ['about','contact','faq','delivery','returns','watch-care','privacy','straps','terms']:
    pages[route+'/index.html'] = (route,'')
for route in ['magazine','magazine/the-everyday-signature','magazine/a-study-in-shape','magazine/moments-worth-keeping']:
    pages[route+'/index.html'] = (route,'')
for filename, (kind, product) in pages.items():
    write_page(public/filename, external.replace('%%PAGE%%',kind).replace('%%PRODUCT%%',product))

standalone = template.replace('%%CSS%%',inline_css).replace('%%PAGE%%','auto').replace('%%PRODUCT%%','')
standalone = standalone.replace('%%DATA_SCRIPT%%','<script id="assets" type="application/json">'+json.dumps({**assets,**viewer,'editorial':editorial_inline,'catalogue':product_catalogue(catalogue_inline)},separators=(',',':'))+'</script>')
standalone = standalone.replace('%%SCRIPTS%%',''.join('<script>'+script+'</script>' for script in [watch_script,editorial_script,model_editorial_script,information_script,commerce_script,(work/'finish-aplus.js').read_text('utf-8'),app_script,opening_script]))
destination = options.standalone_output.resolve()
write_page(destination,standalone)
print('Built',len(pages),'native pages with shared cached assets.')
print('Standalone HTML',round(destination.stat().st_size/1e6,1),'MB')
