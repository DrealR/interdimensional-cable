import * as T from 'three'
import {vec,holder,put,ball,stick,curve,weld,pennant} from './model.mjs'
import {glance} from './glance.mjs'
import {face,twists} from './twists.mjs'
import {arc,ease,mix,pulse} from './director.mjs'

// The keeper's apprentice. Shoulder, elbow, head and wrists turn independently.
// A long scarf shows the direction of the wind even in a wide shot.
export function captain(parent,ink,role=0) {
  const mat=ink.material
  const skin=mat(0x9a4e2e,.22),light=mat(0xc17a4e), velvet=mat(0x1e131b,.38),
    hair=mat(0x180f1a,.6),curl=mat(0x3e211e,.48),gold=mat(0xffb444,.7,.76,.076),
    boot=mat(0x452b26,.49),coat=mat([0xe9681d,0x268782,0x804097][role],.98),hem=mat([0x9a3212,0x1a554e,0x551f75][role],.91),scarf=mat([0xf9a130,0x67b9a7,0xb97bcc][role],.96,.04,.086),
    collar=mat(0xf0dfc1,.52),inkblue=mat(0x10273a,.75),spark=mat(0xffedde,0,0,.44)
  const root=holder(parent),body=holder(root),head=holder(body,0,.518,.015)
  head.scale.setScalar(1.22)
  ball(body,inkblue,0,.005,0,.163,.116,.125)
  for(const sign of [-1,1]){
    const knee=[sign*.142,-.035,.234],heel=[sign*.156,-.281,.196]
    stick(body,inkblue,[sign*.072,0,0],knee,.073,.064)
    ball(body,inkblue,...knee,.0645)
    stick(body,boot,knee,heel,.061,.046)
    stick(body,gold,[knee[0],-.074,.227],[knee[0],-.089,.225],.063)
    ball(body,boot,sign*.156,-.297,.239,.057,.051,.103)
  }
  ball(body,coat,0,.185,0,.158,.255,.116)
  stick(body,coat,[0,-.042,0],[0,.25,0],.179,.131,20)
  stick(body,boot,[0,.092,0],[0,.132,0],.154,.151,20)
  stick(body,gold,[0,.104,0],[0,.119,0],.156,.152,20)
  ball(body,gold,.011,.113,.151,.036,.026,.007)
  for(let j=0;j<3;j++)ball(body,gold,.017,.19+.051*j,.137-j*.008,.009)
  stick(body,skin,[0,.343,0],[0,.502,0],.061,.066,14)
  ball(body,collar,0,.382,-.023,.174,.066,.139)
  ball(body,scarf,0,.407,.029,.146,.062,.117)
  ball(body,scarf,.078,.382,-.094,.065,.043,.067)
  const express=face(head,ink,role)
  twists(head,ink,role)
  for(const s of [-1,1]){
    const seam=[]
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/16
      seam.push([s*.17*Math.sin(a),.299+.06*Math.sin(a*2),.135*Math.cos(a)])
    }
    curve(body,hem,seam,.011,14)
    for(let j=0;j<10;j++){
      const a=(j+.5)*Math.PI/10
      ball(body,collar,s*.146*Math.sin(a),.346+.042*Math.sin(a),.116*Math.cos(a),.017,.026,.016,7)
    }
    stick(body,boot,[s*.084,.103,.112],[s*.112,.352,.105],.017,.018)
    ball(body,gold,s*.106,.267,.122,.022,.028,.008,10)
    ball(body,coat,s*.126,.188,.077,.064,.075,.041,10)
    ball(body,hem,s*.126,.222,.106,.056,.023,.028,10)
  }
  // Hand-stitched cap band and three small pins on the back of her coat.
  for(let i=0;i<3;i++)ball(body,gold,(i-1)*.044,.23-.023*Math.abs(i-1),-.126,.014)
  const arms=[]
  for(const s of [-1,1]){
    const shoulder=holder(body,s*.133,.318,.002)
    const elbow=holder(shoulder,s*.205,0,0)
    const fist=holder(elbow,s*.199,0,0)
    ball(shoulder,coat,0,0,0,.082,.086,.082)
    stick(shoulder,coat,[0,0,0],[s*.204,0,0],.077,.059,12)
    ball(elbow,hem,0,0,0,.055)
    stick(elbow,coat,[0,0,0],[s*.172,0,0],.063,.072,14)
    stick(elbow,collar,[s*.142,0,0],[s*.177,0,0],.072,.065,14)
    stick(elbow,gold,[s*.15,0,0],[s*.159,0,0],.073,.074,14)
    ball(fist,skin,s*.021,0,0,.062,.042,.034)
    ball(fist,skin,s*.022,.031,.019,.03,.022,.017)
    const pointer=holder(fist,s*.056,.016,.017)
    stick(pointer,light,[0,0,0],[s*.088,0,0],.015,.011,9)
    ball(pointer,light,s*.088,0,0,.011)
    for(let i=0;i<3;i++)ball(fist,skin,s*(.065-.005*i),.002-.013*i,.013,.027,.011,.019,8)
    arms.push({s,shoulder,elbow,fist,pointer})
    weld(fist);weld(elbow);weld(shoulder)
  }
  weld(body)
  const ribbon=pennant(root,scarf,22),edge=pennant(root,hem,22)
  function pose(d,angle,wind){
    const t=d.t+.047*role, point=arc(54.3,57.8,63,65.5,t), check=arc(12.1,15.6,18,20.8,t)
    const hear=arc(20.6,22.9,25.2,27.1,t)
    const go=arc(28,34,52,55,t)+arc(64.4,68,77,84,t)
    body.rotation.y=Math.PI-.45-(.89*check+1.85*point+.34*hear)+.13*role
    const look=glance(role,d.t,d.tap,d.isSlow)
    if(d.listen?.[role]===false){look.weight=look.answer=look.nod=look.x=look.y=0}
    express(t,check+point,hear,look)
    body.rotation.x=.092-go*.155+.029*Math.sin(2.469*t)
    head.rotation.y=-.55+.071*check+point*.224+.054*Math.sin(1.84*t)
    head.rotation.x=.03+.14*hear-.17*go-.05*check-.205*point+.026*Math.sin(t*1.71)
    head.rotation.z=-.091*check+.132*hear+Math.sin(t*1.03)*.043
    for(const {s,shoulder,elbow,fist,pointer} of arms){
      const p=s===1&&role===0?point:0
      shoulder.rotation.z=s*mix(-1.26+.23*go,.427,p)
      shoulder.rotation.y=-s*mix(.36+.59*go,-.12,p)
      elbow.rotation.z=s*mix(.71+.16*Math.sin(t*1.56),.046,p)
      elbow.rotation.y=-s*mix(1.26-.62*go,.013,p)
      pointer.rotation.z=s*(-1.6*(1-p)+p*.059)
      fist.rotation.x=.31*go
    }
    if(role===1){
      const dip=arc(8.6,11.6,16.7,19.2,t)+arc(70,79,82,84,t)
      const lean=arc(9,14,16.9,19.2,t)
      body.rotation.order='YXZ'
      body.rotation.y=2.64-.83*check+.048*Math.sin(1.66*t)
      body.rotation.x=.785*dip
      body.rotation.z=.187*dip
      body.position.set(.09*dip,.024*dip,.016)
      head.rotation.y=-.36+.36*point+.61*check+.12*Math.sin(t*1.8)
      head.rotation.x=-.204*dip-.48*point-.517*check
      head.rotation.z=-.293*dip
      const {shoulder,elbow,pointer}=arms[0]
      const target=vec(.728,.088+.044*Math.cos(5.19*t),1.071+.081*Math.sin(2.33*t))
      root.updateMatrix()
      body.updateMatrix()
      target.applyMatrix4(root.matrix.clone().multiply(body.matrix).invert()).sub(shoulder.position)
      const arm=new T.Quaternion().setFromUnitVectors(vec(-1,0,0),target.clone().normalize())
      shoulder.rotation.x=0
      shoulder.rotation.z=.89;shoulder.rotation.y=.141
      shoulder.quaternion.slerp(arm,dip)
      shoulder.scale.setScalar(mix(1,Math.min(1.235,target.length()/.545),dip))
      elbow.rotation.set(0,.4*(1-dip),-.37*(1-dip))
      pointer.rotation.z=.26*(1-dip)
    }
    if(role===2){
      const find=arc(9.7,12.2,13.87,15.9,t)+arc(42,46,51,54,t)
      body.rotation.y=2.53-.49*check+.077*Math.sin(t*1.047)
      head.rotation.y=-.316-.261*check+.32*find-.282*point
      head.rotation.x=.014-.287*find-.247*point
      arms[1].shoulder.rotation.z=-1.3+1.43*find
      arms[1].elbow.rotation.z=.71+.68*find
      arms[1].elbow.rotation.y=1.584-.31*find
    }
    if(d.eye&&look.weight>0){
      // Compute the eyeline in the torso's own coordinates, including roll and heave.
      const local=body.worldToLocal(d.eye.clone()).sub(head.position)
      const yaw=Math.atan2(local.x,local.z)
      const pitch=-Math.atan2(local.y-.079,Math.hypot(local.x,local.z))
      const facing=new T.Quaternion().setFromEuler(new T.Euler(
       T.MathUtils.clamp(pitch+look.y+.053*look.nod,-.86,.72),
       T.MathUtils.clamp(yaw+look.x*.49,-1.19,1.19),
       (role-1)*.063-.077*look.answer,'YXZ'))
      head.quaternion.slerp(facing,look.weight)
    }
    for(const [part,offset] of [[ribbon,0],[edge,.036]]){
      part.update(u=>{
        const time=t*(d.isSlow?.71:5.4)-u*8
        const width=(1-u*u)*.046+.012
        const v=(role===1?1.48:.53)+wind*.44
        return [body.position.x+.075+Math.sin(time*.78)*.087*u+u*(.07+.11*Math.cos(t*1.42)-angle*.23),
          .39+body.position.y+u*(.08+.105*Math.sin(time))-.14*u*(1-wind)+offset,
          .035+u*v,.011*Math.sin(time)*u,offset?.007:width,0]
      })
    }
  }
  return {root,body,head,arms,pose}
}
