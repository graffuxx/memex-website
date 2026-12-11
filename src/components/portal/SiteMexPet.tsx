'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import MexPortrait from './MexPortrait';
import {mexJokeLines,mexPoke} from '../../../public/game/platform/mex-banter.mjs';
import {buildMexSpeech} from '../../../public/game/src/mex-performance.mjs';
import styles from './SiteMex.module.css';

const MexChatPanel=dynamic(()=>import('./MexChatPanel'),{ssr:false});
const key='duelverse.mex.site-hidden.v1';
const greetedKey='duelverse.mex.site-greeted.v1';
const copy={
 de:{open:'Mex anstupsen',hide:'Mex ausblenden',show:'Mex einblenden',close:'Schließen',poke:'Anstupsen',joke:'Witz erzählen',tutorial:'Tutorial spielen',chat:'Frag Mex'},
 en:{open:'Poke Mex',hide:'Hide Mex',show:'Show Mex',close:'Close',poke:'Poke',joke:'Tell a joke',tutorial:'Play the tutorial',chat:'Ask Mex'}
};
type Language=keyof typeof copy;
type Face={expression:string;line:string;beat:number;caption:boolean;greeting?:boolean};
const rest:Face={expression:'smile',line:'',beat:0,caption:false};
const idle=['wave','sideeye','sleepy','angelic'];

export default function WebsitePet({home=false}:{home?:boolean}){
 const [hidden,setHidden]=useState<boolean|null>(null),[open,setOpen]=useState(false),[chatOpened,setChatOpened]=useState(false),[language,setLanguage]=useState<Language>('en'),[face,setFace]=useState(rest);
 const t=copy[language];
 const root=useRef<HTMLElement>(null),launcher=useRef<HTMLButtonElement>(null),closeButton=useRef<HTMLButtonElement>(null);
 const tick=useRef(0),jokes=useRef(0),pokes=useRef(0),antics=useRef(0);
 const reset=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{
  let saved=false;
  try{saved=window.localStorage.getItem(key)==='yes';}catch{}
  setLanguage(navigator.language?.toLowerCase().startsWith('de')?'de':'en');setHidden(saved);
  return()=>{if(reset.current)clearTimeout(reset.current);};
 },[]);
 const perform=useCallback((expression:string,line='',caption=true,duration?:number,greeting=false)=>{
  if(reset.current)clearTimeout(reset.current);
  setFace({expression,line,caption,greeting,beat:++tick.current});
  reset.current=setTimeout(()=>{reset.current=null;setFace({...rest,beat:++tick.current});},duration??Math.max(1800,buildMexSpeech(line).duration+700));
 },[]);
 useEffect(()=>{
  if(hidden!==false||open)return;
  try{if(sessionStorage.getItem(greetedKey)==='yes')return;}catch{}
  const timer=setTimeout(()=>{
   if(document.hidden||reset.current)return;
   try{sessionStorage.setItem(greetedKey,'yes');}catch{}
   perform('wave',language==='de'?'Guten Tag! 👋 Bereit für ein paar Flips?':'Hey there! 👋 Ready to flip some cards?',true,5700,true);
  },850);
  return()=>clearTimeout(timer);
 },[hidden,open,language,perform]);
 useEffect(()=>{
  if(hidden!==false||open)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const interval=setInterval(()=>{
   if(document.hidden||reduced.matches||reset.current)return;
   perform(idle[antics.current++%idle.length],'',false,2700);
  },19000);
  return()=>clearInterval(interval);
 },[hidden,open,perform]);
 useEffect(()=>{
  if(!open)return;
  closeButton.current?.focus({preventScroll:true});
  function dismiss(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target)){setOpen(false);setChatOpened(false);}}
  document.addEventListener('pointerdown',dismiss);
  return()=>document.removeEventListener('pointerdown',dismiss);
 },[open]);
 function poke(){
  const reply=mexPoke(pokes.current++,language);
  perform(reply.expression,reply.text);
 }
 function close(){
  setOpen(false);setChatOpened(false);
  launcher.current?.focus({preventScroll:true});
 }
 function toggle(next:boolean){
  if(reset.current)clearTimeout(reset.current);
  reset.current=null;
  setHidden(next);setOpen(false);setChatOpened(false);setFace({...rest,beat:++tick.current});
  try{localStorage.setItem(key,next?'yes':'no');}catch{}
  if(!next)perform('wave','',false);
 }
 if(hidden===null)return null;
 return <aside ref={root} className={styles.dock} data-site-mex-home={home} data-site-mex-visible={!hidden} aria-label="Mex" onKeyDown={e=>{if(e.key==='Escape'&&open){e.stopPropagation();close();}}}>
  {hidden?<button type="button" className={styles.restore} onClick={()=>toggle(false)} aria-label={t.show} title={t.show}>
   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 2.5 20 7v10l-8 4.5-8-4.5V7z"/><path d="M8 10v2m8-2v2m-7 3q3 2 6 0"/></svg>
  </button>:<>
   {!open&&face.greeting&&<p className={styles.greeting} role="status">{face.line}</p>}
   {open&&<section className={styles.panel} id="site-mex-panel" aria-label="Mex">
    <div className={styles.heading}>
     <span>Mex</span>
     <button type="button" ref={closeButton} className={styles.close} onClick={close} aria-label={t.close}>×</button>
    </div>
    <p className={styles.line} role="status">{face.caption&&face.line?face.line:language==='de'?'Im Void ist heute wieder Anwesenheitspflicht. Leider.':'Attendance is mandatory in the Void today. Unfortunately.'}</p>
    <div className={styles.actions}>
     <button type="button" onClick={poke}>{t.poke}</button>
     <button type="button" onClick={()=>{
      const index=jokes.current++,line=mexJokeLines(index,language).join(' ');
      perform(['laugh','sarcastic','angelic'][index%3],line, true,Math.max(6000,buildMexSpeech(line).duration+1300));
     }}>{t.joke}</button>
     <a href="/play?mode=tutorial">{t.tutorial}</a>
    </div>
    <details className={styles.chat} onToggle={event=>{if(event.currentTarget.open)setChatOpened(true);}}>
     <summary>{t.chat}</summary>
     {chatOpened&&<MexChatPanel language={language} onAnswer={reply=>perform(reply.expression,reply.text,false)}/>}
    </details>
   </section>}
   <div className={styles.perch}>
    <button ref={launcher} type="button" className={styles.pet} aria-label={t.open} title={t.open} aria-expanded={open} aria-controls={open?'site-mex-panel':undefined} onClick={()=>{
     if(!open)setOpen(true);
     poke();
    }}><MexPortrait expression={face.expression} line={face.line} beat={face.beat}/></button>
    <button type="button" className={styles.hide} onClick={()=>toggle(true)} aria-label={t.hide} title={t.hide}>−</button>
   </div>
  </>}
 </aside>;
}
