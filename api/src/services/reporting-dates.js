const {fail}=require('../utils/http');
const DAY=86400000,OFFSET=3*3600000,TIMEZONE='Asia/Kuwait';
const localDate=value=>new Date(new Date(value).getTime()+OFFSET).toISOString().slice(0,10);
function day(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail('Use dates in YYYY-MM-DD format.');
 const parsed=new Date(value+'T00:00:00.000Z');if(!Number.isFinite(+parsed)||parsed.toISOString().slice(0,10)!==value)fail('Choose a valid calendar date.');return +parsed;
}
const shift=(date,days)=>new Date(day(date)+days*DAY).toISOString().slice(0,10);
function reportingRange(query={},now=new Date()){
 const current=+new Date(now);if(!Number.isFinite(current))throw Error('Invalid reporting clock.');
 const today=localDate(current),preset=query.range||'today';let startDate=today,endDate=today;
 switch(preset){
 case 'today':break;
 case 'yesterday':startDate=endDate=shift(today,-1);break;
 case 'last7':startDate=shift(today,-6);break;
 case 'last30':startDate=shift(today,-29);break;
 case 'last90':startDate=shift(today,-89);break;
 case 'month':startDate=today.slice(0,7)+'-01';break;
 case 'year':startDate=today.slice(0,4)+'-01-01';break;
 case 'custom':startDate=query.start;endDate=query.end;day(startDate);day(endDate);break;
 default:fail('Choose a supported reporting date range.');
 }
 const spanDays=(day(endDate)-day(startDate))/DAY+1;
 if(spanDays<1||spanDays>366||endDate>today)fail('Choose up to 366 days ending today or earlier.');
 const start=day(startDate)-OFFSET,calendarEnd=day(endDate)+DAY-OFFSET,end=Math.min(current,calendarEnd),partial=end<calendarEnd;
 if(end<start)fail('The reporting range is in the future.');
 // Verify this store's fixed UTC+03 policy against the installed IANA zone data.
 const format=new Intl.DateTimeFormat('en-GB',{timeZone:TIMEZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 if(format.format(new Date(start))!=='00:00')throw Error('Store timezone offset needs review.');
 const range={preset,timezone:TIMEZONE,startDate,endDate,start:new Date(start).toISOString(),end:new Date(end).toISOString(),inclusiveStart:true,exclusiveEnd:true,partial,days:spanDays};
 const priorRange={...range,preset:'previous-comparable',startDate:shift(startDate,-spanDays),endDate:shift(endDate,-spanDays),start:new Date(start-spanDays*DAY).toISOString(),end:new Date(end-spanDays*DAY).toISOString()};
 return {range,priorRange};
}
module.exports={reportingRange,localDate,shift,DAY,TIMEZONE};
