import {shore} from './tideline.mjs'

// A made-up archive. Nobody can write to it. A route consists only of note choices.
export const record=Object.freeze([7,15,12,23,33,24,23,9,3,8,14,26,19,32,22,21,6,1])
export const coast=shore(record,record.length)
export const alphabet='DEG'
export const paths=Object.freeze(['DEG','EGD','GED'])
export const limit=coast.length
export function empty(){return Object.freeze({route:'',other:''})}
export function move(state,letter){
 if(!state||typeof letter!=='string'||!/^[DEG]$/.test(letter)||state.route.length>=limit)return state
 return Object.freeze({route:state.route+letter,other:state.other})
}
export function bend(state,at){
 if(!Number.isInteger(at)||at<0||at>=state.route.length)return state
 return Object.freeze({route:state.route.slice(0,at),other:state.other.length>state.route.length&&state.other.startsWith(state.route)?state.other:state.route})
}
export function sit(state){
 const i=state.route.length
 return Object.freeze({i,now:coast[i]||null,lit:Array.from(state.route).filter((c,j)=>alphabet[coast[j].lane]===c).length,complete:i===limit})
}
export function roll(state){
 return state.other?Object.freeze({route:state.other,other:state.route}):state
}
export function stamp(route){
 if(!route||typeof route!=='string'||route.length>limit||/[^DEG]/.test(route))return null
 let tag=17
 for(const letter of route)tag=(tag*7+1+alphabet.indexOf(letter))%97
 return 'M1-'+route+'-'+String(tag).padStart(2,'0')
}
export function enter(text){
 if(typeof text!=='string'||text.length>26||/[^\x20-\x7e]/.test(text))return null
 const code=text.toUpperCase().trim(),part=code.split('-')[1]
 return stamp(part)===code?Object.freeze({route:part,other:''}):null
}
export function jump(from,to,u,still){
 const q=Math.min(1,Math.max(0,u)),x=from[0]+(to[0]-from[0])*q
 const y=from[1]+(to[1]-from[1])*q
 const h=still?0:4*q*(1-q)*Math.min(.18,.05+.11*Math.hypot(to[0]-from[0],to[1]-from[1]))
 return {x,y:y-h,h}
}
