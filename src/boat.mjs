import * as T from 'three'
import {vec,holder,ball,stick,curve,panel,weld,halo,pennant} from './model.mjs'
import {costume} from './clockwork.mjs'
import {captain} from './captain.mjs'
import {rig} from './rig.mjs'
import {launch} from './keel.mjs'
import {arc,mix,ease,pulse,unit} from './director.mjs'

export function paperBoat(scene,ink,detail=true,style=0){
 const root=holder(scene), ship=holder(root)
 const {glint,lamp:lightHouse,windows}=launch(ship,ink,detail)

 const keeper=detail?captain(ship,ink,0):null
 const aft=detail?captain(ship,ink,1):null,stars=detail?captain(ship,ink,2):null
 if(keeper){
   keeper.root.position.set(.024,.55,-.714);keeper.root.scale.setScalar(1.108)
   stars.root.position.set(-.021,.561,.117);stars.root.scale.setScalar(.975)
   aft.root.position.set(.182,.544,.887);aft.root.scale.setScalar(1.034)
 }
 const wings=rig(ship,ink,keeper,stars)
 const change=keeper?costume(keeper,ink):null
 const center=vec(),lamp=vec()
 const trails=[]
 if(detail)for(const s of [-1,1]){
   const m=ink.material(s<0?0xffb836:0x9cdfd3,.35,.09,.31)
   trails.push({s,tail:pennant(ship,m,32)})
 }
 function animate(d,angle,fly){
   const t=d.t, wind=d.isSlow?.22:mix(.19,1.,fly), sweep=d.isSlow?0:Math.sin(3.83*t)
   ship.rotation.z=.042*(1-fly)*sweep+angle
   ship.rotation.x=.034*(1-fly)*Math.sin(t*2.682)+.081*fly*Math.sin(t*1.34)
   wings(d,fly,angle)
   glint.scale.setScalar(1.17+.12*sweep+.15*d.dark)
   lightHouse.rotation.z=-ship.rotation.z*.91
   for(const {i,gleam} of windows){
     const echo=d.respond?.[i]||0
     gleam.material.uniforms.opacity.value=.44+.24*Math.sin(3.52*t-1.38*i)+echo*2.6
     gleam.scale.setScalar(.59+echo*.47)
   }
   glint.material.uniforms.opacity.value=.79+.24*sweep
   if(keeper){
     keeper.pose(d,angle,wind);aft.pose(d,angle,wind);stars.pose(d,angle,wind)
     change(d)
     ship.updateWorldMatrix(true,true)
     glint.getWorldPosition(lamp)
     ink.update(d,lamp)
   }
   for(const {s,tail} of trails){
     tail.mesh.visible=fly>.18
     if(fly>.18)tail.update(u=>{
       const time=t*4.47-u*9.1,x=1-u
       return [s*(.43+u*(1.36+.26*Math.sin(time)))-u*u*angle*3.3,
         .399+u*(.13+.43*Math.sin(time+s))-.3*u*u, .48+u*fly*5.46,
         .036*x,.062*(1-u)*Math.sin(time+1.01),0]
     })
   }
 }
 return {root,ship,glint,animate,center,crew:[keeper,aft,stars]}
}
