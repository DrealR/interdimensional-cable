import * as T from 'three'
import {vec,holder,put,ball,stick,curve,weld} from './model.mjs'
import {seed} from './weather.mjs'

const tau=Math.PI*2
// Two cords wind around a transported frame on each braid. The knots are
// separate geometry and shade differently when a head turns into the sun.
function twist(o,m,a,points,gauge=.024,pitch=3){
 const spline=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
 const n=Math.ceil(10*pitch),frames=spline.computeFrenetFrames(n,false)
 for(let j=0;j<2;j++){
   let line=[]
   for(let i=0;i<=n;i++){
     const t=i/n,phase=t*pitch*tau+j*Math.PI
     let p=spline.getPointAt(t)
     p.addScaledVector(frames.normals[i],gauge*.417*Math.sin(phase))
     p.addScaledVector(frames.binormals[i],gauge*.417*Math.cos(phase))
     line.push(p.toArray())
   }
   curve(o,j?m:a,line,gauge*.688,n)
 }
}
export function twists(head,palette,type){
 const m=palette.material
 const o=holder(head)
 const plum=m(type===1?0x351935:0x301120,.64),auburn=m(type===1?0x4c224b:0x541d2c,.74),
    dark=m(0x1e111e,.43),gold=m(0xffbc4e,.13,.87,.058),brass=m(0xc37b2e,.46,.89),
    cream=m(0xffefcc,.53,.01,.12),glow=m(0x71ebcb,.2,.17,.12)
 ball(o,plum,0,.134,-.047,.188,.197,.177,22)
 for(let i=0;i<12;i++){
   const a=i/11*Math.PI
   const from=.155*Math.cos(a),dz=.157*Math.sin(a)
   twist(o,plum,i%3?auburn:dark,[[from,.142,.018+dz*.745],
    [.175*Math.cos(a),.187+.04*Math.sin(a),.008+dz*.86],
    [.163*Math.cos(a),.254+.056*Math.sin(a),.003],
    [.097*Math.cos(a),.258,-.137],[.043*Math.cos(a),.182,-.191]],.035,3.46)
 }
 for(const s of [-1,1]){
   const count=type===1?8:4
   for(let j=0;j<count;j++){
     const a=j/count*Math.PI
     const co=Math.cos(a),si=Math.sin(a)
     const x=s*(.094+.064*si)
     let end=type===1?-.195-.064*si:type===2?-.098:.042
     twist(o,plum,j%3?auburn:dark,[[s*.06,.28,-.024],[x,.216,.091*co-.051],
       [s*(.179+.012*si),.124,.125*co-.064],[x*1.21,end*.34,.131*co-.098],[s*(.124+.075*si),end,.183*co-.113]],
       type===1?.034:.024,3.28)
     if(type===1)ball(o,gold,s*(.124+.075*si),end,.183*co-.113,.026,.028,.026,8)
   }
   if(type===0){
     const x=.155*s,y=.286,z=-.119
     ball(o,plum,x,y,z,.132,.133,.13,16)
     for(let j=-3;j<=3;j++){
       let path=[]
       for(let k=0;k<13;k++){
         const a=(k/12)*tau
         const u=j*.035,r=Math.sqrt(.0159-u*u)
         path.push([x+r*Math.cos(a),y+u*.85+r*.36*Math.sin(a),z+r*Math.sin(a)-.32*u])
       }
       twist(o,plum,j%2?auburn:dark,path,.022,4.55)
     }
   }
   if(type===2){
     for(const j of [-1,1]){
        const a=.132*s
        twist(o,plum,auburn,[[a,.139,.044],[s*.169,.084,.05],[s*.17,-.045,.032],[s*(.171+.01*j),-.167,.052]],.026,2.63)
     }
     ball(o,m(0xc889df,.66),s*.181,-.151,.065,.041,.045,.043,10)
   }
 }
 if(type===0){
    for(let i=0;i<6;i++){
      const v=tau*i/6
      const petal=ball(o,cream,-.136+.033*Math.cos(v),.242+.033*Math.sin(v),.088,.031,.016,.014,10)
      petal.rotation.z=v
    }
    ball(o,gold,-.136,.242,.108,.021)
 }
 if(type===1){
   const b=put(o,new T.TorusGeometry(.033,.009,6,4),glow,.136,.244,.083)
   b.rotation.z=.34;b.rotation.y=.64
 }
 if(type===2){
    const knit=m(0xa867bb,.96),band=m(0x643771,.91)
    ball(o,knit,0,.247,-.046,.218,.146,.218,24)
    const brim=put(o,new T.TorusGeometry(.199,.026,8,40),band,0,.235,-.039)
    brim.rotation.x=Math.PI/2+.087
    for(let j=0;j<20;j++){
      const a=j*tau/20
      curve(o,knit,[[.212*Math.cos(a),.222,.212*Math.sin(a)-.046],
       [.198*Math.cos(a),.311,.198*Math.sin(a)-.046],
       [.137*Math.cos(a),.366,.137*Math.sin(a)-.046],
       [.031*Math.cos(a),.389,.031*Math.sin(a)-.046]],.0081,6)
    }
    ball(o,band,0,.389,-.049,.027)
 }
 weld(o)
}

export function face(head,palette,role){
 const pupils=[]
 const m=palette.material,mask=holder(head), eyes=holder(head,0,.075,.157)
 const skin=m([0xb4613c,0x994929,0xb76842][role],.18),nose=m(0xca7049,.12),
   flush=m(0xbc5035,.1),highlight=m(0xfff3cb,.1,.0,.75),sclera=m(0xf1dbbd,.18,.0,.25),
   dark=m(0x190d19),velvet=m(0x491821),tongue=m(0xe57a6d),iris=m(0x69350d,.09,.19,.07),metal=m(0xeaae4a,.03,.84,.02),
   amber=m(0xcc772a,.01,.31,.13)
 // Full cheeks and a soft jaw, with eyes set on the same curve as the brow.
 const skull=ball(mask,skin,0,.077,.012,.162,.172,.148,26)
 ball(mask,skin,0,.019,.039,.148,.117,.123,22)
 for(const s of [-1,1]){
   ball(mask,skin,s*.154,.054,.007,.032,.047,.026,12)
   ball(mask,metal,s*.163,.022,.027,.017,.017,.015,9)
   const x=s*.068
   curve(mask,dark,[[s*.039,.14,.142],[s*.068,.152,.131],[s*.104,.141,.104]],.0064,8)
   const e=holder(eyes,x,.007,-.019)
   e.rotation.y=s*.343
   ball(e,dark,0,.003,.0,.051,.055,.021,16)
   ball(e,sclera,0,-.002,.002,.046,.048,.021,15)
   const pupil=holder(e);pupils.push(pupil)
   ball(pupil,iris,-s*.007,-.003,.019,.034,.039,.012,14)
   ball(pupil,amber,-s*.008,-.014,.027,.027,.023,.007,12)
   ball(pupil,dark,-s*.008,.003,.027,.024,.032,.008,13)
   ball(pupil,highlight,-.013,.018,.035,.009,.01,.004,9)
   ball(pupil,highlight,.009,-.016,.035,.0042,.005,.003,7)
   weld(pupil)
   for(let j=0;j<3;j++){
     const u=.027+.009*j,h=.045-.009*j
     curve(e,dark,[[s*u,h,.006],[s*(u+.008),h+.004,.007],[s*(u+.013),h+.013,.008]],.0032,4)
   }
   weld(e)
   for(let i=0;i<4;i++)ball(mask,velvet,s*(.082+.012*i),.028-.008*(i%2),.143-.0097*i,.0027,.0028,.0029,6)
   if(role===2){
      const ring=put(mask,new T.TorusGeometry(.069,.0052,7,32),metal,s*.078,.078,.198)
      ring.rotation.y=s*.115
      curve(mask,metal,[[s*.144,.081,.189],[s*.165,.084,.103],[s*.17,.099,.014]],.004,7)
   }
 }
 if(role===2)curve(mask,metal,[[-.01,.085,.201],[0,.093,.207],[.01,.085,.201]],.0047,6)
 ball(mask,nose,0,.04,.163,.019,.014,.017,14)
 const smile=holder(head,0,-.012,.157)
 // Crescent smile follows the lower lip, with two tiny moving mouth corners.
 ball(smile,velvet,0,0,0,.043,.022,.009,16)
 ball(smile,tongue,.002,-.009,.006,.027,.009,.005,12)
 curve(smile,sclera,[[-.034,.006,.006],[-.01,.004,.008],[.018,.005,.008],[.033,.009,.006]],.0053,9)
 curve(smile,dark,[[-.053,.019,-.007],[-.029,.009,.004],[0,.01,.013],[.034,.013,.005],[.053,.023,-.007]],.0039,12)
 weld(mask);weld(smile)
 return (t,turn,rest,look)=>{
   for(const p of pupils){p.position.x=.008*look.x;p.position.y=-.019*look.y}
   const blink=(t+role*.673)%4.973
   eyes.scale.y=1-.926*Math.max(look.blink,Math.exp(-(((blink-.96)/.053)**2)))
   smile.scale.x=1+.184*look.answer
   smile.scale.y=.58+.59*turn+.14*Math.cos(3.66*t+role)-.26*rest+.16*look.answer
   smile.rotation.z=.051*Math.sin(2*t)
 }
}
