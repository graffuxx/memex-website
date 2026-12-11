'use client';
import {useEffect,useRef} from 'react';
import {bindMexPixelPet,PIXEL_PET_SIZE} from '../../../public/game/src/mex-pixel-pet.mjs';
import '../../../public/game/mex.css';
import './mex-portal.css';

export default function MexPortrait({expression='smile',line='',beat=0}:{expression?:string;line?:string;beat?:number}){
 const canvas=useRef<HTMLCanvasElement>(null),current=useRef({expression,line,beat});
 current.current={expression,line,beat};
 useEffect(()=>{if(canvas.current)return bindMexPixelPet(canvas.current,()=>current.current);},[]);
 return <span className="mex-portrait mex-pixel-portrait" role="img" aria-label="Mex">
  <canvas className="mex-pixel-sprite" width={PIXEL_PET_SIZE} height={PIXEL_PET_SIZE} ref={canvas} aria-hidden="true"/>
 </span>;
}
