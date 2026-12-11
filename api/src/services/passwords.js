const bcrypt=require('bcryptjs'),crypto=require('node:crypto'),{fail}=require('../utils/http');
const prefix='bcrypt-sha256$',dummy='$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxEBdPKblSxeisOlfb3hDnhGYl2';
function validate(value){if(typeof value!=='string'||!value.trim())fail('Enter a nonblank password.');return value;}
const digest=value=>crypto.createHash('sha256').update(value,'utf8').digest('base64');
async function hash(value){return prefix+await bcrypt.hash(digest(validate(value)),12);}
async function verify(value,stored){
 if(typeof value!=='string'||!value.trim())return false;
 if(stored?.startsWith(prefix))return bcrypt.compare(digest(value),stored.slice(prefix.length));
 // Existing bcrypt accounts keep working; legacy hashes cannot distinguish more than 72 bytes.
 if(Buffer.byteLength(value)>72){await bcrypt.compare(digest(value),dummy);return false;}
 const ok=await bcrypt.compare(value,stored||dummy);return Boolean(stored&&ok);
}
module.exports={validate,hash,verify};
