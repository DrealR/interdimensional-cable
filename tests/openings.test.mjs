import { test } from 'node:test'
import assert from 'node:assert/strict'
import { opening,phase } from '../src/openings.mjs'
test('a new arrival sees the same broadcast tick, even across days',()=>{
  const epoch=17548000
  assert.deepEqual(phase(epoch,epoch,0),{episode:0,tick:0,kind:'room'})
  for(let j=0;j<300;j++){
    const now=epoch+1234+j*259202
    const p=phase(now,epoch,888)
    assert.deepEqual(phase(now,epoch,888),p)
    assert.equal(p.kind,opening(Math.floor((now-epoch)/100000),888))
    assert.equal(p.tick,Math.floor((now-epoch)%600000*.12))
  }
  assert.equal(phase(1,2),null)
  assert.equal(phase(1.3,1),null)
})
test('three versions, no unlucky streak or wrong account required',()=>{
  for(let i=0;i<90;i+=3){
    for(const seed of [0,108,2455,4294960000]){
      assert.equal(new Set([i,i+1,i+2].map(j=>opening(j,seed))).size,3)
      assert.equal(opening(i,seed,'snow'),'snow')
    }
  }
})
