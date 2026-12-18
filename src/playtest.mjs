// A local, data-only handoff. No timestamps, names, device traits, match
// snapshots or scores leave the game. The recipient computes their own result.
import {opening,step,hz,limit} from './sky-law.mjs'

export const maxBytes=150000
const mask=n=>Number.isInteger(n)&&n>=0&&n<=255
const invalid=()=>{throw new RangeError('Expected 1 to 10800 pairs of 8-bit game inputs')}
function inputs(pairs){
 if(!Array.isArray(pairs)||!pairs.length||pairs.length>limit)invalid()
 const data=new Uint8Array(pairs.length*2)
 for(let i=0;i<pairs.length;i++){
  const pair=pairs[i]
  if(!Array.isArray(pair)||pair.length!==2)invalid()
  const a=pair[0],b=pair[1]
  if(!mask(a)||!mask(b))invalid()
  data[i*2]=a;data[i*2+1]=b
 }
 return data
}
export function pack(pairs){
 const data=inputs(pairs),runs=[]
 for(let i=0;i<data.length;i+=2){
  const a=data[i],b=data[i+1],last=runs.at(-1)
  if(last&&last[1]===a&&last[2]===b)last[0]++
  else runs.push([1,a,b])
 }
 return JSON.stringify({v:1,runs})
}
export function unpack(text){
 if(typeof text!=='string'||!text.length||text.length>maxBytes)return null
 let file
 try{file=JSON.parse(text)}catch{return null}
 if(!file||file.v!==1||Object.keys(file).length!==2||!Array.isArray(file.runs)||
  !file.runs.length||file.runs.length>limit)return null
 let frames=0
 for(const run of file.runs){
  if(!Array.isArray(run)||run.length!==3)return null
  const [n,a,b]=run
  if(!Number.isInteger(n)||n<1||n>limit-frames||!mask(a)||!mask(b))return null
  frames+=n
 }
 // After checking every value, only two literal field names and unsigned
 // integers may remain. This also rejects repeated JSON keys and hidden data.
 if(text.replace(/[ \t\r\n]/g,'')!==JSON.stringify(file))return null
 const pairs=[]
 for(const [n,a,b] of file.runs)for(let i=0;i<n;i++)pairs.push([a,b])
 return pairs
}

const flip=k=>(k&~3)|((k&1)<<1)|((k&2)>>1)
const reflected=new Set(['x','z','vx','vz','facing'])
const pilotFields=Object.keys(opening().players[0])
const worldFields=['tick','reserve','spent','returned','lamps','waiting','freeze','ended','winner']
const projectileFields=['actor','life','x','y','z','vx','vy','vz']
function difference(a,b,mirror){
 for(const name of worldFields){
  let v=b[name]
  if(mirror&&name==='winner'&&(v===0||v===1))v=1-v
  if(a[name]!==v)return {field:name,expected:a[name],actual:v}
 }
 for(let i=0;i<2;i++){
  const p=a.players[i],q=b.players[mirror?1-i:i]
  for(const name of pilotFields){
   let v=q[name]
   if(mirror&&reflected.has(name))v=-v
   if(mirror&&(name==='last'||name==='queued'))v=flip(v)
   if(p[name]!==v)return {field:'players['+i+'].'+name,expected:p[name],actual:v}
  }
 }
 if(a.shots.length!==b.shots.length)return {field:'shots.length',expected:a.shots.length,actual:b.shots.length}
 // Two shots fired on the same tick appear in seat order. Compare each
 // pilot's projectiles in birth order after exchanging the seats.
 if(a.shots.length)for(let i=0;i<2;i++){
  const x=a.shots.filter(s=>s.actor===i),y=b.shots.filter(s=>s.actor===(mirror?1-i:i))
  if(x.length!==y.length)return {field:'shotsByPilot['+i+']',expected:x.length,actual:y.length}
  for(let j=0;j<x.length;j++)for(const name of projectileFields){
   let v=y[j][name]
   if(mirror&&reflected.has(name))v=-v
   if(mirror&&name==='actor')v=1-v
   if(x[j][name]!==v)return {field:'shotsByPilot['+i+']['+j+'].'+name,expected:x[j][name],actual:v}
  }
 }
 // The single presentation cue can name either of two simultaneous actions.
 // Same-seat replays must reproduce that cue as well as all physics.
 if(!mirror&&a.event!==b.event){
  for(const name of ['tick','type','actor','x','y','z','force','why']){
   if(a.event?.[name]!==b.event?.[name])return {field:'event.'+name,expected:a.event?.[name]??null,actual:b.event?.[name]??null}
  }
 }
 return null
}

// Each pair of passes uses the same display cadence with exchanged/original
// seats. The 120 Hz reference runs inside the caller's budget too. Compare one
// second at a time, so even a 90-second file needs at most 120 saved states.
const rates=[30,60,75,144,24,120]
export function rehearsal(pairs,amount){
 if(![1,4,12].includes(amount))throw new RangeError('Choose 1, 4 or 12 passes')
 const data=inputs(pairs),frames=data.length/2,totalTicks=frames*(amount+1)
 const runs=Array.from({length:amount+1},(_,i)=>({
  state:opening(),fps:i?rates[Math.floor((i-1)/2)]:hz,mirror:!!(i%2),
  cursor:0,display:0,due:0
 }))
 const reference=[]
 let base=0,stop=Math.min(frames,hz),active=0,ticks=0,completed=0,firstDivergence=null,cancelled=false
 const done=()=>cancelled||!!firstDivergence||completed===amount
 function status(){
  const s=runs[0].state,r=runs[active]
  return {done:done(),cancelled,completed,total:amount,ticks,totalTicks,remaining:totalTicks-ticks,
   passed:completed===amount,frames,duration:frames/hz,lamps:s.lamps,hp:s.players.map(p=>p.hp),
   winner:s.winner,reserve:s.reserve,spent:s.spent,returned:s.returned,referenceTick:s.tick,
   firstDivergence:firstDivergence?{...firstDivergence}:null,pass:active,fps:r.fps,mirrored:r.mirror}
 }
 function next(maxTicks=120){
  let left=Number.isInteger(maxTicks)?Math.min(240,maxTicks):0
  while(left>0&&!done()){
   const r=runs[active]
   // Fractional presentation cadences yield zero or several physics ticks
   // per frame. Preserve any unprocessed part of a frame across calls.
   while(r.due<=r.cursor)r.due=Math.floor(++r.display*hz/r.fps)
   const end=Math.min(stop,r.due,r.cursor+left)
   while(r.cursor<end){
    const j=2*r.cursor,a=data[j],b=data[j+1]
    r.state=r.mirror?step(r.state,flip(b),flip(a)):step(r.state,a,b)
    const slot=r.cursor-base
    r.cursor++;ticks++;left--
    if(active===0)reference[slot]=r.state
    else{
     const problem=difference(reference[slot],r.state,r.mirror)
     if(problem){
      firstDivergence={tick:r.cursor,pass:active,fps:r.fps,mirrored:r.mirror,...problem}
      break
     }
    }
   }
   if(firstDivergence)break
   if(r.cursor===stop){
    if(active&&stop===frames)completed++
    if(active<amount)active++
    else if(stop<frames){
     base=stop;stop=Math.min(frames,base+hz);active=0;reference.length=0
    }
   }
  }
  if(done())reference.length=0
  return status()
 }
 function cancel(){
  if(!done()){cancelled=true;reference.length=0}
  return status()
 }
 return {next,cancel,status}
}
