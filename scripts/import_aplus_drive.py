"""Import a paginated connected-Drive inventory; read-only original downloads."""
import json,sys
from a_plus_catalog import OUT,dump,inventory,now

sys.stdin.reconfigure(encoding='utf-8')
sys.stdout.reconfigure(encoding='utf-8')
payload=json.load(sys.stdin)
records={}
for fid,data in payload['folders'].items():
    assert not data.get('next_page_token'),'Finish pagination before importing'
    records[fid]={'id':fid,'url':'https://drive.google.com/drive/folders/'+fid,'fetched_at':now(),'provider':'connected-google-drive','children':[{'id':f['id'],'parents':[fid],'name':f['title'],'mime':f['mime_type']} for f in data['files']]}
    dump(OUT/'live-folders'/(fid+'.connector.json'),records[fid])
run=inventory(payload['run'],records)
print(json.dumps({'run':run['run'],'output':run['output'],'variants':[{'id':v['id'],'folder':v['folder_name'],'sources':v['sources'],'nested_designs':v['nested_designs'],'missing':v['missing']} for v in run['variants']]},ensure_ascii=False))
