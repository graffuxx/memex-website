'use client';

import {useRef,useState,type FormEvent} from 'react';
import {SUPPORTER_SELLER} from '../../../public/game/platform/supporter-withdrawal.mjs';

type Receipt={confirmation:string;emailSent:boolean};

export default function SupporterWithdrawal({product="supporter"}:{product?:"supporter"|"shards"}){
 const pending=useRef(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState<Receipt|null>(null);

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(pending.current)return;
  const fields=new FormData(event.currentTarget);
  pending.current=true;
  setBusy(true);
  setError('');
  try{
   const response=await fetch(product==='shards'?'/api/shop/paypal/withdraw':'/api/support/checkout/withdraw',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({reference:fields.get('reference'),fullName:fields.get('fullName'),email:fields.get('email')})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Der Widerruf konnte nicht übermittelt werden.');
   setReceipt(result);
  }catch(cause){
   setError(cause instanceof Error?cause.message:'Der Widerruf konnte nicht übermittelt werden.');
  }finally{
   pending.current=false;
   setBusy(false);
  }
 }

 return <>
  {receipt&&<div className="supporter-withdrawal-receipt" role="status">
   <p><strong>Dein Widerruf ist eingegangen.</strong></p>
   <pre>{receipt.confirmation}</pre>
   <p>{receipt.emailSent?'Die Eingangsbestätigung wurde per E-Mail versandt.':
    'Der Widerruf ist gespeichert. Du kannst den Versand der Bestätigung unten erneut anstoßen.'}</p>
  </div>}
  {!receipt?.emailSent&&<form onSubmit={submit}>
   <label>Vor- und Nachname<input name="fullName" autoComplete="name" minLength={2} maxLength={120} required/></label>
   <label>Bestellreferenz oder PayPal-Transaktionscode<input name="reference" autoComplete="off" minLength={10} maxLength={40} required/></label>
   <label>E-Mail-Adresse deines Spieleraccounts<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
   <p>Mit der Bestätigung widerrufst du den Vertrag für diese Bestellung. Die Eingangsbestätigung wird über Resend an deine Konto-E-Mail-Adresse geschickt.</p>
   <button className="button gold" disabled={busy} type="submit">
    {busy?'Wird gesendet…':receipt?'Bestätigung erneut senden':'Widerruf bestätigen'}
   </button>
   {error&&<p className="alpha-booster-error" role="alert">{error} Du erreichst uns auch per <a href={'mailto:'+SUPPORTER_SELLER.email}>E-Mail</a>.</p>}
  </form>}
 </>;
}
