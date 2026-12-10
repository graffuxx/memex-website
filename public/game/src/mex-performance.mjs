const REST={open:0,width:0,round:0};
const vowels={
 a:{open:.92,width:.1,round:0},e:{open:.53,width:.79,round:0},
 i:{open:.34,width:1,round:0},o:{open:.8,width:-.53,round:1},u:{open:.55,width:-.67,round:.89},
 ä:{open:.72,width:.72,round:0},ö:{open:.54,width:-.43,round:.82},ü:{open:.42,width:-.4,round:.94},
};
const closed=/[bmp]/u;
const hiss=/[fszvxð]/u;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const smooth=value=>value*value*(3-2*value);
const blend=(a,b,t)=>({
 open:a.open+(b.open-a.open)*t,width:a.width+(b.width-a.width)*t,round:a.round+(b.round-a.round)*t,
});

export function buildMexSpeech(line){
 const text=String(line??'').trim().toLowerCase().slice(0,240);
 const tokens=text.match(/[a-zäöüß]|[.!?…]+|[,;:–—]+|\s+|\d+/gu)??[];
 if(!tokens.some(token=>/[a-zäöüß\d]/u.test(token)))return {duration:0,cues:[]};
 const cues=[];
 let duration=0;
 for(const token of tokens){
  const vowel=vowels[token];
  let shape=REST,weight=1;
  if(vowel){shape=vowel;weight=1.5;}
  else if(/^[.!?…]/u.test(token)){weight=3.0;}
  else if(/^[,;:–—]/u.test(token)){weight=2.1;}
  else if(/^\s/u.test(token)){weight=.85;}
  else if(closed.test(token)){weight=.68;}
  else if(hiss.test(token)){shape={open:.19,width:.65,round:0};weight=.95;}
  else {shape={open:.39,width:.19,round:.1};weight=.92;}
  cues.push({start:duration,shape,pause:shape===REST});
  duration+=weight*61;
 }
 cues.push({start:duration,shape:REST,pause:true});
 const pace=clamp(duration,570,5100)/duration;
 for(const cue of cues)cue.start*=pace;
 return {duration:duration*pace+120,cues};
}

export function mexSpeechAt(speech,elapsed){
 if(!speech?.cues.length||elapsed<0||elapsed>=speech.duration)return REST;
 const {cues}=speech;
 let i=0;
 while(i+1<cues.length&&cues[i+1].start<=elapsed)i++;
 const cue=cues[i],previous=cues[i-1]?.shape??REST;
 const span=(cues[i+1]?.start??speech.duration)-cue.start;
 const time=elapsed-cue.start;
 const transition=Math.min(49,span*.7);
 const pose=blend(previous,cue.shape,smooth(clamp(time/Math.max(1,transition),0,1)));
 return {...pose,pause:cue.pause&&pose.open<.06};
}

// Glances and winks are visual-only and deliberately never depend on game state.
export function mexBeat(expression,elapsed){
 const t=Math.max(0,elapsed);
 if(expression==='laugh'){
  if(t>1460)return {open:0,head:0,bright:1};
  const bounce=Math.pow(Math.max(0,Math.sin(t/86)),1.6);
  const fade=1-t/1460;
  return {open:.38+.57*bounce*fade,head:4*bounce*fade,bright:1+.16*bounce*fade};
 }
 if(expression==='mischief'){
  const wink=t>640&&t<930?Math.sin((t-640)/290*Math.PI):0;
  return {wink,glance:t<1060?Math.sin(t/1060*Math.PI)*18:0,head:0,bright:1+.12*wink};
 }
 if(expression==='sarcastic'){
  const glance=Math.sin(clamp((t-150)/760,0,1)*Math.PI)*-16;
  return {glance,head:0,bright:1};
 }
 if(expression==='angelic'){
  const lift=Math.sin(clamp(t/690,0,1)*Math.PI);
  return {glance:0,head:-5*lift,bright:1+.18*lift};
 }
 return {open:0,head:0,bright:1};
}
