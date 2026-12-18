import {rehearsal,pack,unpack,maxBytes} from './playtest.mjs'

// The only source is an explicitly selected input tape, or the finished flight.
// Nothing runs on entry. The dialog owns its frame budget and teardown.
export function workshop(host,pairs,{pair=false,portable=false}={}){
 let source=pairs,job=null,animation=0,running=false,disposed=false,readId=0
 const node=(parent,tag,text='')=>{
  const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
 }
 const note=text=>node(host,'p',text)
 function field(label){
  const el=node(host,'label');el.className='consent'
  const check=node(el,'input');check.type='checkbox';check.checked=false
  node(el,'span',label);return check
 }
 node(host,'h3','Could the other pilot have won that exchange?')
 note('Replay the same inputs with the pilots mirrored, then check every physics tick. One pass tests the opposite side at 30 frames per second. Twelve passes cover six display rates.')
 const origin=note('')
 const limit=node(host,'select')
 for(const n of [1,4,12]){
  const o=node(limit,'option',n+(n===1?' local pass':' local passes'));o.value=String(n)
 }
 limit.setAttribute('aria-label','How many checks on this device?')
 const estimate=note('')
 const bar=node(host,'progress');bar.value=0;bar.max=1;bar.setAttribute('aria-label','Flight verification')
 const status=note('Nothing running. Closing this window stops the check.')
 status.setAttribute('role','status')
 const row=node(host,'div');row.className='buttons'
 const go=node(row,'button','Check locally'),stop=node(row,'button','Stop')
 go.classList.add('main');go.id='runCheck';stop.id='haltCheck';stop.disabled=true
 const both=pair&&pairs.length?[field('Chai’s player agrees to share this round’s inputs.'),field('Mei’s player agrees to share this round’s inputs.')]:[]
 if(both.length)note('You can check the match on this machine without sending or sharing anything. To pass the controls to another player as a file, both people need to agree.')
 const files=node(host,'div');files.className='buttons'
 const save=node(files,'button','Save inputs'),open=node(files,'button','Open input file')
 save.id='saveTape';open.id='openTape'
 const load=node(host,'input')
 load.type='file';load.accept='.json,application/json';load.hidden=true
 const result=node(host,'p');result.setAttribute('role','status')
 const receipt=node(host,'pre');receipt.hidden=true
 const label=()=>{
  const n=Number(limit.value)
  origin.textContent=source.length?((source.length/120).toFixed(2)+' seconds of '+(source===pairs?'this flight.':'imported play.')):'Choose a flight file first.'
  estimate.textContent=source.length?((n+1)*source.length).toLocaleString('en-US')+' simulation steps including one reference pass. No credits, uploads or background work.':''
  go.disabled=running||!source.length;stop.disabled=!running;limit.disabled=running
  save.disabled=running||!source.length||source===pairs&&both.some(e=>!e.checked)
  open.disabled=running
 }
 function cancel(){
  ++readId;cancelAnimationFrame(animation)
  if(job&&!job.status().done){
   const s=job.cancel();status.textContent='Stopped at '+s.ticks.toLocaleString('en-US')+' steps. No work remains queued.'
  }
  running=false;label()
 }
 function check(){
  if(!running||disposed||document.hidden||!host.isConnected){cancel();return}
  const state=job.next(240)
  bar.value=state.ticks/state.totalTicks
  if(!state.done){
   status.textContent='Checking tick '+state.referenceTick+' of '+state.frames+' at '+state.fps+' fps.'
   animation=requestAnimationFrame(check);return
  }
  running=false;label()
  const failure=state.firstDivergence
  status.textContent=state.passed?(state.total===1?'One check matched.':'All '+state.total+' checks matched.')+' Swapping sides preserved the result.':
    'Check '+failure.pass+' differed at tick '+failure.tick+' on '+failure.field+'.'
  receipt.textContent=JSON.stringify({v:1,kind:'sky-replay',frames:state.frames,checks:state.total,
   compared:state.ticks,passed:state.passed,firstDifference:failure},null,2)
  result.textContent=state.passed?'The same player kept the same outcome at every tested rate. This round can serve as a regression test.':'Keep the input file to reproduce this difference.'
  receipt.hidden=false
 }
 go.onclick=()=>{
  if(disposed||running||!source.length||document.hidden)return
  ++readId;job=rehearsal(source,Number(limit.value))
  running=true;bar.value=0;status.textContent='Starting the reference flight…'
  result.textContent='';receipt.hidden=true;label();animation=requestAnimationFrame(check)
 }
 for(const check of both)check.onchange=label
 stop.onclick=cancel;limit.onchange=label
 save.onclick=()=>{
  if(save.disabled||disposed||!source.length||source===pairs&&both.some(e=>!e.checked))return
  const raw=pack(source)
  if(portable){
   const label=node(host,'label','Replay data · copy to a local JSON file')
   const copy=node(label,'textarea');copy.readOnly=true;copy.value=raw;copy.rows=3;copy.select()
   save.disabled=true
   return
  }
  const a=document.createElement('a')
  const link=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  a.href=link;a.download='sky-flight.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(link),5000)
 }
 open.onclick=()=>{if(!running&&!disposed){load.value='';load.click()}}
 load.onchange=async()=>{
  const file=load.files?.[0]
  if(!file||running||disposed)return
  const id=++readId
  let incoming
  try{if(file.size<=maxBytes)incoming=unpack(await file.text())}catch{}
  if(disposed||id!==readId)return
  if(!incoming){result.textContent='Choose a Skybreak input file of 150 KB or less.';return}
  source=incoming;result.textContent='Loaded. Press Check locally when you’re ready.';bar.value=0
  status.textContent='Nothing running.';receipt.hidden=true;label()
 }
 label()
 return {cancel,dispose(){disposed=true;cancel()}}
}
