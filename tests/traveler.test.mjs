import test from 'node:test'
import assert from 'node:assert/strict'
import {pose} from '../src/forms.mjs'
import {traveler,translate} from '../src/traveler.mjs'

test('two changes in one tick retain the previous distinct body',()=>{
 const a=pose(100,0,[[100,0,'brass'],[100,0,'moth']])
 assert.deepEqual([a.from,a.body,a.at,a.mix,a.height],['brass','moth',100,0,2.4])
})
test('all 12000 frames hold one identity, note and hand through the cut and rewind',()=>{
 for(let i=11999;i>=0;i--){
   const a=traveler(i,0),ref=pose(i,0)
   assert.equal(a.note,62)
   assert.equal(a.reach,ref.reach)
   assert.equal(a.beat,ref.beat)
   assert.ok(Math.abs(a.weights.reduce((x,y)=>x+y,0)-1)<1e-12)
   assert.deepEqual(a,traveler(i+12000,0))
 }
})
test('any body may enter a place but the place sets the moves',()=>{
 for(const t of [100,3300,8100]){
    const a=traveler(t,0)
    assert.equal(translate(a,'archive',['ring']),null)
    assert.equal(translate(a,'archive',['mark']).skill,'mark')
    assert.equal(translate(a,'water',['skip']).who,'Chai')
    assert.equal(translate(a,'ferry',[]),null)
 }
 assert.equal(traveler(-1,1),null)
 assert.equal(traveler(124,7),null)
})
