// A small, anonymous view of two real paths. A coordinate frame or world scale
// can change without changing the order or relative size of their turns.
const clip=x=>Math.min(1,Math.max(0,x))
const finite=p=>p&&[p.x,p.y,p.z].every(v=>Number.isFinite(v)&&Math.abs(v)<1e5)
export function trails(rows){
 if(!Array.isArray(rows)||rows.length<2)return null
 const frames=rows.slice(-121)
 if(frames.some(row=>!Array.isArray(row)||row.length!==2||!row.every(finite)))return null
 const out=[[],[]],last=frames.at(-1)
 let extent=.2,total=0
 for(let side=0;side<2;side++){
  const start=last[side]
  for(let i=0;i<frames.length;i++){
   const a=frames[i][side],b=frames[Math.max(0,i-1)][side]
   const dx=(a.x-start.x),dy=(a.y-start.y),dz=(a.z-start.z)
   const stride=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
   extent=Math.max(extent,Math.hypot(dx,dy,dz));total+=stride
   out[side].push([dx,dy,dz,stride])
  }
 }
 if(total<.08)return null
 return out.map(row=>row.map(q=>q.map(v=>v/extent)))
}
const tau=2*Math.PI,{sin,cos}=Math
// Four mirrored, closed wing lobes. Their shoulders carry the flight samples
// while the outline keeps its silhouette, even when the path is almost still.
const cubic=(a,b,c,d,t)=>{
 const r=1-t
 return a*r*r*r+3*b*t*r*r+3*c*r*t*t+d*t*t*t
}
export function contour(u,lower){
 if(!lower){
  if(u<.49){
   const t=u/.49
   return [cubic(0,.17,1.28,1.17,t),cubic(0,.56,1.43,.86,t)]
  }
  const t=(u-.49)/.51
  return [cubic(1.17,1,.76,0,t),cubic(.86,.18,-.05,0,t)]
 }
 if(u<.46){
  const t=u/.46
  return [cubic(0,.3,1.16,.96,t),cubic(0,-.04,0,.53,t)]
 }
 const t=(u-.46)/.54
 return [cubic(.96,.66,.23,0,t),cubic(.53,1.35,1.08,0,t)]
}
export function wingbeat(c,w,h,t,paths,colour='#ffdf96'){
 if(!(t>0&&t<1))return
 const spread=Math.min(w,h)*(.088+.142*sin(t*Math.PI))
 const p=Math.min(1,t*1.14),rising=Math.sin(p*Math.PI)
 const x=w*(.50+.078*sin(t*tau)),y=h*(.586-.223*rising)
 const fade=clip(t*7)*clip((1-t)*5),lift=Math.sin(5.35*tau*t)
 c.save()
 c.translate(x,y);c.rotate(-.115+.28*sin(5.1*t))
 c.globalCompositeOperation='screen';c.lineJoin='round';c.lineCap='round'
 const light=c.createRadialGradient(0,0,0,0,0,spread*1.33)
 light.addColorStop(0,'#fffbe9ec');light.addColorStop(.14,colour+'58');light.addColorStop(1,colour+'00')
 c.globalAlpha=fade;c.fillStyle=light;c.fillRect(-spread*1.33,-spread*1.33,spread*2.66,spread*2.66)
 function line(px,py,ex,ey,weight,ink,alpha=1){
  c.globalAlpha=fade*alpha;c.strokeStyle=ink;c.lineWidth=weight
  c.beginPath();c.moveTo(px,py);c.lineTo(ex,ey);c.stroke()
 }
 for(let side=0;side<2;side++){
  const sign=side?1:-1,ink=side?'#76deff':'#ff9b52'
  const samples=paths?.[side]||null
  const flap=.31+.69*Math.abs(cos(2.11*tau*t+.22))
  c.save();c.scale(sign,1)
  for(let lower=0;lower<=1;lower++){
   const sx=spread*flap*(lower?.72:1),sy=spread*(lower?.77:-1)
   const m=Math.max(55,samples?.length||0)
   const marks=[]
   let total=0
   for(let i=0;i<m;i++){
    const u=i/(m-1),sample=samples?.[Math.round(u*(samples.length-1))]
    const [a,b,d,v]=sample||[0,0,0,0]
    const taper=sin(Math.PI*u),[r,s]=contour(u,lower)
    const scallop=(.015+.017*lower)*Math.sin(7.5*tau*u)*Math.min(1,Math.max(0,u-.44)*9)
    const vx=sx*(r*(1+scallop)+taper*(.112*a+.06*d))
    const vy=sy*(s*(1+scallop)+taper*(.126*b+.07*d))+.086*spread*r*lift
    marks.push([vx,vy,clip(v*(m-1)*.31)])
    total+=v
   }
   c.globalAlpha=fade*(.21+Math.min(.2,total*.073))
   c.beginPath();c.moveTo(0,0)
   for(const item of marks)c.lineTo(item[0],item[1])
   const tint=c.createLinearGradient(0,0,sx,sy*.61)
   tint.addColorStop(0,colour);tint.addColorStop(.26,ink);tint.addColorStop(.68,ink+'33');tint.addColorStop(1,ink)
   c.fillStyle=tint;c.fill()
   c.strokeStyle=ink;c.lineWidth=4.5;c.globalAlpha=fade*.17;c.stroke()
   for(let lane=0;lane<6;lane++){
    const k=Math.floor(m*(.22+lane*.111)),[a,b]=marks[k]
    c.globalAlpha=fade*.54;c.strokeStyle=ink;c.lineWidth=.85;c.beginPath();c.moveTo(0,0)
    c.quadraticCurveTo(a*.69,b*.37,a*.93,b*.93);c.stroke()
    c.globalAlpha=fade*.83;c.fillStyle=colour;c.beginPath()
    c.ellipse(a*.82,b*.82,Math.max(.7,spread*.042),Math.max(.6,spread*.013),Math.atan2(b,a),0,tau);c.fill()
   }
   for(let i=1;i<m;i++){
    const [px,py]=marks[i-1],[ex,ey,speed]=marks[i]
    line(px,py,ex,ey,1.16+speed*2,ink,.65)
    line(px*.95,py*.95,ex*.95,ey*.95,.66,colour,.78)
    if(i%9===1)line(0,0,ex,ey,.5+speed*.75,ink,.12+.16*speed)
    if(i%4===0){
     const v=.8+speed*2
     c.globalAlpha=fade*(.32+.62*Math.abs(sin(t*9.2+i)))
     c.fillStyle=side?'#eaffff':'#fff6c8'
     c.beginPath();c.arc(ex,ey,v,0,tau);c.fill()
    }
   }
  }
  c.globalAlpha=fade*.82;c.beginPath();c.moveTo(0,-.104*spread)
  c.quadraticCurveTo(.14*spread,-.44*spread,.32*spread,-.39*spread)
  c.strokeStyle=ink;c.lineWidth=.95;c.stroke()
  c.restore()
 }
 line(0,-.18*spread,0,.27*spread,Math.max(1.25,.046*spread),'#fff9de',.96)
 line(-.34*spread,0,.34*spread,0,1.5,'#fffad9',.68)
 for(let j=0;j<63;j++){
  const sub=t-(j+2)*.0036
  if(sub<0)continue
  const a=18*t+j*2.39996
  const u=(.5+.078*sin(tau*sub))*w-x+sin(a)*spread*.12
  const v=(.586-.223*sin(Math.PI*Math.min(sub*1.14,1)))*h-y+cos(a)*spread*.18
  c.globalAlpha=fade*(1-j/63)*.6
  c.fillStyle=j%2?colour:'#b1ebff';c.beginPath();c.arc(u,v,1.5-j/76,0,tau);c.fill()
 }
 c.restore()
}
