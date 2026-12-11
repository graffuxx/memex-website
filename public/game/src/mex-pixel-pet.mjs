import {buildMexSpeech,mexSpeechAt} from './mex-performance.mjs';

export const PIXEL_PET_SIZE=64;
const INK='#110d24',DEEP='#211540',VIOLET='#5c389b',LILAC='#a66ae5',PINK='#e795f4';
const CRT='#101a3c',CYAN='#61e4fc',ICE='#ddfbff',TEAL='#2c93c8';
const idle=new Set(['smile','delighted','sleepy','hungry','gloom','thinking']);
const pulse=(u)=>u>0&&u<1?Math.sin(u*Math.PI):0;
export function pixelPetPose(expression,t,age,voice=0){
 const action=idle.has(expression)?0:age;
 const giggle=expression==='laugh'||expression==='cheer';
 const p=giggle?(pulse(action/.37)*1.0+pulse((action-.31)/.36)*.63):0;
 const blink=t%4.8>4.64||expression==='mischief'&&(age>.64&&age<.85);
 const recoil=expression==='shock'||expression==='rage'?pulse(age/.65):0;
 const surge=expression==='overload'?pulse(age/.56)+pulse((age-.52)/.67)*.55:0;
 const wiggle=expression==='rage'&&age<1.6?Math.sin(age*29)*.92:0;
 const breath=expression==='sleepy' ? .55 : 1;
 return {
  bob:-1.6*Math.sin(t*2.9)*breath-4*p-4.5*surge-2*pulse((expression==='angelic'?age:0)/1.15)+recoil,
  lean:1.55*Math.sin(t*2.05)+wiggle+2.25*recoil+(['sarcastic','mischief','sideeye','smug'].includes(expression)?-2.6*pulse(age/1.5):0),
  squash:.047*Math.sin(t*2.9+.9)-.095*p-.06*pulse((action-.65)/.28)-.09*surge+.11*recoil,
  tail:Math.sin(t*2.9-.94)*2.5, hand:p*6+voice*2.2+recoil*9+surge*8, blink, voice, t, age, expression
 };
}

export function paintPixelMex(ctx,p){
 const {t,age,blink,voice,expression}=p;
 const fill=(c,x,y,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
 // Scanline polygons keep a deliberately hard pixel edge even during squash-and-stretch.
 function poly(c,points){
  ctx.fillStyle=c;
  const ys=points.map(a=>a[1]);
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
   const cuts=[],v=y+.5;
   for(let i=0;i<points.length;i++){
    const [x0,y0]=points[i], [x1,y1]=points[(i+1)%points.length];
    if((y0<=v&&v<y1)||(y1<=v&&v<y0))cuts.push(x0+(v-y0)*(x1-x0)/(y1-y0));
   }
   cuts.sort((a,b)=>a-b);
   for(let i=0;i+1<cuts.length;i+=2){
    const l=Math.round(cuts[i]),r=Math.round(cuts[i+1]);
    if(r>l)ctx.fillRect(l,y,r-l,1);
   }
  }
 }
 const star=(x,y,c,big=false)=>{
  if(big){fill(c,x-1,y,3);fill(c,x,y-1,1,3);}else fill(c,x,y);
 };
 ctx.clearRect(0,0,64,64);

 // The plume bends a little later than the head and sheds a handful of pixels.
 const center=(i)=>31.5+Math.sin(i*.22-.6)*6+Math.sin(t*3-i*.24)*(1+i*.12)+p.lean*(1-i/27);
 const start=Math.round(34+p.bob), tip=Math.round(59+p.bob*.1+p.tail*.63);
 for(let y=start;y<=tip;y++){
  const i=(y-start)*25/(tip-start);
  const x=center(i), w=Math.max(.65,14-i*.58+1.6*Math.sin(i*.29));
  fill(i<17?INK:DEEP,x-w-1,y,Math.ceil(w*2+2));
  fill(i<16?'#40266d':'#563c91',x-w,y,Math.ceil(w*2));
  fill('#6743aa',x-w*.7,y,Math.ceil(w*1.35));
  if(i>7)fill(i>17?'#a16de6':'#8562d4',x-w*.52+Math.sin(i*.4)*1.5,y,Math.ceil(w*.83));
  if(i>12&&((Math.floor(i)+Math.floor(t*13))%7)<4)fill(i>19?'#e796ff':'#c47afa',x+Math.sin(i*.38)*w*.36,y,Math.min(3,Math.ceil(w*.34)));
 }
 for(let i=0;i<7;i++){
  const u=(t*(.33+i*.016)+i*.173)%1;
  const s=6+u*20, drift=Math.sin(i*2.4+t*2)*(u*4+1);
  if(u>.1&&u<.91)star(center(s)+Math.sign(drift)*(3+u*8)+drift,36+s+p.tail*.48,i%2?PINK:CYAN,u>.3&&u<.69&&i%3===0);
 }
 function shell(c,pts){poly(c,pts.map(([x,y])=>[x+p.lean+(y-28)*p.lean*.034,28+(y-28)*(1+p.squash)+p.bob]));}
 function px(c,x,y,w=1,h=1){fill(c,x+p.lean+(y-28)*p.lean*.034,28+(y-28)*(1+p.squash)+p.bob,w,h);}
 function badge(x,y,c){px(c,x,y-1);px(c,x-1,y,3);px(c,x,y+1);}
 function hand(x,y,side){
  shell(INK,[[x-3,y-1],[x-1,y-4],[x+2,y-4],[x+4,y-2],[x+4,y+2],[x+1,y+4],[x-2,y+4],[x-4,y+2]]);
  shell(VIOLET,[[x-2,y-1],[x,y-3],[x+2,y-3],[x+3,y],[x+2,y+2],[x-2,y+3],[x-3,y+1]]);
  px(LILAC,x-1,y-2,3);px(PINK,x+side*2,y-1);
 }
 const lift=p.hand+2*Math.sin(t*3.4);
 const wave=expression==='wave'?12*pulse(age/1.7):0;
 hand(11,35-lift*.75,-1);
 hand(53+wave*.18*Math.sin(age*19),34-lift-wave,1);

 shell(INK,[[30,10],[34,10],[49,16],[54,21],[54,33],[50,40],[33,47],[28,47],[15,41],[10,36],[10,21],[14,17]]);
 shell(DEEP,[[32,12],[48,18],[52,22],[52,33],[48,39],[32,45],[28,45],[15,39],[12,35],[12,22]]);
 shell(VIOLET,[[31,12],[48,18],[51,22],[51,32],[47,37],[30,43],[15,37],[12,33],[12,22]]);
 shell(LILAC,[[31,13],[47,19],[49,22],[30,16],[15,22],[13,33],[13,22]]);
 shell('#8150be',[[49,22],[51,23],[51,32],[47,37],[30,43],[15,37],[15,35],[30,40],[47,34]]);
 shell('#baa0f8',[[15,21],[31,14],[38,16],[38,17],[31,15],[15,22]]);
 shell(INK,[[31,16],[45,21],[48,23],[48,32],[45,35],[30,40],[17,35],[15,32],[15,23]]);
 shell(CRT,[[31,18],[44,22],[46,24],[46,31],[43,34],[30,38],[18,33],[17,31],[17,24]]);
 shell('#172448',[[31,18],[44,22],[45,24],[39,23],[30,21],[18,26],[18,24]]);
 for(const [x,y] of [[22,25],[27,21],[31,23],[42,26],[43,31],[20,32],[32,35],[26,33]])px('#332d60',x,y);
 px('#675085',40,24);px('#8861a3',29,22);px('#70558e',24,33);
 for(let x=45;x<49;x+=2)px('#432756',x,36);
 px(PINK,13,28);px(LILAC,13,29);
 px('#aa7bed',30,42,3);

 const sleeping=expression==='sleepy',happy=expression==='laugh'||expression==='cheer';
 const horns=expression==='mischief'||expression==='sarcastic',sly=horns||expression==='sideeye';
 const smug=expression==='smug',shock=expression==='shock',rage=expression==='rage',surge=expression==='overload';
 if(horns){
  shell(INK,[[14,19],[11,14],[11,8],[14,8],[19,15],[20,17]]);
  shell('#ec658f',[[13,10],[18,16],[15,18],[13,14]]);
  shell(INK,[[43,16],[48,8],[51,8],[51,14],[48,20]]);
  shell('#ec658f',[[46,16],[49,10],[49,14],[48,18]]);
  px('#ffc19d',49,11);
 }
 if(expression==='angelic'){
  const hy=8-Math.sin(t*3)*1.1;
  px('#a75939',24,hy,16,2);px('#efab52',22,hy-2,3,2);px('#efab52',39,hy-2,3,2);
  px('#fff4bb',25,hy-3,14);px('#fff4bb',23,hy-2,2);px('#ffdb85',39,hy-2,2);
  badge(44,hy-2,'#fff6d5');
 }

 function eye(x,y,side){
  if(sleeping||happy||(blink&&(!sly||side===1))){
   const up=happy&&!blink;
   px(TEAL,x,y+3,7,2);
   if(up){px(CYAN,x,y+2,2,2);px(CYAN,x+2,y,3,2);px(CYAN,x+5,y+2,2,2);}
   else{px(CYAN,x+1,y+3,5);if(sleeping)px(TEAL,x+side,y+2);}
   return;
  }
  if(shock){
   px(TEAL,x-1,y,9,7);px(ICE,x,y-1,7,7);px('#183056',x+2,y+2,3,3);return;
  }
  if(rage){
   px('#e95498',x,y+3,7,3);px('#ffd5e5',x+(side===1?2:0),y+3,5);
   px('#ff9cbb',x+(side===1?1:4),y+1,3,2);px(PINK,x+(side===1?0:6),y+3);
   return;
  }
  if(surge){
   badge(x+3,y+3,'#ffb25f');badge(x+3,y+2,'#fff5b4');px(ICE,x+3,y+2);
   return;
  }
  if(sly&&side===1){
   px(TEAL,x,y+3,7,3);px(CYAN,x+1,y+3,5,2);px(ICE,x+2,y+3,2);
   px(PINK,x+3,y-1,4);px(PINK,x+2,y,2);return;
  }
  const short=expression==='gloom'||expression==='thinking';
  px(TEAL,x,y+1,7,short?5:7);px(CYAN,x+1,y,5,short?5:7);
  px(ICE,x+1,y+1,2,2);px('#9cf3ff',x+2,y,3);
  if(short)px('#8470ac',x+(side===1?4:0),y-1,3);
 }
 eye(21,24,-1);eye(35,23,1);
 if(smug){
  for(const x of [19,34]){
   px('#22122e',x,25,11,5);px('#341445',x+1,26,9,5);px('#130a2a',x+2,30,7);
   px('#cd73e8',x+2,25,7);px('#9155bb',x+6,26,2);px('#baf8ff',x+7,27,1,1);
  }
  px('#cd73e8',29,26,5);
 }
 const mouth=voice>.24?1+Math.round(voice*5):happy?3+Math.round(2*Math.max(0,Math.sin(age*20))):0;
 if(rage){
  px('#9c366b',27,31,10,5);px('#ffb8d3',28,31,8,2);px('#ffdbe4',29,34,6);px('#4b1238',30,33,1);px('#4b1238',34,33,1);
 }else if(shock&&mouth===0){
  px(TEAL,30,30,4);px(CYAN,29,31,6,3);px(INK,31,31,2,3);px(TEAL,30,34,4);
 }else if(mouth>0){
  const w=voice>.72?5:8,x=32-Math.round(w*.5),y=30;
  px(TEAL,x,y+1,w,mouth);px(CYAN,x+1,y,w-2,Math.max(1,mouth-1));
  if(mouth>=4){px(INK,x+2,y+1,w-4,mouth-2);px('#fa91d7',x+2,y+mouth-2,w-4);}
  px(ICE,x+1,y,w-2);
 } else if(sleeping||expression==='hungry'){
  px(CYAN,30,31,3);px(TEAL,30,32,1,2);px(TEAL,32,32,1,2);px(CYAN,30,34,3);
 } else if(expression==='gloom'){
  px(TEAL,29,32,6);px(CYAN,30,31,4);px(TEAL,28,33);px(TEAL,35,33);
 } else if(sly||smug){
  px(TEAL,29,33,6);px(CYAN,30,32,4);px(ICE,34,31,2,2);
 } else {
  px(TEAL,28,31,2,2);px(TEAL,35,31,2,2);px(CYAN,29,32,7);px(TEAL,30,33,5);px(ICE,31,32,3);
 }
 px('#c477d6',19,31,3);px('#c477d6',42,30,3);
 if(sleeping){
  const z=Math.floor((t%1.8)*3),x=52+z,y=16-z*2;
  fill('#9579d9',x,y,4);fill('#c1a8ef',x+1,y+2,2);fill('#9579d9',x,y+4,4);
 }else if(rage&&age<1.7){
  const n=Math.floor(age*3)%2;
  for(const x of [7,54]){px('#fa829b',x,19-n,4,2);px('#e9487c',x+1,17-n,2,6);}
 }else if(shock&&age<2.1){
  px('#ffeaba',55,13,2,5);px('#fc9973',55,19,2);px('#ac73ef',6,26,2,3);
 }else if(surge){
  const scan=Math.floor(t*13)%7,bar=19+scan*2;
  px('#603471',18,bar,5);px('#805adb',40,bar,5);px('#9f7fe5',46,bar+1,3);
  if(age<1.9){star(7,22+Math.sin(age*6)*4,'#ffe6a1',true);star(55,22+Math.cos(age*7)*4,'#e1acfb',true);}
 }else if(happy&&age<1.6){
  const h=Math.round(age*4),col=age>.93?LILAC:'#ffdf9a';
  star(6-h*.5,22-h,col,age<1.1);star(55+h*.3,18-h,CYAN,age<.85);star(52,7-h*.7,PINK);
 }else{
  star(7,25-Math.sin(t*1.9)*1.4,LILAC,t%2.6<.72);star(56,24,PINK,t%3.1<.52);
 }
}

export function bindMexPixelPet(canvas,read=()=>({})){
 if(!canvas)return ()=>{};
 canvas.width=PIXEL_PET_SIZE;canvas.height=PIXEL_PET_SIZE;
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return ()=>{};
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const host=canvas.parentElement??canvas;
 let handle=0,visible=true,start=0,lastPaint=-Infinity,lastBeat,lastExpression,lastLine,speech=null,spokenAt=0,expressionAt=0;
 function frame(now){
  const {expression='smile',line='',beat=0}=read();
  if(!start)start=now;
  const changed=expression!==lastExpression,changedBeat=beat!==lastBeat||line!==lastLine;
  if(changed||changedBeat||(!media.matches&&now-lastPaint>=1000/24)){
   if(changed||changedBeat){expressionAt=now;lastExpression=expression;}
   if(changedBeat){speech=buildMexSpeech(line);spokenAt=now;lastBeat=beat;lastLine=line;}
   const voice=media.matches?0:mexSpeechAt(speech,now-spokenAt).open;
   paintPixelMex(ctx,pixelPetPose(expression,media.matches?0:(now-start)/1000,media.matches?0:(now-expressionAt)/1000,voice));
   lastPaint=now;
  }
  if(visible&&!document.hidden)handle=requestAnimationFrame(frame);
 }
 const sync=()=>{
  cancelAnimationFrame(handle);
  canvas.dataset.pixelMotion=media.matches?'still':'moving';
  lastPaint=-Infinity;
  if(visible&&!document.hidden)handle=requestAnimationFrame(frame);
 };
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  visible=entries[0]?.isIntersecting??false;sync();
 }):null;
 io?.observe(host);
 document.addEventListener('visibilitychange',sync);media.addEventListener?.('change',sync);
 sync();
 return ()=>{visible=false;cancelAnimationFrame(handle);io?.disconnect();document.removeEventListener('visibilitychange',sync);media.removeEventListener?.('change',sync);};
}
