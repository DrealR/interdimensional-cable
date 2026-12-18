import test from 'node:test'
import assert from 'node:assert/strict'
import {hz,limit,key,opening,step,partner,rewind,command} from '../src/sky-law.mjs'

const {up,down,left,right,guard,dash,strike,blast}=key
function run(s,count,buttons=()=>[]){
 const events=[]
 for(let i=0;i<count&&!s.ended;i++){
  s=step(s,...buttons(i,s))
  if(s.event?.tick===s.tick)events.push(s.event)
 }
 return {s,events}
}
function near(){
 const s=opening()
 s.players[0].x=-.84;s.players[1].x=.84
 for(const p of s.players)p.z=0
 return s
}
test('Hover holds altitude. Flight banks in depth and brakes without falling.',()=>{
 const idle=run(opening(),hz).s
 assert.deepEqual(idle.players,opening().players)
 const climbing=run(idle,60,()=>[right|up,down|left]).s
 const p=climbing.players[0]
 assert.ok(p.x>0&&p.y>7&&p.z>-.93)
 const coast=run(climbing,40).s
 assert.ok(coast.players[0].y>p.y)
 assert.equal(run(coast,hz).s.players[0].y,coast.players[0].y)
 const atWall=run(coast,300,()=>[left|up,right|down]).s
 assert.deepEqual(atWall.players.map(p=>[p.x,p.y]),[[-22,15],[22,0]])
})
test('A chase brakes at reach, and a single queued attack follows it across the full sky',()=>{
 const pilot=run(opening(),24,i=>[i?0:dash]).s.players[0]
 assert.equal(pilot.rush,0)
 assert.ok(pilot.x>1.5&&pilot.x<2.25&&Math.abs(pilot.vx)<.001)
 const s=opening()
 Object.assign(s.players[0],{x:-22,y:0,z:-9})
 Object.assign(s.players[1],{x:22,y:15,z:9})
 const result=run(s,155,i=>[i?0:dash|strike])
 assert.deepEqual(result.events.map(e=>e.type),['dash','hit'])
 assert.equal(result.s.players[1].hp,96)
})
test('Held and individually tapped strikes chain. Hitstop preserves the contact pose.',()=>{
 const burst=run(opening(),150,i=>[strike|(i?0:dash)])
 const taps=run(opening(),150,(i,s)=>[!i?dash|strike:s.event?.tick===s.tick&&s.event.type==='hit'?strike:0])
 for(const arm of [burst,taps]){
  assert.deepEqual(arm.events.map(e=>e.type),['dash','hit','hit','launch'])
  assert.equal(arm.s.players[1].hp,82)
  assert.ok(arm.s.players[1].x>12&&arm.s.players[1].y>7)
 }
 const atContact=run(near(),10,()=>[strike]).s
 assert.equal(atContact.freeze,5)
 assert.equal(atContact.players[0].attack,10)
 const held=run(atContact,5,()=>[strike]).s
 assert.deepEqual(held.players,atContact.players)
 assert.equal(held.freeze,0)
})
test('Timed counter, ordinary block, shield break, dodge and equal clash have distinct outcomes',()=>{
 const duel=reply=>run(near(),20,i=>[i?0:strike,reply(i)])
 const counter=duel(i=>i>=5?guard:0)
 assert.equal(counter.s.event.type,'counter')
 assert.deepEqual(counter.s.players.map(p=>p.hp),[96,100])
 assert.equal(duel(()=>guard).s.event.type,'block')
 const pressure=run(near(),100,()=>[strike,guard])
 assert.deepEqual(pressure.events.map(e=>e.type),['block','block','break'])
 const dodge=duel(i=>i===3?guard|dash:0)
 assert.equal(dodge.s.event.type,'evade')
 assert.ok(dodge.s.players[1].z< -2&&dodge.s.players[1].hp===100)
 const clash=duel(i=>i?0:strike)
 assert.equal(clash.s.event.type,'clash')
 assert.deepEqual(clash.s.players.map(p=>p.hp),[100,100])
 assert.ok(clash.s.players[0].vx<0&&clash.s.players[1].vx>0)
})
test('A pulse flies independently, can be intercepted, reflected, or dodged',()=>{
 const fire=answer=>run(opening(),90,i=>[i?0:blast,answer(i)])
 const direct=fire(()=>0)
 assert.deepEqual(direct.events.map(e=>e.type),['blast','blastHit'])
 assert.ok(direct.s.players[1].hp<100)
 const repel=fire(i=>i>=28?guard:0)
 assert.deepEqual(repel.events.map(e=>e.type),['blast','counter','blastHit'])
 assert.deepEqual(repel.s.players.map(p=>p.hp),[93,100])
 const clash=fire(i=>i?0:blast)
 assert.equal(clash.s.event.type,'clash')
 assert.equal(clash.s.shots.length,0)
 const evade=fire(i=>i===21?guard|dash:0)
 assert.ok(evade.s.players.every(p=>p.hp===100))
})
test('Shared energy is debited atomically even for different requests and recovers under held input',()=>{
 const low={...opening(),reserve:20,spent:80}
 for(const keys of [[dash,blast],[blast,dash],[dash,dash],[blast,blast]]){
  const s=step(low,...keys)
  assert.equal(s.spent,80);assert.equal(s.reserve,20)
  assert.ok(s.players.every(p=>!p.cast&&!p.rush))
  assert.equal(s.event.type,'dry')
 }
 const paid=step(opening(),dash,blast)
 assert.equal(paid.spent,28);assert.equal(paid.reserve,72)
 const refill=run({...opening(),reserve:0,spent:100},150,()=>[blast,0])
 assert.ok(refill.events.some(e=>e.type==='blast'))
 const both=run(low,60,()=>[guard,guard]).s
 assert.equal(both.reserve,33);assert.equal(both.lamps,1)
})
test('A mirrored full round conserves every point, stays bounded and replays exactly',()=>{
 const mirror=k=>(k&~3)|((k&1)<<1)|((k&2)>>1)
 const a=opening(),start=structuredClone(a),tape=[]
 let s=a,t=opening()
 for(let frame=0;frame<limit&&!s.ended;frame++){
  const x=partner(s,0),y=partner(s,1)
  tape.push([x,y]);s=step(s,x,y);t=step(t,mirror(y),mirror(x))
  assert.equal(s.reserve,100+s.returned-s.spent)
  assert.ok(s.reserve>=0&&s.reserve<=100&&s.lamps>=0&&s.lamps<=12)
  for(const [i,p] of s.players.entries()){
   const q=t.players[1-i]
   assert.ok(Math.abs(p.x)<=22&&p.y>=0&&p.y<=15&&Math.abs(p.z)<=9)
   assert.ok(p.hp>=0&&p.hp<=100&&p.shield>=0&&p.shield<=100)
   assert.ok(Math.abs(p.x+q.x)<1e-7&&Math.abs(p.y-q.y)<1e-7&&Math.abs(p.z+q.z)<1e-7)
   assert.equal(p.hp,q.hp)
  }
 }
 assert.deepEqual(a,start)
 assert.ok(s.ended&&s.tick<limit)
 assert.ok([0,1].includes(s.winner))
 assert.equal(step(s,up,blast),s)
 assert.deepEqual(rewind(tape).at(-1),s)
 const idle=run(opening(),limit).s
 assert.equal(idle.winner,-1);assert.equal(idle.tick,90*hz)
})
test('Old snapshots, including projectiles, never change under later inputs',()=>{
 const s=run(opening(),14,i=>[i?0:blast]).s
 assert.equal(s.shots.length,1)
 const saved=structuredClone(s)
 run(s,100,()=>[right,guard])
 assert.deepEqual(s,saved)
})
test('Only unambiguous play cues resolve to button masks',()=>{
 assert.equal(command('dash right and punch'),dash|right|strike)
 assert.equal(command('Dodge!'),guard|dash)
 assert.equal(command('Dive and fire'),down|blast)
 for(const text of ['no strike','left right','up and down','guard and hit','__proto__',{},null,'x'.repeat(101)])
  assert.equal(command(text),null)
})
test('A chase tapped once during launcher hitstop survives until the first legal cancel',()=>{
 const flight=run(opening(),160,(i,s)=>{
  if(i===0)return [dash|strike]
  if(s.event?.type==='launch')return [s.event.tick===s.tick?dash|strike:0]
  if(s.tick>92)return [0]
  return [strike]
 })
 assert.deepEqual(flight.events.slice(0,6).map(e=>e.type),['dash','hit','hit','launch','dash','hit'])
 assert.equal(flight.s.spent,24)
})
