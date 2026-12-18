import * as T from 'three'

// A repeatable blue-hour cloud deck. A single tile supplies all the octaves,
// ripples, cloud edges and luminous scratches on the water.
export function weather(scene, random){
 const tile=new Uint8Array(256*256*4)
 for(let n=0;n<tile.length;n++)tile[n]=random()*256
 const grain=new T.DataTexture(tile,256,256)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.minFilter=grain.magFilter=T.LinearFilter
 grain.needsUpdate=true
 const uniforms={noiseTile:{value:grain},clock:{value:0},lit:{value:0},charge:{value:1},echo:{value:new T.Vector4()}}
 const common=`
 uniform sampler2D noiseTile;
 uniform float clock,lit,charge;
 uniform vec4 echo;
 varying vec3 world;
 float skyNoise(vec2 p){return texture2D(noiseTile,p*.00390625).x;}
 `
 const vertexShader=`
 varying vec3 world;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
 }`
 const sky=new T.Mesh(new T.SphereGeometry(685,38,21),new T.ShaderMaterial({
  uniforms,vertexShader,depthWrite:false,side:T.BackSide,
  fragmentShader:common+`
  void main(){
   vec3 ray=normalize(world-cameraPosition);
   float h=max(0.,ray.y+.015);
   float energy=lit/12.;
   vec3 c=mix(vec3(.92,.535,.443),vec3(.46,.335,.512),smoothstep(-.035,.088,h));
   c=mix(c,vec3(.159,.144,.307),smoothstep(.035,.38,h));
   c=mix(c,vec3(.042,.047,.147),smoothstep(.26,.90,h));
   vec2 p=ray.xz/(h+.22)*3.95;
   p.x+=clock*.034;
   float n=skyNoise(p)*.52+skyNoise(p*2.14)*.26+skyNoise(p*4.89)*.14+skyNoise(p*11.4)*.056+skyNoise(p*21.)*.024;
   float ridge=smoothstep(.29,.68,n);
   float d=length(ray-normalize(vec3(-.336,.175,-1.)));
   vec3 corona=mix(vec3(1.,.52,.31),vec3(.36,.81,1.),energy*.77);
   c+=corona*(.26*exp(-d*6.)+.34*exp(-abs(d-.084)*65.));
   c=mix(c,vec3(.285,.216,.367)+n*.069+energy*vec3(.01,.077,.14),1.-smoothstep(.081,.084,d));
   c+=corona*(1.-smoothstep(.001,.0036,abs(d-.084)))*.88;
   c+=corona*.18*exp(-abs(d-.106)*478.);
   float storm=smoothstep(.008,.075,h)*smoothstep(.322,.51,n);
   vec3 smoke=mix(vec3(.64,.47,.616),vec3(.103,.094,.205),ridge);
   smoke=mix(smoke,vec3(.046,.044,.12),smoothstep(.10,.58,h)*.82);
   smoke+=vec3(.17,.094,.17)*smoothstep(.27,.38,n)*(1.-smoothstep(.38,.451,n));
   c=mix(c,smoke,storm*(.9-.32*exp(-abs(d-.084)*17.)));
   float wisps=skyNoise(p*vec2(2.,6.1)+.58*n)*.55+skyNoise(p*vec2(5.,18.))*.18;
   c+=vec3(.17,.10,.15)*smoothstep(.37,.57,wisps)*smoothstep(.009,.10,h);
   vec2 cell=ray.xy/(abs(ray.z)+.5)*451.;
   float fleck=texture2D(noiseTile,(floor(cell)+.5)/256.).g;
   c+=smoothstep(.991,1.,fleck)*smoothstep(.05,.3,h)*(1.-storm)*.55*(1.-smoothstep(.03,.4,length(fract(cell)-.5)));
   c+=smoothstep(.10,.31,h)*(1.-smoothstep(.34,.52,h))*vec3(.016,.083,.092)*energy;
   c+=vec3(.033,.022,.071)*(1.-charge)*storm;

   // Twelve points of light on a shallow orbit. Cloud cover hides sections
   // of the filament, and each awakened district kindles its own star.
   float arc=ray.y-(.179+.079*ray.x-.148*ray.x*ray.x);
   float aa=max(.00036,fwidth(arc)*.75);
   float thread=1.-smoothstep(.00002,aa,abs(arc));
   float u=(ray.x+.81)*7.4;
   float kindle=step(floor(u)+1.,lit);
   vec2 offset=abs(vec2((fract(u)-.5)/7.4,arc));
   float wick=1.-smoothstep(0.,.0021+aa,length(offset));
   float flare=1.-smoothstep(.0,.012,offset.x+offset.y*6.);
   float trail=(1.-smoothstep(-.75,-.21,ray.z))*(1.-storm*.77);
   trail*=smoothstep(0.,1.,u)*(1.-smoothstep(11.,12.,u));
   vec3 glint=mix(vec3(.331,.612,.91),vec3(1.,.674,.365),kindle);
   c+=glint*trail*(thread*(.113+.136*energy)+(.42*wick+.146*flare)*(.63+kindle));

   gl_FragColor=vec4(c,1.);
  }`
 }))
 sky.frustumCulled=false
 sky.renderOrder=12
 scene.add(sky)
 const water=new T.Mesh(new T.PlaneGeometry(1160,1160),new T.ShaderMaterial({
  uniforms,vertexShader,
  fragmentShader:common+`
  void main(){
   vec2 p=world.xz;
   vec3 ray=normalize(world-cameraPosition);
   float farFog=smoothstep(55.,282.,length(world-cameraPosition));
   float bend=-12.*sin(p.y*.049)-8.*sin((p.y+8.)*.021);
   float bank=abs(p.x-bend)/(17.+4.*sin(p.y*.082)+9.*exp(-.0012*(p.y+55.)*(p.y+55.)));
   vec2 wind=vec2(clock*.5,clock*.72);
   vec4 wave=texture2D(noiseTile,(p*vec2(.45,3.48)+wind)/256.);
   vec4 chop=texture2D(noiseTile,(p*vec2(.92,10.1)-wind)/256.);
   float ripple=wave.g+chop.r*.48-.74;
   float x=p.x+1.55*ripple;
   float lane=x*.225;
   vec3 datum=texture2D(noiseTile,vec2(lane,p.y*.058)/256.).rgb;
   float strand=smoothstep(.33,.54,datum.r)*pow(datum.g,3.);
   float current=pow(.5+.5*sin(x*1.31+p.y*.038),8.)*strand;
   float coast=smoothstep(.36,1.,bank);
   float core=exp(-abs(x-.058*p.y)*.26);
   float reflected=ray.x/(.16+abs(ray.z))*24.+.46*ripple;
   float glints=pow(.5+.5*sin(reflected*6.28),9.);
   glints*=smoothstep(.45,.87,skyNoise(vec2(reflected,1.3)))*(.19+wave.x);
   vec3 c=mix(vec3(.056,.087,.19),vec3(.228,.187,.336),wave.b*.49+datum.r*.4);
   c+=vec3(.16,.24,.4)*(core+.12)*(.5+wave.b);
   c+=mix(vec3(1.,.521,.192),vec3(.31,.705,.96),step(.75,datum.b))*(current*1.7+strand*.46)*(.35+coast+lit*.035);
   c+=vec3(.98,.63,.422)*glints*.64;
   c+=vec3(1.,.719,.45)*(core*.52+.12)*smoothstep(.38,.63,ripple);
   c+=vec3(.97,.49,.28)*coast*pow(chop.b,5.)*.51;
   float d=abs(length(p-echo.xy)-echo.z+ripple);
   c+=vec3(.95,.512,.257)*(1.-smoothstep(.12,2.9,d))*echo.w*(.14+chop.r*.53);
   c=mix(c,vec3(.46,.35,.49),farFog*.9);
   gl_FragColor=vec4(c,1.);
  }`
 }))
 water.rotation.x=-Math.PI/2
 water.position.y=-24
 scene.add(water)
 return {uniforms,update(t,lamps,camera){
  sky.position.copy(camera.position)
  uniforms.clock.value=t
  uniforms.lit.value=lamps
 }}
}
