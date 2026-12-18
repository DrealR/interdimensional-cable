import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {follow} from '../src/camera.mjs'
import {opening,step,partner,hz} from '../src/sky-law.mjs'
const {PerspectiveCamera,Vector3}=createRequire(import.meta.url)('three')
const make=()=>new PerspectiveCamera(44,1,.08,880)
const ratios=[.42,.56,.75,1,1.5,16/9,2.38]
test('a depth dodge across the sightline does not flip the camera',()=>{
 const s=opening()
 s.players[0].x=0;s.players[0].z=-2;s.players[1].z=2
 for(const ratio of ratios){
  const camera=make()
  let before
  for(let i=-100;i<=100;i++){
   s.players[1].x=i/100
   follow(camera,s,1,false,ratio)
   if(before)assert.ok(before.angleTo(camera.quaternion)<.013)
   before=camera.quaternion.clone()
  }
 }
})
test('both fighters stay in frame at portrait and landscape aspect ratios',()=>{
 let s=opening(),high=0,count=0
 const cam=make()
 for(let n=0;n<5800&&!s.ended;n++){
  s=step(s,partner(s,0,1),partner(s,1,0))
  if(n%8!==0&&!s.freeze)continue
  for(const ratio of ratios){
   follow(cam,s,s.tick/hz,false,ratio)
   for(const p of s.players)for(const dy of [0,1.25,2.6]){
    const v=new Vector3(p.x,p.y+dy,p.z).project(cam)
    assert.ok(Math.abs(v.z)<1)
    high=Math.max(high,Math.abs(v.x),Math.abs(v.y));count++
   }
  }
 }
 assert.ok(count>=10000)
 assert.ok(high<.97,'largest screen coordinate '+high)
})
test('reduced motion removes impact shake, drift and changes to field of view',()=>{
 const cam=make(),s=opening()
 const saved=structuredClone(s)
 follow(cam,s,0,true,16/9)
 const matrix=cam.matrixWorld.clone(),fov=cam.fov
 assert.deepEqual(s,saved)
 s.event={type:'hit',tick:0,force:1.5}
 s.players[0].vx=55
 follow(cam,s,73,true,16/9)
 assert.ok(cam.matrixWorld.equals(matrix))
 assert.equal(cam.fov,fov)
})
test('different render histories converge on the same shot at the same tick',()=>{
 const a=make(),b=make()
 let s=opening()
 for(let i=0;i<150;i++){
  s=step(s,partner(s,0,1),partner(s,1,1))
  follow(a,s,s.tick/hz,false,1.7)
 }
 follow(b,s,s.tick/hz,false,1.7)
 assert.ok(a.matrixWorld.equals(b.matrixWorld));assert.ok(a.projectionMatrix.equals(b.projectionMatrix))
})
