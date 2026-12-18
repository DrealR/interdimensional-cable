import {pose} from './forms.mjs'

// The picture may change. The performer, their choice, and the shared clock travel together.
// The host never acquires a permission from a guest's appearance or from an audience vote.
const keepers=Object.freeze(['Chai','Mei','Ra'])
const acts=Object.freeze(['knit','brass','moth'])
const cue=Object.freeze([[27,0,'brass'],[60,0,'knit'],[66,0,'moth'],[76,0,'knit']].map(([s,i,form])=>Object.freeze([120*s,i,form])))
export function traveler(tick,id,extra=[]){
 if(!Number.isSafeInteger(tick)||tick<0||!Number.isInteger(id)||id<0||id>2)return null
 const local=tick%12000
 let timeline=cue
 if(extra.length){
   timeline=cue.concat(extra).sort((a,b)=>a[0]-b[0])
 }
 const now=pose(local,id,timeline)
 if(!now)return null
 const weights=acts.map(k=>(now.body===k?now.mix:0)+(now.from===k?1-now.mix:0))
 return Object.freeze({...now,name:keepers[id],weights:Object.freeze(weights)})
}
export function translate(identity,place,allowed){
 if(!identity||identity.name!==keepers[identity.performer]||!Array.isArray(allowed))return null
 const skill={ferry:'ring',water:'skip',archive:'mark'}[place]
 if(typeof skill!=='string'||!allowed.includes(skill))return null
 return Object.freeze({who:identity.name,skill,note:identity.note,beat:identity.beat,lane:identity.performer})
}
