import type{BuyingGuide}from '@/data/buying-guides';
/** Count the actual editorial text, excluding navigation and live product tables. */
export function guideWordCount(guide:BuyingGuide,language:number){
 return [guide.intro[language],...guide.sections.flatMap(section=>[section.heading[language],...section.paragraphs.map(p=>p[language]),...(section.steps||[]).map(p=>p[language])]),...guide.questions.flatMap(q=>[q.question[language],q.answer[language]])].join(' ').trim().split(/\s+/).filter(Boolean).length;
}
