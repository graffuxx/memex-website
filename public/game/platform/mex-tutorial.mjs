import {expandGameDeck} from './catalog.mjs';
import {newGame,scores} from '../src/rules.mjs';
import {placeEffect,previewEffect} from '../src/table-demo-rules.mjs';

export const MEX_LESSONS=[
 {
  card:'triggered',cell:'1,-2',title:'Flip your first card',
  instruction:'Select Triggered, then choose the lit hex next to Pool Noodle.',
  result:'Only the touching edges count. Your 4 beats their 3, so Pool Noodle becomes yours.',
 },
 {
  card:'pool-noodle',cell:'-1,2',title:'Win a tie with an element',
  instruction:'Place Pool Noodle on the lit hex next to Disaster Girl.',
  result:'4 against 4. Water beats Fire on a tie, so Disaster Girl flips. The edge values stay at 4.',
 },
 {
  card:'floor-is-lava',cell:'1,0',ability:'fire',title:'Use a card ability',
  instruction:'Place Floor Is Lava next to Duck Float. The top hex shows its ability.',
  result:'One adjacent enemy triggers the Fire ability. That raises 4 to 5 for this attack and flips the card.',
 },
 {
  card:'success-kid',cell:'0,1',title:'Turn the round around',
  instruction:'Play Success Kid on the last free hex. Watch both red cards.',
  result:'Two edges win, so two cards flip. You finish with 10 cards. Mex has 8.',
 },
];
const opponent=[
 ['-1,-1','rage-hamster'],['0,-2','keyboard-cat'],['1,1','walter'],
];
const opening=[
 ['2,-2',1,'pool-noodle'],['0,2',1,'disaster-girl'],['2,0',1,'duck-float'],
 ['0,-1',0,'paper-hands'],['0,0',0,'shocked-monkey'],['-1,1',0,'crying-wojak'],
 ['1,-1',0,'surprised-rat'],['-2,0',0,'leeroy-jenkins'],['-2,2',1,'math-lady'],
 ['-2,1',1,'uno-reverse'],['-1,0',1,'stone-face'],
];

function card(motif,side,uid,ability){
 const [base]=expandGameDeck([motif+':common'],side);
 return {...base,uid,rotation:0,...(ability?{ability}:{})};
}

export function startMexTutorial(){
 const game=newGame({seed:68341,starter:0});
 return {
  ...game,
  block:'2,-1',
  placements:opening.length,
  board:Object.fromEntries(opening.map(([cell,side,motif])=>[
   cell,{...card(motif,side,'board:'+cell),controller:side,flips:0},
  ])),
  players:[
   {hand:MEX_LESSONS.map((entry,i)=>card(entry.card,0,'you:'+i,entry.ability)),deck:[],shifts:0,flips:0},
   {hand:opponent.map(([,motif],i)=>card(motif,1,'mex:'+i)),deck:[],shifts:0,flips:0},
  ],
  rotationLocked:true,eventFieldsEnabled:false,events:[],demoFields:[],
  elementalTrial:true,abilityTrial:true,abilityRework:true,
 };
}

export function mexTutorialTurn(game,lessonIndex,uid,cell){
 const lesson=MEX_LESSONS[lessonIndex];
 if(!lesson||game.finished||game.turn!==0||game.placements!==opening.length+lessonIndex*2
  ||uid!=='you:'+lessonIndex||cell!==lesson.cell)throw Error('Use the highlighted card and hex.');
 const action={uid,cell,rotation:0};
 return {plan:previewEffect(game,action),game:placeEffect(game,action)};
}

export function mexTutorialReply(game,lessonIndex){
 const reply=opponent[lessonIndex];
 if(!reply||game.turn!==1||game.placements!==opening.length+lessonIndex*2+1||game.finished)throw Error('Mex is not due to play.');
 return placeEffect(game,{uid:'mex:'+lessonIndex,cell:reply[0],rotation:0});
}

export {scores as mexTutorialScore};
