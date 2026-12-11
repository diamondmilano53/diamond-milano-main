"""Persist manually reviewed A+ assets without overwriting approved files."""
import hashlib,json,shutil,sys
from pathlib import Path
from a_plus_catalog import OUT,dump,now,render

sys.stdin.reconfigure(encoding='utf-8')
sys.stdout.reconfigure(encoding='utf-8')
entry=json.load(sys.stdin)
progress=json.loads((OUT/'progress.json').read_text(encoding='utf-8'))
run=progress['runs'][entry['run']-1]
root=Path(run['output'])
key=entry.get('key','hero')
variant=next((v for v in run['variants'] if v['id']==entry.get('variant')),None)
owner=variant if key=='hero' else run
action=entry['action']

def within(relative):
    target=(root/relative).resolve()
    assert target.is_relative_to(root.resolve()),'Output must stay in run folder'
    return target

if action=='candidate':
    assert owner is not None
    existing=owner.get('assets',{}).get(key,{})
    assert existing.get('review_status')!='QA_ACCEPTED_UNPUBLISHED','Approved assets are immutable'
    prompt=within(entry['prompt_file'])
    metadata=json.loads(prompt.read_text(encoding='utf-8'))
    sources=[s for v in run['variants'] for s in v['sources'] if s['id'] in metadata['source_ids']]
    assert sources and len(sources)==len(metadata['source_ids']),'Exact original sources required'
    if variant:assert set(metadata['source_ids']).issubset({s['id'] for s in variant['sources']}),'No cross-colour reference'
    relative='candidates/'+prompt.stem+'.png'
    target=within(relative);target.parent.mkdir(exist_ok=True)
    assert not target.exists(),'Version candidates; never overwrite'
    generated=Path(entry['generated_path']);assert generated.is_file()
    shutil.copy2(generated,target)
    owner.setdefault('assets',{})[key]={'file':relative,'candidate':relative,'prompt_file':entry['prompt_file'],'source_ids':[s['id'] for s in sources],'source_filenames':[s['name'] for s in sources],'review_status':'CANDIDATE_UNPUBLISHED','alt':entry.get('alt',key)}
    if variant:variant.update(status='IN_PROGRESS',observed=entry.get('observed',variant['observed']))
elif action=='accept':
    asset=owner['assets'][key]
    assert asset['review_status']=='CANDIDATE_UNPUBLISHED'
    review_id=variant['id'] if variant else key
    assert (root/'reviews'/(review_id+'-source-versus-result.png')).is_file(),'Create and inspect source/result review first'
    assert entry.get('checks') and all(v['status']=='PASS' for v in entry['checks'].values())
    relative='final/'+(variant['id']+'-hero' if variant else key)+'.png'
    target=within(relative);target.parent.mkdir(exist_ok=True)
    assert not target.exists(),'Approved assets are immutable'
    shutil.copy2(within(asset['file']),target)
    asset.update(file=relative,sha256=hashlib.sha256(target.read_bytes()).hexdigest(),review_status='QA_ACCEPTED_UNPUBLISHED',reviewed_at=now())
    if variant:variant.update(status='DONE',checks=entry['checks'],missing=[])
    else:asset['checks']=entry['checks']
elif action=='review':
    assert owner is not None and entry.get('missing')
    asset=owner.get('assets',{}).get(key)
    if asset:
        assert asset['review_status']!='QA_ACCEPTED_UNPUBLISHED'
        asset.update(review_status='REJECTED',rejection_reason='; '.join(entry['missing']))
        owner.setdefault('rejected_assets',[]).append(asset)
        owner['assets'].pop(key)
    if variant:variant.update(status='REVIEW',missing=entry['missing'],observed=entry.get('observed',variant['observed']))
elif action=='finish':
    assert all(v['status'] in ['DONE','REVIEW','BLOCKED'] for v in run['variants'])
    run.update(status='REVIEW' if any(v['status']!='DONE' for v in run['variants']) or entry.get('missing') else 'DONE',processing_complete=True,completed_at=now(),missing=entry.get('missing',[]))
    if 'listing_copy' in entry:run['listing_copy']=entry['listing_copy']
else:raise ValueError('Unknown action')
dump(OUT/'progress.json',progress)
render(entry['run'])
print(json.dumps({'run':entry['run'],'action':action,'variant':entry.get('variant'),'key':key}))
