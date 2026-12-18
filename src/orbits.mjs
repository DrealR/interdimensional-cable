import * as T from 'three'
import {holder,put,vec,halo} from './model.mjs'
import {arc,distance,ease,pulse} from './director.mjs'
import {seed} from './weather.mjs'

// A chain of gas giants alongside a moving camera. All the distances are in the
// same stage coordinates as the launch. The far surface continues behind us.
const vs=`
varying vec3 local, N, eye;
void main(){
  local=position;
  N=normalize(mat3(modelMatrix)*normal);
  vec4 w=modelMatrix*vec4(position,1.);
  eye=cameraPosition-w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fs=`
varying vec3 local, N, eye;
uniform vec3 base,dawn,shade,light;
uniform float time,alpha,salt,ringed;
uniform sampler2D dust;
vec3 fog(vec2 p){return texture2D(dust,p/256.+salt).rgb-.5;}
void main(){
  vec3 n=normalize(N), v=normalize(eye), s=normalize(local);
  float incidence=dot(light,n);
  float face=max(0.,dot(n,v));
  vec2 p=vec2(s.x*.87+s.z*.395+.021*time,s.y);
  vec2 q=p-vec2(.08,-.151);q.y*=1.72;
  float spin=exp(-dot(q,q)*31.);
  float phi=spin*6.;
  p=vec2(.08,-.151)+mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*q/vec2(1.,1.72);
  vec2 wobble=fog(p*vec2(9.,13.)).xy*.022+fog(p*vec2(21.,45.)).xy*.011;
  p+=wobble+fog((p+wobble)*vec2(82.,138.)).xy*.003;
  vec3 a=fog(p*vec2(3.,39.)),b=fog(p*vec2(14.,129.)),c=fog(p*vec2(24.,315.));
  vec3 f=fog(p*vec2(142.,620.));
  float band=.46+.20*sin(28.*p.y+salt*82.+sin(59.*p.y))
      +.12*sin(108.*p.y+salt*42.+a.y)+.41*a.x+.24*b.y+.24*c.x+.125*f.z;
  vec3 paint=mix(base,dawn,smoothstep(.05,.91,band));
  float storm=smoothstep(.16,.91,spin);
  paint=mix(paint,dawn*vec3(1.,.93,.76),.37*storm);
  paint*=1.+.16*c.y+.086*f.x;
  float penumbra=smoothstep(-.18,.24,incidence);
  vec3 lit=(.087+.79*sqrt(max(.0,incidence)))*paint;
  vec3 dark=shade*(.60+.53*band+.18*n.y)+.023*paint;
  vec3 colour=mix(dark,lit,penumbra);
  float rim=pow(1.-face,3.9);
  colour+=dawn*(.042+.16*penumbra)*pow(1.-face,1.72);
  colour+=mix(vec3(.086,.17,.31),dawn,penumbra)*rim*.97;
  colour+=pow(1.-face,23.)*vec3(.55,.81,1.)*(.24+.79*penumbra);
  gl_FragColor=vec4(colour,alpha);
}`
const belt=`
varying vec3 local,N,eye;
uniform vec3 dawn,light;
uniform sampler2D dust;
uniform float alpha;
void main(){
  float r=length(local.xy);
  float d=(r-1.215)/1.029;
  vec4 lanes=texture2D(dust,vec2(r*.47,.171));
  float grain=.58+.42*lanes.x+.08*sin(r*579.)+.14*lanes.y;
  float gap=smoothstep(.008,.017,abs(d-.647))*(.33+.67*smoothstep(.002,.005,abs(d-.861)));
  float a=.19+.57*smoothstep(.09,.143,d)-.39*smoothstep(.56,.631,d)+.28*smoothstep(.704,.716,d);
  a*=smoothstep(.012,.16,d)*(1.-smoothstep(.89,1.,d))*gap*grain;
  vec3 pos=local;
  float sh=dot(pos,vec3(.89,-.23,.16));
  float night=smoothstep(.66,1.13,length(pos-max(0.,sh)*vec3(.89,-.23,.16)));
  gl_FragColor=vec4(mix(vec3(.34,.367,.5),dawn,.84)*(.42+.79*night),a*alpha);
}`
const tint=x=>new T.Color(x).convertLinearToSRGB()
export function orbits(world,noise){
 const group=holder(world), rng=seed(106781)
 const planets=[], dust=holder(group)
 const pigments=[[0x713148,0xffd299,0x130f20],[0x13455a,0xb2fff5,0x090e21],
 [0x552a52,0xffcaba,0x160f21],[0x143658,0x94caff,0x0b1020]]
 const sphere=new T.SphereGeometry(1,96,64)
 function giant(t,x,y,r,look,axis,ring=false,lag=0){
   const [p,d,f]=pigments[look]
   const uniforms={base:{value:tint(p)},dawn:{value:tint(d)},shade:{value:tint(f)},dust:{value:noise},
    light:{value:vec(x<0?.81:-.81,.64,-.56).normalize()},salt:{value:rng()},alpha:{value:1},time:{value:0}}
   const body=holder(group,x,y,-distance(t)-lag)
   body.rotation.z=axis;body.rotation.x=.21
   body.scale.setScalar(r)
   const skin=put(body,sphere,new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs,transparent:true}))
   skin.renderOrder=-42
   if(ring){
    const ringMesh=put(body,new T.RingGeometry(1.215,2.244,200),new T.ShaderMaterial({
      side:T.DoubleSide,uniforms,vertexShader:vs,fragmentShader:belt,transparent:true,depthWrite:false
    }))
    ringMesh.rotation.x=Math.PI/2-.07;ringMesh.renderOrder=-41
   }
   const rim=halo(body,d)
   rim.renderOrder=-46;rim.scale.set(3.83,3.83,1)
   planets.push({t,body,rim,uniforms,r,skin})
 }
 giant(40.8,-34,37,31,1,-.343,false)
 giant(41.1,22,22,4.1,0,.14)
 giant(44.66,49,11,44,0,.292,true)
 giant(45.42,-29,-2,10,2,.163)
 giant(47.2,-13,25,5.4,3,.56)
 giant(49.15,-76,70,60,2,-.263)
 giant(49.88,22,6.3,10,1,.392)
 giant(52.64,138,-22,112,3,-.22,true)
 giant(53.34,-21,5.6,13,0,-.5)
 giant(54.7,-87,-60,45,1,.39,false,64)
 // A sparse river of near stars. Fragments nearer than the camera simply pass by.
 const count=2150, pts=[], info=[]
 for(let i=0;i<count;i++){
    const angle=rng()*2*Math.PI,rad=1.63+Math.pow(rng(),1.2)*49
    pts.push(rad*Math.cos(angle),14+rad*Math.sin(angle),-(distance(31)+820*rng()))
    info.push(rng(),rng())
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('glint',new T.Float32BufferAttribute(info,2))
 const u={weight:{value:0},size:{value:1},clock:{value:0}}
 const spark=new T.Points(g,new T.ShaderMaterial({
   depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms:u,
   vertexShader:`attribute vec2 glint; varying vec2 hue; varying float power;
   uniform float clock,size,weight;
   void main(){
     vec4 v=modelViewMatrix*vec4(position,1.);
     float d=-v.z;
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(size*(.026+.16*glint.x*glint.x)/max(d,1.),1.,36.);
     hue=glint;
     power=weight*(1.-smoothstep(33.,102.,d))*smoothstep(.22,2.,d)*(.67+.29*sin(clock*3.+glint.y*17.));
   }`,fragmentShader:`varying vec2 hue;varying float power;
    void main(){
      vec2 p=gl_PointCoord-.5;float r=dot(p,p);
      gl_FragColor=vec4(mix(vec3(.36,.85,1.),vec3(1.,.75,.28),hue.y),
      power*(.51*exp(-18.*r)+1.2*exp(-85.*r)));
    }`}))
 dust.add(spark)
 return function update({d,height}){
   const {t,space,isSlow}=d
   group.visible=t>31 && t<74 && space>.004
   if(!group.visible)return
   const w=arc(36.96,38.42,52.76,54.25,t)
   for(const p of planets){
     p.body.visible=w>.008 && t<p.t+1.6
     p.uniforms.alpha.value=w
     p.rim.material.uniforms.opacity.value=w*.51
     p.uniforms.time.value=t
     p.skin.rotation.y=(t-46)*.03
   }
   u.weight.value=(isSlow?.18:1)*space*(.62+.23*d.trail)
   u.size.value=height
   u.clock.value=t
 }
}
