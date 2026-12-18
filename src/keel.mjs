import * as T from 'three'
import {vec,holder,put,ball,stick,curve,weld,halo,pennant} from './model.mjs'
import {seed} from './weather.mjs'
import {unit,ease,mix,arc,pulse} from './director.mjs'

// Planked by station. The sheer, tumblehome and rake come from a shared
// curved form, so the brass and each strake stay on the hull as it tapers.
export function shape(u,h,side,offset=0) {
 const a=Math.abs(u), bow=Math.max(-u,0)
 const sheer=.537+.286*a**3+.27*bow**5+.045*(1-u*u)
 const rocker=-.342+.33*a**3.1
 const width=.629*Math.max(.000001,1-u*u)**.734*(1+.109*u)
 const beam=width*(.03+.97*Math.sin(Math.min(1,h*1.14)*1.571)**.672)*(1-.073*h**7)
 return [side*(beam+offset),mix(rocker,sheer,h),u*(1.757+.275*h)+.064*(1-h)]
}

function patch(o,m,nu,nv,fn){
 const a=[],idx=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   a.push(...fn(i/nu,j/nv))
   if(i<nu&&j<nv){
     const q=i+(nu+1)*j
     idx.push(q,q+nu+1,q+1,q+1,q+nu+1,q+nu+2)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(a,3))
 g.setIndex(idx);g.computeVertexNormals()
 return put(o,g,m)
}
function on(parent,ink,fn,n,r){
 return curve(parent,ink,Array.from({length:n+1},(_,i)=>fn(i/n)),r,n*2)
}

export function launch(parent,palette,detailed=true){
 const m=palette.material, art=holder(parent), rng=seed(507)
 const oak=m(0x702c19,2), cedar=m(0x963b1f,2), kiln=m(0x421a18,2),
    brass=m(0xe39a48,.16,.94), gilt=m(0xffd173,.12,.83,.019),lead=m(0x624325,.32,.88),
    teal=m(0x114358,1.47,.02),sea=m(0x0b3546,1.47,.09),dark=m(0x071f31,1.55),
    teal2=m(0x0c6271,1.4,.107), ivory=m(0xffebba,.84), char=m(0x201217,.47),
    core=m(0xffdb8b,0,0,.675),glass=m(0xfa9727,.19,.37,.3), peacock=m(0x5fdbc0,.19,.21,.25)
 const windows=[],sides=[],knots=[]
 for(const sign of [-1,1]){
   const at=(u,h,r)=>shape(u,h,sign,r)
   const planks=[kiln,oak,cedar,dark,sea,teal,sea,teal2,teal,dark,oak]
   for(let i=0;i<planks.length;i++){
     const step=1/planks.length,lower=i*step
     patch(art,planks[i],48,3,(x,y)=>at(x*2-1,lower+step*y,.002+.007*(1-y)*Math.sin(x*Math.PI)))
     if(i>=3)on(art,lead,x=>at(x*2-1,lower,.006),32,.0034)
   }
   // Inboard planking and a rounded gunwale with two thin brass rub rails.
   patch(art,oak,42,5,(x,y)=>at(x*2-1,.55+.44*y,-.039*Math.sin(Math.PI*x)))
   patch(art,cedar,48,5,(x,y)=>at(x*2-1,.989+.018*Math.sin(y*Math.PI),(.033-.093*y)*Math.sin(Math.PI*x)))
   for(const [ink,h,thickness,off] of [[kiln,.991,.048,.007],[cedar,1.013,.033,.014],[gilt,1.034,.012,.03],
       [brass,.929,.014,.024],[gilt,.877,.0046,.022],[lead,.435,.009,.008],[brass,.482,.011,.011]]){
     on(art,ink,x=>at(x*2-1,h,off),40,thickness)
   }
   // A rising ribbon leaves a line of stars in its eddy.
   on(art,gilt,x=>at(-.993+1.982*x,.739+.145*Math.sin(6.28*x+1.58)+.035*Math.sin(12.56*x),.024),40,.009)
   on(art,brass,x=>at(-.991+1.982*x,.704+.14*Math.sin(6.28*x+1.58)+.032*Math.sin(12.56*x),.022),42,.0055)
   for(const end of [-1,1]){
     for(let tier=0;tier<3;tier++){
       const dir=tier%2===0?1:-1
       const start=.78-.095*tier,y=.707+.034*dir
       on(art,tier%2?brass:gilt,q=>{
          const turn=-1.19+q*7.65,r=(1-q)**.75
          return at(end*(start+(.091+.015*tier)*Math.cos(turn)*r),y+dir*.131*r*Math.sin(turn),.026)
       },18,.0098-.0015*tier)
       ball(art,peacock,...at(end*start,y,.03),.018,.021,.019,8)
     }
   }
   for(let j=0;j<38;j++){
      const u=-.973+1.946*((j+.5)/38)
      ball(art,j%3===1?lead:brass,...at(u,.963,.034),.0085,.009,.009,6)
      if(j%3===1){
        const h=.543+.198*rng(),d=at(u,h,.029)
        ball(art,gilt,...d,.008,.016,.016,6)
        if(j%2){
          stick(art,gilt,[d[0],d[1]-.037,d[2]],[d[0],d[1]+.037,d[2]],.0045)
          stick(art,gilt,[d[0],d[1],d[2]-.026],[d[0],d[1],d[2]+.026],.0045)
        }
      }
   }
   for(let i=0;i<3;i++){
     const u=[-.322,.004,.329][i],h=.708
     const port=holder(art,...at(u,h,.032))
     const tangent=vec(...at(u+.001,h,.032)).sub(vec(...at(u-.001,h,.032))).normalize()
     const normal=vec(0,1,0).cross(tangent).normalize().multiplyScalar(sign)
     port.quaternion.setFromUnitVectors(vec(0,0,1),normal)
     ball(port,lead,0,0,-.012,.139,.139,.043)
     ball(port,glass,0,0,.018,.105,.105,.033)
     ball(port,core,0,0,.033,.089,.089,.021)
     for(const [r,a,c,z] of [[.12,.015,gilt,.015],[.095,.008,brass,.036]]){
       put(port,new T.TorusGeometry(r,a,7,24),c,0,0,z)
     }
     for(let j=0;j<8;j++){
       let v=j*Math.PI/4
       ball(port,lead,.12*Math.sin(v),.12*Math.cos(v),.029,.006,.006,.005,6)
     }
     stick(port,lead,[-.089,0,.054],[.089,0,.054],.005)
     stick(port,lead,[0,-.089,.054],[0,.089,.054],.005)
     const gleam=halo(port,0xffb137)
     gleam.position.z=.081
     gleam.scale.set(.59,.59,1)
     windows.push({i,gleam})
     weld(port)
   }
   for(const u of [-.78,-.58,-.32,0,.32,.58,.78]){
     const base=at(u,.72,-.06),mid=at(u,.97,-.055)
     stick(art,kiln,base,mid,.031,.023,7)
     const top=at(u,1.04,-.025)
     ball(art,brass,...top,.033,.022,.036,7)
   }
 }
 for(let i=-4;i<5;i++){
    patch(art,i%2?oak:cedar,41,2,(x,y)=>{
      const u=1.935*x-.968,d=shape(u,.659,1)
      return [(i-.46+.92*y)/4.5*d[0],d[1],d[2]]
    })
 }
 // The keel, stem and sternpost sweep out of the spray. A miniature carved
 // scroll uses the same proportions as the eye of a violin.
 for(const s of [-1,1]){
   on(art,oak,h=>shape(s,h,1),18,.049)
   on(art,brass,h=>{let v=shape(s,h,1);v[2]+=.043*s;return v},18,.017)
   curve(art,oak,[[0,.47,s*1.925],[0,.83,s*2.029],[0,1.026,s*2.125],
     [0,1.189,s*2.273],[0,1.276,s*2.169],[0,1.196,s*2.108],[0,1.158,s*2.183]],.047,24)
   for(const d of [-1,1])curve(art,gilt,[[d*.039,.484,s*1.926],[d*.039,.839,s*2.026],
    [d*.039,1.039,s*2.142],[d*.039,1.184,s*2.273],[d*.039,1.276,s*2.169],
    [d*.039,1.196,s*2.108],[d*.039,1.158,s*2.183]],.012,24)
   ball(art,peacock,0,1.192,s*2.173,.063,.041,.041)
 }
 // A low seat with three little fastenings.
 for(const u of [-.385,-.028,.364]){
    const o=shape(u,.786,1)
    stick(art,oak,[-o[0]+.04,o[1],o[2]],[o[0]-.04,o[1],o[2]],.059,.059,10)
    ball(art,kiln,0,o[1]+.054,o[2],.359,.064,.164)
 }
 const lamp=holder(parent,0,1.226,-2.173)
 stick(lamp,lead,[0,.027,0],[0,.089,0],.054,.085,10)
 stick(lamp,gilt,[0,.09,0],[0,.133,0],.132,.11,10)
 stick(lamp,glass,[0,.13,0],[0,.36,0],.099,.111,8)
 ball(lamp,core,0,.233,0,.096,.131,.096)
 for(let j=0;j<8;j++){
   const c=Math.cos(j*Math.PI/4),s=Math.sin(j*Math.PI/4)
   stick(lamp,brass,[.107*c,.123,.107*s],[.119*c,.35,.119*s],.006,.008)
 }
 stick(lamp,gilt,[0,.341,0],[0,.37,0],.14,.151,8)
 stick(lamp,lead,[0,.371,0],[0,.457,0],.149,.045,8)
 ball(lamp,gilt,0,.469,0,.033)
 const glint=halo(lamp,0xffac3a)
 glint.position.set(0,.221,.084)
 weld(lamp);weld(art)
 return {art,glint,lamp,windows}
}
