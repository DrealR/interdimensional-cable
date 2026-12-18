// Distances in metres. Every call advances one 120 Hz input frame, including
// hitstop. The camera, animation and wall clock have no say in the outcome.
export const hz=120, limit=90*hz
export const key=Object.freeze({left:1,right:2,up:4,strike:8,guard:16,dash:32,down:64,blast:128})
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const approach=(x,t,d)=>x+clamp(t-x,-d,d)
const gap=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)
const contact=[0,10,12,17], duration=[0,26,30,48]
const cold=['rush','evade','stun','hit','parry','dashWait','blastWait','parryWait','wind','cast','link','dashBuffer']
function pilot(f){
 return {x:-f*3.6,y:4.1,z:-f*.93,vx:0,vy:0,vz:0,facing:f,hp:100,shield:100,
  guard:0,parry:0,parryWait:0,wind:0,attack:0,combo:0,link:0,landed:false,cast:0,
  rush:0,evade:0,stun:0,hit:0,dashWait:0,blastWait:0,last:0,buffer:0,queued:0,dashBuffer:0,slip:false}
}
export function opening(){
 return {tick:0,players:[pilot(1),pilot(-1)],reserve:100,spent:0,returned:0,lamps:0,
  waiting:0,freeze:0,event:null,shots:[],ended:false,winner:null}
}
function record(s,type,actor,at,force,why){
 s.event={tick:s.tick,type,actor,x:at.x,y:at.y+1.1,z:at.z,why,force}
}
function recover(s,n){
 const delta=Math.min(100-s.reserve,n)
 s.reserve+=delta;s.returned+=delta
}
function light(s,n){
 recover(s,n);s.lamps=Math.min(12,s.lamps+1)
}
function align(p,q){
 if(Math.abs(q.x-p.x)>.04)p.facing=Math.sign(q.x-p.x)
}
function ready(p,k){
 for(const name of cold)if(p[name])p[name]--
 if(p.attack&&++p.attack>duration[p.combo])p.attack=0
 if(!p.attack&&!p.link)p.combo=0
 const taps=(k&~p.last)|p.queued
 p.queued=0;p.last=k
 if(taps&key.strike)p.buffer=p.attack&&p.combo<3?Math.max(18,duration[p.combo]-p.attack+3):18
 else if(p.buffer&&!p.rush)p.buffer--
 // A dash tapped on the freeze frame of a launcher should still chase when
 // recovery becomes cancellable. Keep its original direction across hitstop.
 if(taps&key.dash){
  p.dashBuffer=12
  p.slip=!!((k|taps)&(key.guard|(p.facing===1?key.left:key.right)))
 }
 if(p.stun||p.cast||p.rush||p.evade)return 0
 const cancel=p.attack&&p.combo===3&&p.landed&&p.attack>=22
 if((!p.attack||cancel)&&p.dashBuffer&&!p.dashWait){p.dashBuffer=0;return 12}
 if(!p.attack&&(k|taps)&key.blast&&!(k&key.guard)&&!p.blastWait)return 16
 return 0
}
function aim(p,q,speed){
 const d=gap(p,q)||1
 p.vx=(q.x-p.x)*speed/d;p.vy=(q.y-p.y)*speed/d;p.vz=(q.z-p.z)*speed/d
}
function fire(s,p,q,i){
 const t=Math.min(.22,gap(p,q)/60)
 const shot={x:p.x,y:p.y+1.1,z:p.z,vx:0,vy:0,vz:0,actor:i,life:175}
 aim(shot,{x:q.x+q.vx*t,y:q.y+1.1+q.vy*t,z:q.z+q.vz*t},36)
 s.shots.push(shot)
 record(s,'blast',i,p,.65,'A pulse is on its way. Dodge across its path or catch it on guard.')
}
function move(s,i,q,k,cost){
 const p=s.players[i], d=gap(p,q)
 const dx=Number(!!(k&key.right))-Number(!!(k&key.left))
 const dy=Number(!!(k&key.up))-Number(!!(k&key.down))
 const scale=Math.hypot(dx,dy)||1
 const f=p.facing
 if(cost===12){
  p.dashWait=50;p.attack=p.cast=p.combo=p.link=0
  if(p.slip){
   p.evade=24;p.vx=-f*12;p.vy=dy*12
   p.vz=(Math.abs(p.z)>4?-Math.sign(p.z):f)*28
   record(s,'evade',i,p,.48,'A sidestep carried her clear of the line of fire.')
  }else{
   p.rush=106
   record(s,'dash',i,p,.66,'Closing the gap. Strike as you arrive.')
  }
 }else if(cost===16){
  p.cast=31;p.blastWait=66;p.combo=p.link=0
 }
 const free=!p.stun&&!p.attack&&!p.rush&&!p.evade&&!p.cast
 if(free&&(k&key.guard)&&!p.wind){
  if(!p.guard&&!p.parryWait){p.parry=9;p.parryWait=34}
  p.guard++
 }else{
  p.guard=p.parry=0
  if(!p.stun&&!p.wind)p.shield=Math.min(100,p.shield+.28)
 }
 // Against a fast launched target, match her speed before committing a jab.
 // Switching to the slower striking stance too early lets the punch fall short.
 const slipSpeed=((q.x-p.x)*q.vx+(q.y-p.y)*q.vy+(q.z-p.z)*q.vz)/(d||1)
 if(p.rush&&d<=((p.buffer||k&key.strike)&&slipSpeed<17?3.15:1.84)){
  p.rush=0;p.vx*=.06;p.vy*=.06;p.vz*=.06
 }
 if(!p.guard&&!p.stun&&!p.attack&&!p.rush&&!p.evade&&!p.cast&&(p.buffer||k&key.strike)){
  p.combo=p.link?p.combo%3+1:1
  p.attack=1;p.buffer=0;p.landed=false;p.link=0
 }
 if(p.stun){
  const drag=p.stun>25?.981:.96
  p.vx*=drag;p.vy*=drag;p.vz*=drag
 }else if(p.evade){
  p.vx*=.969;p.vy*=.969;p.vz*=.968
 }else if(p.rush){
  aim(p,q,Math.min(60,(d-1.62)*hz))
 }else if(p.attack&&p.attack<=contact[p.combo]+2){
  // Follow the target in 3D during the windup. A missed swing commits.
  const speed=d<4.9?17+clamp(slipSpeed,0,20):6.4
  aim(p,q,clamp((d-1.55)*hz,-4,speed))
 }else{
  const speed=p.guard?4.8:p.cast?6:p.attack?5.8:13.6
  const accel=(dx||dy?94:118)/hz
  p.vx=approach(p.vx,dx/scale*speed,accel)
  p.vy=approach(p.vy,dy/scale*speed*.91,accel)
  const orbit=dy*f*3.4+dx*1.6
  const vz=dx||dy?clamp((q.z-p.z)*2.6+orbit,-10,10):0
  p.vz=approach(p.vz,vz,accel)
 }
 if(p.cast===21)fire(s,p,q,i)
 p.x+=p.vx/hz;p.y+=p.vy/hz;p.z+=p.vz/hz
}
function banks(p){
 for(const [axis,lo,hi] of [['x',-22,22],['y',0,15],['z',-9,9]]){
  const v='v'+axis
  if(p[axis]<lo||p[axis]>hi){
   p[axis]=clamp(p[axis],lo,hi)
   if((p[axis]===lo&&p[v]<0)||(p[axis]===hi&&p[v]>0))p[v]*=p.stun?-.46:0
  }
 }
}
function separate(a,b){
 const d=gap(a,b)
 if(d<1.36&&!a.evade&&!b.evade){
  const n=d?[(b.x-a.x)/d,(b.y-a.y)/d,(b.z-a.z)/d]:[a.facing,0,0]
  const closing=Math.max(0,(a.vx-b.vx)*n[0]+(a.vy-b.vy)*n[1]+(a.vz-b.vz)*n[2])
  for(const [i,axis] of ['x','y','z'].entries()){
   const correction=(1.36-d)*.5*n[i]
   a[axis]-=correction;b[axis]+=correction
   a['v'+axis]-=closing*n[i]*.5;b['v'+axis]+=closing*n[i]*.5
  }
 }
 banks(a);banks(b);align(a,b);align(b,a)
}
function stagger(p,source,speed,lift,ticks,flash){
 p.stun=ticks;p.hit=flash
 p.guard=p.parry=p.cast=p.attack=p.combo=p.link=p.rush=p.evade=p.buffer=p.dashBuffer=0
 aim(p,source,-speed)
 p.vy+=lift;p.vz+=source.facing*speed*.13
}
function connects(p,q){
 return p.attack&&!p.landed&&p.attack>=contact[p.combo]&&p.attack<contact[p.combo]+6&&
  !q.evade&&gap(p,q)<(p.combo===3?2.65:2.35)
}
function midpoint(a,b){
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2}
}
function resolve(s,i,shot){
 const p=s.players[i],q=s.players[1-i],n=shot?0:p.combo
 const launch=n===3
 if(!shot){
  p.landed=true;p.link=n<3?duration[n]-p.attack+18:0
 }
 if(q.guard&&q.parry){
  q.parry=0;s.freeze=9;light(s,8)
  if(shot){
   shot.actor=1-i;shot.life=160
   aim(shot,{...p,y:p.y+1.1},44);s.shots.push(shot)
  }else{
   p.hp=Math.max(0,p.hp-4);stagger(p,q,18,6,39,22)
  }
  record(s,'counter',1-i,q,1.48,shot?'A perfect guard sent the pulse back.':'Perfect guard. The attacker is open.')
  return
 }
 const broken=q.guard&&q.shield<=[32,20,28,59][n]
 if(q.guard&&!broken){
  q.shield-=[32,20,28,59][n];aim(q,p,launch?-12:-6)
  s.freeze=4;recover(s,2)
  record(s,'block',1-i,q,.54,'The shield held. Release guard to let it recover.')
  return
 }
 if(broken){q.wind=92;q.shield=0}
 const damage=broken?11:[7,4,5,9][n]
 q.hp=Math.max(0,q.hp-damage)
 if(!shot)p.vx=-p.facing*(launch?5:1.4)
 if(launch||broken)stagger(q,p,39,21,55,40)
 else if(shot)stagger(q,p,22,7,36,26)
 else stagger(q,p,n===1?6:8,n===1?1.2:3, n===1?23:30,n===1?17:21)
 s.freeze=launch||broken?12:shot?8:5
 light(s,shot?1:3)
 const type=broken?'break':launch?'launch':shot?'blastHit':'hit'
 const why=broken?'The shield broke under pressure.':launch?'Launched. Dash after her to keep the chase alive.':
  shot?'The pulse connected.':n===1?'First strike. Keep striking to chain.':'Second strike. The next hit launches.'
 record(s,type,i,q,launch||broken?2.2:shot?1.38:n===1?.92:1.12,why)
}
function collisions(s){
 const [a,b]=s.players
 const touches=[connects(a,b),connects(b,a)]
 const flying=s.shots;s.shots=[]
 for(const shot of flying){
  shot.x+=shot.vx/hz;shot.y+=shot.vy/hz;shot.z+=shot.vz/hz;shot.life--
 }
 for(let i=0;i<flying.length;i++){
  const shot=flying[i]
  if(!shot.life)continue
  const rival=flying.find((o,j)=>j>i&&o.life&&o.actor!==shot.actor&&gap(o,shot)<.86)
  if(!rival)continue
  shot.life=rival.life=0
  const m=midpoint(shot,rival);m.y-=1.1
  s.freeze=5;light(s,6)
  record(s,'clash',-1,m,1.2,'Two pulses met in midair.')
 }
 for(const shot of flying){
  if(!shot.life||Math.abs(shot.x)>26||shot.y>20||shot.y< -3||Math.abs(shot.z)>13)continue
  const q=s.players[1-shot.actor]
  if(!q.evade&&!touches[shot.actor]&&Math.hypot(q.x-shot.x,q.y+1.1-shot.y,q.z-shot.z)<1.04)touches[shot.actor]=shot
  else s.shots.push(shot)
 }
 if(touches[0]&&touches[1]){
  stagger(a,b,12,2,18,0);stagger(b,a,12,2,18,0)
  s.freeze=8;light(s,8)
  record(s,'clash',-1,midpoint(a,b),1.56,'Both attacks landed together. The shared reserve gained a spark.')
 }else if(touches[0]||touches[1]){
  const i=touches[0]?0:1
  resolve(s,i,touches[i]===true?null:touches[i])
 }
}
export function step(prev,buttons0=0,buttons1=0){
 if(prev.ended)return prev
 const s={...prev,tick:prev.tick+1,players:prev.players.map(p=>({...p})),shots:prev.shots.map(o=>({...o}))}
 const [a,b]=s.players
 if(s.freeze){
  s.freeze--
  for(const [i,k] of [buttons0,buttons1].entries()){
   const p=s.players[i];p.queued|=(k&~p.last)&key.dash?k:k&~p.last;p.last=k
  }
 }else{
  align(a,b);align(b,a)
  const ca=ready(a,buttons0),cb=ready(b,buttons1),due=ca+cb
  const funded=due<=s.reserve
  if(s.waiting)s.waiting--
  if(funded){s.reserve-=due;s.spent+=due}
  else if(!s.waiting){
   s.waiting=48
   record(s,'dry',ca&&cb?-1:ca?0:1,midpoint(a,b),0,'Shared reserve is low. Give it a moment to refill.')
  }
  // Both pilots steer toward the same pre-motion snapshot.
  move(s,0,prev.players[1],buttons0,funded?ca:0)
  move(s,1,prev.players[0],buttons1,funded?cb:0)
  separate(a,b);collisions(s)
  if((!due||!funded)&&s.tick%8===0)recover(s,1)
  if(a.guard&&b.guard&&Math.min(a.guard,b.guard)%60===0)light(s,6)
 }
 if(!a.hp||!b.hp||s.tick>=limit){
  s.ended=true;s.winner=a.hp===b.hp?-1:a.hp>b.hp?0:1
 }
 return s
}
export function rewind(pairs){
 const tape=[opening()]
 for(const [a,b] of pairs)tape.push(step(tape.at(-1),a,b))
 return tape
}
// The sparring partner only sees public, already simulated positions and poses.
// Its rhythm has openings and it doesn't read the other pilot's buttons.
export function partner(s,who=1,style=0){
 const p=s.players[who],q=s.players[1-who],d=gap(p,q)
 if(s.ended||p.stun)return 0
 const period=style?242:382
 const t=s.tick+(who?0:Math.floor(period*.34)),beat=Math.floor(t/period),phase=t%period
 const toward=p.x<=q.x?key.right:key.left, away=toward===key.left?key.right:key.left
 const verticalTo=y=>Math.abs(y-p.y)<.65?0:y>p.y?key.up:key.down
 const drive=(Math.abs(q.x-p.x)>1.25?toward:0)|verticalTo(q.y)
 if(p.rush)return key.strike
 if(p.attack)return p.combo<3&&(style||beat%3!==1)?key.strike:0
 if(p.cast||p.evade)return 0
 const threat=s.shots.some(o=>o.actor!==who&&Math.hypot(p.x-o.x,p.y+1.1-o.y,p.z-o.z)<5.5)
 if(threat&&beat%3===2)return beat%2?key.guard:key.dash|away
 if(q.attack>4&&d<3&&beat%4===2&&phase<period*.55)return key.guard
 // Breathe between passes. Bank along the skyline instead of idling at a wall.
 const start=style?54:110
 if(phase<start||phase>=start+92){
  if(d<3.2&&phase>start+120&&phase<start+156)return key.guard
  const altitude=clamp(q.y+((beat+who)%2?2.8:-2.8),1.8,12.8)
  let steer=d<6?away:d>9?toward:0
  if(Math.abs(p.x)>17)steer=p.x>0?key.left:key.right
  return steer|verticalTo(altitude)
 }
 if(beat%3===0&&phase<start+32&&d>4.8&&!p.blastWait&&s.reserve>=16)return key.blast
 if(beat%3===0&&phase<start+72)return drive
 if(!style&&beat%3===1&&phase>=start+18)return away|verticalTo(q.y+2)
 if(d>3.65){
  if(!p.dashWait&&s.reserve>=12)return key.dash|key.strike
  return drive||toward
 }
 return key.strike
}
export function command(text){
 if(typeof text!=='string'||text.length>100)return null
 const word=text.toLowerCase().match(/[a-z]+/g)||[]
 if(word.some(w=>['no','not','never','stop','avoid','dont','don','t','without'].includes(w)))return null
 const map={left:1,right:2,up:4,rise:4,fly:4,jump:4,down:64,dive:64,descend:64,
  hit:8,punch:8,strike:8,attack:8,guard:16,shield:16,block:16,protect:16,dash:32,rush:32,
  dodge:48,evade:48,blast:128,shoot:128,pulse:128,fire:128}
 const actions=word.filter(w=>Object.hasOwn(map,w))
 const mask=actions.reduce((n,w)=>n|map[w],0)
 if(!mask||actions.length>4||(mask&3)===3||(mask&68)===68||
  ((mask&16)&&(mask&136))||((mask&128)&&(mask&40)))return null
 return mask
}
