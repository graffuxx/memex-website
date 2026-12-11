import test from 'node:test';
import assert from 'node:assert/strict';
import {PIXEL_PET_SIZE,paintPixelMex,pixelPetPose} from '../public/game/src/mex-pixel-pet.mjs';

function render(expression,t,age=.2,voice=0){
 const matrix=new Array(PIXEL_PET_SIZE**2).fill('');
 const ctx={fillStyle:'',clearRect(){matrix.fill('');},fillRect(x,y,w,h){
  assert.ok([x,y,w,h].every(Number.isInteger),'Pixel edges stay crisp');
  for(let dy=y;dy<y+h;dy++)for(let dx=x;dx<x+w;dx++)if(dx>=0&&dx<64&&dy>=0&&dy<64)matrix[dy*64+dx]=ctx.fillStyle;
 }};
 paintPixelMex(ctx,pixelPetPose(expression,t,age,voice));
 return matrix;
}
test('pixel pet keeps a readable, uncut silhouette in every expression',()=>{
 for(const expression of ['smile','sleepy','laugh','sarcastic','angelic','mischief','gloom','cheer','hungry','thinking']){
  for(const t of [0,.24,.70,1.3,4.8,12.23]){
   const image=render(expression,t,t);
   assert.ok(image.filter(Boolean).length>840,expression);
   assert.ok(!image.slice(0,64).some(Boolean)&&!image.slice(-64).some(Boolean),expression);
   assert.ok(!image.some((v,i)=>v&&(i%64===0||i%64===63)),expression);
  }
 }
});
test('idle, talking and props change the actual frame',()=>{
 const base=render('smile',0);
 for(const frame of [render('smile',.4),render('smile',0,.2,.9),render('sarcastic',0),render('angelic',0),render('sleepy',0)])assert.notDeepEqual(base,frame);
 assert.ok(render('sarcastic',0).includes('#ec658f'));
 assert.ok(render('angelic',0).includes('#fff4bb'));
});
test('laughter squashes and lifts the head independently from the trailing tail',()=>{
 const active=pixelPetPose('laugh',.2,.19);
 const normal=pixelPetPose('smile',.2,.19);
 assert.ok(active.bob<normal.bob-3&&active.squash<normal.squash&&active.hand>normal.hand+5);
 assert.equal(active.tail,normal.tail);
});
test('new reactions look distinct and stay inside their sprite',()=>{
 const expressions=['smug','sideeye','shock','rage','overload','wave'];
 for(const expression of expressions){
  const one=render(expression,.22,.22);
  assert.notDeepEqual(one,render('smile',.22,.22),expression);
  for(const t of [0,.16,.34,.7,.95,1.3,1.6,2.1,4.7]){
   const frames=render(expression,t,t);
   assert.ok(!frames.some((v,i)=>v&&(i<64||i>=64*63||i%64===0||i%64===63)),expression);
  }
 }
 assert.ok(render('rage',.5,.5).includes('#fa829b'));
 assert.ok(render('shock',.5,.5).includes('#ffeaba'));
 assert.ok(render('overload',.5,.5).includes('#ffb25f'));
});
