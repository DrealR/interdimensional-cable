import {send,read} from './relay.mjs'

// The result contains three notes, a tint and three lit panes. No pilot names,
// raw controls, chat, global identifier or URL need to cross the water.
export function keepsake(events,lamps){
 if(!Array.isArray(events)||!Number.isInteger(lamps)||lamps<1||lamps>12)return null
 const notes=events.slice(-3).map(e=>e.type==='turn'||e.actor<0?'G':e.actor===0?'D':'E').join('').padStart(3,'G')
 return send(notes,lamps%3,(1<<Math.min(lamps,3))-1)
}
export function unpack(hash){
 if(typeof hash!=='string'||hash.length>30||!hash.startsWith('#bells='))return null
 return read(hash.slice(7))
}
