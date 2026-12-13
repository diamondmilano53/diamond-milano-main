import {useRef,useState} from 'react';
import {suggestPlaces} from '@/lib/kuwait-places';
import {useShop} from './shop';

type PlaceProps={field:'city'|'area';label:string;error?:string};

export function CheckoutPlace({field,label,error}:PlaceProps){
 const {arabic}=useShop();
 const input=useRef<HTMLInputElement>(null);
 const [results,setResults]=useState<ReturnType<typeof suggestPlaces>>([]);
 const [active,setActive]=useState(-1);
 const id='checkout-'+field;
 const lang=arabic?1:0;
 const open=results.length>0;
 function search(element:HTMLInputElement){
  const city=element.form?.elements.namedItem('city');
  setResults(suggestPlaces(field,element.value,city instanceof HTMLInputElement?city.value:''));
  setActive(-1);
 }
 function close(){
  setResults([]);
  setActive(-1);
 }
 function choose(index:number){
  const result=results[index];
  if(!input.current||!result)return;
  input.current.value=result.place[lang];
  // Treat a selection like typing so a delayed profile response can't overwrite it.
  input.current.dispatchEvent(new Event('input',{bubbles:true}));
  const city=input.current.form?.elements.namedItem('city');
  if(field==='area'&&city instanceof HTMLInputElement&&!city.value.trim())city.value=result.region[lang];
  close();
 }
 return <div className="checkout-place">
  <label htmlFor={id}>{label} *</label>
  <input id={id} ref={input} name={field} type="text" maxLength={80} dir="auto" autoComplete="off" required
   aria-invalid={Boolean(error)} aria-describedby={id+'-error'} role="combobox" aria-autocomplete="list"
   aria-expanded={open} aria-controls={open?id+'-options':undefined}
   aria-activedescendant={active>=0?id+'-option-'+active:undefined}
   onFocus={event=>search(event.currentTarget)} onInput={event=>search(event.currentTarget)} onBlur={close}
   onKeyDown={event=>{
    if(event.nativeEvent.isComposing)return;
    if(event.key==='Escape'&&open){event.preventDefault();close()}
    if(event.key==='Enter'&&active>=0){event.preventDefault();choose(active)}
    if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
    event.preventDefault();
    if(!open){search(event.currentTarget);return}
    const index=event.key==='ArrowDown'?(active+1)%results.length:active<=0?results.length-1:active-1;
    setActive(index);
    document.getElementById(id+'-option-'+index)?.scrollIntoView({block:'nearest'});
   }}/>
  {open&&<ul className="checkout-places" role="listbox" aria-label={label} id={id+'-options'} data-lenis-prevent="">
   {results.map(({place,region},i)=><li key={place[0]} id={id+'-option-'+i} role="option"
    aria-selected={active===i} onMouseDown={event=>event.preventDefault()} onClick={()=>choose(i)}>
    <span>{place[lang]}</span>{place[0]!==region[0]&&<small>{region[lang]}</small>}
   </li>)}
  </ul>}
  <span className="field-error" id={id+'-error'}>{error}</span>
 </div>;
}
