import test from 'node:test';
import assert from 'node:assert/strict';
import {readMexVisibility,writeMexVisibility,mexIdleAntic} from '../public/game/src/mex-pet-state.mjs';

test('pet defaults to visible and visibility survives reopening the game',()=>{
 const values=new Map();
 const storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
 assert.equal(readMexVisibility(storage),true);
 writeMexVisibility(storage,false);
 assert.equal(readMexVisibility(storage),false);
 writeMexVisibility(storage,true);
 assert.equal(readMexVisibility(storage),true);
 assert.equal(readMexVisibility(null),true);
 assert.doesNotThrow(()=>writeMexVisibility(null,false));
});

test('idle pet cycles nonverbal playful faces without waking when sleepy',()=>{
 const seen=Array.from({length:10},(_,i)=>mexIdleAntic(i,'smile'));
 assert.ok(seen.includes('mischief'));
 assert.ok(seen.includes('angelic'));
 assert.ok(seen.includes('sarcastic'));
 assert.equal(mexIdleAntic(1,'sleepy'),null);
});
