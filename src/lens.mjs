import {mix,ease} from './director.mjs'

// For a small TV, use its actual aspect. Once a pair of edges passes the eye,
// let that axis open out until the picture fills the viewer's own screen.
// Compensate the projection upstream. A circle stays a circle during the move.
export function aperture(d,ratio) {
  const native=1672/941
  const from=Math.min(1,ratio/.715)
  const into=Math.max(4.55,ratio/(native*.244))
  const zoom=mix(from,into,d.surge)
  const limit=a=>a<.9?a:a>1.1?1:a-Math.pow(a-.9,2)/.4
  const w=limit(.30*native*zoom/ratio), h=limit(.454*zoom)
  const p=d.first*(1-d.out)
  return {zoom,w,h,ratio:ratio*w/h,on:p,
    glass:1-ease(.61,1.11,Math.min(.30*native*zoom/ratio,.454*zoom))}
}

export function letters(){
  const c=document.createElement('canvas')
  c.width=1024;c.height=128
  const p=c.getContext('2d')
  p.fillStyle='#000';p.fillRect(0,0,1024,128)
  p.font='57px ui-monospace, Menlo, Consolas, monospace'
  p.fillStyle='#fff';p.textBaseline='middle'
  Array.from('can you hear the sea?').forEach((letter,i)=>p.fillText(letter,3+i*36,65,34))
  return c
}

export const lens=`
varying vec2 screen;
uniform sampler2D uRoom,uMovie,uNoise,uLetters;
uniform float uVersion;
uniform vec2 uBox,uSize;
uniform float uAspect,uClock,uActive,uZoom,uGlass,uFlash,uSilent,uRush,uNight,uLightOn,uReturn,uRest;
uniform vec3 uTint;
float square(float x){return x*x;}
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 x){
 vec3 v=fract(vec3(x.xyx)*vec3(.1379,.113,.191));
 v+=dot(v,v.yzx+19.1);
 return fract(v.x*v.z+v.y);
}
vec3 reveal(vec2 uv) {
  vec3 c=texture2D(uMovie,uv).rgb;
  vec2 aim=vec2(.495,.529);
  vec2 v=uv-aim;
  float dist=length(v);
  float amount=uRush*.095*smoothstep(.06,.72,dist);
  vec3 shine=vec3(0.);
  vec2 px=1./uSize;
  if(uRush>.014){
    vec3 m=c;
    for(int j=1;j<7;j++) {
      vec2 trace=uv-v*amount*(float(j)/6.);
      m+=texture2D(uMovie,trace).rgb;
    }
    c=mix(c,m/7.,.93*smoothstep(0.,.68,uRush));
  }
  // Narrow halation around brass, stars and sunlit cloud edges.
  vec2 a=vec2(.002,.0);
  for(int j=0;j<8;j++) {
     vec2 dd=a*(1.+.74*float(j))*vec2(1./uAspect,1.);
     vec3 b=texture2D(uMovie,uv+dd).rgb;
     shine+=max(b-.676,vec3(0.))*.105;
     a=mat2(-.737,.676,-.676,-.737)*a;
  }
  c+=shine*vec3(.94,.821,.74);
  c+=uRush*.12*vec3(.73,.89,1.)*exp(-square(v.y*39.))*exp(-abs(v.x)*3.);
  c=mix(c,vec3(1.,.91,.79)+uNight*vec3(0.,.06,.21),sat(uFlash*1.23)*exp(-dist*.74));
  c*=1.-.25*dot(v,v);
  return c;
}
float mote(vec2 uv,float scale,float t,float r) {
  vec2 p=uv*scale;
  p+=vec2(.24*t,1.07*t);
  vec2 id=floor(p);
  vec2 d=fract(p);
  float h=hash(id);
  vec2 off=vec2(.5+.31*cos(7.*h+id.x+.65*t),.25+.48*h);
  return smoothstep(.69,.95,h)*(1.-smoothstep(.01,r,length(d-off)));
}
vec3 tuning(vec2 uv,float grain){
 float t=uClock;
 float snow=uVersion<1.5?1.:0.;
 float lock=snow>.5?smoothstep(.68,4.73,t):smoothstep(3.67,5.77,t);
 if(uSilent>.5)lock=smoothstep(2.,5.,t);
 float motion=(1.-lock)*(1.-uSilent);
 float band=exp(-square((fract(uv.y+.43*t)-.47)*10.));
 vec2 p=uv;
 float h=floor(uv.y*302.);
 float rx=hash(vec2(h,floor(t*9.)))-.5;
 float tug=sin(uv.y*34.+t*5.6);
 p.x+=motion*(.038*rx+.024*tug*band)*snow;
 p.y+=motion*.02*sin(t*3.2)*snow;
 vec3 scene=reveal(clamp(p,0.,1.));
 float y=dot(scene,vec3(.22,.65,.13));
 float sl=sin(uv.y*uSize.y*2.31);
 if(snow>.5) {
   float snowdrift=hash(floor(uv*uSize*.34)+floor(t*10.));
   float dust=mix(.34,.13+.42*grain+.18*snowdrift+.063*sl+.047*rx,uSilent<.5?1.:0.);
   vec3 a=mix(vec3(dust*.91,dust*.96,dust),vec3(y),.18+.68*lock+.1*band);
   return mix(a,scene,smoothstep(.23,.99,lock));
 }
 vec2 f=vec2(min(.852,1.03/uAspect),0.);
 f.y=f.x*uAspect*.125;
 vec2 st=(uv-vec2(.5-f.x*.375,.503))/f+vec2(0.,.5);
 float typed=floor(clamp((t-.51)*10.,0.,21.));
 float caret=.003+typed*(36./1024.);
 float content=texture2D(uLetters,clamp(st,0.,1.)).r*(1.-step(caret,st.x));
 float blink=uSilent>.5?1.:step(.36,fract(t*1.31+.6));
 float pen=blink*step(caret,st.x)*(1.-step(caret+.025,st.x))*(1.-step(.203,abs(st.y-.5)));
 float word=(content+pen)*(1.-smoothstep(2.98,4.05,t));
 vec3 c=vec3(.51,.996,.79)*word*(.945+.044*sl)+vec3(.002,.009,.011);
 return mix(c,scene,lock);
}
void main(){
  vec2 p=screen-.5, media=p/uBox+.5;
  float grain=hash(floor(gl_FragCoord.xy)+floor(uClock*24.));
  vec2 room=p*vec2(uAspect*.562798,1.)/uZoom+vec2(.5056,.511);
  vec2 d=room-vec2(.5056,.511);
  vec2 q=abs(d)*vec2(1.776834,1.);
  vec2 k=q-vec2(.261,.228)+.082;
  float bezel=length(max(k,vec2(0.)))+min(max(k.x,k.y),0.)-.082;
  float tube=1.-smoothstep(-.0017,.0017,bezel);
  vec3 col=vec3(0.);
  if(uGlass>.001 || tube<.999 || uActive<.998) {
    vec2 bounded=clamp(room,vec2(0.),vec2(1.));
    vec3 still=texture2D(uRoom,bounded).rgb;
    float extra=length(room-bounded);
    still*=exp(-extra*38.);
    float vign=smoothstep(.0,.16,bounded.y)*(1.-smoothstep(.88,1.,bounded.y));
    still*=mix(.63,1.,vign);
    float lamp=exp(-length((room-vec2(.952,.687))*vec2(4.6,3.)));
    float flutter=.986+.012*sin(uClock*3.56)+.009*sin(uClock*6.3);
    col=still*(1.+lamp*(flutter-.991)*4.4);
    float window=smoothstep(.758,.79,room.x)*(1.-smoothstep(.938,.972,room.x))
      *smoothstep(.432,.485,room.y);
    float t=uClock*(1.-uSilent*.966);
    vec2 dust=room*vec2(1.777,1.);
    col+=vec3(.42,.64,.85)*window*(.51*mote(dust,32.,t*1.17,.08)+.4*mote(dust,22.,t*1.58,.109));
    col+=vec3(.75,.39,.115)*mote(dust,11.,-.26*t,.039)*(.14+lamp*.24);
    vec2 boat=room-vec2(.6065,.188);
    float wake=length(boat*vec2(1.5,1.));
    col+=uTint*(uReturn*1.3+.1)*(.45*exp(-42.*wake)+.78*exp(-310.*wake));
    col+=uActive*vec3(.15,.49,.67)*exp(-max(.0,bezel)*30.)*.18;
    col+=uActive*vec3(.1,.45,.52)*exp(-length((room-vec2(.465,.129))*vec2(4.,13.)))*.24;
  }
  if(tube>0. && uActive>0. && uRest<.5){
    vec2 glassUV=(room-vec2(.5056,.511))/vec2(.152,.23);
    float r2=dot(glassUV,glassUV);
    float ignite=smoothstep(.02,.59,uActive);
    vec2 live=media;
    live.y=.5+(live.y-.5)/max(ignite,.009);
    float cut=smoothstep(-.04,.02,min(live.y,1.-live.y));
    vec3 film=reveal(clamp(live,0.,1.));
    float scan=sin(room.y*3350.)*.031*min(1.,uSize.y*uZoom/920.);
    float fresnel=exp(-square((glassUV.y-.72+.12*glassUV.x)*8.));
    film*=1.-uGlass*(.069+.143*r2+scan);
    film+=uGlass*(.019*grain+vec3(.047,.085,.106)*fresnel+.14*col);
    col=mix(col,film,tube*cut*smoothstep(.03,.67,uActive));
    col+=vec3(.56,.93,1.)*.6*tube*(1.-ignite)*exp(-abs(glassUV.y)*89.);
  }
  if(uVersion>.5 && uClock<6.05)col=tuning(screen,grain);
  if(uRest>.5)col=vec3(.002,.005,.009);
  col+=.010*(grain-.5);
  gl_FragColor=vec4(col,1.);
}
`
