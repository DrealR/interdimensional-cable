import * as T from 'three'
import {vec,holder,put,ball,stick,curve,weld} from './model.mjs'
import {arc,ease,pulse,mix} from './director.mjs'

// A kingfisher wing folds down the flank and opens one feather at a time.
// Each vane has camber, a brass shaft and a lighter trailing edge.
function feather(o,mats,len,width,index){
 const a=holder(o),{teal,ink,brass,tip,pearl,stroke}=mats
 const end=[0,-.056*index,len]
 const ridge=(u,b)=>[b*width*Math.sin(Math.PI*u)**.74+.026*Math.sin(u*Math.PI),
    .099*Math.sin(Math.PI*u)-.036*b*b*Math.sin(u*Math.PI)-.056*index*u,u*len]
 for(const sign of [-1,1]){
   const arr=[],tri=[]
   for(let i=0;i<=21;i++){
     const u=i/21
     let tab=(i%3===0&&i>9)?1-.082*Math.sin(5.12*i)**2:1
     for(const j of [0,.61,1])arr.push(...ridge(u,sign*j*tab))
     if(i<21)for(let j=0;j<2;j++){
       const b=i*3+j;tri.push(b,b+3,b+1,b+3,b+1,b+4)
     }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(arr,3))
   g.setIndex(tri);g.computeVertexNormals()
   put(a,g,sign===1?teal[index%3]:ink[index%2])
   const margin=Array.from({length:15},(_,k)=>ridge(k/14,sign))
   curve(a,index%2?stroke:brass,margin,.007,18)
   for(let k=0;k<9;k++){
     const u=k/14+.093
     curve(a,sign===1?pearl:stroke,[ridge(u,.035*sign),ridge(u+.076,sign*.37),ridge(u+.153,sign*.913)],.0026,4)
   }
 }
 curve(a,brass,Array.from({length:12},(_,k)=>ridge(k/11,0)),.0092,16)
 ball(a,tip,...end,.014,.011,.034,8)
 weld(a)
 return a
}
export function rig(ship,ink,keeper,stars){
 const m=ink.material,brass=m(0xe29a3b,.04,.84),gold=m(0xffcf7d,.1,.92,.03),
    mahogany=m(0x632711,2),black=m(0x101720,.13,.46),glass=m(0x427aa6,.22,.68,.28)
 const fabric={teal:[m(0x0c7783,.68,.2),m(0x16858f,.57,.163),m(0x2985ac,.73,.16)],
    ink:[m(0x10415c,.46,.31),m(0x115460,.72,.16)],stroke:m(0x75dccd,.44,.17,.062),
    tip:m(0xffdc9c,.07,.58,.46),pearl:m(0x41a7a7,.41,.25,.02),brass}
 const parts=[]
 for(const s of [-1,1]){
   const pivot=holder(ship,s*.602,.25,.157)
   for(let i=0;i<6;i++){
     const h=holder(pivot,s*.016*i,.011*i,.047*i)
     const blade=feather(h,fabric,1.657-.139*i,.162+.017*i,i)
     h.rotation.order='ZXY'
     parts.push({s,pivot,h,blade,i})
   }
   ball(pivot,brass,s*.061,.028,.051,.054,.094,.113)
   ball(pivot,black,s*.102,.027,.053,.031,.064,.092)
   ball(pivot,gold,s*.124,.028,.048,.029,.049,.072)
   const hub=put(pivot,new T.TorusGeometry(.076,.014,6,17),brass,s*.126,.026,.042)
   hub.rotation.y=s*Math.PI/2
   weld(pivot)
 }
 const wheel=holder(ship,.017,.876,-1.159)
 const axle=holder(ship)
 stick(axle,mahogany,[0,.319,-1.279],[0,.873,-1.228],.062,.048)
 stick(axle,brass,[0,.878,-1.291],[0,.878,-1.129],.052)
 put(wheel,new T.TorusGeometry(.229,.019,9,37),mahogany)
 put(wheel,new T.TorusGeometry(.229,.0064,6,37),brass,0,0,.018)
 ball(wheel,brass,0,0,0,.074,.074,.047)
 for(let j=0;j<8;j++){
   const x=Math.cos(j*Math.PI/4),y=Math.sin(j*Math.PI/4)
   stick(wheel,brass,[.04*x,.04*y,0],[.243*x,.243*y,0],.014,.008)
   stick(wheel,mahogany,[.231*x,.231*y,0],[.316*x,.316*y,0],.017,.022)
   ball(wheel,gold,.312*x,.312*y,0,.021,.021,.021,8)
 }
 weld(wheel);weld(axle)
 const scope=holder(stars.head,.075,.081,.232)
 stick(scope,mahogany,[0,0,0],[0,0,.388],.037,.063,16)
 for(const [z,r] of [[0,.041],[.045,.034],[.156,.052],[.239,.061],[.371,.075]]){
   stick(scope,brass,[0,0,z],[0,0,z+.036],r,r,15)
   stick(scope,gold,[0,0,z],[0,0,z+.006],r+.004,r+.004,15)
 }
 ball(scope,glass,0,0,.404,.064,.064,.013,14)
 weld(scope)
 // A short four-spoke inlay at the side of the prow.
 for(const s of [-1,1]){
    const start=[s*.311,.523,-1.521]
    const star=holder(ship,...start)
    star.rotation.y=s*1.143
    for(let j=0;j<4;j++){
      const a=j*Math.PI/4,size=j%2?.065:.106
      const x=size*Math.cos(a),y=size*Math.sin(a)
      stick(star,gold,[x,y,0],[0,0,.018],.001,.018,6)
      stick(star,gold,[-x,-y,0],[0,0,.018],.001,.018,6)
    }
    weld(star)
 }
 return (d,amount,angle)=>{
   const t=d.t,slow=d.isSlow?.12:1
   for(const {s,h,blade,i} of parts){
     const k=ease(i*.072,.57+i*.074,amount)
     h.rotation.y=s*mix(-.104-.017*i,1.88-.176*i,k)
     h.rotation.x=mix(-.094+i*.023,-.048-.019*i,k)
     h.rotation.z=s*mix(1.408,.033+.146*slow*Math.sin(4.23*t-.26*i),k)
     blade.scale.set(.54+.62*k,.42+.71*k,.74+k*1.19)
     blade.rotation.x=.111*k*Math.cos(4.23*t-.18*i)
   }
   wheel.rotation.z=.234*Math.sin(.87*t)+angle*.448
   const up=arc(9.7,12.2,14.25,16.6,t)+arc(42,46,51,54,t)+arc(72,77,82,85,t)
   scope.visible=up>.012
   scope.rotation.x=(1.-up)*.893
   scope.scale.setScalar(Math.max(.015,up))
 }
}
