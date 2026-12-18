import {test} from 'node:test'
import assert from 'node:assert/strict'
import {begin,rest,show,answer,listenFor,life} from '../src/presence.mjs'

test('The same three people make the crossing with nobody watching',()=>{
 for(const t of [0,12000,72000,2147483647]){
  for(const s of begin()){
    const p=show(s,t)
    assert.equal(p.duty,s.duty);assert.equal(p.play,'humming')
    assert.deepEqual(answer(s,t,62),[62])
  }
 }
})
test('No amount of repeated tapping can crowd out a sister',()=>{
 let cast=begin()
 for(let i=0;i<1000;i++)cast=listenFor(cast,i,0,3)
 assert.equal(show(cast[0],1000).voices,1)
 assert.equal(show(cast[0],999+life).voices,0)
 assert.equal(show(cast[0],999+life).duty,begin()[0].duty)
})
test('Two sisters can make a chord and welcome another voice without a payment',()=>{
 const a=begin(),b=listenFor(listenFor(a,70,0,1),71,0,2)
 assert.equal(show(b[0],72).together,true)
 assert.deepEqual(answer(b[0],72,67),[67,79,59])
 const c=listenFor(b,73,0,3)
 assert.equal(show(c[0],73).play,'improvising')
 assert.equal(answer(c[0],73,67).length,4)
 assert.equal(show(a[0],73).voices,0)
})
test('An invitation cannot interrupt chosen rest, a time jump cannot forge attention',()=>{
 const a=begin(),b=rest(a,64,1,true)
 assert.equal(show(b[1],64).duty,show(a[1],0).duty)
 assert.deepEqual(answer(b[1],500,62),[])
 assert.equal(listenFor(b,67,1,3),b)
 assert.equal(rest(b,63,1,false),b)
 assert.equal(show(b[1],0),null)
 assert.equal(show(rest(b,70,1,false)[1],71).play,'humming')
 for(const i of [-1,1,4,NaN,'3'])assert.equal(listenFor(a,1,1,i),a)
 assert.equal(listenFor(a,1,1,0)[2],a[2])
})

test('Winding the clock back clears future cues but does not override a rest',async()=>{
 const {rewind}=await import('../src/presence.mjs')
 let s=begin()
 s=rest(s,120,2,true);s=listenFor(s,200,0,1);s=listenFor(s,310,0,3)
 const replay=rewind(s,220)
 assert.equal(show(replay[0],311).voices,1)
 assert.equal(show(s[0],311).voices,2)
 assert.equal(show(rewind(s,1)[2],1).play,'resting')
 assert.equal(listenFor(replay,299,2,3),replay)
})
