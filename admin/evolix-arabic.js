/* Translation stays in the form until the operator saves the product. */
(()=>{
 'use strict';
 const pairs=new WeakMap(),states=new Set(),cache=new Map(),manualFields=new Map();let sequence=0;
 const t=(en,ar)=>window.DMAdminUX?.text(en,ar)||en;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;};
 function attach(english,arabic,identity){
  if(!english||!arabic||pairs.has(english))return;
  english.dir='ltr';arabic.dir='rtl';arabic.lang='ar';
  const note=make('div','dml-translation'),status=make('span','',t('Arabic fills automatically when you change English.','تُملأ العربية تلقائياً عند تعديل الإنجليزية.')),retry=make('button','text-link',t('Translate again','ترجم مجدداً'));retry.type='button';note.append(status,retry);english.parentElement.append(note);note.setAttribute('role','status');
  const state={english,arabic,status,retry,manual:identity?manualFields.get(identity)===true:false,applying:false,timer:null,run:0,pending:null,changed:false};pairs.set(english,state);states.add(state);
  function write(value){state.applying=true;arabic.value=value;arabic.dispatchEvent(new Event('input',{bubbles:true}));state.applying=false;}
  async function translate(force=false){
   clearTimeout(state.timer);if(!english.isConnected)return;
   if(state.manual&&!force){status.textContent=t('Your Arabic edit is kept.','احتُفظ بتعديلك العربي.');return;}
   const source=english.value.trim(),before=arabic.value,run=++state.run;
   if(!source){if(!state.manual)write('');status.textContent='';return;}
   state.manual=false;if(identity)manualFields.set(identity,false);retry.disabled=true;status.textContent=t('Writing Arabic…','جارٍ إعداد العربية…');
   try{
    let value=cache.get(source);
    if(value===undefined){const result=await api('/api/storefront/admin/control/translate-arabic',{fields:[{key:'field-'+(++sequence),text:source}]});value=result.fields[0].text;cache.set(source,value);if(cache.size>200)cache.delete(cache.keys().next().value);}
    if(run!==state.run||!english.isConnected||english.value.trim()!==source||arabic.value!==before||state.manual)return;
    if(arabic.maxLength>0&&value.length>arabic.maxLength)throw Error('Arabic is too long');
    write(value);state.changed=false;status.textContent=t('Arabic draft ready · you can edit it.','المسودة العربية جاهزة · يمكنك تعديلها.');
   }catch(error){if(run===state.run){status.textContent=t('Arabic could not load. Your text is safe. Try again or edit Arabic.','تعذّر تحميل العربية. نصك محفوظ. أعد المحاولة أو عدّل العربية.');state.changed=true;}}
   finally{if(run===state.run)retry.disabled=false;}
  }
  english.addEventListener('input',()=>{state.changed=true;clearTimeout(state.timer);state.timer=setTimeout(()=>{state.pending=translate();},800);});
  arabic.addEventListener('input',()=>{if(state.applying)return;state.manual=true;if(identity)manualFields.set(identity,true);++state.run;clearTimeout(state.timer);retry.disabled=false;status.textContent=t('Your Arabic edit is kept.','احتُفظ بتعديلك العربي.');});
  retry.onclick=async()=>{if(state.manual&&arabic.value.trim()&&!await window.DMAdminUX.confirm({title:t('Replace this Arabic edit?','استبدال هذا التعديل العربي؟'),description:t('Create a new Arabic draft from the English text.','إنشاء مسودة عربية جديدة من النص الإنجليزي.'),confirmLabel:t('Translate again','ترجم مجدداً')}))return;state.pending=translate(true);await state.pending;};
  state.flush=async()=>{if(state.changed&&!state.manual){state.pending=translate();await state.pending;}else if(state.pending)await state.pending;};
 }
 function scan(root=document){
  for(const english of root.querySelectorAll('input[aria-label],textarea[aria-label]')){
   const label=english.getAttribute('aria-label'),arabicLabel=label.endsWith(' · English')?label.replace(/ · English$/,' · العربية'):label==='English name'?'Arabic name':null;
   if(!arabicLabel)continue;const scope=english.closest('form,.form-grid,.dml-editor,.panel,.settings-card,dialog')||root;
   const arabic=[...scope.querySelectorAll('input[aria-label],textarea[aria-label]')].find(e=>e.getAttribute('aria-label')===arabicLabel);attach(english,arabic);
  }
 }
 window.DMArabicAssist={attach,scan,reset:prefix=>{for(const key of manualFields.keys())if(key.startsWith(prefix+':'))manualFields.delete(key);},flush:async()=>{for(const state of [...states]){if(!state.english.isConnected){states.delete(state);continue;}await state.flush();}}};
 document.addEventListener('dm:admin-render',()=>scan());
 let queued=false;new MutationObserver(records=>{if(queued||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1)))return;queued=true;queueMicrotask(()=>{queued=false;scan();});}).observe(document.body,{childList:true,subtree:true});
})();
