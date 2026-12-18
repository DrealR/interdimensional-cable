import * as T from 'three'
export const screenVS = `
varying vec2 screen;
void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export function quad(uniforms,fragmentShader){
 const scene=new T.Scene()
 const mat=new T.ShaderMaterial({uniforms,vertexShader:screenVS,fragmentShader,depthTest:false,depthWrite:false})
 const face=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 face.frustumCulled=false
 scene.add(face)
 return scene
}

export function seed(n){
 return ()=>{ n=(Math.imul(n,1664525)+1013904223)>>>0; return n/4294967296 }
}
export function staticNoise(){
 const rng=seed(211),size=256,arr=new Uint8Array(size*size*4)
 for(let i=0;i<arr.length;i++)arr[i]=256*rng()
 const tex=new T.DataTexture(arr,size,size,T.RGBAFormat,T.UnsignedByteType)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter
 tex.needsUpdate=true
 return tex
}

export const sky = `
varying vec2 screen;
uniform sampler2D uBay,uOcean,uGalaxy,uNoise,uPhoto,uMirror;
uniform vec3 uHull;
uniform float uHullAngle,uHullSize,uAfloat;
uniform mat3 uLook;
uniform vec3 uEye;
uniform vec2 uFrustum,uLight;
uniform float uTime,uSpace,uNight,uDark,uSun,uCloud,uGlow,uSnow,uPhotoOn,uSilent;
uniform vec3 uColour;
const float PI = 3.14159265;
float sat(float t){return clamp(t,0.,1.);}
float sq(float t){return t*t;}
float noise(vec2 x){return texture2D(uNoise,(x+.5)/256.).r;}
vec2 spin(vec2 a,float t){return mat2(cos(t),sin(t),-sin(t),cos(t))*a;}
float grain(vec2 v){vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float fbm(vec2 p) {
 vec2 a=p; float d=0.,k=.55;
 for(int i=0;i<5;i++){ d+=k*noise(a); k*=.485; a=spin(a,.725)*2.065+13.72; }
 return d;
}
vec3 moon(vec2 delta,float glow){
  vec2 d=delta/.027;
  float r=length(d);
  float disc=1.-smoothstep(.95,1.025,r);
  float rock=fbm(d*5.+vec2(301.2,1.8));
  vec3 flesh=mix(vec3(.75,.38,.168),vec3(1.25,1.,.65),smoothstep(.25,.78,rock));
  vec3 face=texture2D(uPhoto,clamp(.5+.5*d,0.,1.)).rgb;
  vec3 m=mix(flesh,face,uPhotoOn);
  return glow*(m*disc+vec3(1.,.645,.304)*(.56*exp(-r*.66)+.16*exp(-r*.13)));
}
// The bay and open strait are infinite scenery. The water and all foreground
// movement use the camera's actual position and direction.
vec3 land(vec3 d, bool mirror) {
 float ax=atan(d.x,-d.z);
 float ay=asin(clamp(d.y,-1.,1.));
 float rise=smoothstep(26.,34.,uTime)*(1.-smoothstep(80.,87.,uTime));
 vec2 p=vec2(ax,ay);
 float shade=1.-.8*uDark;
 vec2 v=vec2(.50,.283)+p*vec2(.536,1.03);
 vec2 b=vec2(.50,.471)+p*vec2(.521,.933);
 float bay=1.-smoothstep(7.,12.5,uTime);
 bay=max(bay,smoothstep(87.7,92.9,uTime));
 vec3 cold=texture2D(uBay,clamp(b,.001,.999)).rgb;
 vec3 cliff=texture2D(uOcean,clamp(v,.001,.999)).rgb;
 vec3 c=mix(cliff,cold,bay);
 c*=mix(vec3(.21,.305,.51),vec3(1.),shade);
 // A thin shelf of fog catches lateral light from the keeper.
 float above=smoothstep(.16,.66,ay);
 c=mix(c,vec3(.021,.051,.107),smoothstep(.88,1.,mix(v.y,b.y,bay)));
 float west=exp(-10.*length((p-vec2(-.58,.48))*vec2(.9,1.65)));
 c+=vec3(1.,.65,.31)*west*(.055+.11*uGlow)*(1.-bay);
 float inner=smoothstep(12.3,18.,uTime)*(1.-smoothstep(80.6,87.5,uTime));
 vec2 sep=p-mix(vec2(.3538,.2358),vec2(.187,.248),inner);
 float dist=length(sep);
 if(dist<.66){
   float power=(1.-uDark)*(1.-rise);
   vec3 body=moon(sep,1.);
   float disc=1.-smoothstep(.026,.0278,dist);
   c*=1.-disc*(1.-bay)*power;
   c+=body*(1.-bay)*power;
   c+=vec3(.74,.57,.42)*uDark*.295*exp(-sq((dist-.027)*810.));
   c=mix(c,vec3(.018,.025,.055),.84*disc*uDark);
 }
 float horizon=length((p-vec2(.025,.038+rise*.205))*vec2(.83,1.1));
 vec3 flare=vec3(.99,.502,.181);
 c+=flare*(.08+.52*uSun)*exp(-horizon*4.5)*(1.-bay);
 c+=vec3(1.,.86,.63)*exp(-horizon*31.)*.8*rise;
 if(!mirror){
   float weave=fbm(p*vec2(20.,7.)+vec2(uTime*.26,4.3));
   float curl=fbm(p*vec2(3.,7.)+vec2(71.+uTime*.11,0.));
   float fold=exp(-sq((ay-.37-.167*ax-.138*(curl-.5)-.048*sin(13.*ax+uTime*.35))/.097));
   c+=vec3(.067,.61,.53)*weave*fold*above*(.29+uGlow*.43)*shade;
   c+=vec3(.065,.106,.185)*weave*above*.38;
   float pool=exp(-sq((ax-.025)*4.9)-sq(ay*27.));
   c+=vec3(1.,.76,.531)*pool*.25*shade;
 }
 return c;
}

vec2 wave(vec2 p,vec2 axis,float k,float a,float speed) {
 float f=k*dot(p,axis)+uTime*speed;
 float ripple=sin(f+.48*sin(.36*f+dot(p,axis.yx)*.22));
 return axis*a*ripple*(.94+.43*cos(f));
}
vec3 sea(vec3 rd){
  float depth=uEye.y/max(.00001,-rd.y);
  vec3 hit=uEye+depth*rd;
  vec2 q=hit.xz;
  float far=1.-smoothstep(35.,265.,depth);
  float near=1.-smoothstep(8.,62.,depth);
  vec2 slope=wave(q,vec2(.36,.92),1.38,.053,1.57)
      +wave(q,vec2(.12,-.99),3.29,.037,2.76)
      +wave(q,vec2(-.74,.67),2.19,.041,2.3)
      +far*(wave(q,vec2(-.38,-.92),6.01,.032,3.4)+wave(q,vec2(.85,.51),8.3,.021,4.41));
  vec2 a=texture2D(uNoise,(q*vec2(3.1,6.8)+vec2(.72*uTime,uTime)*1.6)/256.).xy-.5;
  vec2 b=texture2D(uNoise,(q*vec2(-12.,28.)+a*2.9-vec2(2.3,2.7)*uTime)/256.).zw-.5;
  slope+=a*(.09*far+.004)+b*(.042*near);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 r=reflect(rd,n);
  r.y=abs(r.y);
  float fres=.045+.94*pow(1.-sat(dot(n,-rd)),3.8);
  vec3 reflection=land(r,true);
  vec3 jade=mix(vec3(.016,.049,.103),vec3(.024,.186,.228),sat(.41+3.25*slope.y+a.x*.36));
  float shine=1.-.855*uDark;
  vec3 c=mix(jade*shine,reflection,sat(fres*.94));
  float b0=1.-smoothstep(7.,12.5,uTime)+smoothstep(87.7,92.9,uTime);
  float f=atan(r.x,-r.z);
  float sf=exp(-sq((f-.023)*11.)-sq((r.y-.08-uSun*.071)*9.));
  float inner=smoothstep(12.3,18.,uTime)*(1.-smoothstep(80.6,87.5,uTime));
  float mf=exp(-sq((f-mix(.354,.187,inner))*17.)-sq((r.y-.246)*7.))*(1.-uSun);
  c+=vec3(1.,.59,.224)*(.18+max(slope.y,0.)*7.)*(sf*(1.-b0)+mf)*shine;
  c+=vec3(1.,.865,.57)*pow(sf,6.)*1.65*(1.-b0)*shine;
  vec2 delta=vec2(atan(rd.x,-rd.z),-rd.y)-vec2(uLight.x,.065);
  float ribbon=exp(-abs(delta.x+slope.x*.37)*18.-delta.y*3.)*uGlow;
  c+=uColour*(ribbon*(.36+7.*max(slope.y+.05,0.))*smoothstep(17.,22.,uTime))*(1.-b0);
  // Shallow crests moving through local light, antialiased at the horizon.
  c+=smoothstep(.12,.195,slope.y-.037*b.x)*vec3(.35,.56,.66)*(.27+near*.68)*shine;
  float fog=1.-exp(-max(0.,depth-44.)*.0049);
  c=mix(c,land(normalize(vec3(rd.x,.001,rd.z)),true)*vec3(.90,.94,.96),fog);
  if(uAfloat>.001){
    vec2 a=spin((hit.xz-uHull.xz)/max(.05,uHullSize),uHullAngle);
    float beam=length(a*vec2(1.85,.52));
    float wake=max(0.,a.y-1.);
    vec2 drift=a*vec2(2.3,1.47)-vec2(0.,uTime*4.07);
    float spray=texture2D(uNoise,drift*.09).r;
    float ripple=texture2D(uNoise,drift*.029).b;
    float detail=texture2D(uNoise,drift*.34).g;
    float area=1.-smoothstep(1.4,4.21,beam);
    float shadow=(1.-smoothstep(.38,2.,beam-.11*ripple))*.82;
    c*=1.-shadow*uAfloat;
    float hw=.143+.413*sqrt(sat(1.-sq((a.y+.016)/1.91)))+.095*(a.y+1.6);
    float keel=abs(a.x)-hw-.19*wake;
    float lobe=exp(-sq(keel/(.37+.186*wake)))*smoothstep(-2.56,-1.2,a.y);
    float nose=exp(-sq((a.y+1.69)/.61)-sq(a.x/.634));
    float mid=exp(-sq(a.x/(.6+.23*wake)))*smoothstep(1.19,1.93,a.y);
    float poise=1.-smoothstep(1.,8.4,wake);
    float vshore=smoothstep(.24,.95,.7*spray+.39*detail+.24*ripple+max(0.,slope.y));
    float froth=sat((lobe+.57*mid+nose)*poise*(.27+vshore*.9));
    float vein=smoothstep(.61,.94,ripple+.26*spray+.063*sin(12.*keel*keel-4.*a.y+uTime*6.));
    vec2 reflectUV=screen+vec2(slope.x*.068,slope.y*.104)+vec2(.002,.018)*(detail-.5);
    vec4 mir=texture2D(uMirror,clamp(reflectUV,.0,1.));
    float reach=1.-smoothstep(.06,.42,abs(screen.y-.53)+.03*spray);
    float strength=mir.a*(.32+.39*reach)*uAfloat;
    c=mix(c,mir.rgb*vec3(.89,.84,.74)+c*.25,strength);
    c+=vec3(.84,.52,.264)*uAfloat*area*.13*ripple*vshore;
    vec3 foam=mix(vec3(.175,.41,.52),vec3(.95,.91,.812),(.39+.59*vein)*shine);
    c=mix(c,foam,sat((froth*(.32+.68*vein)+lobe*poise*.14))*uAfloat);
  }
  return c;
}

vec3 orbit(vec3 d) {
 vec2 p=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
 vec2 uv=vec2(.484,.461)+p*vec2(.446,.783);
 vec3 sky=texture2D(uGalaxy,clamp(uv,.001,.999)).rgb;
 float fall=smoothstep(.0,.2,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 sky=mix(vec3(.021,.036,.065),sky,fall);
 vec2 q=spin(p,.56);
 float neb=fbm(q*vec2(5.6,3.7)+vec2(8.4,11.2));
 float lace=fbm(q*vec2(17.,28.)+neb*4.2);
 float wind=exp(-sq((q.y+.28*(neb-.5))/.39)-sq((q.x+.11)/.63));
 vec3 blue=vec3(.005,.015,.038)+vec3(.21,.56,.83)*wind*neb*(lace+neb)
       +vec3(.41,.72,.88)*exp(-sq(length((p+vec2(.10,-.018))*vec2(1.,1.31))/.167))*lace;
 vec3 under=sky*(.08+smoothstep(.44,.93,sky.b)*.69);
 return mix(sky,under+blue,uNight);
}
void main(){
 vec3 d=normalize(uLook*vec3((screen*2.-1.)*uFrustum,-1.));
 vec3 c=vec3(0.);
 if(uSpace<.999) c=d.y<-.0001 ? sea(d):land(d,false);
 if(uSpace>.001)c=mix(c,orbit(d),uSpace);
 gl_FragColor=vec4(c,1.);
}
`
