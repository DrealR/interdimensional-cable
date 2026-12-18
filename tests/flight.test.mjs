import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,gate,step,advance,address} from '../src/flight.mjs'
import {guest,cue,programme} from '../src/channel.mjs'
import {dial} from '../src/dial.mjs'
test('camera independent flight, one minute on four render cadences',()=>{
 const ref=advance(begin(),null,7200)
 for(const hz of [24,30,60,120]){
   let s=begin()
   for(let i=0;i<hz*60;i++) s=advance(s,null,120/hz)
   assert.deepEqual(s,ref)
 }
 assert.ok(ref.hits>12)
 assert.equal(ref.hits,ref.next)
 assert.equal(dial(ref.tick).time,'02:24')
 assert.equal(advance(ref,null,72001),null)
})
test('pause, miss, recover and cross. A late input cannot rewrite the past',()=>{
 const s=begin(), kept=JSON.stringify(s)
 let p=advance(s,{x:26,y:15,boost:true},570)
 assert.ok(p.next>=1);assert.equal(p.hits,0);assert.equal(JSON.stringify(s),kept)
 p=advance(p,null,1440);assert.ok(p.hits>0)
 assert.deepEqual(advance(p,null,0),p)
 assert.deepEqual(Object.keys(address(p)),['version','channel','segment','day','tick'])
 assert.equal(gate(-1),null)
})
test('projection stays bounded while inputs turn sharply',()=>{
 let s=begin()
 for(let i=0;i<24000;i++){
   s=step(s,{x:i%197<95?-500:580,y:Math.sin(i*.019)*100,boost:i%73<50})
   assert.ok(Math.abs(s.x)<=26 && Math.abs(s.y)<=15 && s.speed>=20 && s.speed<51)
 }
 assert.equal(s.trails.length,31)
})
test('guest cards are data',()=>{
 const card={version:1,name:'Pip',shape:'kite',light:'lagoon',view:'clock'}
 assert.deepEqual(guest(JSON.stringify(card)),card)
 for(const o of [{name:2},{url:'elsewhere'},{shape:'script'},{light:'blue'},{view:'public'},{name:'<b>'},{name:'abc123456'}]){
  assert.equal(guest(JSON.stringify({...card,...o})),null)
 }
 assert.equal(guest('{'),null);assert.equal(guest('[1,2]'),null)
 assert.equal(guest({toString(){throw Error()}}),null)
})
test('the tuner accepts room cues only, the guide fades during a programme',()=>{
 assert.equal(cue(' !CLOCK '),'vote clock')
 for(const v of ['!1 !2','!follow','!rest','!execute','<>','',[],null])assert.equal(cue(v),null)
 assert.equal(programme(7199).hidden,false);assert.equal(programme(7200).hidden,true)
 assert.equal(programme(11999).remaining,1)
 assert.equal(programme(12000).name,programme(0).next)
 assert.deepEqual(programme(72000),programme(0))
})
