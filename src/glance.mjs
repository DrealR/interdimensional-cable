import {arc,mix} from './director.mjs'

// No camera input. The artist knows the direction of the virtual lens and
// the last ripple in this shot. Pupils move first, then the head, then the smile.
export function glance(role,t,tap,still=false){
 const time=t-((tap?.tick||0)%12000)/120
 const touched=!!tap&&time>=0&&time<5.4
 const q=touched?time:t-[25.59,13.08,59.25][role]
 const strength=touched?(role===1?1:.34):1
 const delay=touched?[.29,0,.53][role]:0
 const age=q-delay
 const look=arc(.025,.16,.46,.69,age)*strength
 const weight=arc(.13,.41,4.36,5.24,age)*strength
 const answer=arc(.59,.91,4.19,4.90,age)*strength
 const down=still?0:look
 const blink=still?0:arc(.42,.49,.515,.608,age)*strength
 return {
   x:down*((tap?.x??.53)-.5)*1.7,y:down*mix(.08,.38,tap?.y??.83),
   weight,answer,blink,nod:still?0:arc(.92,1.19,1.22,1.53,age)*strength,
 }
}
