// Who is playing with whom, at show time. A quiet room still gets a complete crossing.
// A job, an invitation, and permission to act are three separate things.
const names=Object.freeze(['Chai','Mei','Ra'])
const jobs=Object.freeze(['Keeping the engine turning','Checking the tide','Watching the stars'])
export const life=1440
const maxTick=0x7fffffff
const at=t=>Number.isSafeInteger(t)&&t>=0&&t<=maxTick
const valid=i=>Number.isInteger(i)&&i>=0&&i<=2
const empty=()=>Object.freeze([-life,-life,-life,-life])
export function begin(){
 return Object.freeze(names.map((name,i)=>Object.freeze({
   id:i,name,duty:jobs[i],asleep:false,at:0,last:empty()
 })))
}
// The host owns the three sisters' rest choices. Guest messages can supply only a note.
export function listenFor(performers,tick,target,source){
 if(!at(tick)||!valid(target)||!Number.isInteger(source)||source<0||source>3||
    source===target||performers[target].asleep||tick<performers[target].at)return performers
 return Object.freeze(performers.map((s,i)=>{
   if(i!==target)return s
   const last=s.last.slice()
   last[source]=tick
   return Object.freeze({...s,at:tick,last:Object.freeze(last)})
 }))
}
export function rest(performers,tick,id,asleep){
 if(!valid(id)||!at(tick)||typeof asleep!=='boolean'||tick<performers[id].at||
   performers[id].asleep===asleep)return performers
 return Object.freeze(performers.map((s,i)=>i===id?
   Object.freeze({...s,at:tick,asleep,last:empty()}):s))
}
export function show(s,tick){
 if(!at(tick)||tick<s.at)return null
 const voices=s.last.filter(t=>t<=tick&&tick-t<life).length
 const play=s.asleep?'resting':['humming','answering','harmonizing','improvising'][voices]
 return Object.freeze({name:s.name,duty:s.duty,play,voices,octaves:Math.min(2,voices),
   together:voices>=2,awake:!s.asleep})
}
// One tiny choice per bar. Each voice can add one colour, never an extra vote.
// A sister can start this without a visitor. A returned note can change her harmony.
export function answer(s,tick,note){
 const view=show(s,tick)
 if(!view?.awake||![62,64,67].includes(note))return Object.freeze([])
 const chime=[note]
 if(view.voices)chime.push(note+12)
 if(view.together)chime.push(({62:59,64:55,67:59})[note])
 if(view.voices===3)chime.push(({62:69,64:71,67:74})[note])
 return Object.freeze(chime)
}

// Rest belongs to a person. A rewind can erase a cue, never a refusal.
export function rewind(states,tick){
 if(!at(tick))return states
 return Object.freeze(states.map(v=>Object.freeze({...v,at:Math.min(tick,v.at),
   last:Object.freeze(v.last.map(t=>t>tick?-life:t))})))
}
