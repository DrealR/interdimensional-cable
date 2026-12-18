// One view of the latest movement. All samples from both players share a frame
// of reference. The simulation is held while the audience looks again.
import {wingbeat,trails} from './wingbeat.mjs'
import {airSong,isPhrase} from './echo-game.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,k)=>a+(b-a)*k
const inks=['#ffae61','#76e6ff']
export const duration=4920
export function movement(rows,notes){
 const shape=trails(rows)
 if(!shape)return null
 const frames=rows.slice(-121)
 const lines=[[],[]]
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,near=Infinity,meet=0
 for(const [i,pair] of frames.entries()){
  const [a,b]=pair,d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
  if(d<near){meet=i;near=d}
  for(let j=0;j<2;j++){
   const p=pair[j],x=.855*p.x+.518*p.z,y=-.925*p.y+.31*(.855*p.z-.518*p.x)
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)
   lines[j].push([x,y])
  }
 }
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2
 const k=Math.max(.01,maxX-minX,maxY-minY)
 for(const line of lines)for(const p of line){p[0]=(p[0]-cx)/k;p[1]=(p[1]-cy)/k}
 const point=lines[0][meet].map((n,i)=>(n+lines[1][meet][i])/2)
 return {lines,meet,point,shape,notes:isPhrase(notes)?notes:airSong(shape)}
}
export function expose(ms){
 ms=Number.isFinite(ms)?Math.max(0,ms):0
 return {opacity:ease(ms/350)*ease((duration-ms)/600),open:ease((ms-320)/1040),
  march:clamp((ms-830)/2240),fold:ease((ms-2740)/900),wing:clamp((ms-3050)/1870),
  notes:Math.floor(clamp((ms-2610)/1500)*3)}
}
export function reduceScene(c,w,h,scene,ms,still=false){
 const {lines,point,shape,notes}=scene
 const {opacity,open,march,fold,wing}=expose(still?2660:ms)
 if(!opacity||!w||!h)return
 const unit=Math.min(w*.73,h*.60)
 const x=w*.5,y=h*.447
 const mask=c.createRadialGradient(x,y,1,x,y,Math.max(w,h)*.75)
 mask.addColorStop(0,'#03172ae6');mask.addColorStop(.55,'#061323c8');mask.addColorStop(1,'#0209168c')
 c.save()
 c.globalAlpha=opacity
 c.fillStyle=mask;c.fillRect(0,0,w,h)
 c.globalCompositeOperation='lighter';c.lineWidth=1;c.lineCap='round';c.lineJoin='round'
 function glint(cx,cy,r,col,a){
  if(!(a>0&&r>0))return
  c.globalAlpha=opacity*clamp(a)
  const light=c.createRadialGradient(cx,cy,0,cx,cy,r)
  light.addColorStop(0,'#fffee8');light.addColorStop(.1,col+'d1')
  light.addColorStop(.36,col+'46');light.addColorStop(1,col+'00')
  c.fillStyle=light;c.fillRect(cx-r,cy-r,r*2,r*2)
 }
 function thread(list,col,width,alpha){
  if(!list.length)return
  c.globalAlpha=opacity*clamp(alpha);c.strokeStyle=col;c.lineWidth=width
  c.beginPath();c.moveTo(...list[0])
  for(let i=1;i<list.length;i++)c.lineTo(...list[i])
  c.stroke()
 }
 const expanding=open*(1-fold)
 const wingX=w*(.50+.078*Math.sin(wing*2*Math.PI)),wingY=h*(.586-.223*Math.sin(Math.PI*Math.min(wing*1.14,1)))
 const starX=x+unit*point[0]*expanding,starY=y+unit*point[1]*expanding
 for(let i=0;i<2;i++){
  const trail=lines[i],shade=inks[i],step=march*(trail.length-1),end=Math.floor(step)
  const points=trail.map(([a,b])=>[mix(x+unit*a*open,wingX,fold),mix(y+unit*b*open,wingY,fold)])
  const here=points[end],next=points[end+1]||here
  const tip=here.map((v,j)=>mix(v,next[j],step-end))
  const tail=points.slice(0,end+1).concat([tip])
  const fade=1-fold
  thread(points,shade,1,fade*.19)
  thread(tail,shade,12,fade*.115)
  thread(tail,shade,5,fade*.32)
  thread(tail,shade,1.6,fade*.88)
  const stride=Math.max(1,Math.ceil(points.length/11))
  for(let j=0;j<=end;j+=stride)glint(...points[j],3.7,shade,.83*fade)
  glint(...tip,unit*.115,shade,fade)
  if(open>.1&&fold<.9){
   c.globalAlpha=opacity*fade;c.fillStyle='#fffdeb'
   c.beginPath();c.arc(...tip,Math.max(2,unit*.009),0,Math.PI*2);c.fill()
  }
 }
 const centerLight=(1-open)*.9+.23*(1-fold)
 const wid=Math.min(110,w*.16)
 glint(starX,starY,Math.min(96,h*.16),'#f2cc88',centerLight)
 for(let i=1;i<=4;i++){
  thread([[starX-wid/i,starY],[starX+wid/i,starY]],'#ffcf91',.6,.21*centerLight)
  thread([[starX,starY-wid/i*.46],[starX,starY+wid/i*.46]],'#ffebac',.5,.26*centerLight)
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=opacity
 if(!still&&wing>0)wingbeat(c,w,h,wing,shape)
 if(notes){
  const centers=[.42,.50,.58],size=Math.max(16,Math.min(24,w*.034))
  for(let i=0;i<3;i++){
   const u=clamp((ms-3110-i*500)/200),px=w*centers[i],py=h*.878
   c.font='italic '+size+'px Georgia';c.fillStyle=u?'#ffefb7':'#ebfbff';c.textAlign='center';c.globalAlpha=opacity*(still?.94:.44+.56*u)
   c.fillText(notes[i],px,py)
   if(u&&!still)glint(px,py+6,15,'#ffd378',.46*u)
  }
 }
 c.restore()
}
