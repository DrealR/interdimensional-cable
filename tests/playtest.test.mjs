import test from 'node:test'
import assert from 'node:assert/strict'
import {hz,key,limit,opening,step,partner} from '../src/sky-law.mjs'
import {maxBytes,pack,unpack,rehearsal} from '../src/playtest.mjs'

function finish(job,portion=240){
 let s=job.status()
 while(!s.done){
  const next=job.next(portion)
  assert.ok(next.ticks>s.ticks&&next.ticks-s.ticks<=Math.min(240,portion))
  assert.equal(next.remaining,next.totalTicks-next.ticks)
  s=next
 }
 return s
}

test('Only version and controller runs are exported, with no player or device metadata',()=>{
 const pair=Object.assign([key.dash,key.guard],{name:'exclude',account:'exclude'})
 const pairs=Object.assign([pair,pair,[0,0],pair],{device:'exclude',url:'exclude'})
 const file=pack(pairs)
 assert.deepEqual(JSON.parse(file),{v:1,runs:[[2,key.dash,key.guard],[1,0,0],[1,key.dash,key.guard]]})
 assert.ok(!file.includes('exclude'))
 const replay=unpack(file)
 assert.deepEqual(replay,[[32,16],[32,16],[0,0],[32,16]])
 assert.equal(pack(replay),file)
 replay[0][0]=0
 assert.equal(replay[1][0],32)
 assert.deepEqual(unpack(JSON.stringify(JSON.parse(file),null,2)),unpack(file))
})

test('Both the full 90-second tape and a compressed still tape fit bounded local files',()=>{
 const dense=Array.from({length:limit},(_,i)=>[254+i%2,255])
 const file=pack(dense)
 assert.ok(file.length<=maxBytes)
 assert.deepEqual(unpack(file),dense)
 const still=pack(Array(limit).fill([0,0]))
 assert.deepEqual(JSON.parse(still).runs,[[limit,0,0]])
 assert.equal(unpack(still).length,limit)
})

test('Malformed or extra data is rejected before expansion, with no partial replay',()=>{
 for(const pairs of [null,[],{},'1,2',[[1]],[[1,2,3]],[[0,-1]],[[256,0]],[[0,.5]],
  [[0,'2']],[[null,1]],[[true,4]],[[0,NaN]],[[Infinity,0]],Array(limit+1).fill([0,0])]){
  assert.throws(()=>pack(pairs),RangeError)
  assert.throws(()=>rehearsal(pairs,1),RangeError)
 }
 for(const runs of [[],null,[[1]],[[1,0,0,1]],[[0,0,0]],[[-1,0,0]],[[limit+1,0,0]],
  [[limit,0,0],[1,1,1]],[[1.1,0,1]],[[1,256,0]],[[1,-1,0]],[[1,'1',0]],[[1,1,{}]],['not a run']])
  assert.equal(unpack(JSON.stringify({v:1,runs})),null)
 for(const text of [null,{},[],42,'','not JSON','{}','[]','null',' '.repeat(maxBytes+1),
  '{"v":2,"runs":[[1,1,1]]}','{"v":1,"runs":[[1,1,1]],"name":"extra"}',
  '{"v":1,"runs":[[1,1,1]],"__proto__":{}}','{"v":0,"v":1,"runs":[[1,1,1]]}',
  '{"v":1,"runs":[[1,1,1]],"runs":[[1,2,3]]}','{"v":1,"runs":[[1e100,1,1]]}'])
  assert.equal(unpack(text),null)
})

test('Work advances only on demand and cancellation is immediate and final',()=>{
 const pairs=Array.from({length:501},()=>[key.up,key.down])
 for(const amount of [undefined,0,2,3,-1,13,'4',Infinity,NaN])assert.throws(()=>rehearsal(pairs,amount),RangeError)
 const job=rehearsal(pairs,4)
 assert.deepEqual(Object.keys(job).sort(),['cancel','next','status'])
 const initial=job.status()
 assert.equal(initial.totalTicks,501*5);assert.equal(initial.ticks,0)
 for(const n of [0,-10,1.2,Infinity,NaN,'100'])assert.deepEqual(job.next(n),initial)
 assert.equal(job.next().ticks,120)
 assert.equal(job.next(1).ticks,121)
 assert.equal(job.next(999999).ticks,361)
 const cut=job.cancel()
 assert.ok(cut.done&&cut.cancelled&&!cut.passed&&cut.remaining>0)
 assert.equal(cut.ticks,361)
 assert.deepEqual(job.next(240),cut)
 assert.deepEqual(job.cancel(),cut)
 cut.hp[0]=0
 assert.equal(job.status().hp[0],100)
})

test('An imported match matches every gameplay tick across original and exchanged seats',()=>{
 const inputs=[]
 let s=opening()
 while(!s.ended){
  const pair=[partner(s,0),partner(s,1)]
  inputs.push(pair);s=step(s,...pair)
 }
 const local=unpack(pack(inputs)),job=rehearsal(local,12)
 // Changes to the caller's array after opt-in must never change the job.
 local[0][0]^=255;local.length=1
 const report=finish(job)
 assert.ok(report.done&&report.passed&&!report.cancelled)
 assert.equal(report.firstDivergence,null)
 assert.equal(report.frames,inputs.length);assert.equal(report.duration,s.tick/hz)
 assert.equal(report.ticks,inputs.length*13);assert.equal(report.remaining,0)
 assert.equal(report.completed,12);assert.equal(report.total,12)
 assert.deepEqual(report.hp,s.players.map(p=>p.hp))
 for(const name of ['lamps','reserve','spent','returned','winner'])assert.equal(report[name],s[name])
 assert.deepEqual(job.cancel(),report)
 assert.deepEqual(job.next(),report)
})

test('A partial final frame, simultaneous shots and uneven slices have the same outcome',()=>{
 const pairs=Array.from({length:247},(_,i)=>i===0?[key.blast,key.blast]:
  i===70?[key.dash|key.strike,key.guard|key.dash]:i>70?[key.strike,key.left|key.down]:[0,0])
 const a=finish(rehearsal(pairs,4),7),b=finish(rehearsal(pairs,4),240)
 assert.deepEqual(a,b);assert.equal(a.firstDivergence,null);assert.ok(a.passed)
 const one=finish(rehearsal([[key.dash,0]],1),1)
 assert.equal(one.ticks,2);assert.equal(one.completed,1);assert.ok(one.passed&&one.mirrored)
 assert.equal(one.fps,30)
})
