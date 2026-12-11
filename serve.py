"""Run the storefront and its private owner dashboard."""
from collections import defaultdict, deque
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock
from urllib.parse import unquote, urlsplit, parse_qs
import hmac
import ipaddress
import json
import mimetypes
import os
import re
import sys
import time
from backend import ROOT, ShopError, ShopStore

PUBLIC=ROOT/'dist'
ROUTES={'/':'index.html','/collection':'collection/index.html','/cart':'cart/index.html'}
for name in ['about','contact','faq','delivery','returns','watch-care','privacy','straps','terms','magazine','magazine/the-everyday-signature','magazine/a-study-in-shape','magazine/moments-worth-keeping']:
    ROUTES['/'+name]=name+'/index.html'


class ShopServer(ThreadingHTTPServer):
    daemon_threads=True
    def __init__(self,address,directory):
        self.store=ShopStore(directory)
        self.attempts=defaultdict(deque);self.limit_lock=Lock()
        super().__init__(address,Preview)
        port=self.server_address[1]
        self.hosts={'127.0.0.1:'+str(port),'localhost:'+str(port)}
        configured=urlsplit(os.environ.get('DM_PUBLIC_ORIGIN',''))
        if configured.netloc:self.hosts.add(configured.netloc)

    def rate_limit(self,key,limit,period):
        with self.limit_lock:
            now=time.time();events=self.attempts[key]
            while events and events[0]<now-period:events.popleft()
            if len(events)>=limit:raise ShopError('Too many attempts. Please try again later.',429)
            events.append(now)


class Preview(BaseHTTPRequestHandler):
    server_version='DiamondMilano'
    sys_version=''
    def do_GET(self):self.dispatch()
    def do_HEAD(self):self.dispatch(head=True)
    def do_POST(self):self.dispatch()
    def do_DELETE(self):self.dispatch()

    def dispatch(self,head=False):
        try:
            if self.headers.get('Host') not in self.server.hosts:raise ShopError('Host not allowed.',403)
            if self.command in {'POST','DELETE'}:
                scheme='https' if os.environ.get('DM_SECURE_COOKIES')=='1' else 'http'
                if self.headers.get('Origin','')!=scheme+'://'+self.headers['Host']:raise ShopError('Use this website to submit the request.',403)
            path=unquote(urlsplit(self.path).path).rstrip('/') or '/'
            if path.startswith('/api/'):self.api(path,head);return
            if self.command not in {'GET','HEAD'}:raise ShopError('Not found.',404)
            self.serve(path,head)
        except ShopError as error:self.respond({'error':str(error)},error.status,head=head)
        except (ValueError,TypeError,KeyError):self.respond({'error':'Check the request fields.'},400,head=head)
        except Exception:
            self.log_error('Request failed: %s %s',self.command,urlsplit(self.path).path)
            self.respond({'error':'The request could not be completed.'},500,head=head)

    def send_bytes(self,raw,kind,status=200,cache='no-store',headers=None,head=False):
        self.send_response(status)
        for key,value in {'Content-Type':kind,'Content-Length':str(len(raw)),'Cache-Control':cache,'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin',**(headers or {})}.items():self.send_header(key,value)
        self.end_headers()
        if not head:self.wfile.write(raw)

    def respond(self,body,status=200,headers=None,head=False):
        self.send_bytes(json.dumps(body,ensure_ascii=False).encode(),'application/json; charset=utf-8',status,headers=headers,head=head)

    def body(self,limit=256*1024):
        length=int(self.headers.get('Content-Length','0'))
        if length<1 or length>limit:raise ShopError('The request is empty or too large.',413)
        return self.rfile.read(length)

    def json_body(self):
        if self.headers.get('Content-Type','').split(';')[0]!='application/json':raise ShopError('Send a JSON request.',415)
        try:value=json.loads(self.body())
        except (json.JSONDecodeError,UnicodeDecodeError):raise ShopError('Invalid JSON.')
        if not isinstance(value,dict):raise ShopError('Send an object with request fields.')
        return value

    def token(self):
        cookie=SimpleCookie()
        try:cookie.load(self.headers.get('Cookie',''))
        except Exception:return ''
        return cookie['dm_owner'].value if 'dm_owner' in cookie else ''

    def owner(self):
        session=self.server.store.session(self.token())
        if not session:raise ShopError('Please sign in.',401)
        if self.command in {'POST','DELETE'} and not hmac.compare_digest(session['csrf'],self.headers.get('X-CSRF-Token','')):raise ShopError('Refresh the dashboard and try again.',403)
        return session

    def api(self,path,head):
        store=self.server.store;method=self.command
        if path=='/api/catalogue' and method in {'GET','HEAD'}:self.respond(store.catalogue(),head=head);return
        if path=='/api/catalogue.js' and method in {'GET','HEAD'}:
            catalogue=store.catalogue();editorial={}
            for product in catalogue['products']:
                if product.get('modelImage'):editorial['model-'+product['id']]='/media/'+product['modelImage']
            payload={'catalogue':catalogue,'store':store.settings(),'backend':True}
            script='Object.assign(window.dmAssets,'+json.dumps(payload)+');Object.assign(window.dmAssets.editorial,'+json.dumps(editorial)+');'
            self.send_bytes(script.encode(),'application/javascript; charset=utf-8',head=head);return
        if path=='/api/admin/state' and method in {'GET','HEAD'}:
            session=store.session(self.token());local=ipaddress.ip_address(self.client_address[0]).is_loopback and urlsplit('http://'+self.headers['Host']).hostname in {'localhost','127.0.0.1'}
            self.respond({'authenticated':bool(session),'needsSetup':not store.has_admin(),'localSetupAllowed':local,'csrf':session['csrf'] if session else ''},head=head);return
        if path=='/api/admin/setup' and method=='POST':
            if not ipaddress.ip_address(self.client_address[0]).is_loopback or urlsplit('http://'+self.headers['Host']).hostname not in {'localhost','127.0.0.1'}:raise ShopError('Create the owner account on the server computer.',403)
            self.server.rate_limit(('setup',self.client_address[0]),5,900)
            body=self.json_body();store.create_admin(body.get('username'),body.get('password'));self.respond({'success':True},201);return
        if path=='/api/admin/login' and method=='POST':
            key=('login',self.client_address[0]);self.server.rate_limit(key,10,900)
            body=self.json_body();token,csrf=store.login(body.get('username',''),body.get('password',''))
            with self.server.limit_lock:self.server.attempts.pop(key,None)
            cookie='dm_owner='+token+'; Path=/; Max-Age=28800; HttpOnly; SameSite=Strict'+('; Secure' if os.environ.get('DM_SECURE_COOKIES')=='1' else '')
            self.respond({'success':True,'csrf':csrf},headers={'Set-Cookie':cookie});return
        if path=='/api/orders' and method=='POST':
            self.server.rate_limit(('order',self.client_address[0]),30,3600)
            self.respond(store.create_order(self.json_body()),201);return
        if not path.startswith('/api/admin/'):raise ShopError('Not found.',404)
        self.owner()
        if path=='/api/admin/logout' and method=='POST':
            store.logout(self.token());self.respond({'success':True},headers={'Set-Cookie':'dm_owner=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict'});return
        if path=='/api/admin/products':
            if method in {'GET','HEAD'}:self.respond({'products':store.products(),'images':store.images(),'settings':store.settings()},head=head);return
            if method=='POST':self.respond(store.save_product(self.json_body()));return
        if path=='/api/admin/media' and method=='POST':
            if self.headers.get('Content-Type','') not in {'image/jpeg','image/png','image/webp'}:raise ShopError('Use JPEG, PNG or WebP.',415)
            filename=parse_qs(urlsplit(self.path).query).get('filename',['Uploaded watch'])[0]
            self.respond(store.upload(self.body(10*1024*1024),filename),201);return
        if path=='/api/admin/settings' and method=='POST':self.respond(store.save_settings(self.json_body()));return
        if path=='/api/admin/password' and method=='POST':
            body=self.json_body();store.change_password(body.get('username',''),body.get('current',''),body.get('password',''));self.respond({'success':True});return
        if path=='/api/admin/orders' and method in {'GET','HEAD'}:self.respond({'orders':store.orders()},head=head);return
        if path.startswith('/api/admin/orders/'):
            identifier=path.rsplit('/',1)[-1]
            if method=='POST':self.respond(store.update_order(identifier,self.json_body()));return
            if method=='DELETE':store.delete_order(identifier);self.respond({'success':True});return
        if path=='/api/admin/export' and method in {'GET','HEAD'}:
            self.respond({'products':store.products(),'images':store.images(),'settings':store.settings(),'orders':store.orders()},headers={'Content-Disposition':'attachment; filename="diamond-milano-backup.json"'},head=head);return
        raise ShopError('Not found.',404)

    def serve(self,path,head):
        if path=='/favicon.ico':self.send_bytes(b'','image/x-icon',204,head=head);return
        if path in {'/admin','/admin/admin.js','/admin/admin.css'}:
            target=ROOT/'admin'/('index.html' if path=='/admin' else path.rsplit('/',1)[-1])
            kind=mimetypes.guess_type(target.name)[0] or 'text/plain'
            self.send_bytes(target.read_bytes(),kind+'; charset=utf-8',headers={'Content-Security-Policy':"default-src 'self'; img-src 'self' blob:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"},head=head);return
        if path.startswith('/media/'):
            target=self.server.store.media_path(path.removeprefix('/media/'))
            if not target:raise ShopError('Image not found.',404)
            self.send_bytes(target.read_bytes(),'image/webp',cache='public, max-age=3600',head=head);return
        products=self.server.store.catalogue()['products'];watch=None
        if path.startswith('/watches/') or path.startswith('/magazine/watch-'):
            slug=path.removeprefix('/watches/') if path.startswith('/watches/') else path.removeprefix('/magazine/watch-')
            watch=next((p for p in products if p['slug']==slug),None)
            if not watch:raise ShopError('This watch is not currently listed.',404)
            relative=('watches/' if path.startswith('/watches/') else 'magazine/watch-')+slug+'/index.html';target=PUBLIC/relative
            if not target.exists():target=PUBLIC/('watches/sport-square/index.html' if path.startswith('/watches/') else 'magazine/watch-sport-square/index.html')
        elif path in ROUTES:target=PUBLIC/ROUTES[path]
        elif path.startswith('/assets/'):
            target=(PUBLIC/path.lstrip('/')).resolve()
            if not target.is_relative_to((PUBLIC/'assets').resolve()):raise ShopError('Not found.',404)
        else:raise ShopError('Not found.',404)
        if not target.is_file():raise ShopError('Not found.',404)
        content=target.read_bytes()
        if target.suffix=='.html':
            text=content.decode('utf-8')
            text=re.sub(r'(<script defer src="/assets/catalogue-data-[^"]+"></script>)',r'\1<script defer src="/api/catalogue.js"></script>',text,count=1)
            if watch:
                if path.startswith('/watches/'):text=re.sub(r'data-product="[^"]*"','data-product="'+watch['id']+'"',text,count=1)
                else:text=re.sub(r'data-page="[^"]*"','data-page="magazine/watch-'+watch['slug']+'"',text,count=1)
            content=text.encode('utf-8')
        kind=mimetypes.guess_type(target.name)[0] or 'application/octet-stream'
        if target.suffix in {'.html','.css','.js','.txt'}:kind+='; charset=utf-8'
        self.send_bytes(content,kind,cache='no-store' if target.suffix=='.html' else 'public, max-age=3600',head=head)


if __name__=='__main__':
    host=sys.argv[2] if len(sys.argv)>2 else '127.0.0.1';port=int(sys.argv[1]) if len(sys.argv)>1 else 4193
    server=ShopServer((host,port),os.environ.get('DM_DATA_DIR',str(ROOT/'var')))
    password=os.environ.get('DM_ADMIN_PASSWORD')
    if password and not server.store.has_admin():server.store.create_admin(os.environ.get('DM_ADMIN_USERNAME','admin'),password)
    print('Diamond Milano: http://'+host+':'+str(port)+' · Owner dashboard: /admin',flush=True)
    server.serve_forever()
