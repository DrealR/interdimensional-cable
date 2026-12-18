// A still inlet painted once per size. The water, lamp halos, reflection,
// paths and the folded bird are laid on top in the listener's own time.
import {hop} from './footfall.mjs'
export function inlet(canvas,coast,reduced){
 const ctx=canvas.getContext('2d'),bg=document.createElement('canvas')
 let w=1,h=1,unit=1,memory=false,route='',other='',count=0,next=0,done=false
 let from=[.5,.525],to=from,launch=-1000,hit=[],last=0,sample
 const c=['#ffcc79','#7cf2d7','#d6b1ff'],tau=Math.PI*2
 const rand=i=>{let f=Math.sin(i*37.73)*43758.375;return f-Math.floor(f)}
 const pos=i=>[.5+(i-1)*.265,.57+(i===1?.018:-.008)]
 const poly=(a,p,t)=>{a.fillStyle=t;a.beginPath();for(let [x,y] of p)a.lineTo(x,y);a.closePath();a.fill()}
 const oval=(a,x,y,rx,ry,t)=>{a.fillStyle=t;a.beginPath();a.ellipse(x,y,rx,ry,0,0,tau);a.fill()}
 const glow=(a,x,y,r,t)=>{
  const z=a.createRadialGradient(x,y,0,x,y,r)
  z.addColorStop(0,t);z.addColorStop(1,t.slice(0,7)+'00');oval(a,x,y,r,r,z)
 }
 function sky(){
  w=canvas.width=bg.width=Math.round(innerWidth*Math.min(devicePixelRatio,1.65))
  h=canvas.height=bg.height=Math.round(innerHeight*Math.min(devicePixelRatio,1.65))
  unit=Math.min(w,h)
  const a=bg.getContext('2d'),g=a.createLinearGradient(0,0,0,h)
  for(const [f,k] of [[0,'#08172b'],[.29,'#203960'],[.412,'#b58482'],[.45,'#f0bf90'],[.455,'#428791'],[.617,'#164360'],[1,'#05101f']])g.addColorStop(f,k)
  a.fillStyle=g;a.fillRect(0,0,w,h)
  for(let j=1;j<435;j++){
   const u=w*rand(j),v=h*.414*rand(j+627),r=unit*(.00028+.00148*rand(j-66))
   oval(a,u,v,r,r,'#feeed6a1')
  }
  glow(a,.72*w,.323*h,.28*unit,'#fbba6b76')
  oval(a,.72*w,.323*h,.041*unit,.041*unit,'#fff6d2')
  for(let j=0;j<4;j++){
   let pts=[[0,h*.452]]
   for(let i=0;i<=170;i++){
    let u=i/170,d=Math.abs(.57-u),f=.437-Math.max(.027,(.29-.054*j)*d)*(.88+.25*Math.sin(25*u+j*5)+.18*rand(i+j*317))
    pts.push([u*w,h*(f+j*.005)])
   }
   poly(a,[...pts,[w,h*.452]],['#56506d','#2c445e','#1d354d','#152b40'][j])
  }
  for(let j=0;j<95;j++){
   let x=rand(j+100)*w,s=(.008+.023*rand(j+11))*unit
   if(Math.abs(x/w-.57)<.16)continue
   let y=.453*h-.86*s*(1+rand(j+499))
   a.fillStyle='#0b1b31';a.fillRect(x,y,s,.457*h-y)
   poly(a,[[x-.09*s,y],[x+.4*s,y-.72*s],[x+s*1.1,y]],'#102237')
   for(let i=0;i<4;i++){
    let o=x+s*(.1+i%2*.52),l=y+s*(.18+.35*Math.floor(i/2))
    if(rand(i+j*7)>.31){a.fillStyle='#fccc78';a.fillRect(o,l,s*.12,s*.18);glow(a,o,l,s*.6,'#ff973323')}
   }
  }
 }
 function drawLine(data,colour,dashes){
  ctx.beginPath();ctx.strokeStyle=colour;ctx.lineWidth=unit*.003
  ctx.setLineDash(dashes)
  data.forEach((v,i)=>ctx.lineTo(w*(.082+.836*i/(coast.length-1)),h*(.48-.156*v)))
  ctx.stroke();ctx.setLineDash([])
 }
 function graph(){
  drawLine(coast.map(k=>k.level/120),'#ffeedeb0',[unit*.012,unit*.008])
  for(const [r,color] of [[other,'#94c2ff92'],[route,'#ffe39a']]){
   const a=[...r].map(t=>(.12+'DEG'.indexOf(t)*.386))
   drawLine(a,color,[])
   a.forEach((v,j)=>{const x=w*(.082+.836*j/(coast.length-1)),y=h*(.48-.156*v)
    oval(ctx,x,y,.0065*unit,.0065*unit,color);glow(ctx,x,y,unit*.029,color)})
  }
 }
 function draw(now){
  const t=reduced.matches?0:now*.001
  ctx.drawImage(bg,0,0)
  for(let i=0;i<445;i++){
   let q=rand(i+18),y=h*(.453+.52*q*q),x=w*rand(i+88)+Math.sin(t*1.24+33*q+i)*unit*.016
   let ring=Math.abs(x/w-.72)<.046+q*.09
   let r=unit*(.002+.026*q)*(.76+.29*Math.sin(i+4*t))
   oval(ctx,x,y,r,unit*(.0008+.001*q),ring?'#ffc6898c':i%2?'#72baca36':'#021a3457')
  }
  if(memory)graph()
  else for(let i=0;i<Math.min(9,count);i++){
   let x=w*(.23+.54*i/8),y=h*(.34-.08*Math.sin(i*.4))
   glow(ctx,x,y,unit*.037,'#ffd99982');oval(ctx,x,y,unit*.005,unit*.005,'#fff4cb')
  }
  for(let i=0;i<3;i++){
   const p=pos(i),x=w*p[0],y=h*p[1],r=Math.min(unit*.097,w*.11)
   const on=i===next||done
   if(on)glow(ctx,x,y,r*(1.75+.15*Math.sin(3*t)),c[i]+'79')
   for(let j=7;j>=0;j--)oval(ctx,x,y+r*.045*j,r*(1-.031*j),r*.34,['#14334a','#112b42','#0a263c','#0b2c44'][j%4])
   oval(ctx,x,y,r,r*.34,on?c[i]:'#6095a5')
   oval(ctx,x,y,r*.97,r*.31,on?'#326372':'#1f4a5e')
   oval(ctx,x,y,r*.7,r*.19,on?c[i]+'99':'#438499')
   ctx.fillStyle=on?'#fff6d7':'#aed6d5';ctx.textAlign='center';ctx.font='italic '+Math.round(.47*r)+'px Georgia'
   ctx.fillText('DEG'[i],x,y+r*.97)
  }
  hit=hit.filter(v=>now-v.at<740)
  for(let {i,at} of hit){
   const u=(now-at)/740,p=pos(i)
   ctx.globalAlpha=.9*(1-u);ctx.strokeStyle=c[i];ctx.lineWidth=unit*.0036
   ctx.beginPath();ctx.ellipse(p[0]*w,p[1]*h,unit*(.07+u*.155),unit*(.02+u*.027),0,0,tau);ctx.stroke()
  }
  ctx.globalAlpha=1
  const elapsed=Math.min(72000,Math.max(0,Math.round((now-launch)*.12)))
  const a=sample?hop(from,to,elapsed,42,reduced.matches):{x:.5,y:.592,lift:0}
  const x=a.x*w,y=(a.y-a.lift)*h-.063*unit,m=.062*unit
  ctx.save();ctx.translate(x,y);ctx.scale(m,m)
  glow(ctx,0,0,1.84,'#ffd078a9')
  let flap=Math.sin(t*6)*.33
  for(let d of [-1,1]){
   ctx.save();ctx.scale(d,1)
   poly(ctx,[[0,.19],[.87,-.51+flap],[.62,.11],[.22,.38]],'#ffd472')
   poly(ctx,[[0,.19],[.87,-.51+flap],[.36,-.3]],'#fff1c7')
   poly(ctx,[[.11,.3],[.6,.125],[.43,.527]],'#dc7944')
   ctx.restore()
  }
  poly(ctx,[[0,-.33],[.122,.1],[0,.47],[-.1,.12]],'#fff7d6')
  ctx.restore()
 }
 function beat(t){
  if(!last||t-last>=(reduced.matches?82:30)){last=t;draw(t)}
  requestAnimationFrame(beat)
 }
 sky();window.addEventListener('resize',sky);requestAnimationFrame(beat)
 return {
  leap(i){sample=true;from=to;to=pos(i);launch=performance.now()},
  glint(i){hit=[...hit.slice(-8),{i,at:performance.now()}]},
  place(m,trail,branch,n,id,complete){memory=m;route=trail;other=branch;count=n;next=id;done=complete},
  reset(){sample=undefined;from=to=pos(1);hit=[]}
 }
}
