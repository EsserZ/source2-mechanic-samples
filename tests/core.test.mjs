import test from 'node:test';
import assert from 'node:assert/strict';
import {CheckpointBook,StreamGate,lightFrame} from '../src/core.mjs';

test('checkpoint restores score, quota, artifacts and power atomically',()=>{
 const b=new CheckpointBook();b.set({score:30,humans:40,artifacts:2,power:true});b.save('A');
 b.set({score:99,humans:15,artifacts:5,power:false});assert.equal(b.restore().score,30);
 assert.deepEqual(b.live,{score:30,humans:40,artifacts:2,power:true});
});
test('each node overwrites; rolling back invalidates later checkpoints',()=>{
 const b=new CheckpointBook();b.save('A');b.set({score:10});b.save('A');b.set({score:20});b.save('B');
 b.restore('A');assert.equal(b.live.score,10);assert.equal(b.points.B,undefined);assert.equal(b.latest,'A');
});
test('disk roundtrip is versioned; malformed saves never replace a live state',()=>{
 const b=new CheckpointBook();b.set({score:60,power:true});b.save('A');
 const c=new CheckpointBook(b.serialize());assert.deepEqual(c.restore(),b.live);
 assert.throws(()=>new CheckpointBook('{bad'));assert.throws(()=>new CheckpointBook('{"schema":999}'));
 assert.throws(()=>b.set({score:-1}));assert.equal(b.live.score,60);
});
test('empty checkpoints restore initial state; explicit restart clears the book',()=>{
 const b=new CheckpointBook();b.set({score:10});assert.equal(b.restore().score,0);b.save('A');b.restart();assert.equal(b.latest,null);
});
test('gate refuses entry until actual payload marker exists',()=>{
 const g=new StreamGate();assert.equal(g.request(0),'load');assert.equal(g.open,false);
 g.observe(1,false,false);assert.equal(g.state,'loading');g.observe(2,true,false);assert.equal(g.state,'ready');assert.equal(g.open,true);
});
test('occupied room and threshold prevent closing/unloading',()=>{
 const g=new StreamGate();g.request(0);g.observe(1,true,false);g.request(2);
 g.observe(10,true,true);assert.equal(g.state,'ready');assert.equal(g.open,true);
 g.observe(11,true,false);assert.equal(g.open,false);assert.equal(g.state,'closing');
 assert.equal(g.observe(11.5,true,false),null);assert.equal(g.observe(14,true,false),'unload');assert.equal(g.state,'unloading');
 g.observe(15,false,false);assert.equal(g.state,'unloaded');
});
test('timeouts leave door closed; repeat requests cannot duplicate load',()=>{
 const g=new StreamGate();g.request(0);assert.equal(g.request(1),null);g.observe(70,false,false);assert.equal(g.state,'failed');assert.equal(g.open,false);
});
test('light sequence resets fully and bounds moving lights',()=>{
 assert.deepEqual(lightFrame(-1),{on:false,angle:0,x:0,pressure:false,phase:'待机'});
 assert.equal(lightFrame(4).on,true);assert.equal(lightFrame(9).pressure,true);assert.equal(lightFrame(25).on,false);
 for(let t=0;t<24;t+=.1)assert.ok(Math.abs(lightFrame(t).x)<=88);
});
