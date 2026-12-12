const {test}=require('node:test');
const assert=require('node:assert/strict');
const {specifications,publicProduct,publicPair}=require('../src/services/catalogue-content');

test('technical facts require an exact SKU, explicit verification, source, date and both languages',()=>{
 const records={'TEST-A':{
  movement:{status:'VERIFIED',value:['Quartz','كوارتز'],source:'Supplier sheet TEST-A, page 1',verifiedOn:'2026-12-12'},
  caseDimensions:{status:'VERIFIED',value:['28 × 35','28 × 35'],unit:'mm',source:'Owner measurement TEST-A',verifiedOn:'2026-12-12'},
  caseMaterial:{status:'REVIEW',value:['Steel','فولاذ'],source:'Dial appearance',verifiedOn:'2026-12-12'},
  crystal:{status:'VERIFIED',value:['Glass','زجاج'],source:'',verifiedOn:'2026-12-12'},
  waterResistance:{status:'VERIFIED',value:['3 bar','3 بار'],source:'Supplier',verifiedOn:''},
  functions:{status:'VERIFIED',value:['Time'],source:'Supplier',verifiedOn:'2026-12-12'},
  fit:{status:'NOT_APPLICABLE',source:'Explicit business record TEST-A',verifiedOn:'2026-12-12'},
  invented:{status:'VERIFIED',value:['Unknown','مجهول'],source:'Supplier',verifiedOn:'2026-12-12'},
 }};
 assert.deepEqual(specifications('TEST-A',records),{movement:['Quartz','كوارتز'],caseDimensions:['28 × 35 mm','28 × 35 مم'],fit:['Not applicable','لا ينطبق']});
 assert.deepEqual(specifications('TEST-B',records),{});
 assert.deepEqual(specifications('DM-026-01'),{},'Old Quartz display text is not evidence');
});

test('public content cleanup preserves identity, money, stock, selected images and original edition',()=>{
 const product={id:'sport-octagon',slug:'sport-octagon',sku:'DM-026',name:'Royal Oak',description:['Owner custom copy','نص صاحب المتجر'],specs:{movement:'Quartz',caseSizeMm:42,strapMaterial:'Steel',bandStyle:'Strap'},variants:[{sku:'DM-026-01',price:'12.345',stock:7,gender:'men',edition:['Distinct design','تصميم مستقل'],images:['actual-finish'],active:true}]};
 const before=structuredClone(product),result=publicProduct(product);
 assert.deepEqual(product,before);
 assert.equal(result.specs.movement,null);assert.equal(result.specs.caseSizeMm,null);assert.equal(result.specs.strapMaterial,null);
 assert.deepEqual(result.variants[0],{...before.variants[0],specifications:{}});
 assert.deepEqual(result.description,before.description);
});

test('copy revisions replace the seeded production language and retain custom writing',()=>{
 const old=['A fluted bezel, a date window and a spectrum of photographed dial finishes.','قديم'];
 assert.deepEqual(publicPair(old),['A fluted bezel and date window, with a choice of dial finishes.','إطار محزّز ونافذة للتاريخ، مع خيارات متنوعة لألوان الميناء وتفاصيله.']);
 const custom=['Owner description with a genuine photograph reference.','وصف مخصّص'];
 assert.equal(publicPair(custom),custom);
});
