const db=require('../db'),catalogue=require('./storefront-catalogue'),settings=require('./storefront-settings'),cache=require('./public-catalogue-cache');
async function load(connection=db){const [catalog,store]=await Promise.all([catalogue.load(false,connection),settings(connection)]);return {...catalog,settings:store};}
module.exports={load,get:()=>cache.get(()=>load())};
