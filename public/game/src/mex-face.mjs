import {buildMexSpeech,mexBeat,mexSpeechAt} from './mex-performance.mjs';

const frame={x:276,y:244,width:440,height:328};
const pixels=8;
const stamps=new Map();
const tones=['#a3ebff','#c4f6ff','#80d7ff','#e0fbff'];
const moods=new Set(['smile','curious','delighted','laugh','cheer','sleepy','hungry','gloom','thinking','mischief','sarcastic','angelic']);
const eased=value=>value*value*(3-2*value);
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));

function stamp(points,tone='cyan'){
 const key=tone+JSON.stringify(points);
 if(stamps.has(key))return stamps.get(key);
 const x=Math.floor(Math.min(...points.map(point=>point[0]))/pixels)*pixels;
 const y=Math.floor(Math.min(...points.map(point=>point[1]))/pixels)*pixels;
 const columns=Math.ceil((Math.max(...points.map(point=>point[0]))-x)/pixels);
 const rows=Math.ceil((Math.max(...points.map(point=>point[1]))-y)/pixels);
 const stencil=document.createElement('canvas');
 stencil.width=columns;stencil.height=rows;
 const ctx=stencil.getContext('2d',{willReadFrequently:true});
 ctx.beginPath();
 for(const [px,py] of points)ctx.lineTo((px-x)/pixels,(py-y)/pixels);
 ctx.closePath();ctx.fill();
 const data=ctx.getImageData(0,0,columns,rows).data;
 const image=document.createElement('canvas');
 image.width=columns*pixels;image.height=rows*pixels;
 const layer=image.getContext('2d');
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  if(data[(row*columns+col)*4+3]<110)continue;
  layer.fillStyle={ink:'#131840',glint:'#e9fbff',accent:'#8b91ff'}[tone]??'#76cbff';
  layer.fillRect(col*pixels,row*pixels,pixels,pixels);
  if(tone==='cyan'){
   layer.fillStyle=tones[(col+3*row)%tones.length];
   layer.fillRect(col*pixels+.7,row*pixels+.7,6.6,6.6);
  }
 }
 if(stamps.size>=180)stamps.delete(stamps.keys().next().value);
 const result={image,x:x-frame.x,y:y-frame.y};
 stamps.set(key,result);
 return result;
}

function ink(ctx,points,dx=0,dy=0,tone='cyan'){
 const {image,x,y}=stamp(points,tone);
 ctx.drawImage(image,x+dx,y+dy);
}

// These are screen pictograms, not facial anatomy. Draw both eyes on one shared grid.
const eyeY=339;
const eyeX=[400,560];
const eyeGlyphs={
 open:[[-24,-24],[-14,-35],[13,-35],[24,-24],[27,0],[24,24],[13,35],[-14,35],[-24,24],[-27,0]],
 wide:[[-28,-22],[-17,-36],[17,-36],[29,-22],[33,0],[29,23],[16,36],[-16,36],[-29,23],[-33,0]],
 line:[[-29,-7],[-25,-12],[25,-12],[29,-7],[29,7],[25,12],[-25,12],[-29,7]],
 arch:[[-38,16],[-26,-8],[-13,-22],[0,-27],[13,-22],[26,-8],[38,16],[28,24],[19,12],[11,1],[0,-3],[-11,1],[-19,12],[-28,24]],
 squeeze:[[-34,-26],[-23,-33],[34,-8],[40,0],[34,8],[-23,33],[-34,26],[-29,14],[7,0],[-29,-14]],
 star:[[0,-39],[12,-12],[39,0],[12,12],[0,39],[-12,12],[-39,0],[-12,-12]],
 soft:[[-33,-12],[-22,-7],[0,0],[22,-7],[33,-12],[38,-3],[31,8],[12,17],[-12,17],[-31,8],[-38,-3]],
 flat:[[-33,-15],[34,-15],[34,-3],[22,14],[9,20],[-13,20],[-27,11],[-33,1]],
 dot:[[-15,-15],[15,-15],[22,-7],[22,7],[15,15],[-15,15],[-22,7],[-22,-7]],
};
const eyePairs={
 smile:['open','open'],curious:['wide','wide'],delighted:['arch','arch'],laugh:['squeeze','squeeze'],
 cheer:['star','star'],sleepy:['line','line'],hungry:['wide','wide'],gloom:['soft','soft'],
 thinking:['open','line'],mischief:['open','open'],sarcastic:['flat','line'],angelic:['dot','dot'],
};
const anchoredEyes=Object.fromEntries(Object.entries(eyeGlyphs).map(([name,glyph])=>[
 name,eyeX.map((x,i)=>glyph.map(([dx,dy])=>[x+(name==='squeeze'&&i===1?-dx:dx),eyeY+dy]))
]));

const smile=[[407,421],[417,413],[432,421],[448,432],[466,439],[480,440],[494,439],[512,432],[528,421],[543,413],[553,421],[550,436],[532,457],[508,472],[480,477],[452,472],[428,457],[410,436]];
const grin=[[390,411],[414,417],[440,422],[480,424],[520,422],[546,417],[570,411],[566,432],[552,450],[533,460],[500,464],[460,464],[427,460],[408,450],[394,432]];
const frown=[[421,457],[438,439],[454,429],[480,423],[506,429],[522,439],[539,457],[529,466],[517,457],[500,448],[480,444],[460,448],[443,457],[431,466]];
const smirk=[[417,446],[441,448],[470,445],[499,437],[522,426],[541,415],[553,421],[551,433],[535,448],[511,460],[480,469],[451,470],[431,462],[420,455]];
const slash=[[432,438],[504,438],[508,447],[504,454],[432,454],[428,447]];
const tongue=[[473,454],[501,454],[501,475],[495,482],[480,482],[473,476]];
const tear=[[631,369],[640,355],[649,372],[657,382],[656,390],[650,398],[634,397],[626,390],[626,380]];
const eyePivot=eyeY-frame.y;

function softOval(x,y,rx,ry){
 return [[x-rx*.48,y-ry],[x+rx*.48,y-ry],[x+rx*.82,y-ry*.68],[x+rx,y-ry*.37],[x+rx,y+ry*.37],[x+rx*.82,y+ry*.68],
  [x+rx*.48,y+ry],[x-rx*.48,y+ry],[x-rx*.82,y+ry*.68],[x-rx,y+ry*.37],[x-rx,y-ry*.37],[x-rx*.82,y-ry*.68]];
}

function mouthLayer({open,width,round}){
 const opening=Math.round(open*9)/9;
 const spread=Math.round(width*5)/5;
 const circle=Math.round(round*4)/4;
 const w=74*clamp(1+.27*spread-.58*circle,.37,1.28);
 const h=7+43*opening;
 const y=438+opening*9;
 return [
  softOval(480,y,w,h),
  opening>.31?softOval(480,y+3,w*.73,Math.max(3,h-14)):null,
 ];
}

function glow(ctx,pointer,bright){
 ctx.shadowBlur=12+8*(bright-1);
 ctx.shadowColor='rgba(69,118,255,.92)';
 ctx.globalAlpha*=pointer;
}

function paintEyes(ctx,look,blink,wink,opacity,bright,expression){
 ctx.save();
 glow(ctx,opacity,bright);
 for(const [i,name] of eyePairs[expression].entries()){
  const winkMix=i===0?eased(wink):0;
  const close=clamp(1-blink*.87,.13,1);
  ctx.save();
  ctx.globalAlpha*=1-winkMix;
  ctx.translate(look.x*.7,look.y*.65+eyePivot);
  ctx.scale(1,close);
  ink(ctx,anchoredEyes[name][i],0,-eyePivot);
  ctx.restore();
  if(winkMix>0){
   ctx.save();ctx.globalAlpha*=winkMix;ink(ctx,anchoredEyes.arch[i],look.x*.38,0);ctx.restore();
  }
 }
 if(expression==='laugh'){
  ctx.globalAlpha*=.82;
  ink(ctx,tear,0,Math.round(look.y*.8),'accent');
 }
 ctx.restore();
}

function paintMouth(ctx,shape,pose,opacity){
 ctx.save();glow(ctx,opacity,1);
 if(shape==='laugh'||(shape==='cheer'&&!pose)){
  const y=410-frame.y;
  const height=pose&&shape==='laugh'?clamp(.65+pose.open*.68,.87,1.34):1;
  ctx.translate(0,y);ctx.scale(1,height);
  ink(ctx,[[384,415],[404,408],[439,412],[480,412],[521,412],[556,408],[576,415],[573,447],[556,479],[529,502],[501,512],[459,512],[431,502],[404,479],[387,447]],0,-y);
  ctx.shadowBlur=0;
  ink(ctx,[[397,426],[438,426],[480,428],[522,426],[563,426],[559,447],[542,473],[522,488],[500,499],[460,499],[438,488],[418,473],[401,447]],0,-y,'ink');
  ink(ctx,[[412,422],[446,427],[480,427],[514,427],[548,422],[541,441],[527,449],[501,452],[459,452],[433,449],[419,441]],0,-y,'glint');
  ink(ctx,softOval(480,490,30,9),0,-y,'accent');
 }else if(pose){
  const [outside,inside]=mouthLayer(pose);
  ink(ctx,outside);ctx.shadowBlur=0;
  if(inside)ink(ctx,inside,0,0,'ink');
 }else if(shape==='curious'||shape==='sleepy'){
  const sleepy=shape==='sleepy';
  ink(ctx,softOval(480,445,sleepy?26:37,sleepy?31:41));
  ctx.shadowBlur=0;
  ink(ctx,softOval(480,445,sleepy?12:21,sleepy?17:24),0,0,'ink');
 }else {
  const mouth={smile,delighted:grin,hungry:smirk,gloom:frown,thinking:slash,mischief:smirk,sarcastic:smirk,angelic:smile}[shape];
  ink(ctx,mouth);
  if(shape==='hungry')ink(ctx,tongue,8,-4,'accent');
 }
 ctx.restore();
}

export function bindMexFace(canvas,getState){
 const ctx=canvas.getContext('2d');
 const sprite=canvas.parentElement;
 if(!ctx||!sprite)return ()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const started=performance.now();
 let frameId=0,lastPaint=-100,current='smile',source='smile',changedAt=started-300;
 let utteranceLine='',utteranceKey,spokenAt=0,speech=buildMexSpeech('');
 let aimX=0,aimY=0,x=0,y=0;
 const move=event=>{
  const bounds=sprite.getBoundingClientRect();
  if(!bounds.width||!bounds.height)return;
  aimX=clamp(((event.clientX-bounds.left)/bounds.width-.49)*26,-12,12);
  aimY=clamp(((event.clientY-bounds.top)/bounds.height-.24)*17,-7,7);
 };
 const leave=()=>{aimX=0;aimY=0;};
 const paint=t=>{
  frameId=requestAnimationFrame(paint);
  if(t-lastPaint<31||document.hidden||!canvas.getClientRects().length)return;
  const dt=Math.min(80,t-lastPaint);
  lastPaint=t;
  const fromCaller=getState();
  const view=typeof fromCaller==='string'?{expression:fromCaller}:fromCaller??{};
  const next=moods.has(view.expression)?view.expression:'smile';
  if(next!==current){source=current;current=next;changedAt=t;}
  const line=view.line??'';
  if(line!==utteranceLine||view.beat!==utteranceKey){
   utteranceLine=line;utteranceKey=view.beat;speech=buildMexSpeech(line);spokenAt=t;
  }

  const quiet=reduced.matches;
  const changing=quiet?1:eased(clamp((t-changedAt)/165,0,1));
  const talkTime=t-spokenAt;
  const talking=speech.duration>talkTime;
  const beat=quiet?{bright:1}:mexBeat(current,t-changedAt);
  const liveMouth=!quiet&&talking;
  const laughMouth=!quiet&&current==='laugh'&&!talking&&beat.open>0;
  const viseme=liveMouth?mexSpeechAt(speech,talkTime):laughMouth?{open:beat.open,width:.65,round:0}:null;
  const phase=(t-started+(current==='delighted'?300:140))%(current==='delighted'?3650:5150);
  const blink=!quiet&&!['sleepy','laugh','cheer'].includes(current)&&phase<142?Math.sin(phase*Math.PI/142):0;

  const response=1-Math.exp(-dt/88);
  x+=(aimX-x)*response;y+=(aimY-y)*response;
  const look={x:quiet?0:x+(beat.glance??0),y:quiet?0:y+(beat.head??0)};

  ctx.setTransform(canvas.width/frame.width,0,0,canvas.height/frame.height,0,0);
  ctx.clearRect(0,0,frame.width,frame.height);
  ctx.translate(480-frame.x,400-frame.y);
  ctx.translate(2,-8);
  ctx.rotate(-.16);
  ctx.scale(1.34,1.26);
  ctx.translate(frame.x-480,frame.y-400);
  if(changing<1){
   paintEyes(ctx,look,blink,0,1-changing,1,source);
   paintMouth(ctx,source,null,1-changing);
  }
  paintEyes(ctx,look,blink,beat.wink??0,changing,beat.bright,current);
  const mouthMix=liveMouth?eased(clamp(Math.min(talkTime,speech.duration-talkTime)/136,0,1)):laughMouth?1:0;
  if(mouthMix<1)paintMouth(ctx,current,null,changing*(1-mouthMix));
  if(viseme&&mouthMix>0)paintMouth(ctx,current,viseme,mouthMix*changing);
  if(canvas.dataset.expression!==current)canvas.dataset.expression=current;
  const articulation=liveMouth?'speaking':laughMouth?'laughing':'rest';
  if(canvas.dataset.articulation!==articulation)canvas.dataset.articulation=articulation;
 };
 sprite.addEventListener('pointermove',move,{passive:true});
 sprite.addEventListener('pointerleave',leave,{passive:true});
 frameId=requestAnimationFrame(paint);
 return ()=>{cancelAnimationFrame(frameId);sprite.removeEventListener('pointermove',move);sprite.removeEventListener('pointerleave',leave);};
}
