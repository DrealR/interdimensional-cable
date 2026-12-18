const {sin,cos,min,max,PI,atan2}=Math
const tau=PI*2
export function drawWater(c,w,h,t,accent){
 if(!(t>0&&t<1))return
 const u=max(.65,min(1.6,h/720)),fade=min(1,t*12,(1-t)*4)
 const span=w*.59*(1-(1-t)**3),cx=w*(.48+.04*t),cy=h*(.61-.19*t)
 const rise=h*.058*sin(PI*t),count=min(220,Math.ceil(span/4)+12)
 const crest=q=>{
  const swell=1-q*q
  return cy-rise*swell+u*(5.4*sin(q*7-5*t)+2.3*sin(q*21+9*t)+
    1.1*cos(q*47-8*t)+.48*sin(q*103+13*t))*(.3+.7*swell)
 }
 c.save();c.lineCap=c.lineJoin='round'
 function strand(d,width,col,alpha){
  c.beginPath()
  for(let i=0;i<=count;i++){
   const q=2*i/count-1,x=cx+span*q,y=crest(q)+d*u*(1+.58*sin(17*q-10*t))
   if(i)c.lineTo(x,y);else c.moveTo(x,y)
  }
  c.globalAlpha=fade*alpha;c.strokeStyle=col;c.lineWidth=width*u;c.stroke()
 }
 strand(3.3,4.1,'#132039',.26)
 c.globalCompositeOperation='screen'
 strand(0,12,accent,.075);strand(-1.8,2.1,'#82eaff',.31)
 strand(1.7,1.4,'#ffb66f',.38);strand(0,2.7,accent,.84);strand(-.35,.83,'#fff8dd',.9)
 for(let i=0;i<73;i++){
  const q=2*((i*.618033989)%1)-1,x=cx+q*span,y=crest(q)
  const flash=max(0,cos(i*17.71-t*13))**6,r=u*(.7+flash*2.6)*(1-.55*q*q)
  c.globalAlpha=fade*(.18+.72*flash);c.fillStyle=i%4?accent:'#fffbe6'
  c.beginPath();c.ellipse(x,y,r*3.7,r*.31,-.047,0,tau);c.fill()
  c.globalAlpha*=.47;c.fillRect(x+2*u,y+3*u,r*.46,r*(2+5*flash))
 }
 c.restore()
}

export function drawDragon(c,w,h,t,seed=0){
 if(!(t>0&&t<1&&w>0&&h>0))return
 const n=104,unit=min(w/28,h/17),W=w/unit,H=h/unit,L=min(W*.92,29)
 let state=(seed^0xa67391e5)>>>0
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const offset=random()*tau,beat=tau*t,gold='#ffc75b',light='#fff4be',amber='#e88123'
 const p=[],angle=[],radius=[],travel=W+L+8,arc=beat-.96+offset*.09
 let x=-4+travel*t,y=H*(.47+.12*sin(arc))
 const tilt=atan2(.12*H*tau*cos(arc),travel)
 for(let i=0;i<=n;i++){
  const u=i/n,wave=tau*1.37*u-beat*1.16+offset
  const a=tilt+(1-Math.exp(-9*u))*(.56*sin(wave)+.14*sin(2.1*wave))
  if(i){
   const mid=(a+angle[i-1])/2
   x-=L/n*cos(mid);y-=L/n*sin(mid)
  }
  p.push([x,y]);angle.push(a)
  radius.push((.38+.19*sin(min(1,u*2.2)*PI))*(1-u)**.76+.012)
 }
 const at=(i,v=0)=>[p[i][0]-sin(angle[i])*v,p[i][1]+cos(angle[i])*v]
 const rail=f=>p.map((_,i)=>at(i,radius[i]*f))
 function paint(shape,fill,stroke,width=.035){
  const path=typeof shape==='string'?new Path2D(shape):new Path2D()
  if(Array.isArray(shape)){
   path.moveTo(...shape[0]);for(let i=1;i<shape.length;i++)path.lineTo(...shape[i])
   if(fill)path.closePath()
  }
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path)}
 }
 c.save()
 try{
  c.scale(unit,unit);c.lineJoin=c.lineCap='round'
  c.globalAlpha*=min(1,t/.09,(1-t)/.11)
  c.globalCompositeOperation='lighter'
  paint(p,null,'#ff971f0d',1.85);paint(p,null,'#ffc03a21',1.03)
  for(let i=0;i<145;i++){
   const j=3+Math.floor(random()*(n-3)),r=.009+random()**3*.037
   const [a,b]=at(j,(random()-.5)*(1.8+2.5*j/n))
   c.fillStyle=i%3?'#ffc06399':'#fffad9ce'
   c.beginPath();c.arc(a,b,r,0,tau);c.fill()
  }
  c.globalCompositeOperation='source-over'
  for(const d of [-1,1]){
   const lift=1+.16*sin(beat*2+d)
   for(let k=3;k>=0;k--){
    const j=15+k*3,tip=j+16-k
    const wing=[at(j,d*.23),at(j+6,d*(.94-.1*k)),at(tip,d*(2.04-.29*k)*lift),at(j+10,d*.66),at(j+8,d*.19)]
    paint(wing,k%2?'#e989308c':'#ffbd528f',gold,.043);paint(wing.slice(0,3),null,light,.025)
   }
  }
  for(let i=4;i<85;i+=4){
   const r=radius[i]
   paint([at(i,-r*.73),at(i+5,-r*2.12),at(i+3,-r*.6)],amber,gold,.028)
  }
  paint([...rail(-1),...rail(1).reverse()],'#db7a25e8',gold,.062)
  paint([...rail(-.92),...rail(.18).reverse()],'#ffcc63dc')
  paint(rail(-.67),null,light,.067);paint(rail(.56),null,'#fff0ac',.039)
  for(let i=5;i<94;i+=3){
   const r=radius[i]
   paint([at(i,-.46*r),at(i+1,.12*r),at(i,.74*r)],null,'#fff5bdba',.026)
  }
  for(const d of [-1,1]){
   const silk=[]
   for(let i=60;i<=n;i++){
    const u=(i-60)/(n-60)
    silk.push(at(i,d*(.23+.42*u)*sin(u*5-beat*1.4+d)))
   }
   paint(silk,null,light,.028)
  }
  c.translate(...p[0]);c.rotate(angle[0])
  paint('M-.1-.22 Q-1-.8-1.68-1.57 L-1.3-.8 L-1.75-.94 Q-1-.23-.4.05',gold,light,.04)
  paint('M.15-.32 Q-.18-1.04-.97-1.62 L-.66-.99 L-1.14-1.18 Q-.65-.57-.43-.23',amber,light,.05)
  paint('M-.6-.25 L-1.6-.52 L-1.1-.05 L-1.54.38 L-.6.31 L-.91.81 L.3.27Z',amber,gold,.06)
  paint('M-.66-.28 Q-.28-.84.47-.48 L.88-.18 L1.58-.1 Q1.86.07 1.5.29 L.7.41 Q-.16.78-.7.22Z',gold,light,.065)
  paint('M-.11.31 Q.52.64 1.52.29 L1.16.45 Q.47.74-.11.31',light)
  paint('M.12-.26 L.79-.12 Q.38.24.12-.26Z','#8f401c')
  paint('M.29-.19 L.65-.12 Q.42.02.29-.19Z','#fffdf0')
  paint('M1.29-.03 L1.56.01 L1.35.08Z','#ab5018')
  for(const d of [-1,1]){
   const silk=[[1.33,.18]]
   for(let i=1;i<=36;i++){
    const u=i/36
    silk.push([1.33-3.9*u,.18+d*u*(1.05+.47*sin(8*u-beat*1.6+d))])
   }
   paint(silk,null,light,.032)
  }
 }finally{c.restore()}
}
