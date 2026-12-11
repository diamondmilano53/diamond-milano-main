"""Read-only live Drive evidence capture and resumable A+ production records."""
from __future__ import annotations
import argparse,ast,concurrent.futures,csv,datetime,hashlib,html,json,re,time,urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output'/'a-plus-catalog'
DRIVE_ROOT='1zDgAESXIEui7LoYdl1fF0hkfRLg4lgDP'
FOLDER='application/vnd.google-apps.folder'
UA={'User-Agent':'Mozilla/5.0'}

def dump(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def safe(name):return re.sub(r'[<>:"/\\|?*\x00-\x1f]','-',name).strip(' .')[:130]

def get(url):
    error=None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=35) as response:
                return response.read(),response.headers.get('Content-Type',''),response.geturl()
        except Exception as exc:
            error=exc
            if attempt<2:time.sleep(1+attempt)
    raise error

def folder(fid,refresh=False):
    cache=OUT/'live-folders'/(fid+'.json')
    if cache.exists() and not refresh:return json.loads(cache.read_text(encoding='utf-8'))
    raw,_,_=get('https://drive.google.com/drive/folders/'+fid)
    text=raw.decode('utf-8')
    match=re.search(r"window\['_DRIVE_ivd'\]\s*=\s*('(?:\\.|[^'\\])*')",text)
    if not match:raise ValueError('Live folder listing unavailable: '+fid)
    data=json.loads(ast.literal_eval(match.group(1).replace('\\/','/')))
    if not isinstance(data[0],list):raise ValueError('No readable child inventory: '+fid)
    rows=[{'id':r[0],'parents':r[1],'name':r[2],'mime':r[3]} for r in data[0]]
    if len(rows)>=50:raise ValueError('Folder may require pagination; do not assume this inventory is complete: '+fid)
    record={'id':fid,'url':'https://drive.google.com/drive/folders/'+fid,'fetched_at':now(),'children':rows}
    cache.parent.mkdir(parents=True,exist_ok=True);cache.with_suffix('.html').write_bytes(raw);dump(cache,record);return record

def init():
    manifest=OUT/'progress.json'
    if manifest.exists():return json.loads(manifest.read_text(encoding='utf-8'))
    root=folder(DRIVE_ROOT)
    models={int(re.match(r'DM-(\d+)',r['name']).group(1)):r for r in root['children'] if re.match(r'DM-\d+',r['name']) and r['mime']==FOLDER}
    datejust=folder(models[2]['id']);tonneau=folder(models[9]['id'])
    def child(data,word):
        matches=[r for r in data['children'] if r['name'].lower().startswith(word.lower()) and r['mime']==FOLDER]
        if len(matches)!=1:raise ValueError('Ambiguous model split: '+word)
        return matches[0]
    labels={1:'GMT-Master II',3:'Crash',4:'Tank Française',5:'Sweet Alhambra',6:'Cushion Classic',7:'Sport Square',8:'Tonneau Classic',10:'Cushion Signature',11:'Petite Round',12:'Square Elegance',13:'Serpentine Round',14:'Teardrop Cuff',15:'Petite Roman',16:'Round Classic',17:'Oval Classic',18:'Sport Round',19:'Serpentine Tonneau',20:'Jewel Round',21:'Jewel Square',22:'Square Sport Strap',23:'Colour Studio',24:'Petite Square',25:'Integrated Round',26:'Sport Octagon',27:'Linear Round',28:'Roman Classic'}
    sequence=[(1,labels[1],models[1]),(2,"Women's Datejust",child(datejust,"Women's")),(2,"Men's Datejust",child(datejust,"Men's"))]
    sequence.extend((n,labels[n],models[n]) for n in range(3,9))
    sequence.extend([(9,'Closed Dial',child(tonneau,'Closed Dial')),(9,'Open-Work Dial',child(tonneau,'Open-Work Dial'))])
    sequence.extend((n,labels[n],models[n]) for n in range(10,29))
    manifest=OUT/'progress.json'
    if manifest.exists():return json.loads(manifest.read_text(encoding='utf-8'))
    runs=[{'run':i,'model':f'DM-{n:03d}','label':label,'folder':r,'status':'PENDING','output':str((OUT/f'{i:02d}-DM-{n:03d}-{safe(label).replace(" ","-")}').resolve()),'missing':[],'variants':[]} for i,(n,label,r) in enumerate(sequence,1)]
    record={'source_url':root['url'],'started_at':now(),'policy':'No source Drive writes. No publishing. Generated styling is never product evidence.','skipped':[r for r in root['children'] if r['name'].startswith(('Needs Model Identification','Exact duplicates'))],'runs':runs}
    dump(manifest,record);return record

def download(photo,dest):
    suffix={ 'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}.get(photo['mime'],Path(photo['name']).suffix or '.bin')
    target=dest/(photo['id']+'--'+safe(Path(photo['name']).stem)+suffix)
    if not target.exists():
        raw,mime,url=get('https://drive.usercontent.google.com/download?id='+photo['id']+'&export=download&authuser=0&confirm=t')
        if not mime.startswith('image/'):raise ValueError('Original image download returned '+mime)
        target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(raw)
    from PIL import Image
    with Image.open(target) as image:width,height=image.size;image.verify()
    return {**photo,'path':str(target.resolve()),'relative_path':target.relative_to(dest.parents[1]).as_posix(),'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'width':width,'height':height,'downloaded_at':now()}

def inventory(number,live_folders=None):
    progress=init();run=progress['runs'][number-1];dest=Path(run['output']);dest.mkdir(parents=True,exist_ok=True)
    if run.get('variants'):return run
    read_folder=lambda fid:live_folders[fid] if live_folders is not None else folder(fid,refresh=True)
    live=read_folder(run['folder']['id'])
    colours=[r for r in live['children'] if r['mime']==FOLDER]
    variants=[]
    for index,colour in enumerate(colours,1):
        evidence=read_folder(colour['id'])
        photos=[r for r in evidence['children'] if r['mime'].startswith('image/') and not r['name'].lower().startswith(('ai styling','ai-','generated','model styling'))]
        nested=[r for r in evidence['children'] if r['mime']==FOLDER]
        variant={'id':f'v{index:02d}','folder_name':colour['name'],'folder_id':colour['id'],'source_url':evidence['url'],'inventory_at':evidence['fetched_at'],'status':'PENDING','sources':[],'nested_designs':nested,'missing':[],'observed':{},'assets':{},'checks':{}}
        for photo in photos:
            try:variant['sources'].append(download(photo,dest/'sources'/f'v{index:02d}'))
            except Exception as exc:variant['missing'].append(str(exc))
        if not photos:variant['missing'].append('No original image directly in this colour folder; inspect any nested design folders.')
        variants.append(variant)
    run.update(status='IN_PROGRESS',inventory_at=now(),variants=variants,ignored_model_files=[r for r in live['children'] if r['mime']!=FOLDER])
    dump(dest/'inventory.json',run);dump(OUT/'progress.json',progress)
    return run

def render(number):
    progress=json.loads((OUT/'progress.json').read_text(encoding='utf-8'));run=progress['runs'][number-1];dest=Path(run['output'])
    esc=lambda value:html.escape(str(value),quote=True)
    css='''*{box-sizing:border-box}body{margin:0;background:#f6f5f1;color:#18231d;font:15px/1.65 Arial,sans-serif}main{max-width:1400px;padding:36px;margin:auto}h1{font-size:36px;line-height:1.15;letter-spacing:-1px}h2{font-size:23px}h3{font-size:15px}a{color:inherit}small{font-size:12px;color:#5c665d}.status{display:inline-block;padding:4px 12px;border:1px solid #9da999;border-radius:20px;font-size:12px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}figure{margin:0;background:white;padding:20px;border:1px solid #ddd}figure img{display:block;width:100%;height:850px;object-fit:contain}figcaption{font-size:12px;overflow-wrap:anywhere}article{margin:45px 0;padding-bottom:30px;border-bottom:1px solid #ccd2c8}.checks{display:grid;grid-template-columns:1fr 1fr;gap:12px 30px;padding:22px;background:white;margin:20px 0}.checks p{margin:0}.checks strong{font-size:12px}.note{padding:18px;border-left:3px solid #8a713b;background:#fff9e8}.hero{display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center;padding:25px 0}.hero img{width:100%;height:750px;object-fit:contain;background:white}.eyebrow{font-size:11px;letter-spacing:2px}.colours{display:flex;flex-wrap:wrap;gap:10px}.colours button{padding:14px;background:white;border:1px solid #acb5a5;color:inherit;cursor:pointer}.colours button[aria-pressed=true]{background:#213d2e;color:white}.colours button:disabled{opacity:.65;cursor:default}.features{display:grid;grid-template-columns:repeat(3,1fr);gap:35px;padding:50px 0}.banner{width:100%;height:auto;display:block;margin:35px 0}.source-list{font:12px/1.8 monospace;overflow-wrap:anywhere}.zoom{position:relative;overflow:hidden;background:white}.zoom img{position:absolute;height:auto;max-width:none}.foot{font-size:12px;color:#5b665d;border-top:1px solid #cfd4ca;padding-top:20px}@media(max-width:750px){main{padding:22px}.pair,.hero,.features,.checks{grid-template-columns:1fr}.hero{gap:20px}.hero img{height:530px}figure img{height:550px}h1{font-size:30px}}'''
    page=lambda title,body:'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+css+'</style><main>'+body+'</main></html>'
    review_parts=[];output_records=[]
    for variant in run['variants']:
        title=variant.get('observed',{}).get('colour_label',variant['folder_name'])
        sources=variant['sources'];asset=variant.get('assets',{}).get('hero');accepted=asset and asset.get('review_status')=='QA_ACCEPTED_UNPUBLISHED'
        source_figures=''.join('<figure><img src="../'+esc(s['relative_path'])+'"><figcaption>SOURCE FILE · '+esc(s['name'])+'<br>Evidence role: '+esc(s.get('evidence_role','Original photograph assessed visually'))+'<br>Drive file ID: '+esc(s['id'])+'<br>SHA-256: '+esc(s['sha256'])+'</figcaption></figure>' for s in sources)
        result='<figure><img src="../'+esc(asset['file'])+'"><figcaption>STUDIO '+('HERO' if accepted else 'CANDIDATE')+' · '+esc(asset['file'])+'<br>'+('QA accepted; not published.' if accepted else 'Not accepted. Source comparison required.')+'<br>Prompt: '+esc(asset['prompt_file'])+'</figcaption></figure>' if asset else '<div class="note"><strong>'+esc(variant['status'])+'</strong><p>No accepted final hero for this variant.</p>'+''.join('<p>'+esc(n)+'</p>' for n in variant.get('missing',[]))+'</div>'
        checks='<div class="checks">'+''.join('<p><strong>'+esc(k.upper())+' · '+esc(v['status'])+'</strong><br>'+esc(v['note'])+'</p>' for k,v in variant.get('checks',{}).items())+'</div>' if variant.get('checks') else ''
        body='<p class="eyebrow">SOURCE-VERSUS-RESULT REVIEW · RUN '+str(number).zfill(2)+'</p><h1>'+esc(run['model']+' · '+title)+'</h1><p>Live folder label: '+esc(variant['folder_name'])+' · <a href="'+esc(variant['source_url'])+'">Original colour folder</a></p><p class="status">'+esc(variant['status'])+'</p><div class="pair">'+source_figures+result+'</div>'+checks+'<p class="foot">Only original photographs are product evidence. A visible colour or printed marking does not establish manufacturer affiliation, authenticity, material composition or internal specifications. Frontal views are reconstructions checked visually against the supplied view; no rear or clasp is invented.</p>'
        path=dest/'reviews'/(variant['id']+'.html');path.parent.mkdir(exist_ok=True);path.write_text(page(run['model']+' '+title+' review',body),encoding='utf-8')
        review_parts.append('<li><a href="reviews/'+variant['id']+'.html">'+esc(title)+'</a> · '+esc(variant['status'])+'</li>')
        if accepted:
            target=dest/asset['file']
            if not target.is_file():raise ValueError('Accepted asset missing: '+str(target))
            if hashlib.sha256(target.read_bytes()).hexdigest()!=asset['sha256']:raise ValueError('Accepted asset changed: '+str(target))
            output_records.append({'output_file':asset['file'],'source_filenames':' | '.join(asset['source_filenames']),'source_ids':' | '.join(asset['source_ids']),'status':'QA_ACCEPTED_UNPUBLISHED','prompt_file':asset['prompt_file']})
    for key,asset in run.get('assets',{}).items():
        if key not in ['banner','detail']:continue
        accepted=asset.get('review_status')=='QA_ACCEPTED_UNPUBLISHED'
        sources=[s for v in run['variants'] for s in v['sources'] if s['id'] in asset['source_ids']]
        if not sources:raise ValueError('Secondary image has no original source: '+key)
        figures=''.join('<figure><img src="../'+esc(s['relative_path'])+'"><figcaption>ORIGINAL · '+esc(s['name'])+'<br>Drive file ID: '+esc(s['id'])+'</figcaption></figure>' for s in sources)
        figures+='<figure><img src="../'+esc(asset['file'])+'"><figcaption>'+esc(key.upper())+' · '+esc(asset['review_status'])+'<br>Prompt: '+esc(asset['prompt_file'])+'</figcaption></figure>'
        checks='<div class="checks">'+''.join('<p><strong>'+esc(k.upper())+' · '+esc(v['status'])+'</strong><br>'+esc(v['note'])+'</p>' for k,v in asset.get('checks',{}).items())+'</div>'
        body='<h1>'+esc(run['model']+' · '+key)+'</h1><div class="pair">'+figures+'</div>'+checks
        (dest/'reviews'/(key+'.html')).write_text(page(key+' source review',body),encoding='utf-8')
        review_parts.append('<li><a href="reviews/'+key+'.html">'+esc(key)+'</a> · '+esc(asset['review_status'])+'</li>')
        if accepted:
            target=dest/asset['file']
            if not target.is_file() or hashlib.sha256(target.read_bytes()).hexdigest()!=asset['sha256']:raise ValueError('Accepted secondary asset missing or changed: '+str(target))
            output_records.append({'output_file':asset['file'],'source_filenames':' | '.join(asset['source_filenames']),'source_ids':' | '.join(asset['source_ids']),'status':'QA_ACCEPTED_UNPUBLISHED','prompt_file':asset['prompt_file']})
    (dest/'review-sheet.html').write_text(page('Run '+str(number)+' source reviews','<h1>'+esc(run['model']+' · '+run['label'])+'</h1><p class="status">'+esc(run['status'])+'</p><p>Live source inventory: '+esc(run.get('inventory_at',''))+'</p><ol>'+''.join(review_parts)+'</ol>'),encoding='utf-8')
    copy=run.get('listing_copy',{'title':run['model']+' · '+run['label'],'overview':'Listing remains under evidence review.','features':[]})
    accepted=[v for v in run['variants'] if v.get('assets',{}).get('hero',{}).get('review_status')=='QA_ACCEPTED_UNPUBLISHED']
    primary=accepted[0] if accepted else None
    buttons=''.join('<button type="button" '+('data-hero="'+esc(v['assets']['hero']['file'])+'" data-label="'+esc(v['observed']['colour_label'])+'" aria-pressed="'+('true' if v is primary else 'false')+'"' if v in accepted else 'disabled')+'>'+esc(v.get('observed',{}).get('colour_label',v['folder_name']))+('' if v in accepted else ' · '+esc(v['status']))+'</button>' for v in run['variants'])
    hero='<img id="hero" src="'+esc(primary['assets']['hero']['file'])+'" alt="'+esc(primary['observed']['colour_label'])+'">' if primary else '<div class="note">No verified studio hero is available for this run.</div>'
    body='<p class="eyebrow">DIAMOND MILANO · UNPUBLISHED A+ LISTING</p><div class="hero">'+hero+'<section><p class="status">'+esc(run['status'])+'</p><h1>'+esc(copy['title'])+'</h1><p>'+esc(copy['overview'])+'</p><h3>Colour selection</h3><div class="colours">'+buttons+'</div><p id="selected-colour">'+esc(primary['observed']['colour_label'] if primary else 'No confirmed colour selected')+'</p></section></div>'
    body+='<div class="features">'+''.join('<section><h2>'+esc(f['title'])+'</h2><p>'+esc(f['body'])+'</p></section>' for f in copy['features'])+'</div>'
    for key in ['banner','detail']:
        asset=run.get('assets',{}).get(key)
        if asset and asset.get('review_status')=='QA_ACCEPTED_UNPUBLISHED':body+='<img class="banner" src="'+esc(asset['file'])+'" alt="'+esc(asset.get('alt',key))+'">'
    body+='<p class="foot">This is a local, unpublished production draft. <a href="review-sheet.html">Source and image review sheets</a>. Unsupported dimensions, material, movement, water-resistance, warranty and authenticity claims are omitted.</p><script>document.querySelectorAll("[data-hero]").forEach(b=>b.onclick=()=>{document.getElementById("hero").src=b.dataset.hero;document.getElementById("hero").alt=b.dataset.label;document.getElementById("selected-colour").textContent=b.dataset.label;document.querySelectorAll("[data-hero]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))})</script>'
    (dest/'listing.html').write_text(page(copy['title'],body),encoding='utf-8')
    dump(dest/'listing-copy.json',copy)
    with (dest/'asset-sources.csv').open('w',encoding='utf-8-sig',newline='') as handle:
        writer=csv.DictWriter(handle,fieldnames=['output_file','source_filenames','source_ids','status','prompt_file']);writer.writeheader();writer.writerows(output_records)
    dump(dest/'inventory.json',run)
    (OUT/'index.html').write_text(page('Diamond Milano A+ production','<h1>Diamond Milano · A+ production</h1><p>Local work only. Source Drive unchanged. Nothing published.</p><ol>'+''.join('<li>'+('<a href="'+esc(Path(r['output']).relative_to(OUT).as_posix())+'/listing.html">'+esc(r['model']+' · '+r['label'])+'</a>' if (Path(r['output'])/'listing.html').exists() else esc(r['model']+' · '+r['label']))+' · '+esc(r['status'])+'</li>' for r in progress['runs'])+'</ol>'),encoding='utf-8')
    return run

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('action',choices=['init','inventory','render']);parser.add_argument('--run',type=int);args=parser.parse_args()
    record=init() if args.action=='init' else inventory(args.run) if args.action=='inventory' else render(args.run)
    if args.action=='init':print('Created resumable plan:',len(record['runs']),'runs')
    else:print(json.dumps({'run':record['run'],'output':record['output'],'variants':[{'id':v['id'],'folder':v['folder_name'],'files':len(v['sources']),'missing':v['missing'],'nested_designs':v['nested_designs']} for v in record['variants']]},ensure_ascii=False))
