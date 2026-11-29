'use client';
import {useEffect,useRef,useState} from 'react';
import {PayPalButtons,PayPalScriptProvider} from '@paypal/react-paypal-js';
import {supabase} from '@/lib/supabaseClient';
import usePlayerCollection from './usePlayerCollection';
import {SHARD_PACKS81,euro81,SHARD_DELIVERY_CONFIRMATION,SHARD_DELIVERY_CONFIRMATION_VERSION} from '../../../public/game/platform/shard-packs81.mjs';
import {OPENED_BOOSTER_POLICY,SHARD_WITHDRAWAL_PATH} from '../../../public/game/platform/supporter-withdrawal.mjs';
import './shop-catalog81.css';
import PlayerPortrait85 from './PlayerPortrait85';
import {DEFAULT_IDENTITY85,FRAMES85,xpAtLevel85} from '../../../public/game/platform/identity85.mjs';
export type ShopCategory81='boosters'|'shards'|'arenas'|'frames'|'portraits'|'stickers';
type Pack=typeof SHARD_PACKS81[number];
type Config={enabled:boolean;environment:'sandbox'|'live';clientId:string|null;canRestore?:boolean};
type Purchase={requestId:string;productId:string;id?:string;orderId?:string};
type Order={id:string;request_id:string;product_id:string;shards:number;cents:number;status:string;paypal_order_id:string|null;created_at:string};
const key=(user:string,mode:string)=>`duelverse.shard-purchase81:${mode}:${user}`;
const SHOP_TABS = [
 ['boosters','Boosters'],
 ['stickers','Stickers'],
 ['portraits','Portraits'],
 ['arenas','Arena skins'],
 ['frames','Frames'],
 ['shards','Buy Shards']
] as const;
export function ShopTabs81({category,onChange}:{category:ShopCategory81;onChange:(c:ShopCategory81)=>void}){
 return <nav className="shop-tabs81" aria-label="Shop categories">
  {SHOP_TABS.map(([id,label])=><button type="button" key={id}
   className={id==='shards'?'shop-tab-shards81':undefined}
   aria-current={category===id?'page':undefined}
   onClick={()=>onChange(id)}>{label}</button>)}
 </nav>;
}
export function FramePreview85(){return <section className="identity-shop85"><div className="shop-intro81"><h2>Player frames</h2><p>Level-reward frames are earned by playing.</p></div><div className="identity-shop-preview85">{['pepe','doge','gigachad'].map((id,i)=>{const f=FRAMES85[[0,3,4][i]];return <div key={id}><PlayerPortrait85 identity={{...DEFAULT_IDENTITY85,avatarId:id,frameId:f.id,xp:xpAtLevel85(f.level)}} size={170}/><span>{f.name}</span><small>Level {f.level}</small></div>;})}</div><a className="button glass" href="/account/private/profile?tab=frames">Open profile customization</a></section>;}
export function ArenaSkins81(){return <div className="arena-catalog81"><div className="shop-intro81"><span className="alpha-eyebrow">Make it your battleground</span><h2>Arena skins</h2><p>Concept previews · Not yet available for purchase.</p></div><div className="arena-grid81">{[['cosmos','Astral Ruins'],['lava','Emberfall'],['city','Midnight Citadel']].map(([image,title])=><article className="arena-concept81" key={image}><img src={`/game/assets/arenas/illustrated-v67/${image}.webp`} alt={`${title} arena concept`} loading="lazy"/><div><span>Coming soon · Concept</span><h3>{title}</h3></div></article>)}</div></div>;}
function ShardIcon({tier}:{tier:number}){return <svg className="shard-icon81" viewBox="0 0 160 140" aria-hidden="true"><defs><linearGradient id={`shard81-${tier}`} x2="1" y2="1"><stop stopColor="#fff1b2"/><stop offset=".5" stopColor="#efb85d"/><stop offset="1" stopColor="#85502a"/></linearGradient></defs>{Array.from({length:tier+1},(_,i)=><g key={i} transform={`translate(${(i-tier/2)*34},${i%2*12}) rotate(${(i-tier/2)*14},80,80)`}><path d="M80 14 103 49 98 101 80 125 62 101 57 49Z" fill={`url(#shard81-${tier})`} stroke="#fce8a6" strokeWidth="2"/><path d="m80 14-3 41 3 70 18-24-21-46 26-6M57 49l20 6-15 46" fill="none" stroke="#774523" strokeOpacity=".65"/></g>)}</svg>;}
export function ShardShop81(){
 const {ready,userId,player,refresh}=usePlayerCollection();
 const [config,setConfig]=useState<Config|null>(null),[selected,setSelected]=useState<Pack|null>(null),[pending,setPending]=useState<Purchase|null>(null),[orders,setOrders]=useState<Order[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [deliveryConfirmed,setDeliveryConfirmed]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),activeUser=useRef(userId),generation=useRef(0),requestRef=useRef<Purchase|null>(null),lock=useRef(false);activeUser.current=userId;
 const mode=config?.environment??'sandbox';
 async function api(path:string,body?:unknown){const {data:{session}}=await supabase.auth.getSession();if(!session||session.user.id!==activeUser.current)throw Error('Please sign in again.');const res=await fetch('/api/shop/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+session.access_token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});const result=await res.json();if(!res.ok)throw Error(result.error||'Payment could not be confirmed.');return result;}
 useEffect(()=>{let alive=true;if(!ready)return;supabase.auth.getSession().then(({data:{session}})=>fetch('/api/shop/config',{cache:'no-store',headers:session?{Authorization:'Bearer '+session.access_token}:{}})).then(r=>{if(!r.ok)throw Error();return r.json();}).then(c=>{if(alive)setConfig(c);}).catch(()=>{if(alive)setError('The payment service could not be loaded. Please refresh.');});return()=>{alive=false;};},[ready,userId]);
 useEffect(()=>{const ticket=++generation.current;setSelected(null);setDeliveryConfirmed(false);setPending(null);requestRef.current=null;setOrders([]);setMessage('');setError('');setBusy(false);lock.current=false;if(!userId||!config)return;try{const raw=localStorage.getItem(key(userId,mode));if(raw){const p=JSON.parse(raw);if(typeof p.requestId==='string'&&SHARD_PACKS81.some(x=>x.id===p.productId)){setPending(p);requestRef.current=p;}}}catch{}if(config.enabled||config.canRestore)api('orders').then(r=>{if(ticket===generation.current)setOrders(r.orders);}).catch(()=>{});return()=>{generation.current++;};
 // Refreshing balances does not discard an unfinished purchase.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[userId,config,mode]);
 useEffect(()=>{if(selected)dialog.current?.showModal();else dialog.current?.close();},[selected]);
 function remember(p:Purchase){if(!userId)throw Error('Sign in first.');localStorage.setItem(key(userId,mode),JSON.stringify(p));requestRef.current=p;setPending(p);}
 function select(pack:Pack){setError('');setMessage('');setDeliveryConfirmed(false);if(pending&&pending.productId!==pack.id){setError('Finish or cancel the pending PayPal checkout before choosing another package.');return;}setSelected(pack);}
 async function create(){
  if(!selected||!userId)throw Error('Choose a package.');
  if(mode==='live'&&!deliveryConfirmed)throw Error('Bitte bestätige die sofortige Shard-Gutschrift.');
  const owner=userId,ticket=generation.current;
  const p=requestRef.current??{requestId:crypto.randomUUID(),productId:selected.id};
  const delivery=mode==='live'?{deliveryConfirmation:SHARD_DELIVERY_CONFIRMATION_VERSION}:{};
  remember(p);
  try{
   const r=await api('paypal/create',{...p,...delivery});
   if(owner!==activeUser.current||ticket!==generation.current)throw Error('The signed-in account changed.');
   remember({...p,id:r.id,orderId:r.orderId});
   return r.orderId as string;
  }catch(e){
   if(ticket===generation.current)setError(e instanceof Error?e.message:'Checkout could not start.');
   throw e;
  }
 }
 async function capture(p:Purchase){if(lock.current||!p.id||!p.orderId)return;const owner=userId,ticket=generation.current;lock.current=true;setBusy(true);setError('');try{const result=await api('paypal/capture',{id:p.id,orderId:p.orderId});if(owner!==activeUser.current||ticket!==generation.current)return;if(result.status!=='completed')throw Error('This payment has been refunded or reversed.');localStorage.removeItem(key(owner!,mode));requestRef.current=null;setPending(null);setSelected(null);setMessage(result.sandbox?'Test payment completed. No real money was charged and no playable Shards were credited.':result.replayed?'Payment already confirmed. Your balance is up to date.':`${result.credited} Shards added to your account.`);await refresh();const rows=await api('orders');if(ticket===generation.current)setOrders(rows.orders);}catch(e){if(ticket===generation.current)setError(e instanceof Error?e.message:'Payment could not be confirmed. Restore it before paying again.');}finally{if(ticket===generation.current){setBusy(false);lock.current=false;}}}
 function cancel(){if(busy)return;setSelected(null);setMessage('Checkout closed. No new payment was requested.');}
 function paypalCancelled(){if(!userId||busy)return;localStorage.removeItem(key(userId,mode));requestRef.current=null;setPending(null);setSelected(null);setMessage('PayPal checkout cancelled.');}
 const canBuy=Boolean(ready&&userId&&player&&config?.enabled);
 const canRestore=Boolean(userId&&player&&(config?.enabled||config?.canRestore));
 return <div className="shard-shop81"><div className="shop-intro81"><span className="alpha-eyebrow">More cards. More possibilities.</span><h2>Choose your Shards</h2><p>150 Shards = one Alpha Booster · One-time purchase.</p><a href={SHARD_WITHDRAWAL_PATH} className="button glass" lang="de">Vertrag widerrufen</a></div>{config?.enabled&&mode==='sandbox'&&<p className="shop-test81" role="status">Payment test · Sandbox only. No real money or playable Shards.</p>}{error&&<p role="alert" className="alpha-booster-error">{error}</p>}{message&&<p className="player-note" role="status">{message}</p>}{pending&&<div className="shop-pending81"><span>Unfinished checkout. Continue the same purchase to avoid paying twice.</span><button className="button glass" disabled={busy||!canBuy} onClick={()=>select(SHARD_PACKS81.find(p=>p.id===pending.productId)!)}>Continue checkout</button>{pending.id&&pending.orderId&&<button className="button glass" disabled={busy||!canRestore} onClick={()=>void capture(pending)}>{busy?'Checking…':'Check payment'}</button>}</div>}
 <div className="shard-grid81">{SHARD_PACKS81.map((pack,i)=><article className={`shard-pack81 ${i===1?'is-featured':''}`} key={pack.id}>{i===1&&<span className="shard-ribbon81">A little extra chaos</span>}<ShardIcon tier={i+1}/><h3>{pack.shards.toLocaleString('en-US')} <span>Shards</span></h3><p>{pack.boosters} {pack.boosters===1?'booster':'boosters'}{pack.shards%150?` + ${pack.shards%150} Shards`:''}</p><strong className="shard-price81">{euro81(pack.cents)}</strong>{ready&&!userId?<a className="button gold" href="/account">Sign in to buy</a>:<button className="button gold" disabled={!canBuy||busy||Boolean(pending&&pending.productId!==pack.id)} onClick={()=>select(pack)}>{!config?'Loading…':config.enabled?'Buy with PayPal':'Available soon'}</button>}</article>)}</div>
 <p className="shop-fine81">Shards are in-game currency for MemeX Duelverse. No cash value. {config&&!config.enabled?'PayPal checkout is being prepared.':''}</p>
 {canRestore&&<details className="shop-orders81"><summary>Your Shard purchases</summary>{orders.length?<ul>{orders.map(o=><li key={o.id}><span>{o.shards} Shards <small>{new Date(o.created_at).toLocaleDateString('en-GB')}</small></span><span>{euro81(o.cents)} <small>{o.status.replaceAll('_',' ')}</small></span>{mode==='live'&&o.status==='completed'&&<small>Order {o.id}</small>}{o.status==='created'&&o.paypal_order_id&&<button className="button glass" disabled={busy} onClick={()=>void capture({requestId:o.request_id,productId:o.product_id,id:o.id,orderId:o.paypal_order_id!})}>Check payment</button>}</li>)}</ul>:<p>No purchases yet.</p>}</details>}
 <dialog ref={dialog} className="card-trade-dialog shard-dialog81" aria-labelledby="shardTitle81" onCancel={e=>{e.preventDefault();cancel();}}><button className="shard-close81" aria-label="Close checkout" disabled={busy} onClick={cancel}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></button><h2 id="shardTitle81">{selected?.shards} Shards</h2><p>{selected&&euro81(selected.cents)} · One-time payment</p>{mode==='sandbox'?<p className="shop-test81">Sandbox test. No real money. No playable Shards.</p>:<>
 <p>Digital in-game currency for your MemeX account. Delivered after PayPal confirms payment.</p>
 <p className="shop-fine81"><a href="/impressum" target="_blank" rel="noreferrer">Seller and contact</a> · <a lang="de" href={SHARD_WITHDRAWAL_PATH} target="_blank" rel="noreferrer">Widerrufsbelehrung</a></p>
 <p lang="de" className="shop-fine81">{OPENED_BOOSTER_POLICY}</p></>}{error&&<p role="alert" className="alpha-booster-error">{error}</p>}{busy&&<p role="status">Confirming your payment… Please keep this window open.</p>}
 {selected&&mode==='live'&&<div className="shard-delivery81" lang="de">
  <label>
   <input type="checkbox" checked={deliveryConfirmed} disabled={busy} aria-describedby="shard-delivery-rights81"
    onChange={event=>setDeliveryConfirmed(event.target.checked)}/>
   <span>{SHARD_DELIVERY_CONFIRMATION}</span>
  </label>
  <p id="shard-delivery-rights81">Für ungenutzte Shards gilt die <a href={SHARD_WITHDRAWAL_PATH} target="_blank" rel="noreferrer">Widerrufsbelehrung</a>.</p>
 </div>}
 {selected&&canBuy&&config?.clientId&&<PayPalScriptProvider options={{clientId:config.clientId,environment:mode==='live'?'production':'sandbox',currency:'EUR',intent:'capture',components:'buttons',disableFunding:'card,credit,paylater,venmo'}}><PayPalButtons fundingSource="paypal" disabled={busy||(mode==='live'&&!deliveryConfirmed)} forceReRender={[selected.id,userId]} style={{layout:'vertical',label:'pay',shape:'rect'}} createOrder={create} onApprove={async data=>{const p=requestRef.current;if(!p||data.orderID!==p.orderId){setError('The payment does not match this checkout.');return;}await capture(p);}} onCancel={paypalCancelled} onError={()=>setError('PayPal could not complete checkout. Use Check payment before paying again.')}/></PayPalScriptProvider>}{mode==='sandbox'&&<p className="shop-fine81">The confirmation is for a sandbox payment only.</p>}</dialog></div>;
}
