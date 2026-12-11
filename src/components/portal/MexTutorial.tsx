'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import GameCardFace from './GameCardFace';
import MexPortrait from './MexPortrait';
import MexChatPanel from './MexChatPanel';
import {useMexTutorialComments} from './useMexTutorialComments';
import {mexComboBanter,mexPoke} from '../../../public/game/platform/mex-banter.mjs';
import {buildMexSpeech} from '../../../public/game/src/mex-performance.mjs';
import {DEFINITIONS,getVariant,RARITIES} from '../../../public/game/platform/catalog.mjs';
import {CELLS} from '../../../public/game/src/rules.mjs';
import {MEX_LESSONS,mexTutorialReply,mexTutorialScore,mexTutorialTurn,startMexTutorial} from '../../../public/game/platform/mex-tutorial.mjs';

type Scene='intro'|'gesture'|'start'|'place'|'result'|'complete';

function LessonCard({id,boosted=false}:{id:string;boosted?:boolean}){
 const variant=getVariant(id);
 const card=DEFINITIONS.find(entry=>entry.id===variant?.definitionId);
 const rarity=RARITIES.find(entry=>entry.id===variant?.rarity);
 if(!variant||!card||!rarity)return null;
 const face=boosted?{...card,values:card.values.map((value,index)=>index===0?value+1:value)}:card;
 return <GameCardFace card={face} variant={variant} color={rarity.color} compact/>;
}

export default function MexTutorial(){
 const [game,setGame]=useState(startMexTutorial),[stage,setStage]=useState<Scene>('intro'),[step,setStep]=useState(0);
 const [selected,setSelected]=useState(false),[feedback,setFeedback]=useState('');
 const [flipped,setFlipped]=useState<string[]>([]),[boostedUid,setBoostedUid]=useState<string|null>(null);
 const heading=useRef<HTMLHeadingElement>(null);
 const [chat,setChat]=useState<{expression:string;line:string;scene:string;beat:number;poke?:boolean}|null>(null);
 const [combo,setCombo]=useState<{expression:string;text:string}|null>(null);
 const comments=useMexTutorialComments();
 const pokeIndex=useRef(0),chatBeat=useRef(0),chatTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const lesson=MEX_LESSONS[step],scores=mexTutorialScore(game),hand=game.players[0].hand;
 const complete=stage==='complete';

 useEffect(()=>{if(stage!=='intro')heading.current?.focus({preventScroll:true});},[stage,step]);
 useEffect(()=>()=>{if(chatTimer.current)clearTimeout(chatTimer.current);},[]);

 function next(){
  setFeedback('');setSelected(false);setFlipped([]);setBoostedUid(null);setCombo(null);
  if(game.finished){setStage('complete');return;}
  const reply=mexTutorialReply(game,step);
  setGame(reply);setStep(step+1);setStage('place');
  if(comments.enabled)setCombo(mexComboBanter(reply.last.flips.length,false,step));
 }
 function place(cell:string){
  if(stage!=='place')return;
  if(!selected){setFeedback('Select the highlighted hand card first.');return;}
  if(cell!==lesson.cell){setFeedback(cell===game.block?'That is the blockade. Place the card on the gold hex.':'Try the gold hex.');return;}
  const {plan,game:nextGame}=mexTutorialTurn(game,step,'you:'+step,cell);
  setGame(nextGame);setFlipped(plan.flips);setBoostedUid(lesson.ability?plan.card.uid:null);
  if(comments.enabled)setCombo(mexComboBanter(nextGame.last.flips.length,true,step));
  setFeedback(lesson.result);setStage('result');
 }
 const title=stage==='intro'?'Learn to play with Mex':stage==='gesture'?'Rock, paper, scissors':stage==='start'?'You won the opening':complete?'Round won':lesson.title;
 const line=stage==='intro'?'Play the last four turns of a round. I’ll show you what to look for.'
  :stage==='gesture'?'The winner usually chooses who starts. For this lesson I’ll pick scissors.'
 :stage==='start'?'Rock beats scissors. Me, lose on purpose? Never. Let’s jump to the last four turns with you on move.'
  :complete?`You own ${scores[0]} cards. Mex has ${scores[1]}. In a full duel, the first to two round wins takes the match.`
  :stage==='place'?lesson.instruction:lesson.result;
 const expression=complete?'cheer':stage==='start'?'angelic':stage==='gesture'&&feedback.startsWith('Scissors cuts')?'sarcastic':stage==='result'?'smile':'curious';
 const scene=stage+':'+step+':'+feedback;
 const chatHere=chat?.scene===scene?chat:null;
 const activeCombo=comments.enabled&&!chatHere?combo:null;

 function react(next:{expression:string;line:string;poke?:boolean}){
  if(chatTimer.current)clearTimeout(chatTimer.current);
  setChat({...next,scene,beat:++chatBeat.current});
  chatTimer.current=setTimeout(()=>setChat(null),buildMexSpeech(next.line).duration+550);
 }

 return <section className="portal-section top-space mex-tutorial" aria-labelledby="mex-tutorial-title">
  <div className="mex-tutorial-guide">
   <button className="mex-tutorial-pet" type="button" aria-label="Poke Mex" onClick={()=>{
    const poke=mexPoke(pokeIndex.current++);
    react({expression:poke.expression,line:poke.text,poke:true});
   }}>
    <MexPortrait expression={chatHere?.expression??activeCombo?.expression??expression} line={chatHere?.line??activeCombo?.text??(feedback&&stage!=='result'?feedback:line)} beat={chatHere?.beat}/>
   </button>
   <div>
    <h1 id="mex-tutorial-title" ref={heading} tabIndex={-1}>{title}</h1>
    <p>{line}</p>
    {activeCombo&&<p className="mex-line" role="status">Mex: {activeCombo.text}</p>}
    {stage==='intro'&&<button className="button gold" type="button" onClick={()=>setStage('gesture')}>Start tutorial</button>}
    {stage==='gesture'&&<>
     <div className="mex-actions">{['Rock','Paper','Scissors'].map(gesture=><button type="button" className="button glass" key={gesture} onClick={()=>{if(gesture==='Rock'){setFeedback('');setStage('start');}else setFeedback(gesture==='Paper'?'Scissors cuts paper. Try rock.':'A tie. Try rock this time.');}}>{gesture}</button>)}</div>
    </>}
    {stage==='start'&&<button type="button" className="button gold" onClick={()=>setStage('place')}>Go to the board</button>}
    {stage==='result'&&<button type="button" className="button gold" onClick={next}>{game.finished?'See result':'Let Mex play'}</button>}
    {complete&&<>
     <div className="mex-actions"><a className="button gold" href="/play">Choose a duel</a><a className="button glass" href="/play?mode=training">Practice against AI</a></div>
    </>}
    {feedback&&stage!=='result'&&<p role="status" className="mex-line">{feedback}</p>}
   </div>
   <a className="player-quiet-link" href="/play">{complete?'Back to Play':'Exit tutorial'}</a>
  </div>
  <div className="mex-tutorial-options">
   <details id="mex-tutorial-chat" className="mex-chat-disclosure">
    <summary>Ask Mex</summary>
    <MexChatPanel onAnswer={reply=>react({expression:reply.expression,line:reply.text})}/>
   </details>
   <label className="mex-account-toggle"><input type="checkbox" checked={comments.enabled} disabled={comments.busy} onChange={event=>{
    if(!event.target.checked)setCombo(null);
    void comments.toggle(event.target.checked);
   }}/> Spontaneous comments</label>
   {comments.error&&<p role="status">{comments.error}</p>}
   {chatHere?.poke&&<p className="mex-line" role="status">{chatHere.line}</p>}
  </div>

  {(stage==='place'||stage==='result'||complete)&&<div className="mex-tutorial-table">
   <div className="mex-tutorial-score"><b>● You {scores[0]}</b><span>{complete?'Round complete':`Move ${step+1} of 4`}</span><b>◆ Mex {scores[1]}</b></div>
   <div className="mex-tutorial-board" role="group" aria-label="Tutorial board">{CELLS.map(({id,q,r})=>{
    const card=game.board[id],isTarget=stage==='place'&&id===lesson.cell,blocked=id===game.block;
    const style={left:`${50+(q+r/2)*18.5}%`,top:`${50+r*18}%`} as CSSProperties;
    return <div key={id} style={style} className="mex-tile" data-target={isTarget} data-owner={card?.controller} data-flipped={flipped.includes(id)}>
     {card?<><LessonCard id={card.variantId} boosted={card.uid===boostedUid}/><span className="mex-owner" aria-label={card.controller===0?'Your card':'Mex’s card'}>{card.controller===0?'●':'◆'}</span></>:
      blocked?<span className="mex-block" aria-label="Blockade">◆</span>:
      <button type="button" tabIndex={isTarget?0:-1} onClick={()=>place(id)} aria-label={isTarget?'Place on the gold hex':'Empty hex'}>{isTarget?'＋':''}</button>}
    </div>;
   })}</div>
   <div className="mex-tutorial-hand" aria-label="Your hand">{hand.map((card,index)=><button type="button" key={card.uid}
    disabled={stage!=='place'||index!==0} aria-pressed={selected&&index===0}
    aria-label={DEFINITIONS.find(entry=>entry.id===getVariant(card.variantId)?.definitionId)?.name}
    onClick={()=>{setSelected(!selected);setFeedback('');}}>
    <LessonCard id={card.variantId}/>
   </button>)}</div>
  </div>}
  {complete&&<nav className="mex-tour-links" aria-label="Explore Duelverse">
   <a href="/collection">Collection <span>See your cards</span></a>
   <a href="/decks">Deck builder <span>Build a 15-card deck</span></a>
   <a href="/shop">Shop <span>See packs and cosmetics</span></a>
   <a href="/account/private/mex">Your Mex <span>Care, jokes and settings</span></a>
  </nav>}
 </section>;
}
