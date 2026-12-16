import type { CSSProperties } from 'react';
import {socialIcons} from '@/data/social-icons';
const paths = {
  link:'m10 14 4-4 M8 16l-1 1a4 4 0 0 1-5.7-5.7l4-4A4 4 0 0 1 11 7 M16 8l1-1a4 4 0 0 1 5.7 5.7l-4 4A4 4 0 0 1 13 17',
  sun:'M12 3v1 M12 20v1 M3 12h1 M20 12h1 M5.6 5.6l.7.7 M17.7 17.7l.7.7 M5.6 18.4l.7-.7 M17.7 6.3l.7-.7 M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z',
  moon:'M20.4 14A8.8 8.8 0 0 1 10 3.6 8.8 8.8 0 1 0 20.4 14Z',
  message:'M4 3h16v13H8l-5 5V4a1 1 0 0 1 1-1 M7 8h10 M7 12h7', watch:'M9 2h6l1 4H8l1-4Z M8 18h8l-1 4H9l-1-4Z M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z M12 9v3l2 1 M18 10h2v4h-2',home:'m3 10 9-7 9 7 M5 9v12h5v-7h4v7h5V9',grid:'M3 3h7v7H3V3Z M14 3h7v7h-7V3Z M3 14h7v7H3v-7Z M14 14h7v7h-7v-7Z', search:'m21 21-4.5-4.5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8',user:'M20 21v-2a7 7 0 0 0-14 0v2 M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0',bag:'M5 7h14l1 15H4L5 7Z M8 8V5a4 4 0 0 1 8 0v3',menu:'M3 7h18 M3 17h18',close:'m5 5 14 14 M19 5 5 19',arrow:'M3 12h18 m-6-6 6 6-6 6',chevron:'m6 9 6 6 6-6',compare:'M7 3v18 M17 3v18 M3 7h8 M13 17h8',plus:'M12 4v16 M4 12h16',minus:'M4 12h16',zoom:'M10 6v8 M6 10h8 m7 11-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',trash:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',check:'m4 12 5 5L20 6',shield:'m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z m-5 10 3 3 7-7',truck:'M1 5h14v12H1V5Z M15 9h4l4 5v3h-8 M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0',return:'M3 10a9 9 0 1 1 1 8 M3 3v7h7',lock:'M5 10h14v12H5V10Z M8 10V6a4 4 0 0 1 8 0v4',filter:'M3 6h18 M3 12h18 M3 18h18 M8 3v6 M16 9v6 M8 15v6'};
export type IconName=keyof typeof paths|keyof typeof socialIcons;
export function Icon({name,size=22,style}:{name:IconName;size?:number;style?:CSSProperties}){
 if(name==='instagram'||name==='tiktok'){const brand=socialIcons[name];return <svg data-icon={name} aria-hidden="true" width={size} height={size} viewBox={brand.viewBox} fill="currentColor" style={style}><path d={brand.d}/></svg>}
 return <svg data-icon={name} aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" style={style}><path d={paths[name]}/></svg>;
}
