'use client';

import {useEffect,useRef,useState} from 'react';
import {supabase} from '@/lib/supabaseClient';

const guestKey='duelverse.mex.tutorial-comments.v1';
export function useMexTutorialComments(){
 const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const current=useRef({account:false,alive:false,busy:true,revision:0});
 useEffect(()=>{
  const state=current.current;
  state.alive=true;
  const revision=++state.revision;
  async function load(){
   try{
    const {data:{session},error}=await supabase.auth.getSession();
    if(error)throw error;
    if(!state.alive||revision!==state.revision)return;
    state.account=Boolean(session);
    if(session){
     const {data,error}=await supabase.rpc('dv_mex_account');
     if(error)throw error;
     if(state.alive&&revision===state.revision)setEnabled(data?.commentsEnabled===true);
    }else{
     let on=true;
     try{on=localStorage.getItem(guestKey)!=='off';}catch{}
     setEnabled(on);
    }
   }catch{
    if(state.alive&&revision===state.revision)setError('Could not read the comment preference. Comments are off.');
   }finally{
    if(state.alive&&revision===state.revision){state.busy=false;setBusy(false);}
   }
  }
  void load();
  return()=>{state.alive=false;state.revision++;};
 },[]);
 async function toggle(next:boolean){
  const state=current.current;
  if(state.busy||!state.alive)return;
  state.busy=true;setBusy(true);setError('');setEnabled(next);
  const revision=state.revision;
  try{
   if(state.account){
    const {data,error}=await supabase.rpc('dv_mex_account',{p_action:'comments',p_comments:next});
    if(error)throw error;
    if(state.alive&&revision===state.revision)setEnabled(data?.commentsEnabled===true);
   }else{
    try{localStorage.setItem(guestKey,next?'on':'off');}catch{}
   }
  }catch{
   if(state.alive&&revision===state.revision){
    setEnabled(false);setError('Could not save your preference. Comments are off for this tutorial.');
   }
  }finally{
   if(state.alive&&revision===state.revision){state.busy=false;setBusy(false);}
  }
 }
 return {enabled,busy,error,toggle};
}
