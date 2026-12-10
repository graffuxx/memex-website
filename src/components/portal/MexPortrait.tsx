'use client';
import {useEffect,useRef} from 'react';
import {bindMexFace} from '../../../public/game/src/mex-face.mjs';
import {MEX_ART} from '../../../public/game/platform/mex-presenter.mjs';
import '../../../public/game/mex.css';
import './mex-portal.css';

export default function MexPortrait({expression='smile',line='',beat=0}:{expression?:string;line?:string;beat?:number}){
 const canvas=useRef<HTMLCanvasElement>(null),current=useRef({expression,line,beat});
 current.current={expression,line,beat};
 useEffect(()=>{if(canvas.current)return bindMexFace(canvas.current,()=>current.current);},[]);
 return <span className="mex-portrait mex-motion" data-face={expression}>
  <img className="mex-shell" src={MEX_ART} alt="Mex"/>
  <span className="mex-nebula" aria-hidden="true"/>
  <canvas className="mex-face" width={440} height={328} ref={canvas} aria-hidden="true"/>
 </span>;
}
