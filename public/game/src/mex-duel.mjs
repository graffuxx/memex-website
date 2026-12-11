import {buildMexSpeech} from './mex-performance.mjs';
import {mountMexChat} from './mex-chat-ui.mjs?v=mex-banter';
import {mexMoodFace,mexRoundComment} from '../platform/mex-presenter.mjs';
import {readMexVisibility,writeMexVisibility,mexIdleAntic} from './mex-pet-state.mjs';
import {bindMexPixelPet} from './mex-pixel-pet.mjs?v=2';
import {mexComboBanter,mexPoke} from '../platform/mex-banter.mjs?v=1';

let widgetCount=0;
const icon=(path)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const petIcon=icon('<path d="M12 2.8 20 7v9l-8 5-8-5V7z"/><path d="M8.2 10.1v1.8m7.6-1.8v1.8M9 15q3 2.8 6 0"/>');
const eyeOff=icon('<path d="M3 3l18 18M10.6 5.2c.45-.1.9-.2 1.4-.2 5.3 0 8.6 4.7 9 7a10.7 10.7 0 0 1-2.2 3.5M6.4 6.8A12 12 0 0 0 3 12c.5 2.3 3.8 7 9 7 1.8 0 3.2-.5 4.5-1.2"/>');
const closeIcon=icon('<path d="m6 6 12 12M18 6 6 18"/>');
const storage=()=>{try{return window.localStorage;}catch{return null;}};

export function bindDuelMex(readOrUpdate){
 const instance=++widgetCount, id='mex-duel-chat-'+instance;
 const root=document.createElement('aside');
 root.className='mex-duel mex-duel-pixel';
 root.setAttribute('aria-label','Mex companion');
 root.hidden=true;
 root.innerHTML=`
  <div class="mex-duel-note" role="status" hidden></div>
  <div class="mex-duel-panel" id="${id}" hidden>
   <button type="button" class="mex-pet-close" aria-label="Close Mex chat" title="Close chat">${closeIcon}</button>
   <div class="mex-duel-chat"></div>
   <div class="mex-pet-settings">
    <label><input type="checkbox" disabled> Spontaneous comments</label>
    <a href="/account/private/mex">Care for Mex</a>
   </div>
   <p role="status" class="mex-duel-status" hidden></p>
  </div>
  <div class="mex-pet-dock">
   <button type="button" class="mex-pet-select" aria-label="Talk to Mex" aria-expanded="false" aria-controls="${id}">
    <span class="mex-pet-perch" aria-hidden="true"></span>
    <span class="mex-portrait mex-pixel-portrait" aria-hidden="true">
     <canvas class="mex-pixel-sprite" width="64" height="64"></canvas>
    </span>
    <span class="mex-pet-sparks" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="mex-pet-caption" aria-hidden="true">Talk to Mex</span>
   </button>
   <button type="button" class="mex-pet-visibility" aria-label="Hide Mex" title="Hide Mex">${eyeOff}</button>
  </div>`;
 document.body.append(root);
 const stage=document.getElementById('stage');
 function dockAtArena(){
  const edge=stage?.getBoundingClientRect().right??window.innerWidth;
  const inset=Math.max(0,Math.round(window.innerWidth-edge));
  root.style.setProperty('--mex-arena-inset',inset+'px');
  root.dataset.dockSide=inset>=208?'sidebar':'board';
 }
 const boardResize=stage&&typeof ResizeObserver==='function'?new ResizeObserver(dockAtArena):null;
 boardResize?.observe(stage);
 window.addEventListener('resize',dockAtArena,{passive:true});dockAtArena();
 const toggle=root.querySelector('.mex-pet-select');
 const visibility=root.querySelector('.mex-pet-visibility');
 const panel=root.querySelector('.mex-duel-panel');
 const closeChat=root.querySelector('.mex-pet-close');
 const note=root.querySelector('.mex-duel-note');
 const comments=panel.querySelector('input[type="checkbox"]');
 const status=panel.querySelector('.mex-duel-status');
 const motion=toggle.querySelector('.mex-pixel-portrait');
 let shown=readMexVisibility(storage());
 let pet=null,face=null,spoken='',beat=0,sequence=0,changePending=false;
 let pendingRound=null,commentTimer,faceTimer,idleTimer,reactTimer,closed=false,automatic=false,seatsLoaded=false,idleIndex=0;
 let disposeFace=null,chatTalkingUntil=0,pokeIndex=0,comboTimer,lastCombo=-Infinity;
 let language=navigator.language?.toLowerCase().startsWith('de')?'de':'en';
 const comboIndexes=new Map();
 const canBanter=()=>!closed&&shown&&pet?.commentsEnabled&&panel.hidden&&!document.hidden&&performance.now()>=chatTalkingUntil;
 const cancelCombo=()=>clearTimeout(comboTimer);

 function settle(){
  clearTimeout(faceTimer);face=null;
  motion.dataset.face=mexMoodFace(pet);
 }
 function expression(next,duration=3000){
  clearTimeout(faceTimer);
  face=next;
  motion.dataset.face=face;
  faceTimer=setTimeout(settle,duration);
 }
 function react(){
  clearTimeout(reactTimer);
  root.dataset.reacting='true';
  reactTimer=setTimeout(()=>{delete root.dataset.reacting;},680);
 }
 function clearNote(){
  clearTimeout(commentTimer);
  note.hidden=true;delete note.dataset.comboSide;spoken='';automatic=false;
 }
 function speak(message,automaticComment=false,showNote=true){
  clearTimeout(commentTimer);
  automatic=automaticComment;spoken=message;beat++;
  note.textContent=message;
  note.hidden=!showNote;
  const duration=buildMexSpeech(message).duration;
  commentTimer=setTimeout(clearNote,Math.max(4200,duration+1650));
  return duration;
 }
 function syncVisibility(){
  toggle.hidden=!shown;
  root.dataset.petVisible=String(shown);
  const label=shown?'Hide Mex':'Show Mex';
  visibility.setAttribute('aria-label',label);
  visibility.title=label;
  visibility.innerHTML=shown?eyeOff:petIcon;
 }
 function setChat(open,{focus=true}={}){
  if(open&&!shown)return;
  panel.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
  root.dataset.chatOpen=String(open);
  if(open){
   cancelCombo();
   if(automatic)clearNote();
   expression('delighted',880);react();
   if(focus)closeChat.focus({preventScroll:true});
  }else if(focus&&shown)toggle.focus({preventScroll:true});
 }
 function scheduleIdle(delay){
  clearTimeout(idleTimer);
  if(!shown||closed||!pet)return;
  idleTimer=setTimeout(()=>{
   if(!document.hidden&&panel.hidden&&note.hidden&&!face&&!spoken&&shown){
    const antic=mexIdleAntic(idleIndex++,mexMoodFace(pet));
    if(antic){expression(antic,antic==='mischief'?1450:1700);react();}
   }
   scheduleIdle(15500+Math.floor(Math.random()*11500));
  },delay);
 }
 const disposeChat=mountMexChat(panel.querySelector('.mex-duel-chat'),{
  mode:'duel',compact:true,language,onEscape:()=>setChat(false),
  onPoke(lang){return {topic:'poke',lang,...mexPoke(pokeIndex++,lang)};},
  onAnswer(reply){
   language=reply.lang;
   const duration=speak(reply.text,false,false)+450;
   chatTalkingUntil=performance.now()+duration;
   expression(reply.expression,duration);react();
  }
 });
 async function refresh(){
  if(closed)return null;
  const ticket=++sequence;
  try{
   const next=await readOrUpdate();
   if(closed||ticket!==sequence||!next)return null;
   const first=!pet;
   pet=next;comments.checked=next.commentsEnabled;comments.disabled=changePending;
   root.hidden=false;status.hidden=true;
   motion.dataset.face=face??mexMoodFace(pet);
   const readFace=()=>({expression:face??mexMoodFace(pet),line:spoken,beat});
   disposeFace??=bindMexPixelPet(root.querySelector('.mex-pixel-sprite'),readFace);
   if(first)scheduleIdle(3200);
   return next;
  }catch{return null;}
 }
 toggle.onclick=()=>setChat(panel.hidden);
 closeChat.onclick=()=>setChat(false);
 visibility.onclick=()=>{
  shown=!shown;writeMexVisibility(storage(),shown);syncVisibility();
  if(shown){expression('delighted',1000);react();scheduleIdle(3900);return;}
  cancelCombo();setChat(false,{focus:false});clearNote();settle();clearTimeout(idleTimer);
 };
 panel.addEventListener('keydown',event=>{
  event.stopPropagation();
  if(event.key==='Escape'){event.preventDefault();setChat(false);}
 });
 for(const button of [visibility,toggle])button.addEventListener('keydown',event=>{
  if(event.key==='Escape'||event.key==='Enter'||event.key===' ')event.stopPropagation();
 });
 comments.onchange=async()=>{
  if(changePending||!pet)return;
  changePending=true;comments.disabled=true;
  const desired=comments.checked,previous=pet.commentsEnabled;
  const ticket=++sequence;
  if(!desired){cancelCombo();if(automatic){clearNote();settle();}}
  try{
   const saved=await readOrUpdate('comments',desired);
   if(closed||ticket!==sequence)return;
   pet=saved;status.hidden=true;
  }catch{
   if(closed||ticket!==sequence)return;
   status.textContent='That setting could not be saved. Try again.';status.hidden=false;
  }finally{
   changePending=false;
   if(!closed&&ticket===sequence){comments.checked=pet?.commentsEnabled??previous;comments.disabled=false;}
  }
 };
 syncVisibility();
 return {
  connect(){if(!seatsLoaded){seatsLoaded=true;void refresh();}},
  round(outcome,round){
   if(!seatsLoaded||closed)return;
   const marker={};pendingRound=marker;
   if(shown&&panel.hidden&&!spoken&&performance.now()>=chatTalkingUntil)expression(outcome==='win'?'cheer':'thinking');
   if(changePending)return;
   void refresh().then(next=>{
    if(pendingRound!==marker||!next?.commentsEnabled||!canBanter()||spoken||performance.now()-lastCombo<4500)return;
    speak(mexRoundComment(outcome,round-1),true);
   });
  },
  combo({count,own,duration}){
   if(!canBanter()||changePending||performance.now()-lastCombo<12500)return;
   const tier=Math.min(count,4),key=String(own)+':'+tier,index=comboIndexes.get(key)??0;
   const reaction=mexComboBanter(count,own,index,language);
   if(!reaction)return;
   cancelCombo();
   comboTimer=setTimeout(()=>{
    if(!canBanter()||changePending||performance.now()-lastCombo<12500)return;
    comboIndexes.set(key,index+1);lastCombo=performance.now();
    const length=speak(reaction.text,true);
    note.dataset.comboSide=own?'own':'rival';
    expression(reaction.expression,Math.max(1800,length+400));react();
   },Math.max(0,Number(duration)-320)||0);
  },
  clearRound(){pendingRound=null;cancelCombo();if(automatic){clearNote();settle();}},
  close(){
   closed=true;pendingRound=null;
   for(const timer of [commentTimer,faceTimer,idleTimer,reactTimer,comboTimer])clearTimeout(timer);
   boardResize?.disconnect();window.removeEventListener('resize',dockAtArena);
   disposeFace?.();disposeChat();root.remove();
  }
 };
}
