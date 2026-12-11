import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from PIL import Image

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from backend import ShopStore, ShopError


class BackendTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.store=ShopStore(Path(self.temp.name))

    def tearDown(self):
        self.temp.cleanup()

    def test_catalogue_changes_persist_and_unlisted_items_disappear(self):
        self.assertEqual(len(self.store.catalogue()['products']),28)
        self.assertEqual(sum(len(p['variants']) for p in self.store.catalogue()['products']),163)
        product=self.store.product('forma')
        product['published']=False
        self.store.save_product(product)
        reopened=ShopStore(Path(self.temp.name))
        self.assertFalse(reopened.product('forma')['published'])
        self.assertNotIn('forma',[p['id'] for p in reopened.catalogue()['products']])

    def test_prices_listing_and_stable_variant_references(self):
        product=self.store.product('fleur')
        product['variants'][0]['price']='19.5'
        product['variants'][0]['active']=False
        self.store.save_product(product)
        result=self.store.product('fleur')
        self.assertEqual(result['variants'][0]['price'],'19.500')
        self.assertFalse(result['variants'][0]['active'])
        product['variants'][0]['price']='19.1234'
        with self.assertRaises(ShopError):self.store.save_product(product)
        product['variants'][0]['price']='-1'
        with self.assertRaises(ShopError):self.store.save_product(product)

    def test_admin_password_sessions_and_revocation(self):
        with self.assertRaises(ShopError):self.store.create_admin('admin','short')
        self.store.create_admin('admin','Test-only password 458!')
        with self.assertRaises(ShopError):self.store.create_admin('another','Test-only password 458!')
        with self.assertRaises(ShopError):self.store.login('admin','wrong')
        token,csrf=self.store.login('admin','Test-only password 458!')
        self.assertEqual(self.store.session(token)['csrf'],csrf)
        self.assertIsNone(self.store.session('forged'))
        self.store.logout(token)
        self.assertIsNone(self.store.session(token))

    def test_uploads_are_validated_deduplicated_and_private_paths_rejected(self):
        raw=io.BytesIO();Image.new('RGB',(60,60),'blue').save(raw,'PNG')
        first=self.store.upload(raw.getvalue(),'watch.png')
        second=self.store.upload(raw.getvalue(),'watch-again.png')
        self.assertEqual(first['key'],second['key'])
        self.assertTrue(self.store.media_path(first['key']).is_file())
        self.assertIsNone(self.store.media_path('../../config/store.json'))
        with self.assertRaises(ShopError):self.store.upload(b'<svg onload="alert(1)"></svg>','bad.svg')
        with self.assertRaises(ShopError):self.store.upload(b'not an image','fake.jpg')

    def test_order_uses_current_prices_and_is_idempotent(self):
        product=self.store.product('fleur');product['variants'][0]['price']='12.500';self.store.save_product(product)
        details={'fullName':'Test Customer','phone':'+965 99999999','country':'Kuwait','city':'Test City','area':'Test Area','block':'1','street':'Test Street','building':'10','consent':True}
        payload={'details':details,'items':[{'productId':'fleur','variant':0,'quantity':2,'price':'0.001'}],'requestKey':'test-request-key-123456789'}
        order=self.store.create_order(payload)
        self.assertEqual(order['total'],'25.000')
        self.assertEqual(order['items'][0]['price'],'12.500')
        self.assertEqual(self.store.create_order(payload)['id'],order['id'])
        self.assertEqual(len(self.store.orders()),1)
        self.store.update_order(order['id'],{'status':'fulfilled','note':'Test only'})
        self.assertEqual(self.store.orders()[0]['status'],'fulfilled')
        payload['requestKey']='test-request-key-987654321';payload['details']['consent']=False
        with self.assertRaises(ShopError):self.store.create_order(payload)
        payload['details']['consent']=True;product['published']=False;self.store.save_product(product)
        with self.assertRaises(ShopError):self.store.create_order(payload)

    def test_new_products_and_invalid_product_input(self):
        product={'id':'new-watch','slug':'new-watch','sku':'DM-NEW','name':'New watch','category':'women','description':['A new watch','ساعة جديدة'],'published':False,'variants':[{'sku':'DM-NEW-01','dial':['Blue','أزرق'],'images':['1'],'price':None,'active':True}]}
        self.store.save_product(product)
        self.assertEqual(self.store.product('new-watch')['name'],'New watch')
        product['variants'][0]['images']=['not-present']
        with self.assertRaises(ShopError):self.store.save_product(product)

    def test_settings_password_change_and_session_expiry(self):
        settings=self.store.save_settings({'phone':'+965 95536453','whatsapp':'+965 95536453','alternate':'+91 8719075552'})
        self.assertEqual(settings['whatsappAlternates'][0]['number'],'+91 8719075552')
        self.assertEqual(settings['phoneDisplay'],'+965 95536453')
        self.assertEqual(settings['whatsappDisplay'],'+965 95536453')
        for field in ['phone','whatsapp','alternate']:
            with self.assertRaises(ShopError):self.store.save_settings({'phone':'+965 95536453','whatsapp':'+965 95536453','alternate':'',field:'bad'})
        self.store.create_admin('owner','A good test password!')
        token,_=self.store.login('owner','A good test password!')
        self.store.change_password('owner','A good test password!','A different test password!')
        self.assertIsNone(self.store.session(token))
        with self.assertRaises(ShopError):self.store.login('owner','A good test password!')
        with self.assertRaises(ShopError):self.store.change_password('owner','A different test password!','short')
        token,_=self.store.login('owner','A different test password!')
        with self.store.connect() as db:db.execute('UPDATE sessions SET expires=0')
        self.assertIsNone(self.store.session(token))
        self.assertIsNone(self.store.session(''))
        self.assertTrue(self.store.has_admin())

    def test_product_validation_and_missing_resources(self):
        from backend import money
        for value in ['NaN','Infinity','-0.1','1.1234',True,'invalid']:
            with self.assertRaises(ShopError):money(value)
        with self.assertRaises(ShopError):self.store.product('missing')
        for update in [{'category':'other'},{'published':'yes'},{'slug':'changed-url'},{'variants':[]},{'description':['only English']},{'modelImage':'missing'}]:
            product=self.store.product('fleur');product.update(update)
            with self.assertRaises(ShopError):self.store.save_product(product)
        for update in [{'sku':'DM-001-01'},{'images':['1','1']},{'stock':-1},{'active':'yes'},{'price':'invalid'},{'aplus':{'backImage':'missing'}},{'aplus':{'dialCrop':[2,.5,3]}}]:
            product=self.store.product('fleur');product['variants'][0].update(update)
            with self.assertRaises(ShopError):self.store.save_product(product)
        with self.assertRaises(ShopError):self.store.upload(b'x'*(10*1024*1024+1),'large.jpg')
        self.assertIsNone(self.store.media_path('missing'))
        self.assertTrue(self.store.media_path('1').is_file())

    def test_order_validation_stock_status_and_customer_deletion(self):
        details={'fullName':'Test Customer','phone':'٩٩٩٩٩٩٩٩','country':'Kuwait','city':'City','area':'Area','block':'1','street':'Street','building':'10','consent':True}
        payload={'details':details,'items':[{'productId':'fleur','variant':0,'quantity':1}],'requestKey':'another-test-request-key'}
        for key,value in [('email','bad'),('phone','123'),('fullName','A'),('city','')]:
            invalid={**payload,'details':{**details,key:value}}
            with self.assertRaises(ShopError):self.store.create_order(invalid)
        for lines in [[],[{'productId':'missing','variant':0,'quantity':1}],[{'productId':'fleur','variant':0,'quantity':True}]]:
            with self.assertRaises(ShopError):self.store.create_order({**payload,'items':lines})
        with self.assertRaises(ShopError):self.store.create_order({**payload,'requestKey':'short'})
        product=self.store.product('fleur');product['variants'][0]['stock']=0;self.store.save_product(product)
        with self.assertRaises(ShopError):self.store.create_order(payload)
        product['variants'][0]['stock']=1;self.store.save_product(product)
        order=self.store.create_order(payload);self.assertIsNone(order['total'])
        edited={**payload,'details':{**details,'street':'Updated Street'}}
        self.assertEqual(self.store.create_order(edited)['id'],order['id'])
        with self.assertRaises(ShopError):self.store.update_order(order['id'],{'status':'fake'})
        with self.assertRaises(ShopError):self.store.update_order('missing',{'status':'paid'})
        self.store.update_order(order['id'],{'status':'confirmed'})
        with self.assertRaises(ShopError):self.store.create_order(payload)
        self.store.delete_order(order['id']);self.assertEqual(self.store.orders(),[])
        product['id']='../../bad'
        with self.assertRaises(ShopError):self.store.save_product(product)

    def test_invalid_nested_shapes_and_duplicate_order_lines(self):
        product=self.store.product('fleur');product['variants'][0]=None
        with self.assertRaises(ShopError):self.store.save_product(product)
        product=self.store.product('fleur');product['variants'][0]['aplus']=['invalid']
        with self.assertRaises(ShopError):self.store.save_product(product)
        details={'fullName':'Test Customer','phone':'99999999','country':'Kuwait','city':'City','area':'Area','block':'1','street':'Street','building':'10','consent':True}
        payload={'details':details,'items':[None],'requestKey':'shape-test-request-key'}
        with self.assertRaises(ShopError):self.store.create_order(payload)
        line={'productId':'fleur','variant':0,'quantity':1};payload['items']=[line,line]
        with self.assertRaises(ShopError):self.store.create_order(payload)


if __name__=='__main__':unittest.main()
