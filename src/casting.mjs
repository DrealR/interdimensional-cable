// Every transition has one source and one proposed destination. At most two
// people on this keyboard. An in-flight choice never amplifies repeated input.
export function hearing(line,recognise){
 if(typeof line!=='string'||line.length>100||/[\x00-\x1f\x7f]/.test(line))return null
 const [head,...tail]=line.trim().split(/\s+because\s+/i)
 const intent=recognise(head)
 if(!intent)return null
 return {intent,reason:tail.join(' because ').trim().slice(0,64)}
}
export function casting(){
 let plans=[],clock=0,total=0,seats=1
 const deny=()=>{plans=[];total=clock=0;return {kind:'stay'}}
 const agree=plan=>{
   if(!plan)return {kind:'empty'}
   deny();return {kind:'travel',target:plan.target}
 }
 const read=()=>({
  choices:plans.map(item=>({...item})),remaining:Math.max(0,clock),fraction:total>0?1-clock/total:0,
  conflict:plans.length>1,paired:seats===2
 })
 function offer(player,target,reason='',paired=true){
  if((player!==0&&player!==1)||typeof target!=='string'||!target||target.length>18||typeof reason!=='string')return {kind:'ignore'}
  const other=plans.find(item=>item.player!==player)
  if(other&&other.target===target)return agree(other)
  const mine=plans.find(item=>item.player===player)
  if(mine&&mine.target===target)return {kind:plans.length>1?'ask':'wait'}
  const proposed={target,player,reason:reason.slice(0,64)}
  if(other){
   plans=[other,proposed].sort((a,b)=>a.player-b.player)
   clock=total=0;return {kind:'ask'}
  }
  seats=paired?2:1
  plans=[proposed];clock=total=paired?4650:1250
  return {kind:'wait'}
 }
 function accept(player){
  if(player!==0&&player!==1)return {kind:'ignore'}
  if(!plans.length)return {kind:'empty'}
  const other=plans.find(item=>item.player!==player)
  if(!other&&seats===2)return {kind:'wait'}
  return agree(other||plans[0])
 }
 function step(elapsed){
  if(plans.length!==1||!Number.isFinite(elapsed)||elapsed<=0)return {kind:'wait'}
  clock=Math.max(0,clock-Math.min(125,elapsed))
  return clock>0?{kind:'wait'}:agree(plans[0])
 }
 return Object.freeze({offer,accept,step,read,deny})
}
