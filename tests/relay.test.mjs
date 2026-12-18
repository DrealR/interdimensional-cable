import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read,send,answer,pitch} from '../src/relay.mjs'
test('every message has one reversible spelling',()=>{
  const codes=new Set()
  for (const a of 'DEG') for(const b of 'DEG') for(const c of 'DEG')
  for(let colour=0;colour<3;colour++)for(let windows=0;windows<8;windows++){
    const notes=a+b+c, code=send(notes,colour,windows)
    codes.add(code)
    assert.deepEqual(read(' '+code.toLowerCase()+' '),{notes,colour,windows})
    for(let i=0;i<code.length;i++){
      const t=code.slice(0,i)+(code[i]==='1'?'2':'1')+code.slice(i+1)
      assert.equal(read(t),null)
    }
  }
  assert.equal(codes.size,648)
})
test('two independent callers can trade a tune and keep the first window',()=>{
  const sea=send('DGE',2,1)
  assert.equal(answer(sea,'DEG'),null)
  const town=answer(sea,'DGE')
  assert.deepEqual(read(town),{notes:'EGD',colour:0,windows:3})
  assert.deepEqual(read(answer(town,'EGD')),{notes:'DGE',colour:1,windows:3})
  assert.deepEqual(Array.from(read(town).notes,pitch),[64,67,62])
})
test('reader accepts no objects, commands, locations or extended strings',()=>{
  for(const bad of [null,true,new Proxy({}, {get(){throw Error('read')}}),'https://example.org',
    'C1-DEG-12-00', 'C1-DEG-12-42\n',send('DEG')+'\n','C2-111','DDE','C1-'+ 'A'.repeat(3000)]) assert.equal(read(bad),null)
  for(const bad of [[['D','D','D']],['EEE\n'],['DDD',3],['gGG'],['GDE',1,2.1],['DGE',0,8],['DGE','1']])assert.equal(send(...bad),null)
})
