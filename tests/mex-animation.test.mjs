import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMexSpeech,mexSpeechAt,mexBeat} from '../public/game/src/mex-performance.mjs';
import {mexMoodFace} from '../public/game/platform/mex-presenter.mjs';

test('speech maps text rhythm to several mouth shapes and does not leave the mouth open',()=>{
 const speech=buildMexSpeech('Hallo! Öl für Überraschungen?');
 const poses=Array.from({length:Math.floor(speech.duration/21)},(_,i)=>mexSpeechAt(speech,i*21));
 assert.ok(poses.some(({round})=>round>.8));
 assert.ok(poses.some(({open})=>open>.75));
 assert.ok(poses.some(({width})=>width>.7));
 assert.ok(poses.some(({pause})=>pause));
 assert.equal(mexSpeechAt(speech,speech.duration).open,0);
 assert.equal(buildMexSpeech('…!?').duration,0);
 assert.ok(buildMexSpeech('Eine besonders lange Nachricht. '.repeat(400)).duration<=5221);
 assert.ok(buildMexSpeech('Ja. Pause!').duration>buildMexSpeech('Ja Pause').duration);
});

test('mischief has a targeted wink and the cackle fades to rest',()=>{
 assert.ok(mexBeat('mischief',785).wink>.95);
 assert.equal(mexBeat('mischief',1150).wink,0);
 assert.ok(mexBeat('mischief',550).glance>15);
 assert.ok(mexBeat('laugh',130).open>.5);
 assert.equal(mexBeat('laugh',1500).open,0);
});

test('base mood differentiates delight, neutral, hunger, sadness and tiredness',()=>{
 const pet={energy:70,satiety:70,mood:50,sleeping:false};
 assert.equal(mexMoodFace(pet),'smile');
 assert.equal(mexMoodFace({...pet,mood:85}),'delighted');
 assert.equal(mexMoodFace({...pet,mood:23}),'gloom');
 assert.equal(mexMoodFace({...pet,satiety:18}),'hungry');
 assert.equal(mexMoodFace({...pet,energy:18}),'sleepy');
 assert.equal(mexMoodFace({...pet,sleeping:true}),'sleepy');
});

test('sarcasm looks sideways while the halo reaction lifts the eyes, then both return to rest',()=>{
 assert.ok(mexBeat('sarcastic',530).glance<-14);
 assert.ok(Math.abs(mexBeat('sarcastic',1200).glance)<.001);
 assert.ok(mexBeat('angelic',345).head<-4);
 assert.ok(Math.abs(mexBeat('angelic',1000).head)<.001);
});
