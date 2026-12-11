const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const directory=()=>path.resolve(process.env.STOREFRONT_DATA_DIR||path.resolve(__dirname,'../../../../var/retail-media'));
class Local extends require('../MediaProvider'){
 async upload(buffer){const id=crypto.createHash('sha256').update(buffer).digest('hex');await fs.mkdir(directory(),{recursive:true});let created=true;try{await fs.writeFile(path.join(directory(),id+'.webp'),buffer,{flag:'wx'})}catch(error){if(error.code!=='EEXIST')throw error;created=false}return {url:'/media/uploads/'+id+'.webp',public_id:id,created}}
 async delete(id){if(!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid local asset');await fs.unlink(path.join(directory(),id+'.webp')).catch(error=>{if(error.code!=='ENOENT')throw error});return {deleted:true}}
}
module.exports=Local;module.exports.directory=directory;
