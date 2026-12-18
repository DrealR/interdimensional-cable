import * as T from 'three'
import {seed} from './weather.mjs'
import {ease,arc,mix} from './director.mjs'
import {holder,halo,vec} from './model.mjs'

// Ballistic foam leaving both shoulders of the moving bow. Fixed per-particle
// launch conditions allow a seek back to the same instant, including the droplets.
export function spray(world) {
 const random=seed(91731),N=3412
 const data=new Float32Array(N*4),xyz=new Float32Array(N*3)
 for(let i=0;i<N;i++){
   data.set([random(),random(),random(),random()],4*i)
   xyz.set([i%2?-1:1,random(),random()],3*i)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(xyz,3))
 g.setAttribute('speed',new T.BufferAttribute(data,4))
 const m=new T.ShaderMaterial({
  uniforms:{time:{value:0},water:{value:0},light:{value:0},height:{value:0},power:{value:0}},
  depthWrite:false,transparent:true,
  vertexShader:`
  attribute vec4 speed;
  uniform float time,water,height,power;
  varying float mist,alpha,gold;
  void main(){
    float side=position.x;
    float outer=step(.63,position.z);
    float foam=step(.71,speed.y);
    float life=.173+.41*speed.z+.167*foam;
    float f=fract(time/life+speed.x);
    float age=f*life;
    float burst=pow(.5+.5*sin((time-age)*6.65+side*1.93+speed.y*2.1),3.);
    float rz=mix(-1.824+1.79*speed.w*speed.w,.45+.83*speed.w,outer);
    float line=.24+.32*smoothstep(-1.76,-.67,rz);
    float start=line+speed.y*.137;
    float vx=.56+speed.w*.91+1.47*speed.y*position.y;
    float vy=1.68+1.81*position.y+2.49*burst*speed.y+1.19*speed.x;
    vy*=.55+.41*power;
    float vz=2.41+speed.z*1.73;
    float y=.028+vy*age-5.55*age*age;
    float zz=rz+age*vz;
    vec3 p=vec3(side*(start+age*vx),y,zz);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float size=mix(.008+.023*speed.y,.073+.143*speed.x,foam);
    gl_PointSize=clamp(size*height/max(.1,-mv.z),.8,53.);
    mist=foam;
    gold=speed.w*.33+.45*burst;
    alpha=water*smoothstep(-.03,.051,y)*(1.-smoothstep(.44,.98,f))*(.31+.64*speed.x)*(.35+power*.65);
  }`,
  fragmentShader:`
   uniform float light;
   varying float mist,alpha,gold;
   void main(){
     vec2 q=gl_PointCoord-.5;
     float r=2.*length(q);
     float a=mix(1.-smoothstep(.52,1.,r),.33*exp(-r*r*3.19)*(1.-smoothstep(.5,1.,r)),mist);
     vec3 v=mix(vec3(.67,.871,.98),vec3(1.,.861,.681),gold);
     gl_FragColor=vec4(v*(.44+.57*light),a*alpha);
   }`})
 const dots=new T.Points(g,m)
 dots.frustumCulled=false
 world.add(dots)
 return (ctx,vessel,wet)=>{
   const {d,height}=ctx
   dots.visible=wet>.001 && !d.isSlow
   dots.position.copy(vessel.lead.root.position)
   dots.position.y=.021
   dots.scale.copy(vessel.lead.root.scale)
   dots.rotation.y=vessel.lead.root.rotation.y
   const a=m.uniforms
   a.time.value=d.t
   a.height.value=height
   a.water.value=wet*ease(4.7,6.64,d.t)
   a.power.value=.61+.36*arc(6,9,16.93,20,d.t)-.48*d.dark+.41*arc(74,81,85,89,d.t)
   a.light.value=1-d.dark*.93
 }
}
