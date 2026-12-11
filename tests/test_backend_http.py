import http.client
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import unittest

ROOT=Path(__file__).resolve().parents[1]


class HttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory()
        with socket.socket() as sock:sock.bind(('127.0.0.1',0));cls.port=sock.getsockname()[1]
        cls.origin='http://127.0.0.1:'+str(cls.port)
        cls.process=subprocess.Popen(['python','serve.py',str(cls.port),'127.0.0.1'],cwd=ROOT,env={**os.environ,'DM_DATA_DIR':cls.temp.name},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(80):
            try:
                connection=http.client.HTTPConnection('127.0.0.1',cls.port,timeout=1);connection.request('GET','/');connection.getresponse().read();connection.close();break
            except OSError:time.sleep(.05)

    @classmethod
    def tearDownClass(cls):
        cls.process.terminate();cls.process.wait(timeout=10);cls.temp.cleanup()

    def request(self,method,path,body=None,headers=None):
        connection=http.client.HTTPConnection('127.0.0.1',self.port,timeout=10)
        payload=json.dumps(body).encode() if body is not None else None
        connection.request(method,path,payload,{'Origin':self.origin,'Content-Type':'application/json',**(headers or {})})
        response=connection.getresponse();raw=response.read();result=(response.status,dict(response.getheaders()),json.loads(raw) if response.getheader('Content-Type','').startswith('application/json') else raw)
        connection.close();return result

    def test_admin_and_public_security(self):
        self.assertEqual(self.request('GET','/api/admin/products')[0],401)
        self.assertEqual(self.request('POST','/api/admin/setup',{'username':'admin','password':'Test-only password 458!'})[0],201)
        status,headers,body=self.request('POST','/api/admin/login',{'username':'admin','password':'Test-only password 458!'})
        self.assertEqual(status,200);cookie=headers['Set-Cookie'].split(';')[0];auth={'Cookie':cookie,'X-CSRF-Token':body['csrf']}
        self.assertIn('HttpOnly',headers['Set-Cookie']);self.assertIn('SameSite=Strict',headers['Set-Cookie'])
        status,_,body=self.request('GET','/api/admin/products',headers=auth);self.assertEqual(status,200)
        product=body['products'][0];product['variants'][0]['price']='30.500'
        self.assertEqual(self.request('POST','/api/admin/products',product,{'Cookie':cookie})[0],403)
        self.assertEqual(self.request('POST','/api/admin/products',product,{**auth,'Origin':'https://wrong.invalid'})[0],403)
        self.assertEqual(self.request('POST','/api/admin/products',product,auth)[0],200)
        status,_,public=self.request('GET','/api/catalogue');self.assertEqual(status,200);self.assertEqual(public['products'][0]['variants'][0]['price'],'30.500')
        for path in ['/var/shop.sqlite3','/../backend.py','/media/../../config/store.json','/api/admin/orders']:
            self.assertIn(self.request('GET',path)[0],[401,404])
        self.assertEqual(self.request('POST','/api/admin/logout',{},auth)[0],200)
        self.assertEqual(self.request('GET','/api/admin/products',headers=auth)[0],401)


if __name__=='__main__':unittest.main()
