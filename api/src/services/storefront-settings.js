const db=require('../db'),settings=require('./commerce-settings');
module.exports=async function storefrontSettings(connection=db){
 const [contact,content,analytics]=await Promise.all(['contact','storefront_content','storefront_analytics'].map(key=>settings.getSettings(key,connection)));
 const whatsapp=(!contact.whatsapp||contact.whatsapp.replace(/\D/g,'')==='96595536453')?require('../../../web/src/data/store-identity.json').orderWhatsApp:contact.whatsapp;
 return {brand:'Diamond Milano',country:'Kuwait',currency:'KWD',phone:contact.phone,phoneDisplay:contact.phone,whatsapp,whatsappDisplay:whatsapp,content,analyticsEnabled:analytics.enabled===true,whatsappAlternates:contact.alternate?[{number:contact.alternate,display:contact.alternate}]:[]};
};
