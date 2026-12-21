const fs=require('node:fs'),tls=require('node:tls'),{X509Certificate}=require('node:crypto');

function certificate(env=process.env){
 const inline=env.DATABASE_SSL_CA||'',file=env.DATABASE_SSL_CA_FILE||'';
 if(inline&&file)throw Error('Configure DATABASE_SSL_CA or DATABASE_SSL_CA_FILE, not both.');
 if(!inline&&!file)return undefined;
 if(env.DATABASE_SSL!=='true')throw Error('A database CA certificate requires DATABASE_SSL=true.');
 let ca;try{ca=file?fs.readFileSync(file,'utf8'):inline;}catch{throw Error('The database CA certificate file cannot be read.');}
 try{const blocks=ca.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g);if(!blocks?.length)throw Error();for(const block of blocks)new X509Certificate(block);tls.createSecureContext({ca});}catch{throw Error('The database CA certificate is not a valid PEM certificate.');}
 return ca;
}

function connectionOptions(env=process.env){
 let url;try{url=new URL(env.DATABASE_URL);}catch{throw Error('A PostgreSQL database URL is required.');}
 if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname)throw Error('A PostgreSQL database URL is required.');
 const ca=certificate(env),secure=env.DATABASE_SSL==='true';
 // pg-connection-string otherwise replaces the supplied ssl object when the
 // provider's URI contains sslmode=require, losing the configured CA.
 if(secure)for(const key of ['ssl','sslmode','sslcert','sslkey','sslrootcert','uselibpqcompat'])url.searchParams.delete(key);
 return {connectionString:url.href,...(secure?{ssl:{rejectUnauthorized:true,...(ca?{ca}:{})}}:{})};
}

module.exports={certificate,connectionOptions};
