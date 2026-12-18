// The paint is stored directly on the triangles. One opaque sheet per moving
// bone, including the coloured edges of the armour, face and hair.
import * as T from 'three'
const {sin,cos,PI}=Math
export function joint(parent,x=0,y=0,z=0){
 const g=new T.Group()
 g.position.set(x,y,z);parent.add(g)
 return g
}
export function workshop(index){
 const c=index?{
  ink:0x080d20,dark:0x101836,base:0x1d3166,mid:0x385091,plate:0xfff0d9,edge:0xfffcf1,
  under:0x52629b,line:0x06eddc,hot:0xabffff,silk:0x39bfea,shade:0x2163aa,skin:0xb86748,
 }:{
  ink:0x0d0a18,dark:0x1c1927,base:0x312c3b,mid:0x524858,plate:0xff3520,edge:0xff9651,
  under:0x8e1125,line:0xffb532,hot:0xffed98,silk:0xff3528,shade:0xb50c24,skin:0xca774a,
 }
 c.gold=0xffc054
 const shader=new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{motion:{value:new T.Vector3()},keySide:{value:index?1:-1},flash:{value:0},rim:{value:new T.Color(c.line).convertLinearToSRGB()}},
  vertexShader:`
   attribute vec4 dye;
   uniform vec3 motion;
   varying vec3 n,view;
   varying vec4 paint;
   void main(){
    vec3 point=position;
    paint=dye;
    // The roots stay attached. Each twist picks up the gust progressively
    // along its own length, including the metal cuffs and their contours.
    if(dye.a>7.){
     paint.a-=12.;
     float u=clamp(-position.z,0.,1.3);
     float phase=position.x*9.+motion.x*5.6-7.2*u;
     point.xy+=u*u*vec2(.071*sin(phase),.078*cos(phase*.89)+.13*motion.y);
    }
    vec4 p=modelViewMatrix*vec4(point,1.);
    n=normalize(normalMatrix*normal);
    if(paint.a<0.){
     vec3 outwards=normalize(normalMatrix*dye.xyz);
     float width=clamp(.009-p.z*.00145,.012,.045)*(-paint.a);
     p.xy+=width*normalize(outwards.xy+vec2(.000001));
     p.z-=width*2.8;
     n=outwards;
    }
    view=-p.xyz;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 n,view;
   varying vec4 paint;
   uniform vec3 rim;
   uniform float flash,keySide;
   uniform vec3 motion;
   void main(){
    vec3 v=normalize(view),N=normalize(n);

    if(paint.a<0.){
     float gleam=smoothstep(-.16,.65,dot(normalize(N.xy+vec2(.00001)),vec2(.55*keySide,.84)));
     vec3 outline=mix(vec3(.045,.027,.082),mix(rim,vec3(1.),.35),gleam);
     gl_FragColor=vec4(mix(outline,vec3(1.),flash),1.);
     return;
    }
    if(dot(v,N)<0.)N=-N;
    vec3 light=normalize(vec3(-.5,.84,.58));
    float k=dot(N,light),f=clamp(dot(v,N),0.,1.);
    vec3 pigment=paint.rgb;
    vec3 shade=vec3(.54,.50,.60)+vec3(.4,.39,.34)*smoothstep(-.05,-.015,k)
      +vec3(.23,.24,.19)*smoothstep(.51,.545,k);
    vec3 col=pigment*shade;
    float steel=clamp(paint.a,0.,1.);
    float spec=dot(N,normalize(v+light));
    col+=steel*(.10*smoothstep(.78,.80,spec)+.36*smoothstep(.947,.958,spec))*vec3(1.,.89,.73);
    col+=steel*vec3(.06,.105,.195)*smoothstep(.45,.51,-N.y);
    float edge=1.-smoothstep(.025,.45,f);
    col+=mix(vec3(.40,.67,1.),rim,.77)*edge*(.64+.42*steel);
    col+=vec3(1.,.76,.46)*.22*smoothstep(.59,.65,k)*smoothstep(.22,.53,pigment.r);
    col=mix(col,vec3(.035,.022,.07),1.-smoothstep(.009,.045,f));
    col+=motion.z*rim*(.095*steel+.26*edge);
    col=mix(col,pigment*1.23+.33*motion.z,clamp(paint.a-1.,0.,1.));
    gl_FragColor=vec4(mix(col,vec3(1.,.88,.74),flash),1.);
   }`})
 const parts=new Map()
 function face(b,color,points,lustre=.36){
  let paper=parts.get(b)
  if(!paper){paper={p:[],d:[]};parts.set(b,paper)}
  const r=(color>>16&255)/255,g=(color>>8&255)/255,bl=(color&255)/255
  for(let i=2;i<points.length;i++){
   paper.p.push(...points[0],...points[i-1],...points[i])
   for(let k=0;k<3;k++)paper.d.push(r,g,bl,lustre)
  }
 }
 // A narrow extrusion in view space gives the suit a backlit edge even
 // at the far end of the arena. The shell shares the bone and the draw call.
 function silhouette(b,start,width){
  const {p,d}=parts.get(b),end=p.length
  let x0=Infinity,x1=-Infinity,y0=x0,y1=x1,z0=x0,z1=x1
  for(let i=start;i<end;i+=3){
   x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i])
   y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])
   z0=Math.min(z0,p[i+2]);z1=Math.max(z1,p[i+2])
  }
  const x=(x0+x1)/2,y=(y0+y1)/2,z=(z0+z1)/2
  for(let i=start;i<end;i+=3){
   p.push(p[i],p[i+1],p[i+2])
   d.push((p[i]-x)/(x1-x0+.005),(p[i+1]-y)/(y1-y0+.005),(p[i+2]-z)/(z1-z0+.005),-width)
  }
 }
 function finish(){
  for(const [b,{p,d}] of parts){
   if(b.userData.twists)for(let j=3;j<d.length;j+=4)d[j]+=12
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
   geo.setAttribute('dye',new T.Float32BufferAttribute(d,4))
   geo.computeVertexNormals()
   b.add(new T.Mesh(geo,shader))
  }
  parts.clear()
 }
 // Each horizontal station is [height, half width, half depth, z, x].
 function loft(b,color,rings,n=10,shine=.4){
  const start=parts.get(b)?.p.length||0
  let prev
  for(const [y,w,h,z=0,x=0] of rings){
   const row=[]
   for(let i=0;i<n;i++){
    const t=2*PI*i/n
    row.push([x+w*sin(t),y,z+h*cos(t)])
   }
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n
    face(b,color,[prev[i],prev[j],row[j],row[i]],shine)
   }
   else face(b,color,row,shine)
   prev=row
  }
  face(b,color,prev,shine)
  if(rings[0][1]>.045||rings[1][1]>.061) silhouette(b,start,shine<.04?.59:.77)
 }
 function rod(b,color,a,end,w,r=w,n=6,shine=.4){
  const start=parts.get(b)?.p.length||0
  const A=new T.Vector3(...a),B=new T.Vector3(...end),axis=B.clone().sub(A).normalize()
  const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
  const v=new T.Vector3().crossVectors(axis,u)
  let p,q
  for(let i=0;i<=n;i++){
   const t=2*PI*i/n,offset=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t))
   const l=A.clone().addScaledVector(offset,w).toArray(),h=B.clone().addScaledVector(offset,r).toArray()
   if(i)face(b,color,[p,q,h,l],shine)
   p=l;q=h
  }
  if(w>.015&&shine<.11)silhouette(b,start,.43)
 }
 function crest(b,color,outline,peak,shine=.7){
  for(let i=0;i<outline.length;i++)face(b,color,[outline[i],outline[(i+1)%outline.length],peak],shine)
 }
 function hair(head){
  const hair=0x160f20,ember=index?0x33253b:0x392332
  loft(head,hair,[[-.057,.138,.123,-.049],[.026,.164,.163,-.029],[.107,.158,.156,-.031],[.17,.121,.119,-.034],[.203,.064,.071,-.042],[.21,.019,.03,-.05]],16,.03)
  const tail=joint(head,0,.114,-.125)
  tail.userData.twists=!!index
  if(!index){
   rod(tail,c.gold,[0,0,0],[0,.077,-.061],.092,.099,12,.88)
   // Scalloped clusters break up the outline of the swept-up coils.
   for(let i=0;i<37;i++){
    const a=i*2.39996,h=1-2*(i+.5)/37,t=Math.sqrt(1-h*h)
    const x=.232*t*cos(a),z=-.151+.191*t*sin(a),y=.155+.129*h
    const r=.088+.029*sin(i*17.33)
    loft(tail,i%5===0?0x251622:hair,[
     [y-r,.21*r,.2*r,z,x],[y-.58*r,.86*r,.82*r,z,x],
     [y+.17*r,r,1.02*r,z,x],[y+.76*r,.79*r,.66*r,z,x+.01],
     [y+r,.36*r,.3*r,z,x]],7,.025)
    if(i%2===0)rod(tail,ember,[x-.025,y+.66*r,z+.055],[x+.032,y+.87*r,z+.049],.008,.003,4,.04)
   }
  }else{
   for(let i=0;i<15;i++){
    const f=i/14-.5,a=2.4*i,ox=sin(a)*.077,oy=cos(a)*.058
    const len=.85+.46*(.5+.5*sin(a*1.15))
    let prev=[ox,.012+oy,.046]
    for(let j=1;j<=17;j++){
     const u=j/17,t=a+u*8,r=(.026+.005*sin(a))*(1-.62*u**3)
     const cur=[ox+u*(.54*f+.049*sin(t)),oy+.11*u+.086*sin(t)*u-.34*u*u+.22*u*cos(a),.024-len*u]
     rod(tail,j===6+i%8&&i%2===0?c.gold:j%2?0x22192e:hair,prev,cur,r,r*.96,6,j===6+i%8?.55:.09)
     if(j<16&&i%3===1){
      const off=.014*sin(j*2.1),hilite=.011*cos(j*2.1)
      rod(tail,0x473249,[prev[0]+off,prev[1]+hilite,prev[2]],[cur[0]-off,cur[1]-hilite,cur[2]],.007,.005,5,.1)
     }
     prev=cur
    }
   }
  }
  for(const d of [-1,1]){
   for(let j=0;j<5;j++){
    const a=[d*(.034+.021*j),.146-.015*j,.108-.009*j]
    const b=[d*(.057+.022*j),.19-.026*j,.018-.005*j]
    const back=[d*(.023+.018*j),.15-.011*j,-.139]
    rod(head,j%2?ember:hair,a,b,.013,.024,6,.07)
    rod(head,j%2?ember:hair,b,back,.024,.019,6,.07)
   }
   let p=[d*.123,.081,.085]
   for(let k=1;k<=9;k++){
    const t=k/9,q=[d*(.137+.014*sin(t*8)),.081-.148*t,.091+.016*sin(10*t)]
    rod(head,hair,p,q,.006,.006-.003*t,5,.02);p=q
   }
  }
  return tail
 }
 function portrait(head){
  const skin=c.skin
  loft(head,skin,[[-.179,.041,.052,.081],[-.155,.082,.093,.042],[-.118,.109,.119,.02],
   [-.056,.139,.142,.011],[.018,.147,.151,.005],[.089,.143,.154,-.002],[.142,.113,.121,-.009],[.17,.071,.093,-.012]],16,.04)
  const tail=hair(head),mouth=joint(head,0,-.108,.15)
  for(const d of [-1,1]){
   const pair=pts=>pts.map(([x,y,z])=>[d*x,y,z])
   loft(head,skin,[[-.069,.014,.019,.004,d*.143],[-.031,.023,.033,.004,d*.145],[.013,.018,.03,.001,d*.142]],7,.04)
   rod(head,0x783b30,[d*.165,-.013,.011],[d*.159,-.045,.012],.011,.007,6,.01)
   let p=[d*.148,-.052,.014]
   for(let j=1;j<=10;j++){
    const a=j*PI/5,q=[d*(.148+.01*sin(a)),-.076+.024*cos(a),.014+.021*sin(a)]
    rod(head,c.gold,p,q,.0038,.0038,5,.85);p=q
   }
   // Black lash, ivory sclera, iris and sharp glint follow the cheek plane.
   face(head,c.ink,pair([[.014,-.019,.163],[.051,.011,.156],[.105,.026,.12],[.126,.045,.101],[.101,-.002,.124],[.058,-.024,.156]]),.03)
   face(head,0xffefdc,pair([[.023,-.016,.165],[.054,.002,.158],[.098,.014,.129],[.077,-.013,.149],[.052,-.021,.16]]),.13)
   face(head,0x21111b,pair([[.032,-.01,.166],[.044,.001,.164],[.061,.003,.16],[.062,-.014,.16],[.05,-.021,.164],[.037,-.019,.166]]),.05)
   face(head,c.hot,pair([[.038,-.008,.168],[.045,-.004,.168],[.048,-.011,.168],[.041,-.014,.168]]),1.6)
   face(head,0x21111b,pair([[.012,.008,.161],[.027,.011,.16],[.083,.041,.137],[.113,.047,.11],[.077,.056,.141],[.022,.027,.161]]),.02)
   face(head,0x85402f,pair([[.058,-.036,.153],[.098,-.018,.131],[.085,-.033,.141]]),.05)
   face(head,skin,pair([[0,.01,.157],[.025,-.065,.154],[0,-.07,.186]]),.04)
   face(head,0x783431,pair([[0,-.07,.186],[.026,-.065,.156],[0,-.081,.157]]),.02)
   face(mouth,0x4c1d27,pair([[0,.004,.005],[.061,.018,-.013],[.035,-.005,0],[0,-.012,.004]]),.01)
   face(mouth,0xffecde,pair([[0,.002,.007],[.052,.012,-.005],[.026,-.003,.005],[0,-.006,.007]]),.08)
  }
  return {tail,mouth}
 }
 return {c,shader,face,loft,rod,crest,finish,portrait}
}
