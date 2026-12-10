'use client';
import {useEffect,useRef} from 'react';
import {mountMexChat} from '../../../public/game/src/mex-chat-ui.mjs';
import '../../../public/game/mex.css';

type Reply={topic:string;text:string;expression:string;lang:string};
export default function MexChatPanel({mode='site',language='en',onAnswer}:{mode?:'site'|'duel';language?:'de'|'en';onAnswer?:(reply:Reply)=>void}){
 const host=useRef<HTMLDivElement>(null),callback=useRef(onAnswer);
 callback.current=onAnswer;
 useEffect(()=>{
  if(!host.current)return;
  return mountMexChat(host.current,{mode,language,onAnswer:(reply:Reply)=>callback.current?.(reply)});
 },[mode,language]);
 return <div ref={host}/>;
}
