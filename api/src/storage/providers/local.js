const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const directory=()=>path.resolve(process.env.STOREFRONT_DATA_DIR||path.resolve(__dirname,'../../../../var/retail-media'));
class Local extends require('../MediaProvider'){
 async upload(buffer){const id=crypto.createHash('sha256').update(buffer).digest('hex');await fs.mkdir(directory(),{recursive:true});let created=true;try{await fs.writeFile(path.join(directory(),id+'.webp'),buffer,{flag:'wx'})}catch(error){if(error.code!=='EEXIST')throw error;created=false}return {url:'/media/uploads/'+id+'.webp',public_id:id,created}}
 async delete(id){if(!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid local asset');await fs.unlink(path.join(directory(),id+'.webp')).catch(error=>{if(error.code!=='ENOENT')throw error});return {deleted:true}}
 async archiveOriginal(buffer,id,format){const key=originalKey(id,format),target=path.join(directory(),'originals');await fs.mkdir(target,{recursive:true});try{await fs.writeFile(path.join(target,key),buffer,{flag:'wx'})}catch(error){if(error.code!=='EEXIST')await fs.unlink(path.join(target,key)).catch(()=>{});throw error}return {key,created:true}}
 async readOriginal(key){validateOriginal(key);const target=path.join(directory(),'originals',key);if((await fs.stat(target)).size>4*1024*1024)throw Error('Original image is too large.');return fs.readFile(target)}
 async deleteOriginal(key){validateOriginal(key);await fs.unlink(path.join(directory(),'originals',key)).catch(error=>{if(error.code!=='ENOENT')throw error})}
}
function validateOriginal(key){if(!/^[a-f0-9]{64}\.(jpeg|png|webp)$/.test(key))throw Error('Invalid original asset')}
function originalKey(id,format){if(!['jpeg','png','webp'].includes(format))throw Error('Invalid original format');const key=crypto.createHash('sha256').update('original:'+id).digest('hex')+'.'+format;validateOriginal(key);return key}
module.exports=Local;module.exports.directory=directory;
