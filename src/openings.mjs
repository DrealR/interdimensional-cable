// Broadcasters share an epoch and seed. A viewer never rolls a private intro over
// a running broadcast. A person can still replay any opening at home.
const choices=['room','snow','wake']
export function opening(episode,seed=0,pick='auto'){
  if(choices.includes(pick))return pick
  if(!Number.isSafeInteger(episode)||episode<0||!Number.isSafeInteger(seed)||seed<0)return 'room'
  // A shuffled trio guarantees variety while remaining deterministic at each end.
  let x=(Math.floor(episode/3)+Math.imul(seed,0x7feb352d))>>>0
  x=(Math.imul(x^(x>>>16),0x45d9f3b))>>>0
  x=(x^(x>>>16))>>>0
  const bag=[[0,1,2],[0,2,1],[1,2,0],[1,0,2],[2,0,1],[2,1,0]]
  return choices[bag[x%6][episode%3]]
}
export function phase(time,epoch,seed=0,pick='auto'){
  if(![time,epoch,seed].every(n=>Number.isSafeInteger(n)&&n>=0)||time<epoch)return null
  const elapsed=time-epoch
  const episode=Math.floor(elapsed/100000)
  const tick=Math.floor((elapsed%600000)*.12)
  return Object.freeze({episode,tick,kind:opening(episode,seed,pick)})
}
