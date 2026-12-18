// Local input rehearsal only. These are scripted controller traces, with no
// accounts, network traffic, real spectators, or renderer timings.
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
import {hz,key,opening,rewind,step} from '../src/sky-law.mjs'

const {up,down,left,right,guard,dash,blast,strike}=key
const alternatives=[0,up,down,left,right,guard,dash,blast,strike]
const count=200, side=count/2
const seconds=10

// Exercise a chase, a reply, and sustained simultaneous requests against one
// finite reserve. A rotating minority submits other inputs on every beat.
function cue(t,i){
 if(t<114)return i?0:strike|(t===0?dash:0)
 if(t<184)return i?guard:up|left
 if(t<264)return i?strike|(t===184?dash:0):0
 if(t<344)return i?up|right:down|left
 if(t<924)return blast
 if(t<1020)return guard
 return t===1020?dash|strike:strike
}
export function traces(){
 return Array.from({length:count},(_,id)=>{
  const who=Number(id>=side),buttons=new Uint8Array(hz*seconds)
  for(let t=0;t<buttons.length;t++){
   const beat=Math.floor(t/13)
   const turn=(id*49+beat*23)%side
   buttons[t]=turn<64?cue(t,who):alternatives[(turn+beat+who*3)%alternatives.length]
  }
  return {id,who,buttons}
 })
}

// Each trace has exactly one equally weighted button mask per input tick.
// A tied button stays released. Repeating a trace cannot add another ballot.
export function tally(rows){
 const size=rows[0]?.buttons?.length
 if(!size||rows.length!==count)throw Error('Expected 200 nonempty controller traces')
 const ids=new Set(),population=[0,0]
 const totals=[new Uint8Array(size*8),new Uint8Array(size*8)]
 for(const {id,who,buttons} of rows){
  if(ids.has(id)||![0,1].includes(who)||!(buttons instanceof Uint8Array)||buttons.length!==size)
   throw Error('Expected unique traces with one common clock')
  ids.add(id);population[who]++
  const votes=totals[who]
  for(let t=0;t<size;t++){
   const mask=buttons[t]
   for(let bit=0;bit<8;bit++)votes[t*8+bit]+=(mask>>bit)&1
  }
 }
 if(population.some(n=>n!==side))throw Error('Expected 100 traces per pilot')
 return Array.from({length:size},(_,t)=>totals.map(votes=>{
  let mask=0
  for(let bit=0;bit<8;bit++)if(votes[t*8+bit]>side/2)mask|=1<<bit
  return mask
 }))
}

export function rehearse(rates=[24,30,60,75,120,144]){
 const rows=traces(),pairs=tally(rows),reference=rewind(pairs)
 const events={}
 for(const s of reference){
  if(s.reserve!==100+s.returned-s.spent||s.reserve<0||s.reserve>100)
   throw Error('Shared reserve mismatch at tick '+s.tick)
  if(s.event?.tick===s.tick)events[s.event.type]=(events[s.event.type]||0)+1
 }
 const checks=rates.map(fps=>{
  if(!Number.isInteger(fps)||fps<1||fps>1000)throw Error('Expected a positive integer presentation rate')
  let s=opening(),frames=0,n=0
  while(n<pairs.length){
   // An integer clock allows 0, 1, or several input ticks per presented frame.
   const due=Math.min(pairs.length,Math.floor(++frames*hz/fps))
   while(n<due){
    s=step(s,...pairs[n++])
    if(!isDeepStrictEqual(s,reference[n]))throw Error('Divergence at '+fps+' fps, input '+n)
   }
  }
  return {fps,frames,matchingTicks:n}
 })
 const {reserve,spent,returned,lamps}=reference.at(-1)
 return {syntheticTraces:rows.length,perPilot:side,seconds,simulationHz:hz,events,reserve,spent,returned,lamps,checks}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(rehearse(),null,2))
