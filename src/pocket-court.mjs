// Ink flight. The simulation and its trail / impact renderer are identical
// on both surfaces. The paper city is painted only when the viewport changes.
import {weather} from './sky-storm.mjs'

const tau=Math.PI*2,{sin,cos,abs,min,max}=Math
const sat=v=>max(0,min(1,v))
const blend=(a,b,u)=>a+(b-a)*u
const ramp=(a,b,u)=>{const q=sat((u-a)/(b-a));return q*q*(3-2*q)}
const ink='#100d21'
const palette=[
 {shell:'#dd392b',shade:'#6f1830',light:'#ff8244',edge:'#ffd16a',beam:'#ff792d',hot:'#fff6bd',
  cloth:'#eb241f',fold:'#9b1028',skin:'#9f4e33',skinLit:'#d7804f',skinDark:'#542738',suit:'#30203a'},
 {shell:'#cfdef0',shade:'#4f638f',light:'#fcf8ec',edge:'#60f7ff',beam:'#209fff',hot:'#e2ffff',
  cloth:'#0b8eea',fold:'#123b98',skin:'#b7613d',skinLit:'#e19563',skinDark:'#612b35',suit:'#102c50'}
]
export function inkCourt(canvas){
 const paper=()=>canvas.ownerDocument.createElement('canvas')
 const room=canvas.getContext('2d'),fx=paper(),storm=weather(fx)
 let g=room,w=1280,pixel=1,mats=[],lamps=[]
 const h=720,pad=204
 function path(points){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
 }
 function poly(color,...p){
  path(p);g.closePath();g.fillStyle=color;g.fill()
 }
 function cut(color,...p){
  poly(color,...p);g.lineWidth=.018;g.strokeStyle=ink;g.stroke()
 }
 function line(color,width,...p){
  path(p);g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 function oval(x,y,rx,ry,color,turn=0){
  g.beginPath();g.ellipse(x,y,rx,ry,turn,0,tau);g.fillStyle=color;g.fill()
 }
 function rect(color,x,y,a,b){g.fillStyle=color;g.fillRect(x,y,a,b)}
 function grad(y0,y1,...colors){
  const c=g.createLinearGradient(0,y0,0,y1)
  colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v))
  return c
 }
 function bloom(x,y,r,color,alpha=1){
  const k=g.createRadialGradient(x,y,0,x,y,r)
  k.addColorStop(0,color+'bc');k.addColorStop(.35,color+'48');k.addColorStop(1,color+'00')
  g.save();g.globalAlpha*=alpha;rect(k,x-r,y-r,r*2,r*2);g.restore()
 }
 function paint(){
  let seed=761
  const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const left=-pad,right=w+pad,width=right-left
  const center=w*.54
  lamps=[]
  function layer(draw){
   const image=paper(),scale=min(1.2,max(.72,pixel),2240/width)
   image.width=Math.round(width*scale);image.height=Math.round(920*scale)
   g=image.getContext('2d')
   g.setTransform(image.width/width,0,0,image.height/920,pad*image.width/width,100*image.height/920)
   draw()
   g=room
   return image
  }
  function tower(x,y,width,rise,near,spire){
   const top=y-rise,half=width*.5
   const face=near===2?'#111129':near===1?'#242340':'#514061'
   const shadow=near===2?'#0a0d22':near===1?'#171b38':'#3a3258'
   const lip=near===2?'#384369':near===1?'#54517a':'#776187'
   rect(face,x-half,top,width,rise)
   rect(shadow,x-half,top,width*.24,rise)
   rect(shadow,x+half*.55,top,width*.225,rise)
   rect(lip,x-half,top,width,.87)
   const roomW=near===2?4.2:near===1?2.85:2.23
   const cool=roll()>.85
   for(let v=top+3;v<y-1;v+=roomW*1.63){
    for(let u=x-half+1;u<x+half-1;u+=roomW){
     if(roll()<.715)continue
     rect(cool?'#79cafa88':roll()>.72?'#ffe6a2bc':'#ffa55d70',u,v,roomW*.4,roomW*.74)
    }
   }
   if(spire){
    for(let j=-1;j<=1;j++){
     const px=x+j*width*.295,ht=(j?rise*.19:rise*.41)*(.71+roll()*.6)
     poly(shadow,px-width*.14,top+2,px-width*.079,top-ht*.51,px,top-ht,px+width*.1,top-ht*.38,px+width*.13,top+2)
     line('#e4a46299',.83,px,top+6,px,top-ht*.65)
     rect('#ffdf91',px-.75,top-ht-1,1.5,1.8)
    }
   }else{
    rect(shadow,x-width*.34,top-rise*.085,width*.41,rise*.085)
    if(roll()<.47)line(shadow,1.3,x+width*.21,top,x+width*.21,top-7-roll()*22)
   }
  }
  const far=layer(()=>{
   rect(grad(-60,450,'#080c25','#192044','#473460','#ad5f73','#ffac70'),left,-100,width,920)
   for(let i=0;i<420;i++){
    const x=left+roll()*width,y=roll()*353,r=.34+roll()*.92
    oval(x,y,r,r,i%4?'#ffefcf79':'#99e9ffad')
   }
   const x=w*.35,y=204
   bloom(x,y,186,'#ff8d60',.6);bloom(x,y,88,'#ffd08e',.68)
   oval(x,y,57.4,57.4,'#ffca82')
   oval(x+1.3,y-1.1,55.2,55.2,grad(y-58,y+59,'#242447','#433662','#894d72'))
   g.beginPath();g.ellipse(x,y,216,36,-.23,0,tau)
   g.strokeStyle='#ffe09a8d';g.lineWidth=.91;g.stroke()
   for(let j=0;j<12;j++){
    const a=tau*(j+.23)/12,dx=216*cos(a),dy=36*sin(a)
    const px=x+dx*.974+dy*.228,py=y-dx*.228+dy*.974
    lamps.push([px,py]);oval(px,py,1.57,1.57,'#89b7ed')
   }
   for(let i=0;i<82;i++){
    const cx=left+roll()*width,cy=roll()*314,length=90+roll()*410
    const color=i%4?'#1413323e':'#bc83b623'
    const p=[]
    for(let j=0;j<20;j++){
     const u=j/19
     p.push(cx+u*length,cy-sin(u*Math.PI)*(5+roll()*19)+sin(u*8)*8-u*29)
    }
    p.push(cx+length*.67,cy-6,cx+length*.27,cy+6)
    poly(color,...p)
   }
   for(let i=0;i<3;i++){
    const p=[left,441]
    for(let x=left;x<right+22;x+=18)p.push(x,325+i*32-62*sin(x*.014+i*6)-31*roll())
    poly(['#544263ad','#4f3e64c0','#3f375b'][i],...p,right,449)
   }
   rect(grad(402,811,'#976579','#444062','#20284b','#0e172f'),left,402,width,440)
   for(let i=0;i<80;i++){
    const x=left+roll()*width,l=34+roll()*275
    for(let y=417;y<417+l;y+=2+roll()*3){
     const width=roll()*19*(1-(y-417)/l)
     rect(i%6?'#ffc08044':'#7bd9ff50',x-width*.5+roll()*8,y,width,.83+roll())
    }
   }
   for(let x=left;x<right;){
    const a=4+roll()*15
    const hill=88*Math.exp(-((x-center)**2)/12000)
    tower(x,421,a,13+roll()*(39+hill),0,roll()<.39)
    x+=a*.81
   }
   for(let i=-5;i<=5;i++)tower(center+i*12,422,10+roll()*14,74+(6-abs(i))**1.92*2.9+roll()*20,1,true)
   bloom(center,418,96,'#ffb26e',.58)
   rect(grad(315,456,'#81699800','#e29bb535','#ffbe912a'),left,315,width,141)
  })
  const middle=layer(()=>{
   for(let j=0;j<2;j++){
    const lo=j?center+76:left,hi=j?right:center-74
    for(let x=lo;x<hi;){
     const a=10+roll()*28,height=24+roll()*(60+min(136,abs(x-center)*.32))
     tower(x,458+roll()*18,a,height,1,roll()>.69)
     x+=a*.81
    }
   }
   for(let x=left-112;x<right+100;x+=121){
    const y=525
    g.beginPath();g.moveTo(x,y+77);g.bezierCurveTo(x+10,y-12,x+109,y-12,x+121,y+77)
    g.strokeStyle='#1c1931';g.lineWidth=5.5;g.stroke()
    rect('#1a1930',x-4,y,8,88)
    rect('#ffc974',x-3,y-1,1,61)
   }
   rect('#17132a',left,520,width,8)
   rect('#ffb467',left,520,width,1.5)
   for(let x=left;x<right;x+=21){
    rect('#1e1939',x,511,1.5,10)
    rect('#ffda9d',x-1,510,3,2)
    bloom(x,511,9,'#ff9b46',.55)
   }
   for(const s of [-1,1]){
    const x=center+s*215
    tower(x,616,18,195,1,true)
    bloom(x,390,22,'#ff9458',.63)
   }
   let last
   for(let i=-21;i<=21;i++){
    const x=center+i*21.5,y=508-106*(1-abs(1-abs(i)/10))**2
    if(last)line('#191628',2.4,...last,x,y)
    line('#17122acc',.91,x,519,x,y)
    last=[x,y]
   }
  })
  const near=layer(()=>{
   for(let x=left;x<right;){
    const a=22+roll()*56,k=min(1,abs(x-w*.45)/(w*.46))
    const height=61+roll()*128+k*k*183
    tower(x,821,a,height,2,roll()<.52)
    x+=a*.72
   }
   rect(grad(583,786,'#080d2400','#090c20bc'),left,583,width,210)
  })
  mats=[far,middle,near]
 }
 function scale(W,H,dpr=1){
  const ratio=min(1.65,dpr,Math.sqrt(1750000/max(1,W*H)))
  const a=max(1,Math.round(W*ratio)),b=max(1,Math.round(H*ratio))
  if(a===canvas.width&&b===canvas.height&&mats.length)return
  canvas.width=a;canvas.height=b
  pixel=b/h;w=a/pixel
  const r=min(1,Math.sqrt(1130000/(a*b)))
  fx.width=max(1,Math.round(a*r));fx.height=max(1,Math.round(b*r))
  paint()
 }
 function harbor(s,t,mx,my){
  const x=-5.17*mx+18*sin(.23*t),y=(my-5)*4.9
  const plate=(i,m)=>g.drawImage(mats[i],-pad+x*m,-100+y*m,w+2*pad,920)
  plate(0,.21)
  for(let i=0;i<min(12,s.lamps);i++){
   const [a,b]=lamps[i],px=a+x*.21,py=b+y*.21
   bloom(px,py,19,'#ff9f4c');oval(px,py,2.4,2.4,'#fff5b4')
   line('#ffd8a086',.81,px-10,py,px+10,py)
  }
  plate(1,.64)
  const train=((t*81+w*.56)%(w+330))-34+ x*.64,rail=520+y*.64
  for(let i=0;i<6;i++){
   const x=train-i*32
   rect('#0b1228',x-31,rail-12,31,12)
   rect('#68ddf9',x-30,rail-12,28,1)
   for(let j=0;j<5;j++)rect('#ffdea3',x-28+j*5.5,rail-9,4.3,5)
  }
  bloom(train,rail-6,32,'#ffaf51')
  plate(2,1.15)
  for(let i=0;i<29;i++){
   const a=w*(.5+.52*sin(i*56.7))+.34*x+sin(t*.51+i)*9,b=308+199*sin(i*11.435+t*.104)+.37*y
   bloom(a,b,11,'#ffb360',.49);rect('#ffe7b6',a-.93,b-1.4,1.8,2.6)
  }
 }
 function pilot(index,p,q,x,y,size,dir,t,still){
  const col=palette[index],phase=t*3.65+index*2.1,breath=still?0:sin(phase)
  const strike=p.attack||0,beat=[0,10,12,17][p.combo]||10,end=[0,26,30,48][p.combo]||26
  const wind=ramp(0,beat*.55,strike)*(1-ramp(beat*.55,beat,strike))
  const reach=ramp(beat*.51,beat,strike)*(1-ramp(beat+4,end,strike))
  const hurt=sat(p.stun/12),guard=+!!p.guard,blast=ramp(0,7,p.cast)*(1-ramp(21,30,p.cast))
  const fly=max(+!!p.rush,sat(p.vx*dir/19)*.77)*(1-hurt)
  const evade=sat(p.evade/14)
  const lean=.113+fly*.92+.17*reach+.095*guard-.26*wind-.74*hurt-.34*evade
  const aim=Math.atan2(p.y-q.y,max(abs(q.x-p.x),.89))
  g.save()
  g.translate(x,y);g.scale(size*dir,size)
  g.lineJoin='round';g.lineCap='round'
  bloom(-.13,-.37,1.3,col.beam,.26+fly*.18)
  g.translate(0,.033*breath+.08*wind+.08*guard);g.rotate(lean)
  // The hanging hair and cloth counter-rotate as the pilot dives.
  function cloth(x,y,a,length,width,shift,tint){
   const edge=[],under=[],seam=[]
   for(let j=0;j<=14;j++){
    const u=j/14,swing=(.12+.091*(1-fly))*sin(phase*1.7-7*u+shift)*u
    const px=x-length*u,py=y+(a*u+swing)
    const r=width*(1-u*u)*(.77+.23*cos(6*u+shift))
    edge.push(px,py-r);under.unshift(px,py+r);seam.push(px,py+r*.41)
   }
   poly(tint,...edge,...under)
   line(col.light,.01,...seam)
  }
  cloth(-.12,-.73,.16+.59*lean-.08*p.vy/10,1.32+.49*fly,.094,1,col.fold)
  cloth(-.1,-.73,-.28+.93*lean,1.69+.37*fly,.112,0,col.cloth)
  // Three blades on the turbine pack, each with an inner enamel edge.
  for(let j=0;j<3;j++){
   const bx=-.29-j*.067,by=-.52+j*.113
   const tx=bx-.49-.087*j,ty=by-.55+j*.241+lean*.42
   cut(col.shade,bx+.15,by-.038,tx,ty,bx-.143,by+.126,bx+.045,by+.158)
   poly(col.shell,bx+.11,by-.035,tx,ty,bx-.121,by+.047)
   line(col.edge,.021,bx+.065,by-.032,tx+.064,ty+.069)
   if(fly||p.evade)poly(col.beam+'a8',bx-.176,by+.04,bx-.91-fly*.63,by+.7,bx-.097,by+.12)
  }
  function segment(x1,y1,x2,y2,r,face,trim){
   const length=Math.hypot(x2-x1,y2-y1)
   g.save();g.translate(x1,y1);g.rotate(Math.atan2(y2-y1,x2-x1))
   cut(ink,-.061,0,.012,-r,length*.78,-r*.77,length+.047,-r*.35,length+.04,r*.32,length*.86,r*.68,.07,r)
   poly(face,0,-r*.81,length*.58,-r*.81,length*.91,-r*.4,length*.71,r*.45,.08,r*.76)
   poly(col.shade,.012,r*.17,length*.63,-r*.07,length*.71,r*.45,.08,r*.76)
   if(trim){
    poly(col.light,0,-r*.8,length*.68,-r*.68,length*.34,-r*.25,.049,-r*.21)
    line(col.edge,.017,length*.1,r*.055,length*.72,-r*.21)
   }
   g.restore()
  }
  function leg(front){
   const k=front?1:-1
   const kx=front?.371-.19*fly+.055*breath:-.21-.196*fly-.078*wind
   const ky=front?.34-.18*guard-.205*wind+.11*fly:.47-.18*fly
   const ax=kx+(front?-.126-.24*fly:-.292-.043*fly),ay=ky+(front?.5:.42)-.086*hurt
   segment(.078*k,.052,kx,ky,.153,front?col.suit:ink,false)
   segment(kx,ky,ax,ay,.118,front?col.shell:col.shade,true)
   cut(front?col.shell:col.shade,kx-.094,ky-.047,kx+.058,ky-.119,kx+.149,ky-.026,kx+.042,ky+.117,kx-.061,ky+.058)
   line(col.edge,.016,kx-.039,ky-.031,kx+.107,ky-.048)
   g.save();g.translate(ax,ay);g.rotate(.36+.38*fly+.22*(front?0:1))
   cut(ink,-.115,-.067,.057,-.086,.124,.011,.245,.109,.235,.161,-.071,.113)
   poly(front?col.shell:col.shade,-.075,-.05,.051,-.07,.111,.028,.214,.112,-.028,.075)
   line(col.edge,.018,-.068,.076,.19,.122)
   g.restore()
  }
  function arm(front){
   const active=(p.combo===2?!front:front)
   const extending=max(active?reach:0,front?blast:0)
   const r=front?-1:1,sx=r*.146,sy=-.525
   let ex=front?-.244:.353,ey=front?-.173:-.249
   let hx=front?.154:.612,hy=front?-.286:-.586
   ex+=.12*breath*r;ey+=.021*breath
   if(guard){
    ex=front?.24:.422;ey=-.415;hx=front?.321:.519;hy=front?-.86:-.727
   }
   if(fly){
    ex=blend(ex,front?.148:-.463,fly);ey=blend(ey,front?-.894:-.37,fly)
    hx=blend(hx,front?.354:-.621,fly);hy=blend(hy,front?-1.21:-.064,fly)
   }
   if(active){ex-=.29*wind;hx-=.342*wind;hy-=.114*wind}
   if(hurt){ex=blend(ex,-.14+r*.28,hurt);ey=blend(ey,-.16,hurt);hx=blend(hx,-.02+r*.51,hurt);hy=blend(hy,.083,hurt)}
   const angle=aim*.71-lean+.105-(p.combo===3?.267:0)
   const e=cos(angle),d=sin(angle)
   ex=blend(ex,sx+.535*e,extending);ey=blend(ey,sy+.535*d+.04,extending)
   hx=blend(hx,sx+1.067*e,extending);hy=blend(hy,sy+1.067*d,extending)
   segment(sx,sy,ex,ey,.124,col.suit,false)
   segment(ex,ey,hx,hy,.141,front?col.shell:col.shade,true)
   cut(col.shell,sx-.201,sy+.021,sx-.125,sy-.166,sx+.038,sy-.181,sx+.165,sy-.011,sx+.038,sy+.095,sx-.14,sy+.092)
   poly(col.light,sx-.15,sy-.039,sx-.105,sy-.14,sx+.035,sy-.159,sx+.097,sy-.081)
   line(col.edge,.019,sx-.15,sy+.051,sx+.073,sy-.014)
   g.save();g.translate(hx,hy);g.rotate(Math.atan2(hy-ey,hx-ex))
   cut(col.shade,-.088,-.086,.089,-.141,.225,-.078,.232,.083,.142,.138,-.096,.105)
   poly(col.shell,-.061,-.052,.09,-.119,.191,-.079,.191,.032,.025,.047)
   for(let k=0;k<3;k++)line(col.edge,.017,.104,-.082+.056*k,.191,-.068+.056*k)
   if(extending>.21||p.parry)bloom(.127,0,.49,col.beam,.89)
   g.restore()
  }
  leg(false);arm(false);leg(true)
  cut(col.suit,-.264,-.525,-.124,-.75,.138,-.702,.276,-.533,.197,-.204,.241,.066,.034,.148,-.215,.094,-.179,-.2)
  cut(col.shell,-.223,-.599,.012,-.688,.216,-.649,.317,-.498,.197,-.309,.026,-.228,-.188,-.406)
  poly(col.shade,-.211,-.561,.037,-.44,.277,-.495,.19,-.324,.026,-.248,-.183,-.408)
  poly(col.light,-.13,-.574,.04,-.665,.222,-.625,.295,-.505,.025,-.471)
  poly(ink,.076,-.564,.191,-.485,.099,-.305,.015,-.478)
  poly(col.edge,.081,-.527,.157,-.479,.095,-.363,.047,-.473)
  line(col.edge,.028,-.144,-.263,.041,-.147,.188,-.212)
  cut(col.shade,-.207,-.104,.077,-.057,.211,-.119,.244,.01,.082,.082,-.251,.023)
  poly(col.edge,.032,-.058,.144,-.071,.124,.032,.053,.034)
  // Profile portrait. Chai's two wrapped puffs and Mei's long beaded braids
  // remain distinct when the camera pulls back for a long-range exchange.
  g.save();g.translate(.054,-.765);g.rotate(-.71*lean+aim*.24+.04*breath)
  if(index){
   for(let j=0;j<5;j++){
    let x=-.18,y=-.38+j*.025
    for(let i=1;i<15;i++){
     const v=i/14,xx=-.18-v*(.81+.101*j),yy=-.364+.03*j+.43*v*v+.097*sin(phase+v*6+j*.56)*v
     line(ink,.072-.024*v,x,y,xx,yy)
     line(i%5===0?'#ffc163':'#443456',.022,x,y-.019,xx,yy-.015)
     x=xx;y=yy
    }
   }
  }else{
   for(let j=0;j<2;j++){
    const x=-.196+j*.215,y=-.425-j*.061
    oval(x,y,.17,.155,ink)
    for(let k=0;k<11;k++){
     const a=tau*k/11
     oval(x+.126*cos(a),y+.119*sin(a),.069,.068,k%4?'#21162e':'#321f3c')
    }
    line('#ffbd55',.018,x-.135,y+.07,x-.024,y+.119,x+.114,y+.111)
   }
  }
  cut(col.skinDark,-.152,-.167,.051,-.167,.095,.062,-.134,.055)
  cut(col.skin,-.151,-.314,.066,-.408,.2,-.301,.238,-.2,.225,-.151,.274,-.095,.221,-.075,.18,.009,.043,-.007,-.098,-.115)
  poly(col.skinLit,.087,-.326,.189,-.284,.211,-.207,.187,-.137,.245,-.097,.194,-.097,.139,-.05,.046,-.121)
  poly(col.skinDark,-.122,-.288,.068,-.232,.022,-.127,.109,-.02,.044,-.015,-.102,-.107)
  cut(ink,-.176,-.104,-.264,-.221,-.237,-.373,-.118,-.468,.048,-.468,.195,-.342,.237,-.274,.111,-.298,.042,-.241,-.054,-.258,-.091,-.125)
  poly('#39203b',-.215,-.329,-.083,-.447,.051,-.437,-.082,-.401)
  oval(-.081,-.125,.052,.072,col.skin)
  oval(-.087,-.065,.028,.031,'#ffca64')
  line(ink,.02,.063,-.234,.169,-.193,.205,-.201)
  poly('#fff4cb',.07,-.18,.195,-.177,.16,-.129,.119,-.138)
  line(ink,.015,.079,-.182,.192,-.178)
  oval(.165,-.159,.019,.024,ink)
  line(ink,.013,.116,-.048,.183,-.045)
  g.restore()
  cut(col.fold,-.24,-.792,.135,-.739,.247,-.787,.234,-.654,.069,-.609,-.224,-.684)
  poly(col.cloth,-.22,-.782,.132,-.719,.23,-.763,.21,-.703,.046,-.658,-.218,-.712)
  arm(true)
  if(p.hit>0&&!still)bloom(.04,-.49,.86,'#fff9d5',sat(p.hit/14)*.77)
  g.restore()
 }
 function render(s,still=false,preview=false,t=s.tick/120,frames=[]){
  if(!mats.length)scale(canvas.width,canvas.height)
  if(still)t=0
  const [a,b]=s.players,dx=b.x-a.x,dz=b.z-a.z
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,mz=(a.z+b.z)/2
  const heading=.7*Math.atan2(dz,abs(dx)+.48)*Math.sign(dx||a.facing||1)
  const cs=cos(heading),sn=sin(heading)
  const span=abs(dx*cs+dz*sn),rise=abs(b.y-a.y-.13*(dz*cs-dx*sn))
  const size=min(h/(preview?5.12:5.62),w/(span+3.65),h*.695/(rise+3.05))
  const time=t
  const frame=(x,y,z)=>{
   const near=(z-mz)*cs-(x-mx)*sn
   return [w*.5+((x-mx)*cs+(z-mz)*sn)*size,h*.476-(y-my-1.18-near*.13)*size,near]
  }
  const view=s.players.map(p=>frame(p.x,p.y+1.18,p.z))
  g.save();g.setTransform(pixel,0,0,pixel,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1
  harbor(s,t,mx,my)
  const first=view[0][2]>view[1][2]?1:0
  for(const i of [first,1-first]){
   const p=s.players[i],[x,y,z]=view[i]
   pilot(i,p,s.players[1-i],x,y,size*(1+max(-.093,min(.093,z*.017))),p.facing,time,still)
  }
  g.restore()
  const kx=fx.width/w,ky=fx.height/h
  storm(s,frames,(x,y,z)=>{
   const [px,py]=frame(x,y,z)
   return [px*kx,py*ky,.5]
  },still,t)
  g.drawImage(fx,0,0,canvas.width,canvas.height)
 }
 return {scale,render}
}
