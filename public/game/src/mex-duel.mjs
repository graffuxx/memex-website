import {bindMexFace} from './mex-face.mjs?v=mex-emoji-props';
import {buildMexSpeech} from './mex-performance.mjs';
import {mountMexChat} from './mex-chat-ui.mjs?v=mex-chat-v1';
import {MEX_ART,mexJoke,mexMoodFace,mexRoundComment} from '../platform/mex-presenter.mjs';

export function bindDuelMex(readOrUpdate){
 const root=document.createElement('aside');
 root.className='mex-duel';
 root.setAttribute('aria-label','Mex companion');
 root.hidden=true;
 root.innerHTML=`
  <div class="mex-duel-note" role="status" hidden></div>
  <div class="mex-duel-panel" hidden>
   <label><input type="checkbox" disabled> Spontaneous comments</label>
   <button type="button" class="mex-duel-joke">Tell a joke</button>
   <a href="/account/private/mex">Care for Mex</a>
   <details class="mex-chat-disclosure"><summary>Ask Mex</summary><div class="mex-duel-chat"></div></details>
   <p role="status" class="mex-duel-status" hidden></p>
  </div>
  <button type="button" class="mex-duel-toggle" aria-expanded="false">
   <span class="mex-portrait mex-motion" aria-hidden="true">
    <img class="mex-shell" alt="" src="${MEX_ART}"><span class="mex-nebula"></span><canvas class="mex-face" width="220" height="164"></canvas>
   </span> Mex
  </button>`;
 document.body.append(root);
 const toggle=root.querySelector('.mex-duel-toggle');
 const panel=root.querySelector('.mex-duel-panel');
 const note=root.querySelector('.mex-duel-note');
 const comments=panel.querySelector('input');
 const status=panel.querySelector('.mex-duel-status');
 const motion=toggle.querySelector('.mex-motion');
 let spoken='',beat=0;
 let pet=null,face=null,jokeIndex=0,sequence=0,changePending=false;
 let pendingRound=null,commentTimer,jokeTimer,faceTimer,closed=false,automatic=false,seatsLoaded=false;
 let disposeFace=null;
 function expression(next,duration=3000){
  clearTimeout(faceTimer);
  face=next;
  motion.dataset.face=next;
  faceTimer=setTimeout(()=>{face=null;motion.dataset.face=mexMoodFace(pet);},duration);
 }
 function speak(message,automaticComment=false,showNote=true){
  clearTimeout(commentTimer);
  automatic=automaticComment;
  spoken=message;beat++;
  note.textContent=message;
  note.hidden=!showNote;
  const duration=buildMexSpeech(message).duration;
  commentTimer=setTimeout(()=>{note.hidden=true;spoken='';},Math.max(4200,duration+1650));
  return duration;
 }
 let chatTalkingUntil=0;
 const disposeChat=mountMexChat(panel.querySelector('.mex-duel-chat'),{mode:'duel',onAnswer(reply){
  clearTimeout(jokeTimer);jokeTimer=undefined;
  const duration=speak(reply.text,false,false)+450;
  chatTalkingUntil=performance.now()+duration;
  expression(reply.expression,duration);
 }});
 panel.addEventListener('keydown',event=>event.stopPropagation());
 async function refresh(){
  if(closed)return null;
  const ticket=++sequence;
  try{
   const next=await readOrUpdate();
   if(closed||ticket!==sequence||!next)return null;
   pet=next;comments.checked=next.commentsEnabled;comments.disabled=changePending;
   root.hidden=false;status.hidden=true;
   motion.dataset.face=face??mexMoodFace(pet);
   disposeFace??=bindMexFace(root.querySelector('canvas'),()=>({expression:face??mexMoodFace(pet),line:spoken,beat}));
   return next;
  }catch{return null;}
 }
 toggle.onclick=()=>{
  panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden&&!changePending)void refresh();
 };
 comments.onchange=async()=>{
  if(changePending||!pet)return;
  changePending=true;comments.disabled=true;
  const desired=comments.checked,previous=pet.commentsEnabled;
  const ticket=++sequence;
  if(!desired&&automatic){note.hidden=true;spoken='';clearTimeout(commentTimer);}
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
 panel.querySelector('.mex-duel-joke').onclick=()=>{
  if(jokeTimer!==undefined)return;
  const joke=jokeIndex++;
  const [setup,punchline]=mexJoke(joke);
  const pause=speak(setup)+190;
  expression('curious',pause+200);
  jokeTimer=setTimeout(()=>{
   const delivery=speak(punchline)+100;
   expression(['delighted','sarcastic','angelic'][joke%3],delivery+200);
   jokeTimer=setTimeout(()=>{
    spoken='';expression('laugh',1450);
    jokeTimer=setTimeout(()=>{jokeTimer=undefined;},1450);
   },delivery);
  },pause);
 };
 return {
  connect(){if(!seatsLoaded){seatsLoaded=true;void refresh();}},
  round(outcome,round){
   if(!seatsLoaded||closed||performance.now()<chatTalkingUntil)return;
   const marker={};pendingRound=marker;
   if(jokeTimer===undefined)expression(outcome==='win'?'cheer':'thinking');
   if(changePending)return;
   void refresh().then(next=>{
    if(closed||pendingRound!==marker||!next?.commentsEnabled||jokeTimer!==undefined||performance.now()<chatTalkingUntil||(!note.hidden&&!automatic))return;
    speak(mexRoundComment(outcome,round-1),true);
   });
  },
  clearRound(){pendingRound=null;if(automatic){clearTimeout(commentTimer);note.hidden=true;spoken='';}},
  close(){
   closed=true;pendingRound=null;clearTimeout(commentTimer);clearTimeout(jokeTimer);clearTimeout(faceTimer);
   disposeFace?.();disposeChat();root.remove();
  }
 };
}
