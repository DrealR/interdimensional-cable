import test from 'node:test'
import assert from 'node:assert/strict'
import {movement,expose,duration,reduceScene} from '../src/spark.mjs'
import {contour} from '../src/wingbeat.mjs'
import {spell,suggest} from '../src/spells.mjs'
const pair=(i,n=60)=>[{x:i-n,y:4,z:1},{x:n-i,y:5,z:2}]
const frames=Array.from({length:121},(_,i)=>pair(i))
test('the light spell is local and accepts either promise',()=>{
 for(const words of ['Shape your light. Shape your spark.','Shape your light','Shape my spark','show our paths','slow it down'])assert.equal(spell(words),'shape')
 assert.equal(suggest([[0,'shape your light']],true),null)
})
test('both paths use the same view and the nearest approach keeps its tick',()=>{
 const shot=movement(frames,'DED')
 assert.equal(shot.notes,'DED')
 assert.equal(shot.meet,60)
 assert.equal(shot.lines[0].length,121)
 assert.ok(shot.lines[0][0][0]<shot.lines[1][0][0])
 assert.ok(shot.lines[0].at(-1)[0]>shot.lines[1].at(-1)[0])
 assert.ok(shot.lines.flat(2).every(q=>Math.abs(q)<.501))
 assert.deepEqual(shot.point,shot.lines[0][60].map((v,i)=>(v+shot.lines[1][60][i])/2))
 assert.equal(movement(frames,'<x>').notes,'EEE')
 assert.equal(movement([pair(0),pair(0)],'EEE'),null)
 assert.equal(movement([null,pair(0)],'EEE'),null)
})
test('the trace holds detached copies, with a 121-sample cap',()=>{
 const input=structuredClone(frames),shot=movement(input,'GGG')
 input.at(-1)[0].x=-178
 assert.deepEqual(shot,movement(frames,'GGG'))
 assert.deepEqual(shot,movement([pair(-13),...frames],'GGG'))
 assert.deepEqual(frames[0],pair(0))
})
test('the turn starts and ends on the original image and notes survive coarse frames',()=>{
 for(const t of [-3,NaN,0,duration,duration+55])assert.equal(expose(t).opacity,0)
 for(const fps of [10,24,30,60,90,120,144,360]){
  let sounded=0,changes=0
  for(let i=0;i<=5*fps;i++){
   const e=expose(i*1000/fps)
   for(const [k,v] of Object.entries(e))assert.ok(Number.isFinite(v)&&v>=0&&v<=(k==='notes'?3:1))
   changes+=e.notes-sounded;sounded=e.notes
  }
  assert.equal(changes,3)
 }
})
test('both open wing contours close at the body and accept short movement samples',()=>{
 for(const lower of [false,true]){
  assert.ok(contour(0,lower).every(n=>Math.abs(n)<1e-9))
  assert.ok(contour(1,lower).every(n=>Math.abs(n)<1e-9))
  let prev=contour(0,lower)
  for(let i=1;i<=500;i++){
   const q=contour(i/500,lower)
   assert.ok(Math.hypot(q[0]-prev[0],q[1]-prev[1])<.024)
   prev=q
  }
 }
 let depth=0
 const guard=(...argv)=>{for(const n of argv)if(typeof n==='number')assert.ok(Number.isFinite(n))}
 const ctx=new Proxy({save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop:guard}},createLinearGradient(){return {addColorStop:guard}}},{get:(o,p)=>o[p]??guard})
 for(const rows of [frames,frames.slice(0,2)])for(const t of [43,376,1082,2012,3366,3987,4851]){
  reduceScene(ctx,390,880,movement(rows,'DDG'),t)
  assert.equal(depth,0)
 }
})
