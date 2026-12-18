import test from 'node:test'
import assert from 'node:assert/strict'
import {direct,lightAt,lend,distance} from '../src/director.mjs'
test('forward momentum at the TV, both banks of cloud and in the hush',()=>{
  for(let t=0;t<100;t+=1/24){
    const a=direct(t*120)
    assert.ok(Number.isFinite(a.z)&&a.y>.06)
    assert.ok(distance(t+1/60)>a.z)
    assert.ok(a.surge<=1.001&&a.surge>=0&&a.flash<1)
  }
  for(const t of [3,4,6,6.84,15,36,37.4,38,52,56,68,69,71,85]){
    const x=distance(t)
    assert.ok(Math.abs(x*2-distance(t-.01)-distance(t+.01))<.004)
  }
})
test('the receiver is gone by the time we leave the water. Motion settings preserve beats',()=>{
 for(const k of [0,650,2900,3600,4310,4760,6328,8100,11000]){
   const a=direct(k),b=direct(k,{reduced:true})
   assert.equal(a.t,b.t);assert.equal(a.space,b.space);assert.equal(b.lean,0)
   assert.ok(b.flash<.12)
 }
 assert.ok(direct(5*120).surge<.51);assert.ok(direct(7*120).surge>.99)
 assert.equal(direct(60*120).night,1);assert.equal(direct(98*120).through,0)
})
test('a reflected light is replayable, has no identity and never needs a viewer',()=>{
 let a=lend([],2500,-35,2,0)
 assert.equal(lend(a,2501,0,0,1),a)
 assert.equal(lend(a,2600,NaN,1,2),a)
 assert.equal(lightAt(a,2499).source,'keeper')
 const v=lightAt(a,3600)
 assert.deepEqual(v.first,{tick:2500,x:0,y:1,colour:0})
 assert.equal(v.glow,1)
 assert.equal(lightAt([],3600).glow,1)
 assert.equal(lightAt(a,12000).count,0)
})
