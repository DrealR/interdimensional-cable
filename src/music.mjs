// The public music box. An original score in thirty bars of 6/8.
// A tiny felt hammer, a bowed hum, and a second set of bells over the water.
const harmony={
 D:[38,57,62,64,66,69],G:[31,55,59,62,67,69],B:[35,54,59,62,66,69],
 A:[33,52,57,61,64,69],E:[40,55,59,64,67,71],F:[42,57,61,64,66,69],
 C:[36,55,60,62,64,67],L:[43,54,59,62,66,69]
}
export function score(){
 const bars='DDDGBADGEADGCBELDAFBGACGEADGLD'
 const line=[
  [62,0,0,64],[67,0,69,0,66],[64,62],[59,0,62,66,67],[69,66,0,64,0,62],
  [61,0,59,57],[54,57,0,62],[64,0,67,69],[71,0,69,67,64],[61,0,64],
  [62,0,64,69,0,71],[74,0,71],[72,0,67,64,0,62],[66,69,71,0,74],
  [76,0,74,0,71],[69,67,0,66],[64,0,62,0,57],[61],[62,0,64],[66,0,0,69],
  [71,0,74,78,76,74],[73,0,71,69],[72,0,67,0,64,62],[59,62,0,64,67],
  [64,0,67,71],[69,0,64,61],[62],[62,0,64],[67,0,0,66],[62]
 ]
 const list=[],beat=5/9
 function put(i,j,n,vol,len,voice,pan){
  if(!n)return
  list.push({t:i*6*beat+j*beat,n,vol,len,voice,pan})
 }
 for(let i=0;i<30;i++){
  const chord=harmony[bars[i]], rush=(i>=9&&i<16||i>=19&&i<23)
  const open=i===0||i===17||i>25
  if(i>0&&i<29){
   put(i,0,chord[0],open?.082:.113,3.75,'bow',-.03)
   for(const z of [1,3,4])put(i,.031*z,chord[z],rush?.046:.026,3.65,'bow',z===1?-.51:.48)
  }
  if(!open){
   const step=i%2?[1,2,3,5,4,3]:[2,3,4,1,2,3]
   step.forEach((z,j)=>{
    put(i,j+.012*(j%3),chord[z],(j%3?.042:.059)*(rush?1.08:.94),1.69,'string',j%2?.26:-.27)
    if(rush)put(i,j+.52,chord[j%2?5:4]+12,.016,1.29,'key',-.47)
   })
  }
  line[i].forEach((n,j)=>{
   put(i,j+.28,n,open?.101:.098,open?2.71:2.28,'key',-.075)
   if(n&&j===0&&i%3===0)put(i,j+.48,n+12,.027,1.98,'key',.57)
  })
 }
 for(const t of [5.91,23.25,26.7,36.79,53.81,59.98,68.81,83.96,90.02]){
  for(let i=0;i<4;i++)list.push({t:t+i*.117,n:[74,76,81,86][i],vol:.045-i*.008,len:2.5,voice:'key',pan:(i-2)*.28})
 }
 return list.sort((a,b)=>a.t-b.t)
}
export function instrument(recording){
 let context,bus,out,echo,tape,enabled=false,last=-1,active=false,cursor=0
 const sequence=score()
 function on(value){
  try{
   if(value&&!context){
    const c=context=new (window.AudioContext||window.webkitAudioContext)()
    out=c.createGain();out.gain.value=0
    const limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-12;limiter.ratio.value=4
    out.connect(limiter);limiter.connect(c.destination)
    echo=c.createDelay();echo.delayTime.value=.357
    const wet=c.createGain();wet.gain.value=.21
    const dark=c.createBiquadFilter();dark.frequency.value=2100
    echo.connect(dark);dark.connect(wet);wet.connect(out);wet.connect(echo)
    resetBus()
    if(recording){
     tape=c.createMediaElementSource(recording)
     tape.connect(out)
    }
   }
   if(value&&context?.state==='suspended')context.resume().catch(()=>{})
   enabled=Boolean(value&&context)
   if(out)out.gain.setTargetAtTime(enabled?.86:0,context.currentTime,.016)
  }catch{enabled=false}
  if(!enabled)stop()
  return enabled
 }
 function resetBus(){
  const before=bus
  bus=context.createGain();bus.connect(out);bus.connect(echo)
  if(before){
   before.gain.setTargetAtTime(0,context.currentTime,.012)
   setTimeout(()=>before.disconnect(),145)
  }
 }
 function voice(n,delay,amp=.105,len=1.88,kind='key',pan=0,track=false){
  if(!enabled||!Number.isFinite(n))return
  const c=context,t=c.currentTime+Math.max(delay,0),base=440*Math.pow(2,(n-69)/12)
  const env=c.createGain(),pos=c.createStereoPanner()
  const bowed=kind==='bow'
  env.gain.setValueAtTime(.00001,t)
  env.gain.linearRampToValueAtTime(amp,t+(bowed?.69:.009))
  if(bowed)env.gain.linearRampToValueAtTime(amp*.83,t+len*.68)
  env.gain.exponentialRampToValueAtTime(.00001,t+len)
  pos.pan.value=pan;env.connect(pos)
  pos.connect(track?bus:out);if(!track)pos.connect(echo)
  const partials=bowed?[[1,.68,1],[1.003,.32,1],[2,.22,1],[3,.055,1]]:
     kind==='string'?[[1,.9,1],[2.002,.43,.49],[3.006,.19,.22]]:[[1,1,1],[2.01,.25,.49],[3.991,.073,.21]]
  for(const [mult,g,life] of partials){
   const o=c.createOscillator(), f=c.createGain()
   o.frequency.value=base*mult
   f.gain.setValueAtTime(g,t)
   if(life!==1)f.gain.exponentialRampToValueAtTime(.0001,t+len*life)
   o.connect(f);f.connect(env);o.start(t);o.stop(t+len+.05)
  }
 }
 function stop(){
  if(active&&context)resetBus()
  if(recording&&!recording.paused)recording.pause()
  active=false;last=-1
 }
 function sync(t,running=true,seek=false){
  if(!enabled||!running){if(active)stop();return}
  const jump=seek||!active||t<last||t-last>.64
  if(recording){
   if(recording.readyState>0&&(jump||Math.abs(recording.currentTime-t)>.24))recording.currentTime=t
   if(!active)recording.play().catch(()=>{active=false})
  }else{
   if(jump){
    if(active)resetBus()
    cursor=0
    while(cursor<sequence.length&&sequence[cursor].t<t-.033)cursor++
   }
   while(cursor<sequence.length&&sequence[cursor].t<=t+.28){
    const row=sequence[cursor++]
    if(row.t>=t-.12)voice(row.n,row.t-t,row.vol,row.len,row.voice,row.pan,true)
   }
  }
  last=t;active=true
 }
 const phrase=(notes='DEG',octave=0,delay=0)=>[...notes].forEach((n,i)=>voice(({D:62,E:64,G:67})[n]+octave,delay+i*.39,.118,1.86,'key',(i-1)*.29))
 return {on,sync,stop,phrase,ping:voice,lift:()=>phrase('DEGED',12),ring:i=>voice([62,64,69,71,67][i%5]+12,0,.095)}
}
