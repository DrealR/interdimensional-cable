// This is a call and response. It never evaluates the players or spends a point.
const letters='DEG'
export const banks=['ZXC','JKL']
export const isPhrase=s=>typeof s==='string'&&/^[DEG]{3}$/.test(s)
export function keyBell(code){
 if(typeof code!=='string'||!/^Key[A-Z]$/.test(code))return null
 for(let i=0;i<2;i++){
  const n=banks[i].indexOf(code[3])
  if(n>=0)return [i,n]
 }
 return null
}
// Three phrases from a flight are distinguished by lift, a level arc, or descent.
// A still pair never manufactures a trip. Only relative displacement is measured.
export function airSong(lines){
 if(!Array.isArray(lines)||lines.length!==2||lines.some(v=>!Array.isArray(v)))return null
 const n=lines[0].length
 if(n<4||n>121||lines[1].length!==n)return null
 if(lines.some(v=>v.some(p=>!Array.isArray(p)||p.length!==4||!p.every(Number.isFinite))))return null
 let distance=0,song=''
 for(let phrase=0;phrase<3;phrase++){
  let dy=0,travel=0
  for(let i=1+Math.floor(phrase*(n-1)/3);i<=Math.floor((phrase+1)*(n-1)/3);i++){
   for(const path of lines){
    const here=path[i],prev=path[i-1]
    dy+=here[1]-prev[1]
    travel+=Math.hypot(here[0]-prev[0],here[1]-prev[1],here[2]-prev[2])
   }
  }
  distance+=travel
  song+=Math.abs(dy)<=.12*travel?'E':dy>0?'G':'D'
 }
 return distance>0?song:null
}
export function echoGame(song){
 if(!isPhrase(song))return null
 let heard=[],done=false
 function read(){
  return {song,played:heard.map(n=>n.letter).join(''),count:heard.length,done,
   together:heard.some(n=>n.seat===1)&&heard.some(n=>n.seat===0)}
 }
 // Keep the longest matching suffix. Repeating the first note starts a fresh
 // attempt, without throwing away a good overlapping prefix such as D D.
 function play(seat,i){
  if(done||!(seat===0||seat===1)||!Number.isInteger(i)||i<0||i>2)return null
  heard.push({seat,letter:letters[i]})
  while(heard.length&&!song.startsWith(heard.map(n=>n.letter).join('')))heard.shift()
  done=heard.length===3
  return read()
 }
 return {read,play}
}
