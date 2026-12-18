import * as T from 'three'
import {halo,holder,put,vec} from './model.mjs'
import {arc,pulse,ease,mix} from './director.mjs'
import {seed} from './weather.mjs'

// Printed once onto a small texture. The paper itself bends in three dimensions.
// The star and the notches are holes, so the water and sky are visible through them.
function press(){
 const c=document.createElement('canvas'),w=1024,h=432
 c.width=w;c.height=h
 const p=c.getContext('2d'),rng=seed(629)
 const ink='#132c39',leaf='#f1c27b',deep='#035052'
 const grad=p.createLinearGradient(0,0,w,h)
 grad.addColorStop(0,'#deb27c');grad.addColorStop(.43,'#ffebbe');grad.addColorStop(1,'#d49c51')
 p.fillStyle=grad;p.fillRect(0,0,w,h)
 for(let i=0;i<28000;i++){
   p.fillStyle=i%2?'#2c160817':'#fffdf611'
   p.fillRect(w*rng(),h*rng(),1.7+rng()*5,.36+rng()*2)
 }
 function line(points,m,r=2){
   p.beginPath();p.strokeStyle=m;p.lineWidth=r
   points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.stroke()
 }
 function box(off,l,color=ink){p.strokeStyle=color;p.lineWidth=l;p.strokeRect(off,off,w-2*off,h-2*off)}
 box(25,8);box(37,2)
 p.fillStyle=deep;p.fillRect(49,49,180,334)
 p.save();p.beginPath();p.rect(49,49,180,334);p.clip()
 for(let i=-18;i<22;i++){
   const a=[]
   for(let j=0;j<=96;j++){
      a.push([j*2.4+40,217+i*11+14*Math.sin(j*.169+i*.74)])
   }
   line(a,'#91c1a676',1.25)
 }
 p.restore()
 for(const x of [139,842]){
   for(let i=0;i<48;i++){
     const a=2*Math.PI*i/48,r=i%2?82:92
     line([[x+Math.sin(a)*58,216+Math.cos(a)*58],[x+Math.sin(a)*r,216+Math.cos(a)*r]],x===139?leaf:ink,i%4?1.1:3.5)
   }
 }
 function writing(txt,x,y,size,spec='Georgia, serif',color=ink){
    p.textAlign='center';p.fillStyle=color;p.font=size+'px '+spec;p.fillText(txt,x,y)
 }
 writing('00',139,231,63,'Georgia, serif',leaf)
 writing('T H E   N I G H T   F E R R Y',478,107,21,'Georgia, serif',deep)
 line([[267,138],[694,138]],ink,1.8)
 writing('Passage',478,238,109)
 writing('for one more',478,304,46)
 for(let i=0;i<3;i++){
    let row=[];for(let j=0;j<=92;j++)row.push([270+j*4.5,341+i*9+3*Math.sin(.39*j)])
    line(row,deep,1.9)
 }
 for(let i=57;i<383;i+=13)line([[725,i],[725,i+5]],ink,3)
 writing('F A R E',842,111,22)
 writing('LIGHT',842,354,32)
 p.globalCompositeOperation='destination-out'
 for(let j=0;j<2;j++){
   for(let i=0;i<=18;i++){
     p.beginPath();p.arc(j*w,24*i,8,0,Math.PI*2);p.fill()
   }
   p.beginPath();p.arc(725,j*h,18,0,Math.PI*2);p.fill()
 }
 p.beginPath()
 for(let j=0;j<10;j++){
   const r=j%2?28:61,a=Math.PI*j/5
   p.lineTo(842+Math.sin(a)*r,216-Math.cos(a)*r)
 }
 p.closePath();p.fill()
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=2
 return tex
}
export function ticket(scene){
 const card=holder(scene)
 const paper=press()
 const u={ticket:{value:paper},bend:{value:0},time:{value:0}}
 const m=new T.ShaderMaterial({
   uniforms:u,side:T.DoubleSide,
   vertexShader:`varying vec2 v; varying float fold;uniform float bend,time;
   void main(){
     v=uv;vec3 p=position;
     p.z=bend*(.142*sin(4.*p.x+time*2.1)+.086*sin(5.19*p.x+3.21*p.y-time*2.1));
     fold=.095*sin(4.*p.x+time*2.1)*bend;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fragmentShader:`varying vec2 v;varying float fold;uniform sampler2D ticket;
   void main(){
     vec4 n=texture2D(ticket,v);if(n.a<.5)discard;
     gl_FragColor=vec4(n.rgb*(.905+fold+.082*v.y),1.);
   }`
 })
 const slip=put(card,new T.PlaneGeometry(2,.84375,36,6),m)
 const glow=halo(card,0xffdb88),spark=halo(card,0xffefd5),white=halo(card,0xfff6ca)
 glow.position.set(.6445,0,.128)
 spark.position.set(.6445,0,-.21)
 white.position.set(.6445,0,-.16)
 return function update({camera,d,ratio,half,mode,light}){
   const {t,isSlow}=d
   card.visible=t>77&&t<92&&mode!=='guide'
   if(!card.visible)return
   const settle=ease(78,83.44,t),leave=ease(87.65,91.4,t),hold=settle*(1-leave)
   const damp=isSlow?.09:1, flutter=.023*damp*Math.sin(t*4.76),side=Math.min(1,ratio)
   const xx=mix(.62,-.079,settle)-1.43*leave+flutter
   const yy=-.093+.22*hold-.02*Math.cos(t*2.865)+.82*leave
   const depth=mix(14,2.19,settle)-1.51*leave
   const scale=half*Math.min(1.02,ratio*.861)
   card.position.set(xx*depth*half*ratio,yy*depth*half,-depth).applyMatrix4(camera.matrixWorld)
   card.quaternion.copy(camera.quaternion)
   card.rotateZ(.07+.11*flutter+(.319*leave+1.82*(1-settle))*damp-.053*Math.sin(t*1.27))
   card.rotateY(-.08+.134*flutter+damp*((1-settle)*4.65+leave*1.123))
   card.rotateX(.03+.16*flutter-damp*.32*(1-settle))
   card.scale.setScalar(Math.max(.0001,scale*2.19*ease(77.5,79.8,t)*(1-leave*leave)))
   u.bend.value=.24+.75*(1-hold)*damp;u.time.value=t
   const flash=arc(82.6,84.62,87.47,88.91,t)
   glow.scale.setScalar(.58+.21*flash);glow.material.uniforms.opacity.value=.049+.77*flash
   spark.scale.setScalar(.74);spark.material.uniforms.opacity.value=flash*4.31
   white.scale.setScalar(.47);white.material.uniforms.opacity.value=flash*2.56
 }
}
