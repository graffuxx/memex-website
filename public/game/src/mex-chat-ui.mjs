import {answerMexChat,mexChatSamples,MEX_CHAT_LIMIT} from '../platform/mex-chat.mjs?v=mex-banter';

const copy={
 en:{title:'Ask Mex',hint:'Game rules, the website and questionable jokes.',duel:'Timer, sound or a joke. No move advice. The timer keeps running.',input:'Ask Mex a question',submit:'Send',hello:'Hey! Need a rule explained or trying to find something?',helloDuel:'I can explain the timer or settings and tell a joke. Your moves are yours.'},
 de:{title:'Frag Mex',hint:'Spielregeln, Website und fragwürdige Witze.',duel:'Timer, Ton oder ein Witz. Keine Zugtipps. Die Zeit läuft weiter.',input:'Frag Mex etwas',submit:'Senden',hello:'Na? Soll ich eine Regel erklären oder suchst du was auf der Seite?',helloDuel:'Ich helfe bei Timer und Einstellungen und erzähle Witze. Deine Züge bleiben deine Sache.'},
};
let panelIndex=0;
function element(tag,className='',content){
 const node=document.createElement(tag);
 if(className)node.className=className;
 if(content)node.textContent=content;
 return node;
}

/** @param {HTMLElement} host @param {{mode?:string,language?:string,compact?:boolean,onAnswer?:(reply:ReturnType<typeof answerMexChat>)=>void,onEscape?:()=>void,onPoke?:(language:string)=>ReturnType<typeof answerMexChat>}} [options] */
export function mountMexChat(host,{mode='duel',language='en',compact=false,onAnswer=()=>{},onEscape,onPoke}={}){
 const site=mode==='site',context=site?'site':'duel';
 let lang=language==='de'?'de':'en',jokeIndex=0;
 const root=element('section','mex-chat'),heading=element('h3','mex-chat-title'),hint=element('p','mex-chat-hint');
 const log=element('div','mex-chat-log'),samples=element('div','mex-chat-samples'),form=element('form','mex-chat-form');
 const input=element('input','mex-chat-input'),submit=element('button','mex-chat-submit');
 const id='mex-chat-'+(++panelIndex);
 heading.id=id;hint.id=id+'-hint';
 root.setAttribute('aria-labelledby',id);log.setAttribute('role','log');log.setAttribute('aria-live','polite');log.setAttribute('aria-relevant','additions');
 input.type='text';input.maxLength=MEX_CHAT_LIMIT;input.autocomplete='off';input.enterKeyHint='send';input.setAttribute('aria-describedby',hint.id);
 submit.type='submit';submit.disabled=true;
 form.append(input,submit);root.append(heading,hint,log,samples,form);host.append(root);

 function say(text,author,link=null,language=lang){
  const item=element('div','mex-chat-message');item.dataset.author=author;
  const speaker=element('span','mex-chat-author',author==='mex'?'Mex':language==='de'?'Du':'You');
  const words=element('p','',text);words.lang=language;item.append(speaker,words);
  if(link&&site){
   const anchor=element('a','mex-chat-link',link.label+' ↗');anchor.setAttribute('href',link.href);item.append(anchor);
  }
  log.append(item);
  while(log.childElementCount>11)log.firstElementChild.remove();
  log.scrollTop=log.scrollHeight;
 }
 function localize(){
  const t=copy[lang];root.lang=lang;
  heading.textContent=t.title;hint.textContent=site?t.hint:t.duel;log.setAttribute('aria-label',t.title);
  input.placeholder=t.input+'…';input.setAttribute('aria-label',t.input);submit.textContent=t.submit;
  const short=lang==='de'?['Timer','Ton','Witz']:['Timer','Sound','Joke'];
  const options=mexChatSamples(context,lang).map((example,index)=>{
   const button=element('button','mex-chat-sample',compact&&!site?short[index]:example);button.type='button';
   if(compact&&!site){button.title=example;button.setAttribute('aria-label',example);}
   button.addEventListener('click',()=>ask(example));return button;
  });
  if(onPoke){
   const poke=element('button','mex-chat-sample',lang==='de'?'Anstupsen':'Poke');
   poke.type='button';
   poke.addEventListener('click',()=>{const reply=onPoke(lang);say(reply.text,'mex');onAnswer(reply);});
   options.push(poke);
  }
  samples.replaceChildren(...options);
 }
 function ask(value){
  const question=value.trim().slice(0,MEX_CHAT_LIMIT);
  if(!question)return;
  // Only the question, trusted mode, locale and local joke counter are passed to the responder.
  const reply=answerMexChat(question,{mode:context,language:lang,jokeIndex});
  if(reply.topic==='joke')jokeIndex++;
  if(reply.lang!==lang){lang=reply.lang;localize();}
  say(question,'you',null,lang);say(reply.text,'mex',reply.link,reply.lang);
  input.value='';submit.disabled=true;
  onAnswer(reply);
 }
 input.addEventListener('input',()=>{submit.disabled=!input.value.trim();});
 root.addEventListener('keydown',event=>{
  // Input, Enter and Escape must not reach duel controls or submission shortcuts.
  event.stopPropagation();
  if(event.key==='Escape'){event.preventDefault();if(onEscape)onEscape();else input.blur();}
 });
 form.addEventListener('submit',event=>{event.preventDefault();ask(input.value);input.focus();});
 localize();say(site?copy[lang].hello:copy[lang].helloDuel,'mex');
 return ()=>root.remove();
}
