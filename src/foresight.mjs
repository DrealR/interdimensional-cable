// A frame deadline is a guess. An arrived frame is evidence.
// Calibrate only within this session using elapsed local preparation times.
// The four channels use a shared intercept and fixed scene-class features.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const features=kind=>[1,+(kind==='city'),+(kind==='duel'||kind==='ferry'),+(kind==='shore')]
export function forecaster(){
 const w=[500,500,130,0],sum=new Map()
 function predict(kind){
  const data=sum.get(kind)
  if(!data||data.n<2||data.meanLoss>=data.fixedLoss)return 650
  return clamp(Math.round(features(kind).reduce((s,v,i)=>s+v*w[i],0)),90,3900)
 }
 function observe(kind,ms){
  if(!['city','shore','ferry','duel'].includes(kind)||!Number.isFinite(ms)||ms<=0||ms>8000)return false
  const data=sum.get(kind)||{n:0,meanLoss:0,fixedLoss:0}
  const x=features(kind),base=x.reduce((s,v,i)=>s+v*w[i],0)
  const error=clamp(ms-base,-1200,1200)
  data.n++
  data.meanLoss=data.meanLoss*.78+Math.abs(ms-base)
  data.fixedLoss=data.fixedLoss*.78+Math.abs(ms-650)
  const step=.34*error/x.reduce((s,v)=>s+v*v,0)
  for(let i=0;i<x.length;i++)w[i]=clamp(w[i]+step*x[i],i?-1400:80,3200)
  sum.set(kind,data);return true
 }
 return {predict,observe}
}

// The host renders the old picture until an actual new frame is ready.
// Interpolation is purely visual. It cannot grant, cancel or time out a vote.
export function handoff(elapsed,forecast,arrivedAt,reduced=false){
 const time=Number.isFinite(elapsed)?Math.max(0,elapsed):0
 const eta=Number.isFinite(forecast)?clamp(forecast,90,3900):650
 const offered=Number.isFinite(arrivedAt)&&arrivedAt>=0&&arrivedAt<=time
 const progress=offered?clamp((time-arrivedAt)/690,0,1):0
 const alpha=reduced?Number(offered):progress*progress*(3-2*progress)
 const swell=reduced?0:(1-alpha)*clamp(time/(eta+.001),0,1)
 return {alpha,swell,zoom:1+.014*swell}
}

// At 120 Hz the two voices may call moves in the same breath. A second
// intention replaces its own unfinished gesture, never another pilot's.
const delays=Object.freeze({strike:74,pulse:102,rise:54,rush:59,shield:22})
export function callMoves(){
 const hands=[null,null]
 function put(i,action){
  if((i!==0&&i!==1)||!Object.hasOwn(delays,action))return false
  if(hands[i]?.action===action)return true
  hands[i]={action,remaining:delays[action]};return true
 }
 function step(ticks){
  if(!Number.isInteger(ticks)||ticks<0||ticks>30)return []
  const due=[]
  for(let i=0;i<2;i++){
   const a=hands[i]
   if(!a)continue
   a.remaining-=ticks
   if(a.remaining<=0){due.push({i,action:a.action});hands[i]=null}
  }
  return due
 }
 function clear(i){
  if(i===0||i===1)hands[i]=null
  else if(i===undefined)hands.fill(null)
 }
 return {put,step,clear,read:()=>hands.map(v=>v?{action:v.action,phase:1-v.remaining/delays[v.action]}:null)}
}
