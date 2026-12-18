import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,move,bend,roll,enter,sit,stamp,jump,coast,record,limit} from '../src/memory.mjs'

test('Every fork point keeps the original and its common beginning',()=>{
 const source=JSON.stringify(record),series=JSON.stringify(coast)
 const a='DEG'.repeat(6).split('').reduce(move,empty())
 assert.equal(sit(a).complete,true)
 for(let n=0;n<limit;n++){
  let b=bend(a,n)
  assert.equal(sit(b).now,coast[n])
  assert.equal(b.route,a.route.slice(0,n))
  b=move(b,a.route[n]==='E'?'G':'E')
  assert.notEqual(a.route[n],b.route[n])
  assert.equal(roll(b).route,a.route)
  assert.equal(roll(roll(b)).route,b.route)
  assert.equal(enter(stamp(b.route)).route,b.route)
  assert.equal(JSON.stringify(record),source)
  assert.equal(JSON.stringify(coast),series)
 }
 assert.equal(move(a,'G'),a)
 assert.equal(enter(stamp(a.route)+'-extra'),null)
 assert.equal(Object.isFrozen(coast),true)
 assert.equal(Object.isFrozen(a),true)
})
test('Codes carry only a route and a check. Jump ends on exactly the same stone.',()=>{
 for(const value of [null,'','M1-A-44','M1-G-00','M1-<svg>-71',{},'G'.repeat(27)])assert.equal(enter(value),null)
 const from=[.2,.4],to=[.8,.3]
 assert.ok(jump(from,to,.5,false).y<jump(from,to,.5,true).y)
 assert.deepEqual(jump(from,to,1,true),jump(from,to,1,false))
})
