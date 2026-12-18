// Chai and Mei • articulated flight suits. The +Z axis is the pilot's nose.
import * as T from 'three'
import {joint,workshop} from './sky-costume.mjs'

const {sin,cos,PI,abs,min,max,atan2,hypot}=Math
const sat=x=>min(1,max(0,x))
const mix=(a,b,k)=>a+(b-a)*k
const ramp=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}

// A hem, a lit fold and a shadow fold share the same wind field. The split
// ends have different lengths and wave speeds, like a scarf with a loose knot.
function ribbon(parent,shader,c,short){
 const g=new T.BufferGeometry(),count=27,cols=6
 const pos=new T.BufferAttribute(new Float32Array((count+1)*cols*3),3)
 const idx=[],dye=[],palette=[c.shade,c.shade,c.silk,c.silk,c.silk,c.shade]
 for(let i=0;i<=count;i++)for(let j=0;j<cols;j++){
  const col=palette[j]
  dye.push((col>>16&255)/255,(col>>8&255)/255,(col&255)/255,.07)
  const k=i*cols+j
  if(i<count&&j<cols-1)idx.push(k,k+1,k+cols,k+1,k+1+cols,k+cols)
 }
 g.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
 g.setAttribute('dye',new T.Float32BufferAttribute(dye,4))
 g.setIndex(idx)
 const fabric=new T.Mesh(g,shader)
 fabric.frustumCulled=false
 parent.add(fabric)
 const row=[-1,-.76,-.19,.11,.88,1]
 return (time,drive,fall,sway)=>{
  const length=(short?.95:1.42)+drive*.47
  for(let i=0;i<=count;i++){
   const u=i/count,t=(short?1.15:0)+u*9.4-time*6.2
   const side=(short?-.13:.1)*u+sway*u*u+.068*u*cos(t*.81)
   const y=u*((short?-.32:.15)+.18*drive)-fall*u*u+(.062+.063*u)*sin(t)*u
   const width=(short?.074:.098)*(1+.31*sin(PI*u)-.38*u*u)
   const twist=.75*sin(t*.64)+.31
   for(let j=0;j<cols;j++){
    const v=row[j],fold=(j===2||j===4?1:-1)*.17*width
    const z=-u*length+(.16-.18*abs(v)+.08*v)*u**6+.022*sin(t)*v
    pos.setXYZ(i*cols+j,side+v*width*sin(twist)+fold,y+v*width*cos(twist),z)
   }
  }
  pos.needsUpdate=true;g.computeVertexNormals()
 }
}
export function fighter(scene,index){
 const {c,shader,face,loft,rod,crest,finish,portrait}=workshop(index)
 const root=joint(scene),pelvis=joint(root,0,1.24),chest=joint(pelvis,0,.165),head=joint(chest,0,.849,.035)
 root.name=index?'Mei':'Chai'
 const {tail:hair,mouth}=portrait(head)
 const knot=joint(chest,0,.65,-.139),scarves=[ribbon(knot,shader,c,false),ribbon(knot,shader,c,true)]
 // Anatomical waist under a segmented shell. A narrow centre seam and the
 // exposed flight harness carry the colour all the way down the silhouette.
 loft(pelvis,c.dark,[[-.107,.118,.107],[-.035,.242,.162],[.05,.271,.171,-.01],[.158,.203,.14],[.239,.185,.126]],12)
 loft(pelvis,c.base,[[.066,.254,.176,-.007],[.122,.23,.153],[.158,.209,.142]],12,.66)
 loft(pelvis,c.line,[[.105,.244,.166],[.119,.24,.161]],12,1.4)
 loft(chest,c.dark,[[-.065,.199,.129],[.035,.188,.12],[.164,.177,.129],[.279,.235,.151],[.389,.289,.181,.014],[.493,.309,.155],[.584,.213,.137],[.633,.125,.107]],14)
 loft(chest,c.base,[[.548,.202,.129],[.62,.114,.098],[.745,.083,.081,.01]],12)
 loft(chest,c.skin,[[.625,.091,.087,.01],[.753,.089,.088,.025]],12,.04)
 for(let j=0;j<3;j++){
  const y=.015+.078*j,w=.16+.017*j
  crest(chest,j===2?c.mid:c.base,[[-w,y+.025,.084],[0,y-.022,.139],[w,y+.025,.084],
   [w*.9,y+.107,.098],[0,y+.069,.15],[-w*.9,y+.107,.098]],[0,y+.043,.16],.51)
 }
 // Silk is wrapped in overlapping, asymmetric bands before the knot.
 loft(chest,c.shade,[[.542,.155,.132,.011],[.598,.218,.158],[.68,.158,.132],[.693,.148,.129]],13,.12)
 loft(chest,c.silk,[[.59,.196,.153],[.611,.22,.17],[.671,.196,.15],[.678,.149,.137]],13,.11)
 for(const d of [-1,1])face(chest,c.silk,[[0,.526,.16],[d*.17,.626,.129],[d*.185,.679,.086],[0,.625,.18]],.14)
 const limbs=[]
 for(const d of [-1,1]){
  const reflect=pts=>pts.map(([x,y,z])=>[x*d,y,z])
  const cut=(b,col,pts,shine)=>face(b,col,reflect(pts),shine)
  const gem=(b,col,pts,peak,shine)=>crest(b,col,reflect(pts),[peak[0]*d,peak[1],peak[2]],shine)
  // Hipped waist guard, diagonal ribs and an interlocking chevron on the back.
  gem(pelvis,c.under,[[.077,.077,.168],[.201,.172,.083],[.284,.108,-.044],[.257,-.023,.059],[.185,-.056,.123]],[.214,.084,.141])
  cut(pelvis,c.plate,[[.132,.108,.153],[.221,.177,.061],[.285,.113,-.052],[.259,.063,.095],[.192,.048,.142]])
  gem(chest,c.under,[[.016,.358,.202],[.205,.276,.153],[.305,.379,.032],[.298,.516,.061],[.205,.574,.122],[.024,.493,.171]],[.164,.42,.231])
  gem(chest,c.plate,[[.018,.376,.208],[.132,.287,.199],[.27,.354,.122],[.308,.484,.063],[.219,.581,.121],[.028,.489,.184]],[.158,.43,.242])
  cut(chest,c.edge,[[.03,.49,.19],[.22,.585,.124],[.31,.485,.067],[.192,.548,.158]],.84)
  cut(chest,c.line,[[.009,.317,.191],[.194,.249,.137],[.275,.356,.112],[.149,.285,.185],[.008,.355,.212]],1.4)
  cut(chest,c.ink,[[.1,.522,.19],[.224,.576,.127],[.206,.53,.156]],.4)
  gem(chest,c.base,[[.025,.21,-.145],[.266,.309,-.088],[.312,.479,-.053],[.207,.559,-.119],[0,.522,-.164]],[.174,.413,-.182])
  cut(chest,c.line,[[.01,.25,-.162],[.173,.348,-.178],[.268,.472,-.127],[.14,.35,-.191],[.012,.288,-.165]],1.4)

  const shoulder=joint(chest,.321*d,.491),elbow=joint(shoulder,0,-.382)
  const fist=joint(elbow,0,-.331),knuckle=joint(fist,0,-.161,.02)
  const thigh=joint(pelvis,.143*d,-.008),shin=joint(thigh,0,-.557),ankle=joint(shin,0,-.54)
  const wing=joint(chest,.149*d,.441,-.131),jet=joint(wing,.086*d,-.1,-.108)
  const plume=joint(wing,.06*d,.026,-.103),bracer=joint(elbow,.079*d,-.188,-.02)
  // The pack opens into a second, luminous set of feathers. Chai has swept
  // flame vanes. Mei grows long split prisms with a bone-white centre.
  for(let j=0;j<4;j++){
   const v=j/3,x=.47+.51*v,y=.97-1.22*v,z=-.65-.26*v
   const tip=[x,y,z],bend=[x*.65,y*.78+.073,z*.73],heel=[.046,.087-.148*v,-.033]
   const span=[x*.45,y*.47-.09,z*.53]
   if(index){
    gem(plume,c.line,[heel,bend,tip,span],[x*.58,y*.6+.012,z*.54],1.68)
    cut(plume,c.hot,[heel,[x*.52,y*.61,z*.47],tip],2)
    rod(plume,c.hot,[d*x*.57,y*.84+.045,z*.74],[d*x*1.04,y+.077,z-.1],.013,.001,4,2)
   }else{
    gem(plume,c.edge,[heel,bend,tip,[x*.84,y*.72-.038,z*.79],span],[x*.5,y*.5,z*.52],1.6)
    cut(plume,c.line,[heel,bend,tip,[x*.63,y*.56,z*.61]],1.77)
    cut(plume,c.hot,[heel,[x*.58,y*.73,z*.63],tip],2)
   }
  }
  for(let j=0;j<3;j++){
   const h=(j-1)*.075,r=.09+.04*(j===1)
   gem(bracer,c.line,[[.013,-.175,h*.46],[r,-.076,h],[r+.024,.064,h],[.08,.328-.057*j,h-.14],[.041,.009,h-.05]],[r+.052,.034,h-.054],1.54)
   cut(bracer,c.hot,[[r,-.076,h],[.08,.328-.057*j,h-.14],[r+.04,.028,h-.042]],2)
  }
  // Scapular engines. Each blade has its own shadow bevel and incandescent
  // leading edge. They rake backward in flight and open into a fan to brake.
  loft(wing,c.ink,[[-.21,.056,.063,-.048],[-.045,.103,.119,-.067],[.139,.081,.094,-.042],[.181,.055,.07,-.051]],8,.6)
  for(let j=0;j<3;j++){
   const x=.046+.026*j,y=.085-.097*j,z=-.076-.028*j
   const tip=[.408+.116*j,.566-.329*j,-.66-.085*j]
   const a=[x,y+.058,z],b=[x+.118,y+.091,z-.146],m=[x+.14,y-.044,z-.189],e=[x,y-.058,z-.017]
   gem(wing,c.base,[a,b,tip,m,e],[x+.138,y+.01,z-.087],.6)
   cut(wing,c.line,[a,b,tip,[x+.131,y+.037,z-.149]],1.27)
   cut(wing,c.hot,[b,tip,[x+.154,y+.067,z-.186]],1.9)
   cut(wing,c.line,[[x+.13,y+.036,z-.168],tip,[x+.105,y-.013,z-.084]],1.41)
   cut(wing,c.hot,[[x+.144,y+.018,z-.141],tip,[x+.107,y+.022,z-.089]],1.92)
   cut(wing,j===2?c.plate:c.under,[m,tip,[x+.153,y-.024,z-.188],e],.67)
   rod(wing,c.line,[d*(x+.134),y+.043,z-.153],[d*tip[0],tip[1],tip[2]],.015,.002,5,1.72)
  }
  rod(jet,c.line,[0,0,0],[0,-.55,-.06],.066,.002,7,1.55)
  rod(jet,c.hot,[0,.006,-.018],[0,-.663,-.088],.05,.001,7,2)
  rod(jet,c.hot,[d*.041,.006,-.045],[d*.063,-.431,-.107],.01,.001,5,2)

  loft(shoulder,c.dark,[[-.414,.064,.069],[-.338,.071,.079],[-.256,.089,.093,.012],[-.144,.098,.108,.012],[-.06,.105,.11],[.032,.096,.098]],10)
  loft(shoulder,c.base,[[-.32,.078,.089],[-.209,.096,.109,.004],[-.111,.104,.115]],10)
  loft(shoulder,c.ink,[[-.162,.102,.113],[-.121,.141,.145],[.013,.155,.148],[.096,.096,.095]],10,.59)
  loft(shoulder,c.plate,[[-.116,.141,.15,0,.011*d],[-.03,.164,.159,0,.007*d],[.056,.137,.144],[.103,.076,.089]],10,.61)
  gem(shoulder,c.plate,[[.011,.109,.057],[.139,.064,.032],[.217,-.067,-.017],[.147,-.144,.039],[.054,-.091,.154],[-.047,.044,.137]],[.125,.011,.122])
  cut(shoulder,c.line,[[.135,.07,.034],[.22,-.07,-.013],[.149,-.149,.043],[.196,-.065,.015]],1.13)
  cut(shoulder,c.edge,[[-.047,.048,.139],[.01,.113,.059],[.135,.07,.035],[.102,.066,.082]],.72)
  cut(shoulder,c.mid,[[.093,-.185,.052],[.079,-.31,.043],[.031,-.278,.094]],.7)
  loft(elbow,c.ink,[[.049,.063,.068],[-.009,.083,.09],[-.081,.086,.09],[-.33,.057,.06]],9)
  loft(elbow,c.under,[[-.042,.096,.101],[-.106,.111,.119],[-.261,.079,.089],[-.318,.073,.074]],9,.62)
  gem(elbow,c.plate,[[.001,-.062,.108],[.073,-.019,.062],[.14,.037,-.081],[.11,-.166,-.049],[.062,-.307,.046],[.001,-.287,.083]],[.091,-.135,.088])
  cut(elbow,c.line,[[.115,-.104,.033],[.142,.031,-.075],[.098,-.155,.074],[.07,-.263,.068]],1.62)
  loft(elbow,c.line,[[-.281,.085,.083],[-.307,.081,.081]],10,1.32)
  loft(fist,c.ink,[[.049,.061,.068],[0,.079,.084],[-.098,.086,.09,.014],[-.147,.077,.066,.016]],9)
  for(let k=0;k<4;k++){
   const x=(k-1.5)*.041,y=-.109+.009*abs(k-1.3),z=.036-.013*abs(k-1)
   loft(fist,c.plate,[[y+.058,.017,.044,z,x],[y,.02,.052,z,x],[y-.047,.019,.043,z-.014,x],[y-.056,.015,.028,z-.02,x]],6,.6)
   rod(fist,k===1?c.hot:c.edge,[x,y-.045,z+.018],[x,y-.026,z+.042],.014,.015,5,.77)
  }
  rod(fist,c.under,[-d*.065,-.047,.054],[-d*.083,-.118,-.01],.034,.032,7)
  // Long leg sections. Leg plates follow the quadriceps and calf, leaving
  // flexible black fabric at the back of the knee and over the instep.
  loft(thigh,c.dark,[[.064,.101,.132,-.016],[-.067,.142,.148,-.012],[-.166,.139,.149],[-.347,.117,.122,.019],[-.464,.088,.101,.016],[-.562,.083,.089]],12)
  loft(thigh,c.base,[[-.116,.147,.151],[-.204,.14,.151,.004],[-.351,.12,.125,.02],[-.397,.101,.116,.02]],12,.49)
  gem(thigh,c.under,[[.032,-.113,.152],[.113,-.069,.104],[.159,-.124,-.013],[.121,-.335,-.034],[.07,-.423,.098]],[.126,-.214,.099])
  cut(thigh,c.plate,[[.118,-.076,.105],[.163,-.121,-.015],[.121,-.332,-.035],[.104,-.344,.069],[.13,-.21,.099]],.64)
  cut(thigh,c.line,[[.031,-.112,.157],[.116,-.072,.109],[.129,-.215,.104],[.106,-.103,.118]],1.39)
  loft(shin,c.ink,[[.059,.081,.088],[.002,.098,.1],[-.079,.087,.084],[-.542,.061,.065]],10)
  loft(shin,c.base,[[-.048,.089,.098],[-.137,.113,.116,-.017],[-.217,.106,.115,-.021],[-.414,.073,.078,-.007],[-.522,.069,.081]],10,.55)
  gem(shin,c.plate,[[-.066,.021,.071],[.006,.086,.076],[.09,.01,.059],[.075,-.091,.071],[.006,-.151,.104],[-.071,-.068,.083]],[.008,-.013,.14])
  gem(shin,c.plate,[[.005,-.157,.106],[.088,-.084,.061],[.14,-.055,-.08],[.106,-.229,-.078],[.054,-.493,.052],[.001,-.52,.082]],[.08,-.239,.087])
  cut(shin,c.line,[[.006,-.159,.11],[.069,-.111,.079],[.03,-.183,.108],[.003,-.446,.092]],1.42)
  loft(ankle,c.ink,[[-.123,.083,.167,.072],[-.086,.088,.178,.075],[-.023,.08,.144,.045],[.062,.069,.082]],10)
  loft(ankle,c.plate,[[-.088,.09,.176,.077],[-.056,.087,.17,.074],[-.02,.074,.138,.051],[.013,.071,.089]],10,.58)
  cut(ankle,c.line,[[.092,-.093,.021],[.063,-.088,.199],[.072,-.074,.172],[.09,-.08,.032]],1.45)
  limbs.push({d,shoulder,elbow,fist,knuckle,thigh,shin,ankle,wing,jet,plume,bracer})
 }
 crest(chest,c.ink,[[0,.523,.185],[.078,.421,.23],[0,.275,.185],[-.078,.421,.23]],[0,.407,.247])
 crest(chest,c.line,[[0,.501,.202],[.051,.418,.239],[0,.321,.214],[-.051,.418,.239]],[0,.414,.258],1.48)
 face(chest,c.hot,[[0,.463,.239],[.017,.419,.256],[0,.362,.24],[-.017,.419,.256]],2)
 finish()

 const sole=new T.Vector3(),socket=new T.Vector3(),toHand=new T.Vector3(),toMark=new T.Vector3()
 const basis=new T.Quaternion(),inverse=new T.Quaternion(),turn=new T.Quaternion(),neutral=new T.Quaternion()
 // Swing the shoulder onto the live line to the target. The elbow keeps its
 // authored bend, so the reach is limited by the length of the actual bones.
 function aim(arm,q,weight,h){
  arm.shoulder.getWorldPosition(socket)
  arm.knuckle.getWorldPosition(toHand).sub(socket).normalize()
  toMark.set(q.x,q.y+h,q.z||0).sub(socket).normalize()
  chest.getWorldQuaternion(basis)
  inverse.copy(basis).invert()
  turn.setFromUnitVectors(toHand,toMark).premultiply(inverse).multiply(basis)
  arm.shoulder.quaternion.premultiply(turn.slerp(neutral,1-weight))
 }
 function pose(p,enemy,seconds,still=false,preview=false){
  const time=still?0:(seconds||0),phase=index?2.17:0,f=p.facing|| (index?-1:1)
  const t=p.attack||0,combo=p.combo||1,contact=combo===3?17:combo===2?12:10,stop=combo===3?48:combo===2?30:26
  const wind=ramp(0,.57*contact,t)*(1-ramp(.58*contact,contact,t))
  const punch=ramp(.54*contact,contact,t)*(1-ramp(contact+3,stop,t))
  const cast=ramp(0,8,p.cast||0)*(1-ramp(21,27,p.cast||0))
  const hurt=sat((p.hit||0)/12),stun=sat((p.stun||0)/21)
  const guard=+!!p.guard,dash=+!!p.rush,dodge=sat((p.evade||0)/12)
  const dx=(enemy?.x??(p.x+f*4))-p.x,dz=(enemy?.z||0)-(p.z||0)
  const rise=atan2((enemy?.y??p.y)-p.y,max(1,hypot(dx,dz)))
  // Crossing above a rival reverses the combat sign in one tick. Ease the
  // visible turn through the depth axis and trade the leading limbs at centre.
  const alignment=ramp(.01,1.31,abs(dx)),stance=alignment*f
  const vx=p.vx||0,vy=p.vy||0,vz=p.vz||0
  const air=ramp(.03,.81,p.y),speed=sat(hypot(vx,vz)/17),forward=sat(vx*f/14)
  // Attack pursuit velocity is allowed to change by 20 metres per second in
  // a frame. Avoid pitching back and forth every time the target moves.
  const entry=t&&combo===1&&p.dashWait>24&&!p.slip?1-ramp(0,8,t):0
  const flight=dash?ramp(0,4,107-p.rush):t?entry:forward*.74*air*alignment
  const fly=flight*(1-stun)
  const breathe=still?0:sin(time*3.45+phase),drive=max(fly,t?0:speed*.7,punch*.59,cast*.42)
  const run=t?0:(1-air)*speed*(1-dash)*(1-stun),beat=sin(time*12.4+phase)
  const lead=combo===2?f:-f,launch=combo===3?punch:0
  const follow=combo===3?ramp(15,24,t)*(1-ramp(28,44,t)):0
  const yaw=atan2(dx,dz+1.13*(1-alignment)*Math.exp(-4*dz*dz))
  // A successful counter consumes parry immediately. Its cooldown still
  // carries the original guard timing through hitstop and the recovery.
  const age=35-(p.parryWait||0)
  const caught=!p.parry&&p.guard===age&&age<=9
  const ward=caught?1:p.parryWait?ramp(0,3,age)*(1-ramp(7,20,age)):sat((p.parry||0)/5)
  const surge=combo===3?(.47*ramp(1,12,t)+.53*ramp(13,17,t))*(1-ramp(30,47,t)):0
  const pulse=ramp(0,14,p.cast||0)*(1-ramp(22,31,p.cast||0))
  const charge=max(pulse,surge,ward*(1-stun))
  const pitch=.129+air*.165+fly*(.78-(dash?.78*rise:.17*Math.tanh(vy/8)))+.255*punch+.1*guard-.34*wind-.49*hurt-.23*stun-.22*launch-.14*follow
  root.position.set(p.x,p.y,p.z||0)
  root.rotation.y=preview?f*.73:yaw-stance*(.58-.43*fly-.33*punch-.33*cast)
  pelvis.position.y=1.228+.016*breathe-.081*guard-.158*wind-.053*run*abs(beat)-.15*stun+.116*follow
  pelvis.rotation.set(pitch,-stance*(.084+.122*guard),-.22*sat(abs(vz)/12)*Math.sign(vz)*stance+.36*dodge*stance,'YXZ')
  const spine=.04+.12*guard-.095*wind+.118*punch-.17*hurt
  chest.rotation.set(spine,-stance*.06+lead*(.35*wind-.36*punch),.08*wind*lead-.05*lead*punch,'YXZ')
  head.position.y=.849+.027*fly
  head.rotation.set(-.82*(pitch+spine)-.65*rise+.08*guard-.14*hurt-.18*follow,.4*stance*(1-fly)-chest.rotation.y*.71,.025*sin(time*2+phase)-.15*hurt*f,'YXZ')
  mouth.scale.y=1-.78*max(hurt,stun)
  mouth.rotation.z=.061*hurt*f
  hair.rotation.set(index?-.09+.14*sin(time*4.7+phase)+.23*drive-.11*stun:.056*breathe-.16*fly,.13*sin(time*3.3+phase),.06*sin(time*2.47+phase))
  knot.rotation.x=-pitch-spine+.08-.14*fly
  for(const update of scarves)update(time+phase,drive,.27*(1-drive)+.27*sat(vy/9),-.27*Math.tanh(vz/8))
  shader.uniforms.motion.value.set(time,drive,charge)
  shader.uniforms.flash.value=hurt*.31*(.5+.5*cos((p.hit||0)*1.6))
  for(const {d,shoulder,elbow,fist,thigh,shin,ankle,wing,jet,plume,bracer} of limbs){
   const near=.5-.5*d*stance,side=2*near-1,active=d===lead?1:0
   const strike=max(punch*active,cast*near)
   const reaching=max(strike,fly*near*(1-wind))
   const swing=beat*side*run
   let upper=-.34-.24*near+.13*breathe*side-.81*swing+.51*fly+.59*wind*active+.42*punch*(1-active)+hurt*.49
   let lower=-1.32-.34*near-.12*breathe+.26*swing+.67*fly+.35*hurt
   const ready=(1-hurt)*(1-guard)*(1-fly)*(1-punch)
   if(index){
    upper+=ready*mix(-.52,.28,near)
    lower+=ready*mix(.36,.29,near)
   }
   lower+=.79*hurt
   upper+=.24*hurt*side
   upper=mix(upper,-1.14-.12*near,guard)
   lower=mix(lower,-1.89+.13*near,guard)
   upper=mix(upper,-1.425-pitch-spine-rise*.87-.29*launch+.19*strike+.235*fly,reaching)
   lower=mix(lower,-.126-.12*launch,reaching)
   shoulder.position.z=.085*strike-.049*wind*active+.036*guard
   shoulder.rotation.set(upper,-d*(.09+.26*strike+.22*guard),d*(.34+.16*wind+.25*hurt-.25*reaching),'YXZ')
   elbow.rotation.set(lower,0,-d*(.17+.31*guard-.13*reaching))
   fist.rotation.set(-.06+.17*strike,.35*d+.72*strike*d,-.09*d)
   const lift=(1-near)*(1-fly)
   thigh.rotation.set(-.184-.315*(1-near)-(.56+.14*index)*lift*air+.174*fly+.085*side*fly+.93*swing-.23*wind-.137*guard-.16*stun,
    .09*d,d*(.163+.115*guard+.068*stun+.066*punch),'YXZ')
   shin.rotation.x=.229+.31*(1-near)+.107*air+.41*lift*air+.18*guard+.19*wind+.81*max(0,-swing)+.29*stun
   ankle.rotation.set(-thigh.rotation.x-shin.rotation.x-pitch+air*(.78+1.57*fly),d*.1,.02*d)
   wing.rotation.set(-.12+.081*breathe-1.09*fly+.15*guard,d*(.17+.21*fly-.19*guard),d*(-.12+.1*breathe+.21*guard))
   jet.rotation.x=.14+1.23*fly+.22*punch
   jet.scale.set(.8+.54*drive,.16+drive*(.77+.15*sin(time*48+d))+.2*air,.8+drive*.31)
   plume.visible=charge>.035
   plume.scale.setScalar(.06+charge*.99)
   plume.rotation.set(-.05-.17*charge+.22*follow,d*(.06+.21*charge),d*(.28-.36*charge-.14*follow))
   const brace=max(charge*(active||ward||cast?1:.34),strike*.62)
   bracer.visible=brace>.03
   bracer.scale.setScalar(.052+.95*brace)
  }
  // Keep the lower boot on the ground without stretching knees or ankles.
  if(air<1){
   root.updateWorldMatrix(true,true)
   let lowest=Infinity
   for(const {ankle} of limbs)lowest=min(lowest,sole.set(0,-.12,.062).applyMatrix4(ankle.matrixWorld).y)
   pelvis.position.y+=(p.y-lowest)*(1-air)
  }
  if(enemy&&(punch||cast)){
   const arm=limbs[(cast?-f:lead)>0?1:0]
   aim(arm,enemy,max(punch,cast),1.13+.51*launch+.85*follow)
  }
 }
 return {root,pose,head,chest,hands:limbs.map(a=>a.knuckle)}
}
