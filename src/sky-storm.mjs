const TAU=Math.PI*2, palette=['#ff5a29','#22bbff','#ffdb8b']
const frac=x=>x-Math.floor(x),hash=n=>frac(Math.sin(n*19.165+1.691)*18263.356)
const sat=x=>Math.max(0,Math.min(1,x))
export function weather(canvas){
 const g=canvas.getContext('2d')
 function glint(x,y,r,tint,intensity=1){
  if(r<.1||!Number.isFinite(r))return
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,tint+'ef');grad.addColorStop(.19,tint+'86')
  grad.addColorStop(.41,tint+'35');grad.addColorStop(1,tint+'00')
  g.save();g.globalAlpha*=sat(intensity);g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
 }
 function line(x,y,a,b,d,c){
  g.strokeStyle=c;g.lineWidth=Math.max(.45,d);g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
 }
 function needle(x,y,a,b,r,c){
  const dx=b-y,dy=x-a,l=Math.hypot(dx,dy)||1
  g.fillStyle=c;g.beginPath()
  g.moveTo(x+dx*r/l,y+dy*r/l);g.lineTo(a,b);g.lineTo(x-dx*r/l,y-dy*r/l);g.fill()
 }
 function ellipse(x,y,a,b,rotate,col,weight,from=0,to=TAU){
  g.strokeStyle=col;g.lineWidth=Math.max(.5,weight)
  g.beginPath();g.ellipse(x,y,Math.max(.01,a),Math.max(.01,b),rotate,from,to);g.stroke()
 }
 return (s,frames,project,still,t)=>{
  const w=canvas.width,h=canvas.height,scale=h/640
  g.clearRect(0,0,w,h);g.save()
  const edge=g.createRadialGradient(w/2,h*.473,h*.22,w/2,h*.48,Math.max(.67*h,.66*w))
  edge.addColorStop(0,'#080d1f00');edge.addColorStop(.72,'#0b081a25');edge.addColorStop(1,'#070719c9')
  g.fillStyle=edge;g.fillRect(0,0,w,h)
  g.globalCompositeOperation='lighter'
  const f=s.players,velocity=f.map(p=>Math.hypot(p.vx,p.vy,p.vz))
  const rush=still?0:sat((Math.max(...velocity)-14)*.036)
  for(let i=0;i<(still?0:132);i++){
   const d=hash(i+201),x=w*frac(hash(i)-t*(.071+d*.068)),y=h*frac(hash(i+7)+t*(.6+d*.83))
   const size=(.004+.029*d*d)*h
   line(x,y,x-size*.21,y+size,.45+d*scale*.8,i%7?'#adc7f826':'#ffd1b447')
  }
  if(rush>0){
   for(let i=0;i<74;i++){
    const a=hash(i+304)*TAU,dx=Math.cos(a)*w,dy=Math.sin(a)*h
    const k=.31+frac(hash(i+447)+t*1.61)*.38,L=(.09+.36*hash(i))*rush
    needle(w*.5+(k+L)*dx,h*.48+(k+L)*dy,w*.5+k*dx,h*.48+k*dy,(.36+hash(10+i)*2.7)*scale,i%3?'#a9dbff38':'#ffe6cf62')
   }
  }
  f.forEach((p,i)=>{
   const tint=palette[i],dir=p.facing,[x,y]=project(p.x,p.y+1.31,p.z)
   const u=Math.abs(project(p.x,p.y+.31,p.z)[1]-y)
   const fast=velocity[i]>14||p.rush||p.evade
   if(!still&&frames.length){
    let last=[x,y]
    for(let lag=2;lag<=34;lag+=2){
     const old=frames[s.tick-lag]?.players[i]
     if(!old)break
     const [ox,oy,d]=project(old.x,old.y+1.31,old.z)
     if(d>1||d<0)break
     const power=(old.rush||old.evade||old.hit||fast)?1:.17
     const fade=(1-lag/36)**1.5
     g.globalAlpha=fade*power
     line(ox,oy,last[0],last[1],u*.34,tint+'1a')
     for(let j=-2;j<=2;j++){
      const r=j*u*.139*dir
      line(ox,oy+r+Math.sin(.28*lag+t*9)*u*.09,last[0],last[1]+r+Math.sin(.28*(lag-2)+t*9)*u*.09,(j===0?.081:.019)*u,tint+'c8')
     }
     if(power>.5&&lag%8===0)ellipse(ox,oy,.20*u,.72*u,.08*lag,tint+'75',.023*u)
     last=[ox,oy]
    }
    g.globalAlpha=1
   }
   if(fast)glint(x-.41*dir*u,y,1.76*u,tint,.48)
   if(p.guard){
    const ex=x+.43*dir*u
    glint(ex,y,1.41*u,tint,p.parry?.73:.25)
    ellipse(ex,y,.91*u,1.45*u,.07*dir,tint+'ab',.022*u)
    for(let j=0;j<6;j++){
     const a=j*TAU/6+t*1.7
     ellipse(ex,y,.96*u,1.5*u,.07*dir,p.parry?'#fff5cd':tint,.031*u,a,a+.59)
    }
    ellipse(ex,y,.93*u,1.47*u,.07*dir,'#fff6e6',.013*u,dir>0?-.95:2.19,dir>0?.95:4.09)
   }
   if(p.attack&&!p.stun){
    const point=[0,10,12,17][p.combo]||11
    const v=sat((p.attack-point+9)/22),sharp=Math.sin(Math.PI*v)
    const a=dir>0?0:Math.PI
    const rot=p.combo===3?-dir*.77:dir*.19,dist=u*(1.03+.82*sharp)
    g.globalAlpha=sharp
    for(let j=0;j<5;j++)ellipse(x,y,dist*(1-.05*j),dist*.61,rot,j===0?'#fff5e1':tint+'bb',u*(j===1?.078:.019),a-1.1+v*.52,a+.35+v*.32)
    g.globalAlpha=1
   }
   if(p.cast>15)glint(x+.66*dir*u,y,u*(.45+sat((31-p.cast)/10)*.9),tint)
   if(u<h*.069){
    const sy=y-u*1.78
    g.fillStyle=tint;g.beginPath();g.moveTo(x,sy);g.lineTo(x-5*scale,sy-6*scale);g.lineTo(x+5*scale,sy-6*scale);g.fill()
   }
  })
  for(const shot of s.shots){
   const [x,y]=project(shot.x,shot.y,shot.z)
   const [ox,oy]=project(shot.x-shot.vx*.115,shot.y-shot.vy*.115,shot.z-shot.vz*.115)
   const u=Math.abs(y-project(shot.x,shot.y+1,shot.z)[1])
   const c=palette[shot.actor]||palette[2]
   needle(x,y,ox,oy,u*.18,c);needle(x,y,(x+ox)/2,(y+oy)/2,u*.084,'#fff5e8')
   glint(x,y,1.07*u,c);glint(x,y,.32*u,'#fffdf5')
  }
  let prev=-1
  for(let k=0;k<69;k+=2){
   const e=k===0?s.event:frames[s.tick-k]?.event
   if(!e||e.tick===prev)continue
   prev=e.tick
   if(!['launch','hit','block','clash','counter','blastHit','break'].includes(e.type))continue
   const age=(s.tick-e.tick)/120
   if(age<0||age>.56)continue
   const big=['launch','counter','clash','break'].includes(e.type)
   const [x,y,depth]=project(e.x,e.y,e.z)
   if(depth>1||depth<0)continue
   const u=Math.abs(y-project(e.x,e.y+1,e.z)[1])
   const z=age/.56,fade=(1-z)**2,power=Math.min(1.6,e.force),c=palette[e.actor]||palette[2]
   if(!still){
    g.globalAlpha=fade
    for(let j=0;j<(big?49:24);j++){
     const a=TAU*hash(j+prev),d=(.28+(1-Math.pow(1-z,5))*4.2*hash(j+56))*u*power
     const x1=d*Math.cos(a),y1=d*Math.sin(a)+z*z*u,l=.08+.64*hash(j+26)
     needle(x+x1*(1-l),y+y1*(1-l),x+x1,y+y1,u*(.009+.055*hash(j+36))*fade,j%4?c:'#fff9d8')
    }
    const r=(.29+Math.sqrt(z)*2.68)*u*power
    ellipse(x,y,r,r,.33,c+'cc',.041*u*fade)
    ellipse(x,y,r*1.47,r*.41,-.59,c+'9b',.023*u*fade)
    glint(x,y,1.55*u*power,c,.9)
    line(x-2.97*u,y,x+2.97*u,y,.024*u,'#ffe6be8c')
   }
   g.globalAlpha=fade;glint(x,y,.76*u,'#ffebca',.92);g.globalAlpha=1
  }
  g.restore()
 }
}
