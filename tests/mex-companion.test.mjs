import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createMatchHandler90} from '../server/game/match-handler90.mjs';
import {createGameHandler} from '../server/game/handler50.mjs';
import {chooseTactic} from '../public/game/src/tactics-ai.mjs';
import {MEX_LESSONS,mexTutorialReply,mexTutorialScore,mexTutorialTurn,startMexTutorial} from '../public/game/platform/mex-tutorial.mjs';

const uid=n=>'20261210-0000-4000-8000-'+String(n).padStart(12,'0');

test('Mex tutorial uses one board, a fixed opponent, the actual capture rules and a real 18-card result',()=>{
 let game=startMexTutorial();
 assert.deepEqual(mexTutorialScore(game),[5,6]);
 assert.throws(()=>mexTutorialTurn(game,0,'you:1',MEX_LESSONS[0].cell),/highlighted/);
 assert.throws(()=>mexTutorialTurn(game,0,'you:0',game.block),/highlighted/);
 for(let i=0;i<4;i++){
  const result=mexTutorialTurn(game,i,'you:'+i,MEX_LESSONS[i].cell);
  if(i<3){
   const hit=result.plan.comparisons.find(hit=>hit.dir===0);
   assert.deepEqual([hit.attack.base,hit.attack.total,hit.defend.total,hit.flip],[[4,4,3,true],[4,4,4,true],[4,5,4,true]][i]);
   game=mexTutorialReply(result.game,i);
  }else{
   assert.deepEqual(mexTutorialScore(game),[7,10]);
   assert.equal(result.plan.flips.length,2);
   game=result.game;
  }
 }
 assert.equal(game.placements,18);assert.equal(game.finished,true);assert.equal(game.winner,0);
 assert.deepEqual(mexTutorialScore(game),[10,8]);
});

async function isolatedDb(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean default false,email text);
  create function auth.uid() returns uuid language sql stable as $$
   select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
  $$;
  grant usage on schema auth to anon,authenticated;
  grant execute on function auth.uid() to anon,authenticated;`);
 const migrations=new URL('../supabase/migrations/',import.meta.url);
 for(const name of (await fs.readdir(migrations)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await fs.readFile(new URL(name,migrations),'utf8'));
 for(let i=1;i<=5;i++){
  await db.query('insert into auth.users(id,email_confirmed_at,email) values ($1,now(),$2)',[uid(i),'mexpet'+i+'@example.test']);
  await db.exec(`set request.jwt.claim.sub='${uid(i)}';select public.dv_initialize_account();`);
 }
 return db;
}

async function rpc(db,name,input={}){
 const entries=Object.entries(input);
 const query='select public.'+name+'('+entries.map(([key],i)=>key+'=> $'+(i+1)).join(',')+') data';
 return (await db.query(query,entries.map(([,v])=>v&&typeof v==='object'?JSON.stringify(v):v))).rows[0].data;
}

test('verified rounds update each real account once, and care and comments survive new sessions',async()=>{
 const db=await isolatedDb();
 try{
  let seq=100,clock=1000;
  const decks=Object.fromEntries((await db.query('select user_id,id from public.dv_decks')).rows.map(row=>[row.user_id,row.id]));
  const env=k=>({SUPABASE_URL:'https://mex-test.example',SUPABASE_SERVICE_ROLE_KEY:'isolated-test-only'})[k];
  const fetcher=async(url,opt)=>{
   const u=new URL(url);
   if(u.pathname==='/auth/v1/user'){
    const actor=opt.headers.Authorization.replace(/^Bearer /,'');
    return Response.json({id:actor,email_confirmed_at:'2026-12-10',is_anonymous:false});
   }
   await db.exec('reset role;set role service_role');
   try{
    if(u.pathname.includes('/rpc/'))return Response.json(await rpc(db,u.pathname.split('/').at(-1),JSON.parse(opt.body)));
    if(u.pathname.endsWith('/dv_game_sessions50')){
     return Response.json((await db.query('select id,state,version,last_request,last_reply from public.dv_game_sessions50 where id=$1 and user_id=$2 and active',[u.searchParams.get('id').slice(3),u.searchParams.get('user_id').slice(3)])).rows);
    }
    const owner=u.searchParams.get('user_id')?.slice(3);
    if(u.pathname.endsWith('/dv_decks'))return Response.json((await db.query('select id,name,cards,active,format from public.dv_decks where user_id=$1',[owner])).rows);
    if(u.pathname.endsWith('/dv_inventory'))return Response.json((await db.query('select variant_id,quantity from public.dv_inventory where user_id=$1',[owner])).rows);
    if(u.pathname.endsWith('/dv_wallets'))return Response.json((await db.query('select earned,premium,echoes from public.dv_wallets where user_id=$1',[owner])).rows);
    throw Error('Unsupported request '+u.pathname);
   }catch(error){return Response.json({message:error.message,code:error.code},{status:400});}
  };
  const online=createMatchHandler90({env,fetcher,seed:()=>42,now:()=>clock,requestId:()=>uid(seq++)});
  const solo=createGameHandler({env,fetcher,randomSeed:()=>42});
  async function send(handle,actor,body,path='/api/duel'){
   const response=await handle(new Request('https://memex.test'+path,{
    method:'POST',headers:{Authorization:'Bearer '+actor,'Content-Type':'application/json',...(path==='/api/duel'?{Origin:'https://memex.test'}:{})},
    body:JSON.stringify(body),
   }));
   return {ok:response.ok,data:await response.json()};
  }
  async function play(handle,actor,body,path){
   const answer=await send(handle,actor,body,path);
   assert.ok(answer.ok,JSON.stringify(answer.data));
   return answer.data;
  }
  async function pet(actor,input){
   await db.exec(`reset role;set request.jwt.claim.sub='${actor}';set role authenticated`);
   return rpc(db,'dv_mex_account',input);
  }
  async function rawState(match){
   await db.exec('reset role');
   return (await db.query('select state from public.dv_pvp90 where id=$1',[match])).rows[0].state;
  }
  async function gains(match){
   await db.exec('reset role');
   return (await db.query('select user_id,mood_gain from public.dv_mex_rounds where match_id=$1 order by user_id',[match])).rows;
  }
  assert.equal((await pet(uid(1))).mood,72);
  assert.equal((await pet(uid(1),{p_action:'comments',p_comments:false})).commentsEnabled,false);
  assert.equal((await pet(uid(2))).commentsEnabled,true);
  await assert.rejects(pet(uid(1),{p_action:'round_win'}),/Unknown Mex action/);
  await assert.rejects(db.query('select * from public.dv_mex_companions'),/permission denied/);
  await assert.rejects(db.query('insert into public.dv_mex_rounds values ($1,\'online\',$2,1,16)',[uid(1),uid(1000)]),/permission denied/);
  await db.exec('reset role;set role anon');
  await assert.rejects(rpc(db,'dv_mex_account'),/permission denied/);

  for(const [kind,host,guest] of [['private',uid(1),uid(2)],['random',uid(3),uid(4)]]){
   const first=await play(online,host,{op:'join',kind,deckId:decks[host]});
   await play(online,guest,{op:'join',kind,deckId:decks[guest],...(kind==='private'?{code:first.code}:{})});
   const id=first.id;
   let current=await play(online,host,{op:'poll',id});
   const move=async(actor,action)=>{
    const input={op:'move',id,version:current.version,requestId:uid(seq++),move:action};
    current=await play(online,actor,input);
    return input;
   };
   await move(host,{kind:'gesture',value:'rock'});
   await move(guest,{kind:'gesture',value:'scissors'});
   await move(host,{kind:'starter',side:0});
   assert.deepEqual(await gains(id),[]);
   let state=await rawState(id),last;
   while(!state.game.finished){
    const actor=state.game.turn===0?host:guest;
    const action=chooseTactic(state.game).chosen.action;
    last={actor,input:await move(actor,{kind:'place',action})};
    state=await rawState(id);
   }
   assert.equal(state.game.placements,18);
   const amounts=[host,guest].map((user_id,side)=>({user_id,mood_gain:state.game.winner===side?16:10}));
   assert.deepEqual(await gains(id),amounts);
   for(const {user_id,mood_gain} of amounts)assert.equal((await pet(user_id)).mood,72+mood_gain);
   await play(online,last.actor,last.input);
   await play(online,host,{op:'poll',id});
   assert.deepEqual(await gains(id),amounts);
   await play(online,host,{op:'leave',id});
   assert.deepEqual(await gains(id),amounts);
  }

  const abandoned=await play(online,uid(1),{op:'join',kind:'private',deckId:decks[uid(1)]});
  await play(online,uid(2),{op:'join',kind:'private',deckId:decks[uid(2)],code:abandoned.code});
  await play(online,uid(1),{op:'poll',id:abandoned.id});
  await play(online,uid(1),{op:'leave',id:abandoned.id});
  assert.deepEqual(await gains(abandoned.id),[]);

  const account=uid(5),id=uid(900);
  let snapshot=await play(solo,account,{op:'start',id,deckId:decks[account],starter:0,loadouts:['hype-guard','hype-guard']},'/api/solo');
  assert.deepEqual(await gains(id),[]);
  while(!snapshot.state.game.finished){
   const action=chooseTactic(snapshot.state.game).chosen.action;
   snapshot=await play(solo,account,{op:'action',id,version:snapshot.version,requestId:uid(seq++),move:{kind:'place',action}},'/api/solo');
  }
  const gain=snapshot.state.game.winner===0?16:10;
  assert.deepEqual(await gains(id),[{user_id:account,mood_gain:gain}]);
  assert.equal((await pet(account)).mood,72+gain);

  const saved=await pet(uid(1),{p_action:'play'});
  assert.equal(saved.reaction,'played');assert.equal(saved.energy,57);assert.equal(saved.satiety,69);
  const slept=await pet(uid(1),{p_action:'sleep'});
  assert.equal(slept.sleeping,true);
  const reloaded=await pet(uid(1));
  assert.equal(reloaded.commentsEnabled,false);assert.equal(reloaded.sleeping,true);
  assert.equal(reloaded.energy,slept.energy);
  assert.equal((await pet(uid(2))).commentsEnabled,true);
  assert.equal((await pet(uid(1),{p_action:'wake'})).sleeping,false);
 }finally{await db.close();}
});
