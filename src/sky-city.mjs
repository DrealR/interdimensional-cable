import * as T from 'three'
import {weather} from './sky-haze.mjs'

// Two profiles carry all the architectural finishes. Dimensions remain in
// world units when the camera dives.
const vertexShader=`
 attribute vec4 finish;
 uniform vec4 echo;
 varying float pulse;
 varying vec4 paint;
 varying vec3 world,n;
 varying vec2 panel,plan;
 void main(){
  vec3 p=position;
  p.xz*=1.-finish.y*(position.y+.5);
  vec4 pos=modelMatrix*instanceMatrix*vec4(p,1.);
  world=pos.xyz;
  pulse=(1.-smoothstep(0.,14.,abs(length(pos.xz-echo.xy)-echo.z)))*echo.w;
  mat3 frame=mat3(modelMatrix*instanceMatrix);
  n=normalize(frame*normal);
  vec3 size=vec3(length(frame[0]),length(frame[1]),length(frame[2]));
  panel=uv*vec2((size.x+size.z)*1.53,size.y);
  plan=position.xz;
  paint=finish;
  gl_Position=projectionMatrix*viewMatrix*pos;
 }
`
const fragmentShader=`
 uniform float lit,charge;
 varying float pulse;
 varying vec4 paint;
 varying vec3 world,n;
 varying vec2 panel,plan;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 void main(){
  float seed=paint.x,kind=paint.z;
  float awake=smoothstep(paint.w-.94,paint.w,lit);
  float d=length(world-cameraPosition);
  float side=.5+.5*dot(n,vec3(-.774,.422,-.47));
  float top=smoothstep(.68,.99,n.y);
  float low=1.-smoothstep(-26.,-4.,world.y);
  float fog=1.-exp(-.00527*max(0.,d-33.));
  vec3 night=mix(vec3(.018,.019,.062),vec3(.114,.109,.208),side*side+.12*seed);
  night+=top*vec3(.046,.044,.076);
  vec3 gold=mix(vec3(1.,.465,.176),vec3(1.,.829,.504),seed);
  vec3 tint=mix(gold,vec3(.39,.816,.988),step(.845,seed));
  vec3 c=night;
  if(kind<.5){
   // Slender mullions, two-storey galleries and rare lit stairwells.
   vec2 cell=panel*vec2(2.53+seed*.63,1.73-seed*.46);
   vec2 id=floor(cell)+floor(seed*170.);
   vec2 dist=abs(fract(cell)-.5);
   float row=hash(vec2(id.y,seed*101.));
   float has=hash(id);
   float aa=clamp(max(fwidth(cell.x),fwidth(cell.y))*.19,.018,.28);
   vec2 cut=1.-smoothstep(vec2(.219,.25)-aa,vec2(.219,.25)+aa,dist);
   float openWindow=step(.834-seed*.125-awake*.275-pulse*.38,has-.098*row);
   float glass=cut.x*cut.y*(1.-top);
   float fluting=smoothstep(.32,.46,dist.x)*(1.-top);
   c*=1.-fluting*.254;
   c+=vec3(.023,.027,.059)*glass;
   c+=tint*glass*openWindow*(.59+.54*row+.24*awake);
   c+=tint*(1.-top)*step(.973,hash(vec2(id.x,seed)))*cut.x*.31;
   if(top>.5){
    float seam=abs(length(plan)-.418);
    float tile=hash(floor(plan*14.)+floor(seed*165.));
    c*=.58+.29*tile;
    c+=vec3(.079,.064,.107)*(1.-smoothstep(.007,.021,seam));
    c+=tint*step(.984,tile)*.29;
   }
  }
  if(kind>1.5)c=tint*(kind<2.5?.78:1.13);
  if(kind>3.5)c=vec3(.297,.776,.96)*.87;
  if(kind>4.5)c=vec3(.987,.233,.367)*.96;
  if(kind>5.5)c=mix(night,vec3(.98,.605,.29),.17+.83*awake);
  // Only the edges of illuminated cornices catch light from above.
  if(kind>1.5&&kind<4.5&&top>.5){
   float lip=smoothstep(.432,.49,max(abs(plan.x),abs(plan.y)));
   c=mix(night*1.1,c,.067+.61*lip);
  }
  c+=vec3(.154,.089,.052)*pulse;
  c*=mix(vec3(.76,.86,.95),vec3(1.),charge);
  c+=vec3(.058,.031,.064)*low*(.38+seed*.6);
  vec3 atmosphere=mix(vec3(.301,.258,.438),vec3(.776,.471,.562),smoothstep(79.,306.,d));
  c=mix(c,atmosphere,fog*(kind>1.5?.72:1.));
  gl_FragColor=vec4(c,1.);
 }
`
const tau=Math.PI*2
const bend=z=>-12*Math.sin(z*.049)-8*Math.sin((z+8)*.021)
const half=z=>17+4*Math.sin(z*.082)+9*Math.exp(-.0012*(z+55)**2)
const bank=(z,side)=>bend(z)+half(z)*side
const strikes=new Set(['hit','blastHit','launch','clash','counter','break'])
const up=new T.Vector3(0,1,0)
const vec=(x,y,z)=>new T.Vector3(x,y,z)

export function city(scene){
 let key=177103
 function random(){key=(Math.imul(1664525,key)+1013904223)>>>0;return key/4294967296}
 const sky=weather(scene,random)
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:sky.uniforms})
 const tmp=new T.Object3D(),lights=[],trains=[],sectors=[]
 const sight=new T.Frustum(),viewProjection=new T.Matrix4()
 function batch(geo,owner=scene){
  const poses=[],ink=[]
  function add(kind,seed,taper,district){
   tmp.updateMatrix()
   poses.push(tmp.matrix.clone())
   ink.push(seed,taper,kind,district)
  }
  return {add,build(){
   geo.setAttribute('finish',new T.InstancedBufferAttribute(new Float32Array(ink),4))
   const obj=new T.InstancedMesh(geo,material,poses.length)
   poses.forEach((m,i)=>obj.setMatrixAt(i,m))
   if(owner===scene){
    // The waterfront is long and narrow. Bounds fitted to its actual
    // edges discard more invisible masonry than a single bounding sphere.
    obj.computeBoundingBox()
    obj.frustumCulled=false
    sectors.push(obj)
   }else obj.computeBoundingSphere()
   owner.add(obj)
   poses.length=ink.length=0
  }}
 }
 // Close masonry keeps beveled corners. Far silhouettes use four faces
 // and radial sectors, so the opposite bank rarely reaches the GPU.
 function masonry(sides){
  const r=.5/Math.cos(Math.PI/sides)
  const geometry=new T.CylinderGeometry(r,r,1,sides,1,false,Math.PI/sides)
  // Every base is either underwater or seated on another tier.
  geometry.setIndex(new T.BufferAttribute(geometry.index.array.slice(0,-3*sides),1))
  return batch(geometry)
 }
 const close=masonry(8),slim=masonry(4),behind=masonry(4)
 const far=Array.from({length:10},()=>masonry(4))
 const blocks=batch(new T.BoxGeometry()),rearBeams=batch(new T.BoxGeometry())
 function district(x,z){return 1+((Math.floor(Math.abs(z)/21)*2+(x<bend(z)?0:1))%12)}
 function pier(x,z,bottom,top,width,depth,kind=0,taper=.045,seed=random(),ward=district(x,z),turn=0){
  tmp.position.set(x,(bottom+top)/2,z)
  tmp.rotation.set(0,turn,0)
  tmp.scale.set(width,top-bottom,depth)
  const r2=x*x+z*z
  const sector=Math.min(9,Math.floor((Math.atan2(x,z)/tau+.5)*10))
  const cluster=r2>96*96?far[sector]:z>20?behind:width<1.4?slim:close
  cluster.add(kind,seed,taper,ward)
 }
 function box(x,y,z,w,h,b,kind=1,seed=.55,turn=0,group=z>20?rearBeams:blocks){
  tmp.position.set(x,y,z)
  tmp.rotation.set(0,turn,0)
  tmp.scale.set(w,h,b)
  group.add(kind,seed,0,district(x,z))
 }
 function beam(a,b,width,depth=width,kind=1,seed=.67){
  const d=vec(...b).sub(vec(...a)),length=d.length()
  tmp.position.set(...a).addScaledVector(d,.5)
  tmp.quaternion.setFromUnitVectors(up,d.normalize())
  tmp.scale.set(width,length,depth)
  const cluster=a[2]>20&&b[2]>20?rearBeams:blocks
  cluster.add(kind,seed,0,district(a[0],a[2]))
 }
 function glow(x,y,z,size,seed=.7,mode=0){
  lights.push(x,y,z,size,seed,mode,district(x,z))
 }
 function tower(x,z,y,w,b,style=0,ward=district(x,z)){
  const seed=random(),turn=Math.floor(random()*4)*Math.PI/16
  const story=(a,bottom,top,kind=0,taper=.055)=>pier(x,z,bottom,top,w*a,b*a,kind,taper,seed,ward,turn)
  const high=y+23
  story(1,-24.6,y,0,.018+.104*seed*seed)
  // Aerial silhouettes matter as much as windows when the camera banks.
  // Roof plants use independent offsets so the waterfront stays fixed.
  if(!style&&x*x+z*z<95*95&&w>1.5){
   const h=Math.min(w,b)
   const top=y+high*.084
   if(seed<.29){
    box(x+w*.15,y+.073*h,z-.08*b,.29*w,.17*h,.53*b,1,seed,turn)
    box(x+w*.15,y+.16*h,z-.08*b,.31*w,.028*h,.54*b,2,.58,turn)
    for(let j=-1;j<=1;j+=2){
     const px=x-.19*w,pz=z+j*b*.13
     pier(px,pz,y-.12,y+h*(.43+j*.13),h*.102,h*.102,1,.28,seed,ward)
     pier(px,pz,y+h*(.38+j*.13),y+h*(.41+j*.13),h*.082,h*.082,3,.75,ward)
    }
   }else if(seed<.58){
    const px=x-.095*w,pz=z+.05*b
    pier(px,pz,y-.08,top+h*.15,h*.44,h*.44,0,.088,seed,ward)
    pier(px,pz,top+h*.148,top+h*.26,h*.435,h*.435,1,.82,seed,ward)
    const tip=top+h*(.54+seed*.61)
    pier(px,pz,top+h*.236,tip,.086,.086,1,.56,seed,ward)
    beam([px-h*.13,top+h*.27,pz],[px+h*.13,top+h*.27,pz],.048,.045,2)
    glow(px,tip,pz,.92,.85,1)
   }else if(seed<.8){
    const h1=y+.23*h
    box(x-.077*w,y+.112*h,z,.57*w,.234*h,.43*b,1,seed,turn)
    box(x-.077*w,h1,z,.59*w,.023*h,.46*b,2,.44,turn)
    pier(x,z,h1,h1+h*.29,.39*h,.36*h,0,.81,seed,ward)
   }else{
    for(let j=-1;j<=1;j++){
     const px=x+w*j*.165
     const h1=top+(j===0?.45:.16)*h
     pier(px,z,y-.05,h1,.154*h,.3*h,0,.64,seed,ward)
     pier(px,z,h1,h1+.17*h,.054*h,.12*h,1,.95,seed,ward)
    }
   }
  }
  if(style||random()<.34){
   story(1.023,y-.21,y+.1,1,.014)
   story(.934,y-.43,y-.28,seed>.86?4:2,0)
   story(.675,y+.09,y+high*.084,0,.22)
  }
  if(style>0){
   const crown=y+high*.083
   story(.535,crown,crown+.2,6,0)
   story(.485,crown+.17,crown+high*.126,0,.4)
   const point=crown+high*.126
   story(.268,point,point+high*.085,1,.79)
   const cap=point+high*(.112+.074*seed)
   pier(x,z,point,cap,.132,.132,1,.53,seed,ward)
   pier(x,z,cap-.08,cap+.14,.105,.105,5,.26,seed,ward)
   glow(x,cap,z,.86,seed,1)
   if(style>1){
    for(let i=0;i<8;i++){
     const a=(i+.5)*tau/8+turn
     const ox=x+Math.sin(a)*w*.501,oz=z+Math.cos(a)*b*.501
     const h=y+high*(i%2?.023:.144)
     pier(ox,oz,-24.5,h,w*.16,w*.16,1,.26,seed,ward)
     pier(ox,oz,h-high*.34,h,.081,.081,i%2?2:6,0,.72,ward)
     pier(ox,oz,h,h+high*.046,w*.156,w*.156,1,.91,seed,ward)
    }
    glow(x,y,z,w*2.7,.58,0)
   }
  }
 }
 // Winding double strand of quays, side streets and furnace lamps.
 for(const s of [-1,1]){
  let prev
  for(let k=-75;k<=62;k++){
   const z=k*3.6,edge=bank(z,s)
   const p=[edge,-22.75,z]
   if(prev){
    beam(prev,p,.96,1.94,1)
    beam([prev[0],-21.89,prev[2]],[edge,-21.89,z],.092,.072,2,.5)
   }
   if(k%2===0){
    pier(edge,z,-22.8,-20.68,.106,.106,1)
    glow(edge,-20.68,z,1.65,.7,1)
   }
   prev=p
  }
  for(let row=0;row<10;row++){
   const step=4.45+row*1.31
   for(let z=-268+random()*step;z<211;z+=step*(.72+random()*.61)){
    const dz=z+step*.34*(random()-.5)
    const x=bank(dz,s)+s*(step*.65+row*(4.1+row*.516)+random()*step*.41)
    const d=Math.hypot(x,dz)
    const w=step*(.43+random()*.423),b=step*(.49+random()*.4)
    let rise=2.7+random()*3.8+Math.pow(random(),3.1)*(5.3+row*3.95)
    if(d>120)rise*=.91
    if(row===0)rise*=.68
    if(Math.abs(x)<40&&dz>-23&&dz<55)rise=Math.min(rise,11)
    if(dz<-43&&Math.abs(x)<-dz*.24)rise=Math.min(13.5,rise)
    const style=rise>21?1:0
    tower(x,dz,-22.64+rise,w,b,style)
    if(random()<.4)glow(x-s*w*.47,-21+rise*.37,dz,2+random()*5,random())
   }
  }
  for(let i=0;i<390;i++){
   const a=random()*Math.PI
   const r=136+random()*195,z=Math.cos(a)*r,x=Math.sin(a)*r*s
   const h=(.35+.56*Math.pow(random(),2))*(.119*r+19)
   tower(x,z,-22+h,3+random()*8,4+random()*6,random()>.74?1:0)
  }
 }
 // The island's cathedral and its choir of smaller radio spires.
 function citadel(cx,cz,H,scale,count){
  pier(cx,cz,-24.7,-19.55,scale*4.4,scale*3.93,1,.19)
  pier(cx,cz,-19.67,-19.39,scale*3.72,scale*3.25,2,.06,.47)
  pier(cx,cz,-19.42,-16.32,scale*3.65,scale*3.19,0,.13)
  for(let i=0;i<count;i++){
   const a=(i+.2)*tau/count
   const r=scale*(1.13+random()*.32)
   const x=cx+r*Math.cos(a),z=cz+r*.78*Math.sin(a)
   tower(x,z,-12+(H+12)*(.22+random()*.51),scale*.315,scale*.32,i%2?1:2,1+i%12)
  }
  tower(cx,cz,H,scale*.92,scale*.78,2)
 }
 citadel(7,-181,19,10,12)
 citadel(-39,-73,6.6,5.8,8)
 citadel(46,-94,11.5,6.75,9)
 citadel(67,67,13,8,10)
 citadel(-78,38,9,6,9)
 // Long-span viaducts. Carriages follow the same slope as their rails.
 function crossing(z,y,angle,speed,pylon){
  const x=bend(z),sn=Math.sin(angle),cs=Math.cos(angle)
  const pos=(d,h=0,o=0)=>[x+cs*d+sn*o,y+h,z-sn*d+cs*o]
  const width=half(z)*.81
  const reach=width+17
  box(x,y,z,reach*2,.69,1.69,1,.38,angle)
  for(const side of [-1,1]){
   beam(pos(-reach,.21,side*.84),pos(reach,.21,side*.84),.105,.105,2,.73)
   for(const d of [-width,width]){
    const crown=pylon?10.6:3.5
    const [px,,pz]=pos(d,0,side*.91)
    pier(px,pz,-24.5,y+crown,1.1,1.3,1,.57)
    pier(px,pz,y+crown-.45,y+crown+.14,.64,.64,2,.08,.87)
    glow(px,y+crown,pz,2.55,.7,1)
   }
   if(pylon){
    let last
    for(let i=-24;i<=24;i++){
     const d=width*i/16,dy=1.67+8.75*(1-Math.abs(Math.abs(i/16)-1))**2
     const p=pos(d,dy,side*.91)
     if(last)beam(last,p,.096,.096,1)
     if(i%2===0)beam(p,pos(d,0,side*.91),.052,.052,1)
     if(i%3===0)glow(...p,.71,.63,1)
     last=p
    }
   }
  }
  for(let k=-3;k<=3;k++){
   const d=k*width*.52
   const [px,,pz]=pos(d)
   pier(px,pz,-24.3,y-.12,.81,1.13,1,.34)
   for(const sign of [-1,1])beam(pos(d,-3.82),pos(d+sign*width*.244,-.33),.46,.63,1)
  }
  const train=new T.Group()
  scene.add(train)
  train.rotation.y=angle
  const cars=batch(new T.BoxGeometry(),train)
  for(let k=0;k<6;k++){
   const x=-k*2.25
   box(x,.80,0,2.18,.83,.92,1,.33,0,cars)
   box(x,1.24,0,2.06,.067,.89,4,.33,0,cars)
   for(let j=-2;j<=2;j++)box(x+j*.401,.857,0,.32,.37,.943,3,.8,0,cars)
  }
  box(1.11,.66,0,.08,.22,.67,3,.96,0,cars)
  cars.build()
  trains.push(t=>train.position.set(...pos((t*speed+reach*.87)%(reach*2+12)-reach)))
 }
 crossing(-46,-12.95,-.24,4.1,true)
 crossing(-97,-13.7,.39,6.2,false)
 crossing(-134,-10.1,-.27,4.8,true)
 crossing(33,-15.7,.17,4.86,true)
 for(const cluster of [close,slim,behind,...far,blocks,rearBeams])cluster.build()

 // Billows of tiny votive lights and softer halos around the lamp heads.
 for(let i=0;i<315;i++){
  const x=(random()-.5)*129,z=(random()-.62)*155
  if(Math.abs(x)<32&&z>-16&&z<48)continue
  glow(x,-17+random()*37,z,.58+random()*1.6,random(),2)
 }
 const dust=new T.BufferGeometry()
 const list=new T.InterleavedBuffer(new Float32Array(lights),7)
 dust.setAttribute('position',new T.InterleavedBufferAttribute(list,3,0))
 dust.setAttribute('lamp',new T.InterleavedBufferAttribute(list,4,3))
 const lanterns=new T.Points(dust,new T.ShaderMaterial({
  uniforms:sky.uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float clock,lit;
   attribute vec4 lamp;
   varying vec4 glow;
   void main(){
    vec3 p=position;
    if(lamp.z>1.5){
     p.y+=1.76*sin(clock*.35+position.z)+.75*sin(clock*.14+position.x);
     p.x+=1.1*cos(clock*.31+position.x);
    }
    vec4 v=modelViewMatrix*vec4(p,1.);
    float d=max(-v.z,1.);
    float activeDistrict=smoothstep(lamp.w-.91,lamp.w,lit);
    float factor=(.79+.21*sin(clock*1.71+position.z*5.))*(.61+.65*activeDistrict);
    gl_PointSize=clamp(594.*lamp.x/d,1.4,88.);
    gl_Position=projectionMatrix*v;
    glow=vec4(lamp.y,lamp.z,factor,1.-smoothstep(94.,246.,d));
   }`,
  fragmentShader:`
   varying vec4 glow;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float r=length(p)*2.;
    float a=pow(max(0.,1.-r),3.);
    vec3 color=mix(vec3(1.,.423,.124),vec3(1.,.761,.44),glow.x);
    if(glow.x>.89)color=vec3(.237,.671,1.);
    if(glow.y<.5)a*=.43;
    else a=.53*a+1.35*(1.-smoothstep(.067,.188,r));
    gl_FragColor=vec4(color,a*glow.z*glow.w);
   }`
 }))
 lanterns.frustumCulled=false
 scene.add(lanterns)
 return {update(t,state,camera,still=false){
  const clock=still?0:t
  const lit=Math.min(12,Math.max(0,Number(state.lamps)||0))
  const e=state.event
  const age=!still&&e&&strikes.has(e.type)?(state.tick-e.tick)/120:-1
  if(age>=0&&age<1.2){
   sky.uniforms.echo.value.set(e.x,e.z,age*128,(1-age/1.2)*Math.min(1,e.force))
  }else sky.uniforms.echo.value.set(0,0,0,0)
  sky.uniforms.charge.value=Math.min(1,Math.max(0,(state.reserve??100)/100))
  sky.update(clock,lit,camera)
  sight.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const sector of sectors)sector.visible=sight.intersectsBox(sector.boundingBox)
  for(const move of trains)move(clock)
 }}
}
