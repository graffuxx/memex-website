import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {PGlite} from '@electric-sql/pglite';
import {createPaymentHandler81} from '../server/payments/handler81.mjs';import {SHARD_PACKS81,moneyCents81,SHARD_DELIVERY_CONFIRMATION,SHARD_DELIVERY_CONFIRMATION_VERSION} from '../public/game/platform/shard-packs81.mjs';
const uid='81818181-8181-4181-8181-818181818181',other='82828282-8282-4282-8282-828282828282',reqid='81818181-0000-4000-8000-000000000001';
test('approved package prices and strict decimal receipt parsing',()=>{assert.deepEqual(SHARD_PACKS81.map(p=>[p.shards,p.cents]),[[150,199],[800,999],[1800,1999]]);for(const n of ['1.9','1e2','-1.00','NaN',1.99,null])assert.equal(moneyCents81(n),null);assert.equal(moneyCents81('1.99'),199);});
test('database: isolated sandbox, atomic/idempotent real fulfillment, ownership, receipt checks, refund and spent-currency recovery',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,email text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;`);
 for(const f of (await fs.readdir(new URL('../supabase/migrations/',import.meta.url))).filter(f=>f.endsWith('.sql')).sort())await db.exec(await fs.readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 await db.query('insert into auth.users(id,email_confirmed_at,email) values($1,now(),$2),($3,now(),$4)',[uid,'test-buyer@example.test',other,'test-other@example.test']);for(const u of [uid,other]){await db.exec(`set role authenticated;set request.jwt.claim.sub='${u}'`);await db.query('select dv_initialize_account()');await db.exec('reset role');}
 const rpc=async(name,args)=>Object.values((await db.query(`select ${name}(${args.map((_,i)=>'$'+(i+1)).join(',')})`,args)).rows[0])[0];
 const order=async(id,mode='live',product='shards-150')=>rpc('dv_prepare_shard_order81',[uid,id,product,mode]);
 const balance=async()=>Number((await db.query('select premium from dv_wallets where user_id=$1',[uid])).rows[0].premium);
 let a=await order(reqid,'sandbox');assert.equal((await order(reqid,'sandbox')).id,a.id);await assert.rejects(order(reqid,'sandbox','shards-800'),/already used/);
 await rpc('dv_attach_paypal_order81',[uid,a.id,'SANDBOXORDER001']);await assert.rejects(rpc('dv_attach_paypal_order81',[other,a.id,'FOREIGNORDER01']),/Invalid payment/);
 const fulfill=(o,provider,capture,mode='live',cents=o.cents)=>rpc('dv_complete_shard_order81',[uid,o.id,provider,capture,cents,'EUR',mode]);
 await assert.rejects(fulfill(a,'SANDBOXORDER001','SANDBOXCAPTURE01','live'),/mismatch/);await assert.rejects(fulfill(a,'SANDBOXORDER001','SANDBOXCAPTURE01','sandbox',99),/mismatch/);
 await fulfill(a,'SANDBOXORDER001','SANDBOXCAPTURE01','sandbox');assert.equal(await balance(),0);
 let b=await order('81818181-0000-4000-8000-000000000002');await rpc('dv_attach_paypal_order81',[uid,b.id,'LIVEORDER000001']);
 await Promise.all(Array.from({length:5},()=>fulfill(b,'LIVEORDER000001','LIVECAPTURE00001')));assert.equal(await balance(),150);assert.equal((await db.query("select count(*)::int n from dv_reward_ledger where event_key like 'paypal81:%'")).rows[0].n,1);
 await assert.rejects(fulfill(b,'LIVEORDER000001','LIVECAPTURE00002'),/already assigned/);
 const request=await rpc('dv_submit_shard_withdrawal81',[b.id,'Test Buyer','test-buyer@example.test']);
 assert.equal(request.orderId,b.id);
 assert.deepEqual(await rpc('dv_submit_shard_withdrawal81',['LIVECAPTURE00001','Test Buyer','test-buyer@example.test']),request);
 assert.equal(await rpc('dv_submit_shard_withdrawal81',[a.id,'Test Buyer','test-buyer@example.test']),null);
 assert.equal(await rpc('dv_submit_shard_withdrawal81',[b.id,'Test Other','test-other@example.test']),null);
 assert.equal(await balance(),150);
 await rpc('dv_mark_shard_confirmation_sent81',['withdrawal',request.reference]);
 assert.ok((await rpc('dv_submit_shard_withdrawal81',[b.id,'Test Buyer','test-buyer@example.test'])).sentAt);
 await db.exec(`set role authenticated;set request.jwt.claim.sub='${uid}'`);
 const booster=await rpc('dv_buy_alpha_booster',[crypto.randomUUID(),'shards']);
 await rpc('dv_reveal_booster_card',[booster,1]);
 await db.exec('reset role;');
 assert.equal(await balance(),0);
 await rpc('dv_adjust_shard_payment81',['LIVECAPTURE00001','refund:REFUND00001','refund',199]);assert.equal(await balance(),0);assert.equal(Number((await db.query('select shards from dv_shard_debt81')).rows[0].shards),150);
 assert.equal((await rpc('dv_adjust_shard_payment81',['LIVECAPTURE00001','refund:REFUND00001','refund',199])).replayed,true);
 // Reordered reversal/refund never revokes twice, and replay does not resurrect a refunded order.
 assert.equal((await rpc('dv_adjust_shard_payment81',['LIVECAPTURE00001','reversal:EVENT0001','reversal',199])).revoked,0);assert.equal((await fulfill(b,'LIVEORDER000001','LIVECAPTURE00001')).status,'reversed');
 let c=await order('81818181-0000-4000-8000-000000000003');await rpc('dv_attach_paypal_order81',[uid,c.id,'LIVEORDER000003']);assert.equal((await fulfill(c,'LIVEORDER000003','LIVECAPTURE00003')).credited,0);assert.equal(await balance(),0);
 await rpc('dv_adjust_shard_payment81',['LIVECAPTURE00003','refund:REFUND00003','refund',100]);assert.equal(await balance(),0);assert.equal(Number((await db.query('select shards from dv_shard_debt81')).rows[0].shards),76);
 // Confirm a live delivery once per order and use that order for all three package sizes.
 const confirm=(requestId,product,version=SHARD_DELIVERY_CONFIRMATION_VERSION)=>
  rpc('dv_prepare_shard_order_with_delivery81',[other,requestId,product,version]);
 await assert.rejects(confirm(crypto.randomUUID(),'shards-150','stale'),/current delivery confirmation/);
 for(const [i,pack] of SHARD_PACKS81.entries()){
  const requestId=crypto.randomUUID();
  const current=await confirm(requestId,pack.id);
  assert.equal(current.delivery_confirmation_version,SHARD_DELIVERY_CONFIRMATION_VERSION);
  assert.ok(current.delivery_confirmed_at);
  assert.equal((await confirm(requestId,pack.id)).delivery_confirmed_at,current.delivery_confirmed_at);
  const payer='OTHERLIVEORDER'+i,capture='OTHERLIVECAPTURE'+i;
  await rpc('dv_attach_paypal_order81',[other,current.id,payer]);
  const credit=await rpc('dv_complete_shard_order81',[other,current.id,payer,capture,pack.cents,'EUR','live']);
  assert.equal(credit.credited,pack.shards);
  const retry=await rpc('dv_complete_shard_order81',[other,current.id,payer,capture,pack.cents,'EUR','live']);
  assert.equal(retry.credited,0);
 }
 assert.equal(Number((await db.query('select premium from dv_wallets where user_id=$1',[other])).rows[0].premium),2750);
 for(const role of ['anon','authenticated']){await db.exec('reset role;set role '+role);await assert.rejects(order('81818181-0000-4000-8000-000000000004'),/permission denied/);await assert.rejects(db.query('update dv_wallets set premium=9999'),/permission denied/);await assert.rejects(db.query('select * from dv_shard_debt81'),/permission denied/);}
 await db.exec(`reset role;set role authenticated;set request.jwt.claim.sub='${other}'`);assert.equal((await db.query('select * from dv_shard_orders81')).rows.length,3);
 await assert.rejects(rpc('dv_submit_shard_withdrawal81',[b.id,'Test Other','test-other@example.test']),/permission denied/);
 await assert.rejects(confirm(crypto.randomUUID(),'shards-150'),/permission denied/);
 }finally{await db.close();}
});
function fixture({mode='sandbox',disabled=false,receiptChange,authUser=uid,dbFailure=false,signature='SUCCESS',mailAvailable=true}={}){
 const order={id:reqid,user_id:uid,product_id:'shards-150',request_id:reqid,environment:mode,cents:199,shards:150,currency:'EUR',paypal_order_id:'PAYPALORDER00001',capture_request_id:other,...(mode==='live'?{delivery_confirmation_version:SHARD_DELIVERY_CONFIRMATION_VERSION,delivery_confirmed_at:'2026-11-29T11:59:00Z'}:{})};let state='APPROVED',captures=0,credits=0;const calls=[];let emailSent=false;
 const receipt=()=>{const r={id:order.paypal_order_id,intent:'CAPTURE',status:state,purchase_units:[{reference_id:order.id,custom_id:order.id,invoice_id:'DV-'+order.id,payee:{merchant_id:'MERCHANT001'},amount:{currency_code:'EUR',value:'1.99'},payments:{captures:[{id:'PAYPALCAPTURE001',status:'COMPLETED',final_capture:true,amount:{currency_code:'EUR',value:'1.99'}}]}}]};receiptChange?.(r);return r;};
 const envs={PAYPAL_ENV:mode,PAYPAL_CLIENT_ID:'test-public-client',PAYPAL_CLIENT_SECRET:'private-test-secret',PAYPAL_MERCHANT_ID:'MERCHANT001',PAYPAL_WEBHOOK_ID:'WEBHOOK001',SUPABASE_SERVICE_ROLE_KEY:'private-test-service',DV_SHARD_PAYMENTS_ENABLED:disabled?'false':'true',SUPPORTER_RESEND_API_KEY:mailAvailable?'test-mail-key':undefined,SUPPORTER_MAIL_FROM:'meme@example.test'};
 for(const field of ['CLIENT_ID','CLIENT_SECRET','MERCHANT_ID','WEBHOOK_ID'])envs['PAYPAL_SANDBOX_'+field]=envs['PAYPAL_'+field];envs.DV_SHARD_SANDBOX_USER_ID=uid;
 const fetcher=async(url,opts={})=>{calls.push({url,opts});const ok=d=>new Response(JSON.stringify(d),{status:200});if(url.endsWith('/auth/v1/user'))return ok({id:authUser,email_confirmed_at:'2026-11-20',is_anonymous:false});if(url.endsWith('/v1/oauth2/token'))return ok({access_token:'provider-token'});if(url.includes('verify-webhook-signature'))return ok({verification_status:signature});if(url.endsWith('/rpc/dv_shard_receipt_contact81'))return ok({email:'test-buyer@example.test',completedAt:'2026-11-29T12:00:00Z',sentAt:emailSent?'2026-11-29T12:01:00Z':null});if(url.endsWith('/rpc/dv_mark_shard_confirmation_sent81')){emailSent=true;return ok(null);}if(url==='https://api.resend.com/emails')return ok({id:'test-mail'});if(url.includes('/rest/v1/dv_shard_orders81'))return ok(url.includes('user_id=eq.'+other)?[]:[order]);if(url.endsWith('/rpc/dv_prepare_shard_order_with_delivery81'))return ok({...order,paypal_order_id:null});
 if(url.endsWith('/rpc/dv_attach_paypal_order81'))return ok(order);
 if(url.endsWith('/v2/checkout/orders')&&opts.method==='POST')return ok({id:order.paypal_order_id});
 if(url.endsWith('/rpc/dv_prepare_shard_order81'))return ok(order);if(url.endsWith('/rpc/dv_complete_shard_order81')){if(dbFailure)return new Response('{}',{status:500});credits++;return ok({id:order.id,status:'completed',sandbox:mode==='sandbox',credited:mode==='sandbox'?0:150});}if(url.endsWith('/capture')){captures++;state='COMPLETED';return ok(receipt());}if(url.includes('/v2/checkout/orders/'))return ok(receipt());throw Error('Unexpected mock request: '+url);};
 const handle=createPaymentHandler81({env:n=>envs[n],fetcher});const call=(op,body,headers={})=>handle(new Request('https://www.memexduelverse.com/api/shop/'+op,{method:body?'POST':'GET',headers:{Authorization:'Bearer verified-test',Origin:'https://www.memexduelverse.com',...headers},...(body?{body:JSON.stringify(body)}:{})}),op);
 return {call,calls,stats:()=>({captures,credits}),order};
}
test('server verifies amount, merchant, owned order and origin before capture or credit',async()=>{
 for(const change of [r=>r.purchase_units[0].amount.value='0.01',r=>r.purchase_units[0].payee.merchant_id='ATTACKER',r=>r.purchase_units[0].custom_id=other,r=>r.purchase_units[0].amount.currency_code='USD']){const f=fixture({receiptChange:change}),r=await f.call('capture',{id:reqid,orderId:f.order.paypal_order_id});assert.equal(r.status,409);assert.deepEqual(f.stats(),{captures:0,credits:0});}
 const foreign=fixture({authUser:other,mode:'live'});assert.equal((await foreign.call('capture',{id:reqid,orderId:foreign.order.paypal_order_id})).status,404);assert.deepEqual(foreign.stats(),{captures:0,credits:0});
 const f=fixture();assert.equal((await f.call('capture',{id:reqid,orderId:f.order.paypal_order_id},{Origin:'https://attacker.test'})).status,403);assert.equal((await f.call('capture',{id:reqid,orderId:'WRONGORDER0001'})).status,409);
});
test('server captures once, re-reads receipt, safely retries paid-but-uncredited orders and never exposes secrets',async()=>{
 const f=fixture();const body={id:reqid,orderId:f.order.paypal_order_id};assert.equal((await f.call('capture',body)).status,200);assert.equal((await f.call('capture',body)).status,200);assert.equal(f.stats().captures,1);const capture=f.calls.find(x=>x.url.endsWith('/capture'));assert.equal(capture.opts.headers['PayPal-Request-Id'],other);
 const bad=fixture({dbFailure:true});assert.equal((await bad.call('capture',{id:reqid,orderId:bad.order.paypal_order_id})).status,503);assert.equal((await bad.call('capture',{id:reqid,orderId:bad.order.paypal_order_id})).status,503);assert.equal(bad.stats().captures,1);
 const config=JSON.stringify(await (await f.call('config')).json());assert.ok(!config.includes('private-test'));const off=fixture({disabled:true});assert.equal((await off.call('config')).status,200);assert.equal((await off.call('capture',body)).status,503);
});
test('forged or unsigned webhook cannot fulfill a payment',async()=>{const f=fixture({signature:'FAILURE'});assert.equal((await f.call('webhook',{id:'EVENT001',event_type:'PAYMENT.CAPTURE.COMPLETED'})).status,400);assert.deepEqual(f.stats(),{captures:0,credits:0});assert.equal((await f.call('webhook',{id:'EVENT001',event_type:'PAYMENT.CAPTURE.COMPLETED'},{'paypal-auth-algo':'SHA256withRSA','paypal-cert-url':'https://not-fetched.test','paypal-transmission-id':'id','paypal-transmission-sig':'sig','paypal-transmission-time':'now'})).status,400);assert.deepEqual(f.stats(),{captures:0,credits:0});assert.ok(!f.calls.some(x=>x.url.startsWith('https://not-fetched.test')));});

test('sandbox is restricted to the designated test account, including public configuration',async()=>{const f=fixture({authUser:other});assert.equal((await (await f.call('config')).json()).enabled,false);assert.equal((await f.call('capture',{id:reqid,orderId:f.order.paypal_order_id})).status,403);assert.deepEqual(f.stats(),{captures:0,credits:0});});

test('live Shard sales require the mail service and send the purchase information once',async()=>{
 const mailOff=fixture({mode:'live',mailAvailable:false});
 assert.equal((await (await mailOff.call('config')).json()).enabled,false);
 const f=fixture({mode:'live'}),body={id:reqid,orderId:f.order.paypal_order_id};
 assert.equal((await (await f.call('config')).json()).enabled,true);
 assert.equal((await f.call('capture',body)).status,200);
 assert.equal((await f.call('capture',body)).status,200);
 const messages=f.calls.filter(call=>call.url==='https://api.resend.com/emails');
 assert.equal(messages.length,1);
 const email=JSON.parse(messages[0].opts.body);
 assert.match(email.text,/150 Shards.*1,99/);
 assert.match(email.text,/Widerrufsbelehrung/);
 assert.match(email.text,/product=shards/);
 assert.ok(email.text.includes(SHARD_DELIVERY_CONFIRMATION));
});

test('new live checkouts require the active delivery confirmation before either a database order or a PayPal order is created',async()=>{
 const f=fixture({mode:'live'});
 const order={productId:'shards-150',requestId:reqid};
 assert.equal((await f.call('create',order)).status,400);
 assert.equal((await f.call('create',{...order,deliveryConfirmation:true})).status,400);
 assert.equal((await f.call('create',{...order,deliveryConfirmation:'unknown'})).status,400);
 assert.ok(f.calls.every(call=>call.url.endsWith('/auth/v1/user')));
 const confirmed=await f.call('create',{...order,deliveryConfirmation:SHARD_DELIVERY_CONFIRMATION_VERSION});
 assert.equal(confirmed.status,200);
 assert.equal((await confirmed.json()).orderId,f.order.paypal_order_id);
 const create=f.calls.find(call=>call.url.endsWith('/rpc/dv_prepare_shard_order_with_delivery81'));
 assert.equal(JSON.parse(create.opts.body).p_delivery_confirmation,SHARD_DELIVERY_CONFIRMATION_VERSION);
});
