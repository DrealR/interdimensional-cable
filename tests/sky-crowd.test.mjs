import test from 'node:test'
import assert from 'node:assert/strict'
import {hz,key,step,opening} from '../src/sky-law.mjs'
import {rehearse,tally,traces} from '../examples/rehearsal.mjs'

test('200 distinct synthetic inputs have the same weight in either arrival order',()=>{
 const rows=traces()
 assert.equal(new Set(rows.map(r=>Buffer.from(r.buttons).toString('base64'))).size,200)
 assert.equal(rows.filter(r=>r.who===0).length,100)
 const pairs=tally(rows)
 assert.deepEqual(tally([...rows].reverse()),pairs)
 assert.deepEqual(tally(rows.map(r=>({...r,who:1-r.who}))),pairs.map(([a,b])=>[b,a]))
 assert.throws(()=>tally([...rows.slice(0,-1),rows[0]]),/unique/)
 assert.throws(()=>tally(rows.map((r,i)=>i? r:{...r,who:1})),/100 traces/)
})

test('On a 50–50 split each button is neutral. Every trace can cast the deciding vote.',()=>{
 const rows=traces().map(({id,who})=>({id,who,buttons:Uint8Array.of(0)}))
 for(const row of rows){
  for(const other of rows){
   const offset=(other.id-row.id+200)%100
   other.buttons[0]=offset>=1&&offset<=50?key.dash|key.up:0
  }
  assert.deepEqual(tally(rows),[[0,0]])
  row.buttons[0]=key.dash
  const [pair]=tally(rows)
  assert.equal(pair[row.who],key.dash)
  assert.equal(pair[1-row.who],0)
 }
})

test('One hundred matching inputs on each side buy one move each, never a larger reserve',()=>{
 const rows=traces().map(({id,who})=>({id,who,buttons:Uint8Array.of(key.dash)}))
 const [pair]=tally(rows)
 const paid=step(opening(),...pair)
 assert.equal(paid.spent,24)
 assert.deepEqual(paid,step(opening(),key.dash,key.dash))
 const denied=step({...opening(),reserve:12,spent:88},...pair)
 assert.equal(denied.reserve,12);assert.ok(denied.players.every(p=>!p.rush))
 assert.equal(denied.event.actor,-1)
})

test('Every tick in a 200-trace rehearsal matches fixed-step replay at six presentation rates',()=>{
 const result=rehearse()
 assert.equal(result.syntheticTraces,200)
 assert.equal(result.perPilot,100)
 assert.deepEqual(result.checks.map(c=>c.fps),[24,30,60,75,120,144])
 for(const check of result.checks){
  assert.equal(check.frames,check.fps*result.seconds)
  assert.equal(check.matchingTicks,hz*result.seconds)
 }
 for(const kind of ['dash','hit','launch','blast','clash','dry'])assert.ok(result.events[kind]>0,kind)
 assert.ok(result.spent>100&&result.returned>0)
 assert.equal(result.reserve,100+result.returned-result.spent)
})
