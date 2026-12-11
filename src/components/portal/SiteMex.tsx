'use client';

import dynamic from 'next/dynamic';
import {usePathname} from 'next/navigation';

const WebsitePet=dynamic(()=>import('./SiteMexPet'),{ssr:false});
const pages=new Set(['/','/how-to-play','/news','/socials','/faq','/collection']);

export default function SiteMex(){
 const route=usePathname();
 return route&&pages.has(route)?<WebsitePet key={route} home={route==='/'}/>:null;
}
