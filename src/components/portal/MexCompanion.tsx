'use client';

import {useEffect,useRef,useState} from 'react';
import {supabase} from '@/lib/supabaseClient';
import usePlayerCollection from './usePlayerCollection';
import {PlayerAreaGate} from './PlayerArea';
import MexPortrait from './MexPortrait';
import MexChatPanel from './MexChatPanel';
import {mexJoke,mexMoodFace,mexReaction} from '../../../public/game/platform/mex-presenter.mjs';
import {buildMexSpeech} from '../../../public/game/src/mex-performance.mjs';

type Pet={satiety:number;energy:number;mood:number;sleeping:boolean;commentsEnabled:boolean;reaction:string|null};
type Action='read'|'feed'|'play'|'sleep'|'wake'|'comments';
const needs=[['satiety','Fullness'],['energy','Energy'],['mood','Mood']] as const;

export default function MexCompanion(){
 return <PlayerAreaGate><CompanionPanel/></PlayerAreaGate>;
}

function CompanionPanel(){
 const {userId}=usePlayerCollection();
 const [pet,setPet]=useState<Pet|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [reaction,setReaction]=useState<{face:string;line:string;voiced:boolean;beat:number;chat:boolean}|null>(null);
 const generation=useRef(0),jokeIndex=useRef(0),goofIndex=useRef(0),lock=useRef(false),beat=useRef(0);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);

 useEffect(()=>{
  let alive=true;
  const ticket=++generation.current;
  lock.current=false;
  setPet(null);setBusy(true);setError('');setReaction(null);
  async function load(){
   try{
    const {data,error}=await supabase.rpc('dv_mex_account');
    if(error)throw error;
    if(alive&&ticket===generation.current)setPet(data as Pet);
   }catch{
    if(alive&&ticket===generation.current)setError('Mex could not be loaded. Please try again.');
   }finally{
    if(alive&&ticket===generation.current)setBusy(false);
   }
  }
  void load();
  return()=>{alive=false;generation.current++;if(timer.current)clearTimeout(timer.current);timer.current=null;};
 },[userId]);

 function perform(face:string,line:string,voiced=true,chat=false){
  setReaction({face,line,voiced,beat:++beat.current,chat});
 }
 function finishAfter(duration:number,line:string){
  timer.current=setTimeout(()=>{timer.current=null;perform('',line,false);},duration);
 }

 async function act(action:Action,comments:boolean|null=null){
  if(lock.current||busy)return;
  lock.current=true;setBusy(true);setError('');
  const ticket=generation.current;
  if(action!=='comments'){
   if(timer.current)clearTimeout(timer.current);
   timer.current=null;setReaction(null);
  }
  try{
   const {data,error}=await supabase.rpc('dv_mex_account',{p_action:action,p_comments:comments});
   if(error)throw error;
   if(ticket!==generation.current)return;
   const next=data as Pet;
   setPet(next);
   const detail=mexReaction(next.reaction);
   if(detail&&action!=='comments'){
    perform(detail[0],detail[1]);
    finishAfter(buildMexSpeech(detail[1]).duration+550,detail[1]);
   }
  }catch{
   if(ticket===generation.current)setError('Mex could not save that. Please try again.');
  }finally{
   if(ticket===generation.current){lock.current=false;setBusy(false);}
  }
 }
 function joke(){
  if(timer.current)return;
  const [setup,punchline]=mexJoke(jokeIndex.current++);
  perform('curious',setup);
  timer.current=setTimeout(()=>{
   perform('delighted',punchline);
   timer.current=setTimeout(()=>{
    perform('laugh',punchline,false);
    finishAfter(1460,punchline);
   },buildMexSpeech(punchline).duration+100);
  },buildMexSpeech(setup).duration+190);
 }
 function goof(){
  if(timer.current)return;
  const [face,line]=[
   ['sarcastic','Oh, absolutely. That was my plan the whole time.'],
   ['angelic','Me? Never. The halo is clearly evidence.'],
   ['mischief','If anyone asks, that was a feature.'],
  ][goofIndex.current++%3];
  perform(face,line);
  finishAfter(Math.max(1750,buildMexSpeech(line).duration+240),line);
 }
 return <section className="portal-section top-space mex-account" aria-labelledby="mex-account-title">
  <div className="mex-portal-art"><MexPortrait expression={reaction?.face||mexMoodFace(pet)} line={reaction?.voiced?reaction.line:''} beat={reaction?.beat}/></div>
  <div className="mex-account-controls">
   <h1 id="mex-account-title">Mex</h1>
   {!pet&&busy&&<p role="status">Loading Mex…</p>}
   {pet&&<>
    <div className="mex-meters">{needs.map(([key,label])=><label key={key}>
     <span>{label}</span><meter min={0} max={100} low={35} optimum={90} value={pet[key]}/><b aria-hidden="true">{pet[key]}</b>
    </label>)}</div>
    <div className="mex-actions">
     <button type="button" className="button glass" disabled={busy} onClick={()=>void act('feed')}>Feed</button>
     <button type="button" className="button glass" disabled={busy||pet.sleeping} onClick={()=>void act('play')}>Play</button>
     <button type="button" className="button glass" disabled={busy} onClick={()=>void act(pet.sleeping?'wake':'sleep')}>{pet.sleeping?'Wake up':'Take a nap'}</button>
     <button type="button" className="button glass" disabled={busy} onClick={joke}>Tell a joke</button>
     <button type="button" className="button glass" disabled={busy||pet.sleeping} onClick={goof}>Goof around</button>
    </div>
    <label className="mex-account-toggle"><input type="checkbox" checked={pet.commentsEnabled} disabled={busy} onChange={event=>void act('comments',event.target.checked)}/> Spontaneous comments</label>
    {!reaction?.chat&&<p className="mex-line" role="status">{reaction?.line??(pet.sleeping?'Mex is taking a nap.':'Finishing a round cheers Mex up.')}</p>}
   </>}
   {error&&<p role="alert">{error} {!pet&&<button type="button" onClick={()=>void act('read')} disabled={busy}>Retry</button>}</p>}
   <details className="mex-chat-disclosure">
    <summary>Ask Mex</summary>
    <MexChatPanel onAnswer={reply=>{
     if(timer.current)clearTimeout(timer.current);
     perform(reply.expression,reply.text,true,true);
     timer.current=setTimeout(()=>{timer.current=null;setReaction(null);},buildMexSpeech(reply.text).duration+450);
    }}/>
   </details>
   <a className="player-quiet-link" href="/play?mode=tutorial">Play the tutorial with Mex</a>
  </div>
 </section>;
}
