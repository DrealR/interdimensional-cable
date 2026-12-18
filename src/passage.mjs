import {vec,surfaces,holder,halo} from './model.mjs'
import {paperBoat} from './boat.mjs'
import {arc,ease,mix,pulse,unit} from './director.mjs'

export function passage(world,noise,ocean){
 const finish=surfaces(noise,ocean)
 const lead=paperBoat(world,finish,true)
 const light=halo(world,0xfbe3a4)
 const compass=halo(world,0xfffae4)
 const desk=vec(),aim=vec(),turn=vec()
 function fly(ctx){
  const {d,camera,half,ratio,mode,s,interactive,clock,opts}=ctx
  const {t,turn:look,cast,night,space}=d
  const mini=Math.min(1,ratio)
  const slow=d.isSlow?0:1
  const fold=arc(25.5,32.2,78.9,85,t)
  const open=Math.max(fold,d.entrance)
  const air=Math.max(arc(23.7,31.45,77.1,85.9,t),d.entrance)
  const close=arc(11.6,15.8,17,20.9,t),check=arc(54.4,58.7,62,66.6,t)
  const small=arc(39,44,48.5,54,t)+arc(65,68,72.2,77,t)
  const run=ease(3.8,7.03,t)*(1-ease(88.1,91.5,t))
  const hover=arc(20.33,22.73,28.23,32,t)
  const orient=(opts.auto===false?1:.48)
  const leadX=(orient*.649*s.x/26+.168*Math.sin(.683*t+.89)*slow)*(1-.70*close-.83*check)-.016*close-.13*check-.095*hover
  const leadY=.061*Math.sin(t*1.024)*slow+.49*s.y/15*orient
  let far=8.36+1.17*Math.sin(t*.54)-6.8*close-3.6*arc(20,23,24,29,t)
       +ease(28.,35.,t)*8.1+small*24.1+4.7*night-15.2*check-8.44*ease(76.,82.,t)
  far=mix(far,4.28+.12*Math.sin(t*2.19),hover)
  far=Math.max(3.52-.42*check,far-.21*close-2.75*check)
  far=mix(far,4.23,check)
  const depth=far*(1+(1-mini)*.325)+mix(27,0,run)+(clock?4:0)
  const rise=Math.max(air,space)
  const angle=slow*mix(s.vx*.006,Math.sin(1.033*t)*.19+s.vx*.012,rise)
  const dy=mix(-.34,leadY-.14,air)-check*.085-.115*hover
  turn.set(leadX*half*ratio*depth,dy*half*depth,-depth)
  desk.copy(turn).applyMatrix4(camera.matrixWorld)
  const chop=-.041+.032*Math.sin((desk.z*1.07+desk.x*.3)+t*1.51)+.018*Math.cos(desk.z*.82+t*1.69)
  desk.y=mix(chop,Math.max(chop,desk.y-.331),rise)
  const size=.817*run*(interactive?.465:1)*(1-.12*(1-mini))
  lead.root.scale.setScalar(size)
  lead.root.position.copy(desk)
  lead.root.rotation.y=camera.rotation.y+ .216*Math.sin(.773*t)*slow+-1.25*close-1.217*check-1.344*hover-.0152*s.vx
  if(interactive){
   const offset=vec(.018,.54,.46).applyQuaternion(camera.quaternion)
   lead.root.position.copy(camera.position).addScaledVector(offset,-1.)
   lead.root.rotation.y=camera.rotation.y
  }
  lead.root.visible=run>.011
  if(lead.root.visible)lead.animate(d,angle,open)
  const call=arc(54.8,58.05,65.33,69.77,t)
  light.visible=compass.visible=call>.007
  if(light.visible){
   const xx=mix(.56,.04,ease(63,67.6,t))
   const yy=mix(.486,.02,ease(63,67.6,t))
   aim.set(xx*half*ratio*55,yy*half*55,-55).applyMatrix4(camera.matrixWorld)
   light.position.copy(aim);compass.position.copy(aim)
   const burst=1+15*ease(65.3,68.99,t)
   light.scale.set(7*burst,7*burst,1)
   compass.scale.set(1.44*burst,1.44*burst,1.)
   light.material.uniforms.opacity.value=call*(.86+.21*Math.sin(t*7))
   compass.material.uniforms.opacity.value=call*3.5
  }
  return {open,air,chop,lead,size,depth,call}
 }
 return fly
}
