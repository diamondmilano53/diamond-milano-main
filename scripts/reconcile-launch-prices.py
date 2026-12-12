from pathlib import Path
from decimal import Decimal
from collections import Counter
import hashlib,json,re,openpyxl
root=Path(__file__).resolve().parents[1]
source=Path(r'C:/Users/Ayush/Downloads/Diamond Milano Launch Prices.xlsx')
w=openpyxl.load_workbook(source,read_only=True,data_only=False)
cached=openpyxl.load_workbook(source,read_only=True,data_only=True)
sheet=w['Every SKU']; rows=list(sheet.iter_rows()); cached_rows=list(cached['Every SKU'].iter_rows())
catalog=json.loads((root/'web/src/data/products.json').read_text(encoding='utf-8'))
native=json.loads((root/'var/launch-prices/native-before.json').read_text(encoding='utf-8'))
seed_map={v['sku']:(p,v) for p in catalog['products'] for v in p['variants']}
native_map={v['sku']:(p,v) for p in native for v in p['variants']}
expected={'10.000':38,'11.000':44,'12.000':38,'13.000':52}
inactive={'DM-002-02','DM-021-05'}
issues=[]; entries=[]; seen=set()
for n,row in enumerate(rows,1):
    sku=row[1].value if len(row)>1 else None
    if not isinstance(sku,str) or not sku.startswith('DM-'):continue
    if not re.fullmatch(r'DM-\d{3}-\d{2}(?:-B)?',sku):issues.append({'row':n,'sku':sku,'issue':'Invalid exact SKU'});continue
    if sku in seen:issues.append({'row':n,'sku':sku,'issue':'Duplicate SKU'});continue
    seen.add(sku)
    raw=row[6].value if len(row)>6 else None
    value=cached_rows[n-1][6].value if len(cached_rows[n-1])>6 else None
    if sku not in seed_map or sku not in native_map:issues.append({'row':n,'sku':sku,'issue':'SKU missing from seed or private admin catalogue'});continue
    product,variant=seed_map[sku];_,actual=native_map[sku]
    active=product.get('published',True) and variant.get('active',True)
    if active!=(actual['status']=='ACTIVE'):issues.append({'row':n,'sku':sku,'issue':'Seed/admin status mismatch'})
    if sku in inactive:
        if active or actual['status']=='ACTIVE' or raw is not None or value is not None:issues.append({'row':n,'sku':sku,'issue':'Inactive SKU has changed status or has a price'})
        entries.append({'sku':sku,'row':n,'status':'INACTIVE_UNCHANGED','price':None,'beforePrice':variant.get('price')})
        continue
    if not active:issues.append({'row':n,'sku':sku,'issue':'A priced SKU is no longer active'})
    if type(value) not in (int,float):issues.append({'row':n,'sku':sku,'issue':'Price is not a numeric cached value'});continue
    amount=Decimal(str(value))
    if isinstance(raw,str) and raw.startswith('='):
        match=re.fullmatch(r"='By model'!\$(D)\$(\d+)",raw)
        if not match:issues.append({'row':n,'sku':sku,'issue':'Unsupported formula; review its value'});continue
        precedent=w['By model'][match.group(1)+match.group(2)].value
        if type(precedent) not in (int,float) or Decimal(str(precedent))!=amount:issues.append({'row':n,'sku':sku,'issue':'Cached price differs from formula precedent'});continue
    elif type(raw) not in (int,float) or Decimal(str(raw))!=amount:issues.append({'row':n,'sku':sku,'issue':'Source price differs from cached price'});continue
    price=format(amount.quantize(Decimal('.001')),'f')
    if amount<=0 or price not in expected:issues.append({'row':n,'sku':sku,'issue':'Unexpected price'});continue
    entries.append({'sku':sku,'row':n,'cell':'G'+str(n),'formula':raw,'price':price,'status':'ACTIVE','modelSku':product['sku'],'productId':product['id'],'variantIndex':product['variants'].index(variant),'nativeId':actual['id'],'nativeProductId':actual['product_id'],'beforePrice':variant.get('price'),'beforeNativePrice':actual['selling_price'],'beforePriceOnRequest':actual['price_on_request'],'stockStatus':actual['stock_status'],'inventoryQuantity':actual['inventory_quantity'],'alsoUnisex':variant.get('alsoUnisex',False)})
active_skus={v['sku'] for p in catalog['products'] if p.get('published',True) for v in p['variants'] if v.get('active',True)}
prices=[e for e in entries if e['status']=='ACTIVE']
missing=sorted(active_skus-seen)
if missing:issues.append({'issue':'Active SKUs missing from source','skus':missing})
counts=dict(Counter(e['price'] for e in prices))
if counts!=expected:issues.append({'issue':'Price distribution mismatch','actual':counts,'expected':expected})
if len(prices)!=172 or len({e['modelSku'] for e in prices})!=28:issues.append({'issue':'Model or active-SKU count mismatch'})
report={'status':'READY' if not issues else 'REVIEW','source':str(source),'sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'sheet':'Every SKU','activeRange':'B8:H179','inactiveRows':[182,183],'currency':'KWD','storage':'Decimal KWD strings with three decimal places; no formatted KD text or implicit fils conversion','activeFinishes':len(prices),'modelGroups':len({e['modelSku'] for e in prices}),'counts':counts,'sumOneOfEach':format(sum(Decimal(e['price']) for e in prices),'.3f'),'alsoUnisexSKUs':sum(e['alsoUnisex'] for e in prices),'exceptions':issues,'rows':entries}
target=root/'var/launch-prices';target.mkdir(parents=True,exist_ok=True)
target.joinpath('reconciled.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
if not target.joinpath('products-before.json').exists():target.joinpath('products-before.json').write_bytes((root/'web/src/data/products.json').read_bytes())
out=root/'output/launch-prices';out.mkdir(parents=True,exist_ok=True)
out.joinpath('reconciliation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='rows'},ensure_ascii=True))
if issues:raise SystemExit(1)
