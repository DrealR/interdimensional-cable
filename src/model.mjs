import * as T from 'three'
import {seed} from './weather.mjs'
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function holder(parent,x=0,y=0,z=0){
 const o=new T.Group()
 parent.add(o);o.position.set(x,y,z);return o
}
export function put(parent,g,m,x=0,y=0,z=0){
 const a=new T.Mesh(g,m);a.position.set(x,y,z);parent.add(a);return a
}
function tint(value){
 return new T.Color(value).convertLinearToSRGB()
}
export function surfaces(noise,ocean){
 const sun={value:vec(-.51,.78,-.49).normalize()}, fire={value:vec(0,.4,0)}, blue={value:0},night={value:0}
 const cache=new Map()
 function material(col,fibre=0,metal=0,glow=0){
  const key=[col,fibre,metal,glow].join('@')
  if(cache.has(key))return cache.get(key)
  const m=new T.ShaderMaterial({
   uniforms:{light:sun,lamp:fire,cool:blue,night,noiseMap:{value:noise},seaLight:{value:ocean},
    base:{value:tint(col)},fibre:{value:fibre},metal:{value:metal},emit:{value:glow}},
   side:T.DoubleSide,
   vertexShader:`
   varying vec3 vWorld, vN, vLocal;
   void main(){
     vec4 pos=modelMatrix*vec4(position,1.);
     vWorld=pos.xyz;
     vN=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
     vLocal=position;
     gl_Position=projectionMatrix*viewMatrix*pos;
   }
   `,fragmentShader:`
   varying vec3 vWorld,vN,vLocal;
   uniform vec3 light,base,lamp;
   uniform float cool,night,metal,fibre,emit;
   uniform sampler2D noiseMap,seaLight;
   void main(){
     vec3 eye=normalize(cameraPosition-vWorld);
     vec3 n=normalize(vN);
     if(dot(n,eye)<0.)n=-n;
     float rim=pow(max(0.,1.-dot(n,eye)),2.9);
     float nl=max(0.,dot(light,n));
     vec3 paper=base;
     vec2 uv=(vLocal.xz+vLocal.y*vec2(.91,1.46));
     vec3 ink=texture2D(noiseMap,uv*1.16).rgb-.5;
     float curl=texture2D(noiseMap,uv*.045).g;
     paper*=1.+fibre*(ink.r*.117+ink.b*.061+.092*(curl-.5));
     float wood=smoothstep(1.,1.47,fibre);
     if(wood>.0){
       vec2 grain=vec2(vLocal.z*.099,(vLocal.y+.06*vLocal.x)*1.92);
       float whorl=texture2D(noiseMap,grain*.19).r;
       float inlay=texture2D(noiseMap,grain*vec2(.92,.56)+vec2(0.,.026*whorl)).g;
       float pattern=texture2D(noiseMap,grain*vec2(.49,.139)).b;
       float cut=sin(55.*whorl+172.*grain.y+.48*sin(21.*pattern));
       paper*=1.+wood*(.29*(inlay-.5)+.21*(pattern-.5)+.057*cut);
       n=normalize(n+vec3(.016*(inlay-.5),.039*(pattern-.5)+.012*cut,.017*(inlay-.5)));
     }
     vec3 dist=lamp-vWorld;
     float fire=min(2.,.143/(.047+dot(dist,dist)))*(.33+.71*max(0.,dot(n,normalize(dist))));
     vec3 gold=vec3(1.,.57,.206);
     vec3 sun=mix(vec3(1.,.768,.504),vec3(.82,.93,1.),cool);
     vec3 ambient=mix(vec3(.19,.231,.297),vec3(.51,.625,.77),.5+.5*n.y);
     float spec=pow(max(0.,dot(n,normalize(eye+light))),mix(16.,76.,metal));
     float bounce=max(0.,dot(n,normalize(vec3(.05,.25,.92))));
     vec3 c=paper*(ambient*(1.-night*.49)+sun*nl*(.64-.24*night)+gold*fire+
          vec3(.365,.27,.193)*bounce);
     c+=sun*spec*(.065+metal*.72)+rim*(sun*(.095+.62*metal)+fire*gold*.18);
     vec3 refl=reflect(-eye,n);
     vec3 env=texture2D(seaLight,vec2(.5+.49*refl.x,.4+.372*refl.y)).rgb;
     float glisten=metal*.81+wood*.127;
     c=mix(c,c*vec3(.61,.71,.85)+env*mix(vec3(.47,.76,.92),base,metal)*1.42,
           min(.85,glisten+rim*.13));
     c+=base*emit;
     gl_FragColor=vec4(c,1.);
   }
   `})
  cache.set(key,m);return m
 }
 function update(d,lightPos){
   sun.value.set(-.53+.69*d.space,.43+.42*d.space,-.64).normalize()
   fire.value.copy(lightPos)
   night.value=d.dark*.84+.34*d.night
   blue.value=Math.max(d.night,1-d.sun)
 }
 return {material,update}
}
export function ball(parent,m,x,y,z,a,b=a,c=a,detail=14){
 const o=put(parent,new T.SphereGeometry(1,detail,Math.max(6,detail-3)),m,x,y,z)
 o.scale.set(a,b,c);return o
}
export function stick(parent,m,v0,v1,width,to=width,sides=8){
 const a=vec(...v0),b=vec(...v1),delta=b.clone().sub(a)
 const o=put(parent,new T.CylinderGeometry(to,width,delta.length(),sides),m)
 o.position.lerpVectors(a,b,.5)
 o.quaternion.setFromUnitVectors(vec(0,1,0),delta.normalize())
 return o
}
export function curve(parent,m,points,r=.009,pieces=16){
 return put(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>vec(...a))),pieces,r,5,false),m)
}
export function panel(parent,m,...points){
 const geom=new T.BufferGeometry(), arr=[]
 for(let i=1;i<points.length-1;i++)arr.push(...points[0],...points[i],...points[i+1])
 geom.setAttribute('position',new T.Float32BufferAttribute(arr,3));geom.computeVertexNormals()
 return put(parent,geom,m)
}
// Bake rigid brushwork into a handful of draw calls. Moving joints stay separate.
export function weld(parent){
 const byMaterial=new Map()
 for(const o of parent.children){
  if(!o.isMesh||!o.material.isShaderMaterial||o.userData.moves)continue
  const m=o.material
  if(!byMaterial.has(m))byMaterial.set(m,[])
  byMaterial.get(m).push(o)
 }
 for(const [m,meshes] of byMaterial){
  if(meshes.length<2)continue
  const pos=[],norm=[]
  for(const o of meshes){
   o.updateMatrix()
   const b=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   b.applyMatrix4(o.matrix)
   for(const v of b.attributes.position.array)pos.push(v)
   for(const v of b.attributes.normal.array)norm.push(v)
   b.dispose();o.geometry.dispose();o.removeFromParent()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  put(parent,g,m)
 }
}
export function halo(parent,col=0xffae47){
 const v=tint(col)
 const m=new T.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,
   uniforms:{ink:{value:v},opacity:{value:1}},
   vertexShader:`varying vec2 v;void main(){
     v=uv-.5;
     vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
     p.xy+=v*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`varying vec2 v;uniform vec3 ink;uniform float opacity;
   void main(){
     float r=length(v)*2.;
     float a=(.47*exp(-5.*r*r)+.5*exp(-40.*r)+.56*exp(-r*17.))*(1.-smoothstep(.45,1.,r));
     gl_FragColor=vec4(ink,a*opacity);
   }`})
 const mesh=put(parent,new T.PlaneGeometry(),m)
 mesh.userData.moves=true
 return mesh
}
// A tapered strip with a moving centre line. Used for the knitted scarf, spray and silk.
export function pennant(parent,m,segments=22){
 const g=new T.BufferGeometry(),q=new Float32Array((segments+1)*6),idx=[]
 const attr=new T.BufferAttribute(q,3)
 attr.setUsage(T.DynamicDrawUsage)
 for(let i=0;i<segments;i++){let j=i*2;idx.push(j,j+1,j+2,j+1,j+2,j+3)}
 g.setAttribute('position',attr);g.setIndex(idx)
 const mesh=put(parent,g,m)
 mesh.frustumCulled=false;mesh.userData.moves=true
 function update(fn){
   for(let i=0;i<=segments;i++){
     const [x,y,z,dx,dy,dz]=fn(i/segments)
     q.set([x-dx,y-dy,z-dz,x+dx,y+dy,z+dz],6*i)
   }
   attr.needsUpdate=true;g.computeVertexNormals()
 }
 return {mesh,update}
}
