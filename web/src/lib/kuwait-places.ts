// Selected, normalized names from Open Admin Data's Kuwait Administrative Divisions.
// Attribution, license and changes are also available at /kuwait-places.txt.
type Place = [english:string, arabic:string, ...aliases:string[]];
type District = {region:Place,areas:Place[]};
const districts:District[]=[
 {region:['Kuwait City','مدينة الكويت','Capital','Al Asimah','العاصمة','الكويت','Asima'],areas:[
  ['Sharq','الشرق'],['Mirqab','المرقاب','Murgab','Mirgab'],['Qibla','قبلة','Jibla','جبلة','Qublah'],
  ['Dasman','دسمان'],['Souk Al-Mubarakiya','سوق المباركية','Mubarakiya','Mubarakiya Market'],
  ['Abdullah Al-Salem','عبدالله السالم'],['Adailiya','العديلية','Adaliya'],['Bneid Al-Gar','بنيد القار','Bnaid Al Gar'],
  ['Daiya','الدعية','Daiyah'],['Dasma','الدسمة'],['Doha','الدوحة'],['Faiha','الفيحاء'],
  ['Kaifan','كيفان','Keifan'],['Khaldiya','الخالدية'],['Mansouriya','المنصورية'],
  ['Nahdha','النهضة','Nahda'],['Nuzha','النزهة'],['Qadsiya','القادسية','Qadisiya'],
  ['Qairawan','القيروان','Qayrawan'],['Granada','غرناطة','Qarnata'],['Qurtuba','قرطبة','Cordoba'],
  ['Rawda','الروضة','Rawdha'],['Safat','الصفاة'],['Shamiya','الشامية'],['Shuwaikh','الشويخ','Shwaikh'],
  ['Shuwaikh Industrial','الشويخ الصناعية','Shwaikh Industrial'],['Shuwaikh Port','ميناء الشويخ'],
  ['Sulaibikhat','الصليبيخات','الصليبخات'],['Surra','السرة'],['Watiya','الوطية'],['Yarmouk','اليرموك'],
  ['Jaber Al-Ahmad','جابر الأحمد','Jaber Al Ahmed','مدينة جابر الأحمد'],['North West Sulaibikhat','شمال غرب الصليبيخات']
 ]},
 {region:['Hawalli','حولي','Hawally','Hawali'],areas:[
  ['Salmiya','السالمية','Salmiyah','Salmiya City'],['Hawalli','حولي','Hawally','Hawali'],['Jabriya','الجابرية','Jabriyah'],
  ['Salwa','سلوى'],['Bayan','بيان'],['Mishref','مشرف','Mishrif','Mushrif'],['Rumaithiya','الرميثية','Rumaithia'],
  ['Shaab','الشعب',"Sha'ab"],['Shaab Al-Bahri','الشعب البحري'],['Salam','السلام'],
  ['Shuhada','الشهداء'],['Bidaa','البدع','Bidda'],['Hateen','حطين','Hittin','Huteen'],
  ['Mubarak Al-Abdullah','مبارك العبدالله','West Mishref','غرب مشرف'],['Siddiq','الصديق','Sideeq','Sadeeq'],
  ['Zahra','الزهراء','Zahraa'],['Ras','الراس'],['Madain','المدائن']
 ]},
 {region:['Farwaniya','الفروانية','Farwaniyah','Farwaniah'],areas:[
  ['Farwaniya','الفروانية','Farwaniyah'],['Khaitan','خيطان','Kheitan','Khitan'],['Abraq Khaitan','أبرق خيطان'],
  ['South Khaitan','جنوب خيطان','خيطان الجنوبي'],['Jleeb Al-Shuyoukh','جليب الشيوخ','Jeleeb','Jaleeb','Jleeb Al Shuyukh'],
  ['Ardiya','العارضية','Ardhiya'],['Abdullah Al-Mubarak','عبدالله المبارك'],['South Abdullah Al-Mubarak','جنوب عبدالله المبارك'],
  ['Rehab','الرحاب'],['Andalous','الأندلس','Andalus'],['Ishbiliya','إشبيلية','Eshbilya','Ishbiliyah'],
  ['Firdous','الفردوس','Ferdous'],['Omariya','العمرية','Omaria'],['Rai','الري'],['Riggae','الرقعي','Riqai','Riqqae'],
  ['Sabah Al-Nasser','صباح الناصر','Sabah Al Naser'],['Shadadiya','الشدادية','Shaddadiya']
 ]},
 {region:['Ahmadi','الأحمدي','Ahmedi'],areas:[
  ['Ahmadi','الأحمدي'],['Fahaheel','الفحيحيل','Fahahil'],['Mangaf','المنقف','Manqaf'],
  ['Mahboula','المهبولة','Mahbula'],['Fintas','الفنطاس'],['Abu Halifa','أبو حليفة','Abu Halaifa'],
  ['Ali Sabah Al-Salem','علي صباح السالم','Umm Al Hayman','أم الهيمان'],['Fahad Al-Ahmad','فهد الأحمد'],
  ['Dhaher','الظهر','Dhahar'],['Fahaheel Industrial','الفحيحيل الصناعية'],['Hadiya','هدية'],['Jaber Al-Ali','جابر العلي'],
  ['Khiran','الخيران','Khairan'],['Egaila','العقيلة','Eqaila','Agaila'],['Riqqa','الرقة','Rigga'],
  ['Sabah Al-Ahmad','صباح الأحمد'],['Sabah Al-Ahmad Sea City','صباح الأحمد البحرية'],['Sabahiya','الصباحية'],
  ['South Sabahiya','جنوب الصباحية'],['Wafra','الوفرة'],['Wara','وارة'],['Zour','الزور','Zoor'],
  ['Bnaider','بنيدر'],['Julaia','الجليعة'],['Mina Abdullah','ميناء عبدالله'],['East Ahmadi','شرق الأحمدي']
 ]},
 {region:['Jahra','الجهراء','Jahrah'],areas:[
  ['Jahra','الجهراء','Jahrah'],['Saad Al-Abdullah','سعد العبدالله','Saad Al Abdulla'],['Abdali','العبدلي'],
  ['Mutlaa','المطلاع','Mutla'],['Salmi','السالمي'],['Naeem','النعيم','Naim'],['Naseem','النسيم','Nasim'],
  ['Oyoun','العيون','Oyoon'],['Qasr','القصر','Qaser'],['Waha','الواحة'],['Sulaibiya','الصليبية','Sulaibiyah'],
  ['Taima','تيماء','Tayma'],['Rawdatain','الروضتين'],['Umm Al-Aish','أم العيش']
 ]},
 {region:['Mubarak Al-Kabeer','مبارك الكبير','Mubarak Al Kabir','Mubarak Kabeer'],areas:[
  ['Mubarak Al-Kabeer','مبارك الكبير','Mubarak Al Kabir'],['Sabah Al-Salem','صباح السالم','Sabah Al Salim'],
  ['Abu Fatira','أبو فطيرة','Abu Fteira','Abu Futaira'],['Abu Al-Hasaniya','أبو الحصانية','Abu Hasaniya'],
  ['Adan','العدان','Addan'],['Qurain','القرين','Qurayn'],['Qusour','القصور','Qusoor','Qusur'],
  ['Funaitees','الفنيطيس','Fnaitees','Finaitees'],['Messila','المسيلة'],['Masayel','المسايل','Messayel'],['Sabhan','صبحان']
 ]}
];

function normalize(text:string){
 return text.toLowerCase().normalize('NFKD').replace(/[\p{M}ـ]/gu,'')
  .replace(/[ى]/g,'ي').replace(/ة/g,'ه').replace(/^محافظه\s+/,'').replace(/^(?:al[\s-]+|ال)/,'')
  .replace(/[^\p{L}\p{N}]/gu,'');
}

function suggestion(place:Place,region:Place){
 return {place,region,terms:place.map(normalize)};
}
const regions=districts.map(({region})=>suggestion(region,region));
const areas=districts.flatMap(({region,areas})=>areas.map(area=>suggestion(area,region)));
const cities=[...regions,...areas.filter(({place,region})=>place[0]!==region[0])];

export function suggestPlaces(field:'city'|'area',query:string,city:string){
 const term=normalize(query);
 const cityTerm=normalize(city);
 const selected=field==='area'&&cities.find(item=>item.terms.includes(cityTerm))?.region;
 const source=field==='city'?cities:areas;
 return source.flatMap(item=>{
  const match=item.terms.some(s=>s===term)?0:item.terms.some(s=>s.startsWith(term))?1:item.terms.some(s=>s.includes(term))?2:3;
  if(match===3||(!term&&field==='city'&&item.place!==item.region))return [];
  return [{...item,score:match*2+(selected&&item.region!==selected?1:0)}];
 }).sort((a,b)=>a.score-b.score).slice(0,10);
}
