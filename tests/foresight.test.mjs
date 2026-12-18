import test from 'node:test'
import assert from 'node:assert/strict'
import {forecaster,handoff,callMoves} from '../src/foresight.mjs'

test('Two pilots may announce the same attack. Either can stop their own hand before it lands.',()=>{
 const p=callMoves()
 for(let i=0;i<2;i++)assert.ok(p.put(i,'strike'))
 assert.deepEqual(p.step(30),[])
 p.put(1,'strike');p.clear(0)
 assert.deepEqual(p.step(30),[]);assert.deepEqual(p.step(13),[])
 assert.deepEqual(p.step(1),[{i:1,action:'strike'}])
 p.put(0,'pulse');p.put(1,'shield')
 assert.deepEqual(p.step(22),[{i:1,action:'shield'}]);p.clear()
 assert.deepEqual(p.read(),[null,null])
 assert.ok(!p.put(4,'pulse')&&!p.put(0,'__proto__'))
})
test('A slow or failed scene cannot appear before its first frame. Still mode cuts without motion.',()=>{
 for(const eta of [0,92,290,999,8000,NaN]){
  for(const t of [0,1,90,280,950,4000,9000]){
   for(const arrival of [-1,null,undefined,NaN,t+5]){
    assert.equal(handoff(t,eta,arrival).alpha,0)
    assert.deepEqual(handoff(t,eta,arrival,true),{alpha:0,swell:0,zoom:1})
   }
   assert.deepEqual(handoff(t,eta,t,true),{alpha:1,swell:0,zoom:1})
   assert.equal(handoff(t+700,eta,t).alpha,1)
  }
 }
})
test('Held-out synthetic load times. Delay prediction only schedules light, never a cut.',t=>{
 const f=forecaster()
 const scenes=['city','shore','duel','ferry'],dur=[1700,110,465,520]
 let fixed=0,adaptive=0,n=0
 for(let i=0;i<240;i++){
  let k=i%4,name=scenes[k],actual=dur[k]+((i*23)%57)-28
  const x=f.predict(name)
  if(i>=40){fixed+=Math.abs(650-actual);adaptive+=Math.abs(x-actual);n++}
  f.observe(name,actual)
 }
 t.diagnostic('synthetic requests '+n+', fixed error '+(fixed/n).toFixed(1)+' ms, adaptive error '+(adaptive/n).toFixed(1)+' ms')
 assert.ok(adaptive<fixed/4)
 assert.equal(f.observe('city',-1),false)
 assert.equal(f.observe('file',30),false)
 assert.equal(f.observe('city',Infinity),false)
 assert.equal(f.observe('city',8500),false)
})
test('A poor model falls back to the fixed baseline before and after calibration',()=>{
 const f=forecaster()
 for(let i=0;i<20;i++){assert.equal(f.predict('city'),650);f.observe('city',650)}
})
