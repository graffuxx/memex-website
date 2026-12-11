import test from 'node:test';
import assert from 'node:assert/strict';
import {mexComboBanter,mexJokeLines,mexPoke} from '../public/game/platform/mex-banter.mjs';
import {animateResolvedFlips} from '../public/game/src/flip-combo.mjs';

test('both sides have distinct reactions at each tier, with rotating lines',()=>{
 for(const lang of ['en','de']){
  for(const count of [2,3,4,5,6]){
   const own=mexComboBanter(count,true,0,lang),rival=mexComboBanter(count,false,0,lang);
   assert.notEqual(own.expression,rival.expression);
   assert.notEqual(own.text,rival.text);
   assert.notEqual(own.text,mexComboBanter(count,true,1,lang).text);
   assert.notEqual(rival.text,mexComboBanter(count,false,1,lang).text);
  }
  assert.notDeepEqual(mexPoke(0,lang),mexPoke(1,lang));
  assert.notDeepEqual(mexJokeLines(0,lang),mexJokeLines(1,lang));
 }
 for(const count of [0,1,NaN,'2'])assert.equal(mexComboBanter(count,true),null);
 assert.equal(mexComboBanter(2,null),null);
});
test('combo callback gets a single consolidated result for both sides including chain flips',async()=>{
 for(const side of [0,1]){
  const calls=[];
  const view={flip:(uid,side,opt)=>opt?.onImpact()};
  const effect={announce:(tier,cells,side)=>calls.push({id:tier.id,count:cells.length,own:side===0}),flash:()=>{}};
  const board={a:{uid:'1'},b:{uid:'2'},c:{uid:'3'}};
  await animateResolvedFlips(view,{board,last:{flips:['a'],side}},effect);
  await animateResolvedFlips(view,{board,last:{flips:['a','b'],side}},effect);
  await animateResolvedFlips(view,{board,last:{flips:['a','b','c'],side,roundhouse:{cell:'c'}}},effect,()=>true);
  assert.deepEqual(calls,[{id:'double',count:2,own:side===0},{id:'triple',count:3,own:side===0}]);
 }
});
