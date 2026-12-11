"""Create an isolated local PostgreSQL cluster and fresh store secrets."""
from pathlib import Path
import json
import os
import secrets
import socket
import subprocess

root=Path(__file__).resolve().parents[1]
binary=Path(r'C:\Program Files\PostgreSQL\18\bin')
data=root/'var'/'retail-postgres'
data.mkdir(parents=True,exist_ok=True)
config=data/'connection.json'
flags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0
def run(program,args,**kwargs):
    streams={'stdout':subprocess.DEVNULL,'stderr':subprocess.DEVNULL} if program=='pg_ctl.exe' else {'capture_output':True}
    result=subprocess.run([str(binary/program),*map(str,args)],creationflags=flags,text=True,timeout=120,**streams,**kwargs)
    if result.returncode:raise RuntimeError(program+' failed: '+str(result.stderr or '')[-1000:])
    return result.stdout
if config.exists():
    connection=json.loads(config.read_text('utf8'))
else:
    for port in range(55438,55449):
        with socket.socket() as sock:
            if sock.connect_ex(('127.0.0.1',port))!=0:break
    else:raise RuntimeError('No isolated database port is available.')
    connection={'port':port,'ownerPassword':secrets.token_hex(32),'appPassword':secrets.token_hex(32)}
    config.write_text(json.dumps(connection),'utf8')
cluster=data/'cluster';password_file=data/'owner-password.txt'
if not (cluster/'PG_VERSION').exists():
    password_file.write_text(connection['ownerPassword'],'utf8')
    run('initdb.exe',['-D',cluster,'-U','dm_owner','--auth=scram-sha-256','--encoding=UTF8','--locale=C','--pwfile',password_file])
status=subprocess.run([str(binary/'pg_ctl.exe'),'-D',str(cluster),'status'],creationflags=flags,capture_output=True)
if status.returncode:
    run('pg_ctl.exe',['-D',cluster,'-l',data/'server.log','-o','-h 127.0.0.1 -p '+str(connection['port']),'start','-w'])
database_env={**os.environ,'PGPASSWORD':connection['ownerPassword']}
exists=run('psql.exe',['-h','127.0.0.1','-p',connection['port'],'-U','dm_owner','-d','postgres','-tAc',"SELECT 1 FROM pg_database WHERE datname='diamond_milano'"],env=database_env).strip()
if exists!='1':
    sql="CREATE ROLE dm_store LOGIN PASSWORD '"+connection['appPassword']+"' NOSUPERUSER NOCREATEDB NOCREATEROLE;\nCREATE DATABASE diamond_milano OWNER dm_store;\n"
    run('psql.exe',['-h','127.0.0.1','-p',connection['port'],'-U','dm_owner','-d','postgres','-v','ON_ERROR_STOP=1'],input=sql,env=database_env)
environment=root/'api'/'.env'
if not environment.exists():
    values={'NODE_ENV':'development','ECOMMERCE_CONFIG_ACK':'true','STOREFRONT_ENABLED':'true','DATABASE_URL':'postgresql://dm_store:'+connection['appPassword']+'@127.0.0.1:'+str(connection['port'])+'/diamond_milano','DATABASE_SSL':'false','HOST':'127.0.0.1','PORT':'4194','PUBLIC_API_URL':'http://127.0.0.1:4194','FRONTEND_URL':'http://127.0.0.1:4194','ALLOWED_ORIGINS':'http://127.0.0.1:4194,http://127.0.0.1:4193,http://localhost:4193','STORE_NAME':'Diamond Milano','STORE_CURRENCY':'KWD','CURRENCY_DECIMALS':'3','STORE_COUNTRY':'Kuwait','STORE_TIMEZONE':'Asia/Kuwait','ADMIN_JWT_SECRET':secrets.token_hex(48),'CUSTOMER_JWT_SECRET':secrets.token_hex(48),'ORDER_TRACKING_SECRET':secrets.token_hex(48),'ADMIN_JWT_EXPIRES_IN':'8h','MEDIA_PROVIDER':'local','PAYMENT_PROVIDER':'whatsapp','PAYMENT_MODE':'manual','ORDER_PREFIX':'DM-','ORDER_DIGITS':'6'}
    environment.write_text('\n'.join(key+'='+value for key,value in values.items())+'\n','utf8')
print('Dedicated Diamond Milano PostgreSQL is ready on loopback port',connection['port'])
print('Fresh application secrets saved privately in api/.env; existing PostgreSQL services were not changed.')
