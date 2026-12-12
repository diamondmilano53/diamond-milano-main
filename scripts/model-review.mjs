import identity from '../api/src/services/watch-identity.js';

const needsNameReview = sku => {const entry=identity.displayNames[sku];return entry?.reference?.status==='REVIEW'&&entry?.nameApproval?.status!=='APPROVED'};

const escape = value => String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export function modelReview(catalog) {
  const products=catalog.products.filter(p=>p.published!==false&&p.variants.some(v=>v.active!==false));
  const cards=products.map(product=>{
    const nameReview=needsNameReview(product.sku);
    const variants=product.variants.filter(v=>v.active!==false);
    const names=[...new Set(variants.map(v=>identity.publicName(product.sku,product.name,v)))];
    const counts=Object.entries(variants.reduce((result,v)=>{const gender=v.gender||'review';result[gender]=(result[gender]||0)+1;return result},{}));
    return '<article class="model-group" data-model="'+escape(product.sku)+'" data-name-review="'+nameReview+'" data-review="'+variants.some(v=>v.gender==="review")+'" data-search="'+escape([product.sku,product.name,...names].join(' ').toLowerCase())+'">'+
      '<img class="model-lead" src="/image/'+encodeURIComponent(variants[0].images[0])+'" alt="'+escape(names[0]+' · '+variants[0].dial[0])+'" loading="lazy">'+
      '<div class="model-label"><p class="model-reference">'+escape(product.sku)+'</p><h2>'+names.map(escape).join(' / ')+'</h2><p>'+variants.length+' colour '+(variants.length===1?'finish':'finishes')+'</p>'+
      (nameReview?'<p>Model name needs confirmation</p>':'<p>Model name approved</p>')+'<p class="model-audiences">'+counts.map(([gender,count])=>escape(({men:'Men',women:'Women',unisex:'Unisex',review:'To assign'})[gender])+' '+count).join(' · ')+(variants.some(v=>v.alsoUnisex)?' · Also Unisex '+variants.filter(v=>v.alsoUnisex).length:'')+'</p>'+
      '<details><summary>View every colour</summary><div class="model-finishes">'+variants.map(v=>'<figure><img src="/image/'+encodeURIComponent(v.images[0])+'" alt="'+escape(v.dial[0])+'" loading="lazy"><figcaption><strong>'+escape(v.sku)+'</strong><span>'+escape(v.dial[0])+'</span></figcaption></figure>').join('')+'</div></details></div></article>';
  }).join('');
  const namesPending=products.filter(p=>needsNameReview(p.sku)).length;
  const pending=products.filter(p=>p.variants.some(v=>v.active!==false&&v.gender==='review')).length;
  return `<style>
  #model-overview[hidden]{display:none}
  body.model-overview>header,body.model-overview>main{display:none}
  #model-overview{max-width:1500px;margin:auto;padding:24px}
  #model-overview header{padding:0;max-width:none;margin:0 0 24px}
  #model-overview h1{font:500 clamp(28px,4vw,46px)/1.2 Georgia,serif;color:#17382a;margin:8px 0 14px}
  #model-overview header p{margin:8px 0}
  #model-overview .overview-nav{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
  #model-overview .overview-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
  #model-overview .model-group{min-width:0;border:1px solid #deded2;background:#f7f5ef}
  #model-overview .model-lead{display:block;width:100%;aspect-ratio:4/3;object-fit:contain;background:#fff}
  #model-overview .model-label{padding:16px}
  #model-overview h2{font-size:24px;line-height:1.25;margin:4px 0 8px}
  #model-overview .model-reference{font-size:12px;letter-spacing:.08em;color:#52604e;margin:0}
  #model-overview .model-label>p{margin:5px 0;font-size:14px}
  #model-overview .model-audiences{padding-block:8px;border-block:1px solid #deded2}
  #model-overview summary{font-size:14px;min-height:44px;padding:8px 0;cursor:pointer}
  #model-overview .model-finishes{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  #model-overview .model-finishes img{width:100%;height:140px;object-fit:contain;background:#fff}
  #model-overview figcaption{font-size:11px;line-height:1.5;overflow-wrap:anywhere}
  #model-overview figcaption span{display:block}
  #model-overview input{min-height:46px;width:min(100%,440px);padding:10px 12px;font:inherit;background:#fff;border:1px solid #c5cbbf}
  #model-overview .model-group[hidden]{display:none}
  @media(max-width:1000px){#model-overview .overview-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}}
  @media(max-width:700px){#model-overview{padding:16px}#model-overview .overview-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#model-overview .model-label{padding:12px}#model-overview h2{font-size:20px}#model-overview .model-finishes{grid-template-columns:1fr}}
  </style><div id="model-overview" hidden><header><div class="overview-nav"><strong>DIAMOND MILANO · PRIVATE MODEL REVIEW</strong><span><a href="/?view=models">All groups</a> · <a href="/?view=models&audience=review">Unmarked (${pending})</a> · <a href="/?view=models&names=review">Name review (${namesPending})</a> · <a href="/">SKU evidence sheet</a></span></div><h1>All ${products.length} model groups</h1><p>${products.length} groups · ${products.reduce((n,p)=>n+p.variants.filter(v=>v.active!==false).length,0)} active colour finishes</p><p>All displayed names approved by the owner. Open a group to check all its colours.</p><label><span class="sr-only">Find a model</span><input id="model-search" type="search" aria-label="Find a model" placeholder="Find Datejust, Santos or DM-012"></label></header><div class="overview-grid">${cards}</div></div><script>
  if(new URLSearchParams(location.search).get('view')==='models'){
    document.body.classList.add('model-overview');
    document.querySelector('#model-overview').hidden=false;
    document.title='28 model groups · Diamond Milano';
  }
  const modelSearch=document.querySelector('#model-search');
  const namingOnly=new URLSearchParams(location.search).get('names')==='review';
  const unmarkedOnly=new URLSearchParams(location.search).get('audience')==='review';
  function filterModels(){
    const query=modelSearch.value.trim().toLowerCase();
    for(const group of document.querySelectorAll('.model-group'))group.hidden=!group.dataset.search.includes(query)||(unmarkedOnly&&group.dataset.review!=='true')||(namingOnly&&group.dataset.nameReview!=='true');
  }
  modelSearch.addEventListener('input',filterModels);
  if(unmarkedOnly)document.querySelector('#model-overview h1').textContent='${pending} model groups need an audience';
  if(namingOnly)document.querySelector('#model-overview h1').textContent=${namesPending}?'${namesPending} model names need confirmation':'All model names approved';
  filterModels();
  </script>`;
}
