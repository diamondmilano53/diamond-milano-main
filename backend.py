"""Persistent shop catalogue, owner access, image library and order requests."""
from contextlib import contextmanager
from decimal import Decimal, InvalidOperation
from pathlib import Path
from PIL import Image, ImageOps, UnidentifiedImageError
import hashlib
import hmac
import io
import json
import re
import secrets
import sqlite3
import time
import warnings

ROOT=Path(__file__).resolve().parent
IDENTIFIER=re.compile(r'^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$')
STATUSES={'awaiting-whatsapp','confirmed','awaiting-payment','paid','fulfilled','cancelled'}


class ShopError(ValueError):
    def __init__(self,message,status=400):
        super().__init__(message)
        self.status=status


def clean(value,limit=500,required=False):
    if not isinstance(value,str):raise ShopError('A text value is required.')
    value=re.sub(r'[\x00-\x1f\x7f]',' ',value).strip()
    if len(value)>limit or required and not value:raise ShopError('Text is missing or too long.')
    return value


def pair(value,limit=500):
    if not isinstance(value,list) or len(value)!=2:raise ShopError('English and Arabic text are required.')
    return [clean(item,limit) for item in value]


def money(value):
    if value is None or value=='':return None
    if isinstance(value,bool):raise ShopError('Enter a valid price.')
    try:number=Decimal(str(value))
    except InvalidOperation:raise ShopError('Enter a valid price.')
    if not number.is_finite() or not 0<=number<=1000000 or number.as_tuple().exponent < -3:
        raise ShopError('Use a non-negative KWD price with up to three decimal places.')
    return format(number.quantize(Decimal('.001')),'f')


class ShopStore:
    def __init__(self,directory):
        self.directory=Path(directory)
        self.directory.mkdir(parents=True,exist_ok=True)
        self.uploads=self.directory/'uploads';self.uploads.mkdir(exist_ok=True)
        self.database=self.directory/'shop.sqlite3'
        with self.connect() as db:
            db.executescript('''
              PRAGMA journal_mode=WAL;
              CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,payload TEXT NOT NULL);
              CREATE TABLE IF NOT EXISTS images(key TEXT PRIMARY KEY,payload TEXT NOT NULL);
              CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,payload TEXT NOT NULL);
              CREATE TABLE IF NOT EXISTS admins(username TEXT PRIMARY KEY,salt BLOB NOT NULL,password BLOB NOT NULL);
              CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,csrf TEXT NOT NULL,expires REAL NOT NULL);
              CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,created REAL NOT NULL,status TEXT NOT NULL,request_key TEXT UNIQUE NOT NULL,payload TEXT NOT NULL);
            ''')
            if not db.execute('SELECT 1 FROM settings').fetchone():
                source=json.loads((ROOT/'config/catalogue.json').read_text('utf-8'))
                for product in source['products']:
                    product['published']=True
                    for variant in product['variants']:variant.update(active=True,price=None,stock=None)
                    db.execute('INSERT INTO products VALUES(?,?)',(product['id'],json.dumps(product)))
                for key,image in source['images'].items():db.execute('INSERT INTO images VALUES(?,?)',(key,json.dumps(image)))
                for product in source['products']:
                    path=ROOT/'assets/editorial'/('model-'+product['id']+'.webp')
                    if path.is_file():
                        key='model-'+product['id'];image={'file':str(path.relative_to(ROOT)),'sourceName':product['name']+' · AI styling','kind':'styling'}
                        db.execute('INSERT INTO images VALUES(?,?)',(key,json.dumps(image)))
                        product['modelImage']=key;db.execute('UPDATE products SET payload=? WHERE id=?',(json.dumps(product),product['id']))
                db.execute('INSERT INTO settings VALUES(1,?)',(json.dumps(json.loads((ROOT/'config/store.json').read_text('utf-8'))),))

    @contextmanager
    def connect(self):
        db=sqlite3.connect(self.database,timeout=15);db.row_factory=sqlite3.Row
        try:
            with db:yield db
        finally:db.close()

    def products(self):
        with self.connect() as db:return [json.loads(row['payload']) for row in db.execute('SELECT payload FROM products ORDER BY rowid')]

    def product(self,identifier):
        with self.connect() as db:row=db.execute('SELECT payload FROM products WHERE id=?',(identifier,)).fetchone()
        if row is None:raise ShopError('Watch not found.',404)
        return json.loads(row['payload'])

    def images(self):
        with self.connect() as db:return {row['key']:json.loads(row['payload']) for row in db.execute('SELECT key,payload FROM images')}

    def catalogue(self):
        products=[item for item in self.products() if item['published'] and any(v['active'] for v in item['variants'])]
        images=self.images();details=json.loads((ROOT/'config/product-details.json').read_text('utf-8'))
        for key,value in images.items():
            if value.get('width'):details[key]={'width':value['width'],'height':value['height']}
        return {'products':products,'images':{key:'/media/'+key for key in images},'details':details}

    def settings(self):
        with self.connect() as db:return json.loads(db.execute('SELECT payload FROM settings WHERE id=1').fetchone()['payload'])

    def save_settings(self,body):
        current=self.settings()
        for key in ['phone','whatsapp']:
            value=clean(body.get(key,''),32,True)
            if not re.fullmatch(r'\+?[0-9 ()-]{8,32}',value) or not 8<=len(re.sub(r'\D','',value))<=15:raise ShopError('Enter a valid contact number.')
            current[key]=value
            current[key+'Display']=value
        alternate=clean(body.get('alternate',''),32)
        if alternate and (not re.fullmatch(r'\+?[0-9 ()-]{8,32}',alternate) or not 8<=len(re.sub(r'\D','',alternate))<=15):raise ShopError('Enter a valid second WhatsApp number.')
        current['whatsappAlternates']=[{'number':alternate,'display':alternate,'label':'India'}] if alternate else []
        with self.connect() as db:db.execute('UPDATE settings SET payload=? WHERE id=1',(json.dumps(current),))
        return current

    def save_product(self,body):
        if not isinstance(body,dict):raise ShopError('A watch is required.')
        identifier=body.get('id','');slug=body.get('slug','')
        if not IDENTIFIER.fullmatch(identifier) or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',slug):raise ShopError('Use a valid watch ID and URL slug.')
        all_products=self.products();existing=next((p for p in all_products if p['id']==identifier),None)
        if any(p['id']!=identifier and p['slug']==slug for p in all_products):raise ShopError('That watch URL is already used.')
        if existing and existing['slug']!=slug:raise ShopError('Existing watch URLs stay fixed to preserve links.')
        result={**(existing or {}),'id':identifier,'slug':slug,'sku':clean(body.get('sku',''),40,True),'name':clean(body.get('name',''),120,True),'description':pair(body.get('description'),1200)}
        if body.get('category') not in {'men','women','unisex'}:raise ShopError('Choose Men, Women or Unisex.')
        if type(body.get('published')) is not bool:raise ShopError('Choose whether the watch is listed.')
        result.update(category=body['category'],published=body['published'])
        for key in ['caseDescription','bandDescription']:result[key]=pair(body.get(key,['','']),400)
        library=self.images()
        result['modelImage']=clean(body.get('modelImage',''),80)
        if result['modelImage'] and result['modelImage'] not in library:raise ShopError('Choose a model image from the image library.')
        variants=body.get('variants')
        if not isinstance(variants,list) or not 1<=len(variants)<=200:raise ShopError('Add between 1 and 200 colour variants.')
        if existing and len(variants)<len(existing['variants']):raise ShopError('Unlist a colour instead of removing its order reference.')
        used={v['sku'] for p in all_products if p['id']!=identifier for v in p['variants']}
        result['variants']=[]
        for index,value in enumerate(variants):
            if not isinstance(value,dict):raise ShopError('Each colour must contain its listing fields.')
            sku=clean(value.get('sku',''),40,True)
            if sku in used:raise ShopError('Every colour needs a unique reference.')
            used.add(sku)
            if existing and index<len(existing['variants']) and sku!=existing['variants'][index]['sku']:raise ShopError('Existing colour references stay fixed; add a new colour instead.')
            images=value.get('images')
            if not isinstance(images,list) or not 1<=len(images)<=30 or any(key not in library for key in images):raise ShopError('Choose 1–30 valid product photographs for each colour.')
            if len(set(images))!=len(images):raise ShopError('The gallery contains a duplicate image.')
            stock=value.get('stock')
            if stock is not None and (type(stock) is not int or not 0<=stock<=100000):raise ShopError('Stock must be a whole number or blank.')
            if type(value.get('active',True)) is not bool:raise ShopError('Choose whether the colour is listed.')
            aplus=value.get('aplus') or {};details={}
            if not isinstance(aplus,dict):raise ShopError('A+ details must contain image and text fields.')
            for role in ['dialImage','braceletImage','backImage']:
                key=aplus.get(role,'')
                if key and key not in library:raise ShopError('Choose A+ photos from the image library.')
                details[role]=key
            for field in ['headline','description']:details[field]=pair(aplus.get(field,['','']),1200)
            for crop in ['dialCrop','braceletCrop']:
                coordinates=aplus.get(crop)
                if coordinates is not None:
                    if not isinstance(coordinates,list) or len(coordinates)!=3 or any(type(n) not in [int,float] for n in coordinates) or not all(0<=n<=1 for n in coordinates[:2]) or not 1<=coordinates[2]<=6:raise ShopError('Check the detail photo crop.')
                    details[crop]=coordinates
            result['variants'].append({**value,'sku':sku,'dial':pair(value.get('dial'),150),'images':images,'active':value.get('active',True),'price':money(value.get('price')),'stock':stock,'aplus':details})
        with self.connect() as db:db.execute('INSERT INTO products VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload',(identifier,json.dumps(result)))
        return result

    def has_admin(self):
        with self.connect() as db:return bool(db.execute('SELECT 1 FROM admins').fetchone())

    def create_admin(self,username,password):
        username=clean(username,60,True)
        if not isinstance(password,str) or not 12<=len(password)<=200:raise ShopError('Use a password of 12–200 characters.')
        salt=secrets.token_bytes(32);password_hash=hashlib.scrypt(password.encode(),salt=salt,n=16384,r=8,p=1)
        with self.connect() as db:
            db.execute('BEGIN IMMEDIATE')
            if db.execute('SELECT 1 FROM admins').fetchone():raise ShopError('The owner account already exists.',409)
            db.execute('INSERT INTO admins VALUES(?,?,?)',(username,salt,password_hash))

    def login(self,username,password):
        with self.connect() as db:row=db.execute('SELECT * FROM admins WHERE username=?',(clean(username,60),)).fetchone()
        salt=row['salt'] if row else bytes(32)
        digest=hashlib.scrypt(str(password)[:200].encode(),salt=salt,n=16384,r=8,p=1)
        if row is None or not hmac.compare_digest(digest,row['password']):raise ShopError('The username or password is incorrect.',401)
        token=secrets.token_urlsafe(48);csrf=secrets.token_urlsafe(32)
        with self.connect() as db:
            db.execute('DELETE FROM sessions WHERE expires<?',(time.time(),))
            db.execute('INSERT INTO sessions VALUES(?,?,?)',(hashlib.sha256(token.encode()).hexdigest(),csrf,time.time()+8*3600))
        return token,csrf

    def session(self,token):
        if not token:return None
        with self.connect() as db:row=db.execute('SELECT csrf FROM sessions WHERE token=? AND expires>?',(hashlib.sha256(token.encode()).hexdigest(),time.time())).fetchone()
        return dict(row) if row else None

    def logout(self,token):
        with self.connect() as db:db.execute('DELETE FROM sessions WHERE token=?',(hashlib.sha256(token.encode()).hexdigest(),))

    def change_password(self,username,current,new):
        token,_=self.login(username,current);self.logout(token)
        if not isinstance(new,str) or not 12<=len(new)<=200:raise ShopError('Use a password of 12–200 characters.')
        salt=secrets.token_bytes(32);digest=hashlib.scrypt(new.encode(),salt=salt,n=16384,r=8,p=1)
        with self.connect() as db:
            db.execute('UPDATE admins SET salt=?,password=? WHERE username=?',(salt,digest,username));db.execute('DELETE FROM sessions')

    def upload(self,raw,filename):
        if not raw or len(raw)>10*1024*1024:raise ShopError('Upload an image of at most 10 MB.',413)
        try:
            with warnings.catch_warnings():
                warnings.simplefilter('error',Image.DecompressionBombWarning)
                with Image.open(io.BytesIO(raw)) as source:
                    if source.format not in {'JPEG','PNG','WEBP'} or source.width*source.height>25000000:raise ShopError('Use a JPEG, PNG or WebP of at most 25 megapixels.')
                    image=ImageOps.exif_transpose(source).convert('RGB');image.thumbnail((2400,2400));buffer=io.BytesIO();image.save(buffer,'WEBP',quality=94,method=4)
        except (UnidentifiedImageError,OSError,Image.DecompressionBombError,Image.DecompressionBombWarning):raise ShopError('This file is not a supported image.')
        encoded=buffer.getvalue();digest=hashlib.sha256(encoded).hexdigest();key='upload-'+digest
        target=self.uploads/(key+'.webp')
        if not target.exists():target.write_bytes(encoded)
        entry={'file':target.name,'sourceName':clean(Path(filename).name,180) or 'Uploaded watch','width':image.width,'height':image.height,'sha256':digest,'uploaded':True}
        with self.connect() as db:db.execute('INSERT OR IGNORE INTO images VALUES(?,?)',(key,json.dumps(entry)))
        return {'key':key,**entry,'url':'/media/'+key}

    def media_path(self,key):
        entry=self.images().get(key)
        if not entry:return None
        base=self.uploads if entry.get('uploaded') else ROOT
        target=(base/entry['file']).resolve()
        return target if target.is_relative_to(base.resolve()) and target.is_file() else None

    def create_order(self,body):
        request_key=body.get('requestKey','')
        if not isinstance(request_key,str) or not re.fullmatch(r'[a-zA-Z0-9-]{16,80}',request_key):raise ShopError('A valid request reference is required.')
        details=body.get('details',{})
        if not isinstance(details,dict) or details.get('consent') is not True:raise ShopError('Please agree to save and share your order details.')
        limits={'fullName':100,'phone':32,'email':120,'country':60,'city':80,'area':80,'block':40,'street':120,'building':60,'floor':30,'unit':30,'postal':20,'notes':300}
        required={'fullName','phone','country','city','area','block','street','building'}
        customer={key:clean(details.get(key,''),limit,key in required) for key,limit in limits.items()}
        phone=customer['phone'];digits=''.join(str(int(char)) if char.isdecimal() else char for char in phone)
        if len(customer['fullName'])<2 or not re.fullmatch(r'\+?[0-9 ().-]+',digits) or not 8<=len(re.sub(r'\D','',digits))<=15:raise ShopError('Check your name and phone number.')
        if customer['email'] and not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',customer['email']):raise ShopError('Check your email address.')
        lines=body.get('items')
        if not isinstance(lines,list) or not 1<=len(lines)<=50:raise ShopError('Select between 1 and 50 watches.')
        products={p['id']:p for p in self.products()};items=[];total=Decimal(0);known=True;seen=set()
        for line in lines:
            if not isinstance(line,dict):raise ShopError('Each order line must identify a watch and quantity.')
            product=products.get(line.get('productId'));index=line.get('variant');quantity=line.get('quantity')
            if not product or not product['published'] or type(index) is not int or not 0<=index<len(product['variants']):raise ShopError('A selected watch is no longer listed. Please refresh your cart.',409)
            variant=product['variants'][index]
            identity=(product['id'],index)
            if identity in seen:raise ShopError('Combine quantities for the same colour into one order line.')
            seen.add(identity)
            if not variant['active'] or type(quantity) is not int or not 1<=quantity<=99 or variant.get('stock') is not None and quantity>variant['stock']:raise ShopError('The selected colour or quantity is unavailable.',409)
            price=variant.get('price');known=known and price is not None
            if price is not None:total+=Decimal(price)*quantity
            items.append({'productId':product['id'],'variant':index,'name':product['name'],'sku':variant['sku'],'finish':variant['dial'],'quantity':quantity,'price':price})
        order={'id':'DM-'+secrets.token_hex(6).upper(),'details':customer,'items':items,'currency':'KWD','total':format(total,'.3f') if known else None,'consentAt':time.time(),'note':''}
        fingerprint=hashlib.sha256(json.dumps({'details':customer,'items':lines},sort_keys=True).encode()).hexdigest();order['fingerprint']=fingerprint
        with self.connect() as db:
            db.execute('BEGIN IMMEDIATE')
            existing=db.execute('SELECT payload,status FROM orders WHERE request_key=?',(request_key,)).fetchone()
            if existing:
                previous=json.loads(existing['payload'])
                if previous['fingerprint']!=fingerprint:
                    if existing['status']!='awaiting-whatsapp':raise ShopError('This request is already being processed. Please contact the store.',409)
                    order['id']=previous['id'];db.execute('UPDATE orders SET payload=? WHERE id=?',(json.dumps(order),order['id']));return order
                return previous
            db.execute('INSERT INTO orders VALUES(?,?,?,?,?)',(order['id'],time.time(),'awaiting-whatsapp',request_key,json.dumps(order)))
        return order

    def orders(self):
        with self.connect() as db:return [{**json.loads(r['payload']),'created':r['created'],'status':r['status']} for r in db.execute('SELECT * FROM orders ORDER BY created DESC LIMIT 500')]

    def update_order(self,identifier,body):
        if body.get('status') not in STATUSES:raise ShopError('Choose a valid order status.')
        with self.connect() as db:
            row=db.execute('SELECT payload FROM orders WHERE id=?',(identifier,)).fetchone()
            if not row:raise ShopError('Order not found.',404)
            payload=json.loads(row['payload']);payload['note']=clean(body.get('note',''),1000)
            db.execute('UPDATE orders SET status=?,payload=? WHERE id=?',(body['status'],json.dumps(payload),identifier))
        return {'id':identifier,'status':body['status']}

    def delete_order(self,identifier):
        with self.connect() as db:db.execute('DELETE FROM orders WHERE id=?',(identifier,))
