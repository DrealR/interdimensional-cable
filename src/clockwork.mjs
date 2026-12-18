import * as T from 'three'
import {holder,ball,stick,put,curve,weld,halo,panel} from './model.mjs'
import {arc,ease,pulse,mix} from './director.mjs'
import {traveler} from './traveler.mjs'

// Use the same skeleton in both bodies. A fingertip remains the tip of the
// same pointer and every local joint keeps its rotation through the handoff.
export function costume({root,body,head,arms},ink){
 const m=ink.material,orange=m(0xeb6421,.35,.67,.046),edge=m(0xffcc74,.16,.94,.079),
 navy=m(0x0b2235,.51,.5),lead=m(0x33404b,.31,.61),enamel=m(0x14676b,.42,.48),
 ivory=m(0xffdfa3,.22,.35,.12),brass=m(0xad581e,.41,.82),eye=m(0x96edeb,.09,.2,.91)
 const human=[]
 body.traverse(a=>{if(a.isMesh)human.push(a)})
 const bot=[],mount=(joint,x=0,y=0,z=0)=>{
   const o=holder(joint,x,y,z);bot.push(o);return o
 }
 const dome=mount(head),chest=mount(body)
 ball(dome,orange,0,.108,-.002,.233,.212,.204,28)
 ball(dome,edge,0,.094,.063,.233,.169,.173,24)
 ball(dome,navy,0,.088,.083,.226,.157,.176,24)
 for(const k of [-1,1]){
   ball(dome,eye,k*.087,.099,.245,.018,.049,.011,14)
   ball(dome,brass,k*.194,.257,-.061,.101,.102,.104,18)
   ball(dome,orange,k*.205,.269,-.052,.094,.082,.106,16)
   stick(dome,edge,[k*.19,.266,.029],[k*.204,.269,.048],.067,.068,14)
   ball(dome,enamel,k*.205,.27,.049,.047,.05,.013,14)
   ball(dome,eye,k*.205,.27,.066,.013)
   stick(dome,brass,[k*.208,.1,0],[k*.252,.1,0],.089,.074,20)
   stick(dome,edge,[k*.242,.1,0],[k*.262,.1,0],.053,.052,18)
 }
 curve(dome,eye,[[-.03,.043,.254],[0,.035,.26],[.034,.043,.254]],.004,9)
 stick(dome,edge,[0,.251,0],[0,.357,0],.015,.006)
 ball(dome,eye,0,.366,0,.017)
 for(let i=-2;i<=2;i++)ball(dome,ivory,i*.035,.158,-.193,.008,.029,.01)
 weld(dome)
 stick(chest,lead,[0,-.046,0],[0,.51,0],.09,.081,12)
 stick(chest,orange,[0,.04,0],[0,.355,0],.151,.187,16)
 for(const y of [.069,.335,.37,.405])stick(chest,edge,[0,y,0],[0,y+.014,0],y===.335?.198:.161,y===.335?.198:.159,24)
 ball(chest,navy,0,.22,.169,.103,.1,.037)
 put(chest,new T.TorusGeometry(.085,.012,8,22),edge,0,.22,.195)
 ball(chest,eye,0,.22,.209,.064,.063,.023,18)
 for(const {s,shoulder,elbow,fist,pointer} of arms){
   const arm=mount(shoulder),fore=mount(elbow),hand=mount(fist),finger=mount(pointer)
   ball(arm,enamel,0,0,0,.104,.108,.108)
   stick(arm,brass,[s*.066,0,0],[s*.19,0,0],.073,.057,14)
   stick(arm,edge,[s*.09,0,0],[s*.115,0,0],.083,.072,14)
   ball(fore,navy,0,0,0,.071)
   stick(fore,orange,[s*.038,0,0],[s*.181,0,0],.065,.096,15)
   stick(fore,edge,[s*.152,0,0],[s*.181,0,0],.095,.102,16)
   ball(hand,lead,s*.034,0,0,.062,.053,.046)
   for(let j=0;j<3;j++)ball(hand,edge,s*.075,-.028+.02*j,.029,.026,.011,.014,8)
   stick(finger,edge,[0,0,0],[s*.089,0,0],.017,.013,10)
   ball(finger,eye,s*.088,0,0,.014)
   stick(chest,lead,[s*.077,.032,0],[s*.109,-.132,.079],.071,.063,12)
   stick(chest,orange,[s*.106,-.117,.077],[s*.118,-.301,.074],.071,.092,12)
   ball(chest,navy,s*.116,-.304,.108,.096,.073,.128)
   for(const part of [arm,fore,hand,finger])weld(part)
 }
 weld(chest)
 const wings=[]
 for(const s of [-1,1]){
    const wing=holder(body,s*.083,.29,-.108)
    for(const [i,h] of [[0,1],[1,-.73]]){
       const points=[[0,0,0],[s*.28,h*.38,-.15],[s*.68,h*.51,-.22],[s*.652,h*.211,-.23],[s*.495,h*.058,-.23],[s*.175,-.026,-.05]]
       panel(wing,enamel,...points)
       curve(wing,edge,[...points,points[0]],.014,29)
       for(const p of points.slice(1,5))stick(wing,ivory,[0,0,.01],p,.006,.003)
       ball(wing,orange,s*.498,h*.264,-.168,.091,.104,.043)
       ball(wing,eye,s*.498,h*.264,-.135,.056,.058,.028)
    }
    weld(wing);wings.push({s,wing})
 }
 const light=halo(root,0xffbb67);light.position.y=.45
 return function change(d){
   const {t,isSlow}=d
   const id=traveler(Math.round(120*t),0,d.masks||[])
   const [wool,metal,moth]=id.weights
   const pulse0=arc(21.32,23.67,24.83,26.29,t)
   const bob=isSlow?0:Math.sin(4.63*t)*.061
   const shed=4*id.mix*(1-id.mix)
   root.position.set(.024+.14*pulse0,.55+(.83+bob)*pulse0+.372*metal+(.94+bob)*moth,
       -.714-.52*pulse0-.17*moth)
   root.scale.setScalar(1.108*(wool+1.4*metal+.452*moth))
   for(const o of human)o.visible=metal<.5
   for(const o of bot)o.visible=metal>=.5
   for(const {s,wing} of wings){
     wing.visible=moth>.003
     wing.scale.setScalar(Math.max(.001,moth))
     wing.rotation.y=s*(.26+.72*Math.sin(t*(isSlow?3:24)))
   }
   const answer=arc(21.35,22.53,25.26,26.51,t)
   body.rotation.y+=1.18*answer-.77*arc(26.2,27.2,28.87,31.4,t)
   body.rotation.x+=.246*answer
   arms[0].shoulder.rotation.z+=.76*answer-.83*metal*id.reach
   arms[1].shoulder.rotation.z+=.67*answer+.55*arc(26.4,27.1,29.3,31,t)*id.reach
   arms[1].elbow.rotation.y+=answer*.741
   light.visible=shed>.004||moth>.001
   light.material.uniforms.opacity.value=(isSlow?.15:1.31)*shed+.44*moth
   light.scale.setScalar(2.61+1.17*shed)
   return id
 }
}
