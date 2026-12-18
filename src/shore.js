import {alphabet,paths,coast,limit,empty,move,bend,sit,roll,stamp,enter} from './src/memory.mjs'
import {instrument} from './src/music.mjs'
import {inlet} from './src/inlet.mjs'

const $=id=>document.getElementById(id),pad=[...document.querySelectorAll('[data-lane]')]
const music=instrument(),water=$('water'), reduced=matchMedia('(prefers-reduced-motion: reduce)')
let port,seq=0,kind='skip',book=empty(),count=0,timer=0,turns=0,song=0,playing=false,haveSound=false
const sea=inlet(water,coast,reduced)
const far=()=>kind==='memory'
const road=()=>far()?sit(book).i:count
const done=()=>far()?sit(book).complete:count===9
const answer=()=>done()?-1:far()?sit(book).now.lane:alphabet.indexOf(paths[Math.floor(count/3)][count%3])
const call=()=>far()?coast.slice(road(),road()+3).map(x=>alphabet[x.lane]).join(''):paths[Math.min(2,Math.floor(count/3))]
function tell(type,lane=-1){
 if(!port||seq===65535)return
 port.postMessage({v:1,id:++seq,kind:type,lane})
}
function release(quiet=false){
 clearTimeout(timer);timer=0;turns=0
 if(playing&&!quiet)tell('rest')
 playing=false
}
function chirp(i){
 if(port)tell('bell',i)
 else music.ping([62,64,67][i],0,.16,1.63)
 sea.glint(i)
}
function write(line=''){
 const is=far(),end=done(),at=road()
 $('title').textContent=is?'Afterlight':'Skipstones'
 $('back').hidden=!is||at===0
 $('swap').hidden=!is||!book.other
 $('branch').hidden=!is||!at
 $('share').hidden=!is
 $('hint').disabled=end
 $('again').textContent=end?'Play again':'Start over'
 $('count').textContent=is?`LAMP  ${Math.min(at+1,limit)} / ${limit}`:`SONG  ${Math.min(3,1+Math.floor(at/3))} / 3`
 $('request').textContent=line||(end?(is?`You found ${sit(book).lit} lights. Your footprints changed. The tide stayed the same.`:'Look up. Nine little stars are waiting for a ride home.'):
  is?'Follow the old tide or leave your own lights. The dotted line stays put.':'Hop to the bright stone. Can you carry all three songs across?')
 $('route').textContent=end?(is?'Back one to make a second path':'✦    D  ·  E  ·  G    ✦'):is?
  (book.route.slice(-9).split('').join('  ')+'   →   '+alphabet[answer()]):call().split('').map((c,j)=>j<at%3?'✦':j===at%3?'[ '+c+' ]':c).join('   ')
 for(let i=0;i<3;i++){pad[i].disabled=end;pad[i].setAttribute('aria-pressed',String(i===answer()))}
 sea.place(is,book.route,book.other,at,answer(),end)
}
function land(i,bot=false){
 if(!bot){release();clearTimeout(song)}
 if(done()||i<0||i>2)return
 const right=answer()===i
 chirp(i);sea.leap(i)
 if(far())book=move(book,alphabet[i])
 else if(right)count++
 write(!far()&&!right?'That one made a different sound. Try '+alphabet[answer()]+' again.':'')
 if(done()){release(true);tell('finish')}
}
function take(){
 if(document.hidden||!playing||done()||!turns){release();return}
 turns--
 land(answer(),true)
 if(playing)timer=setTimeout(take,565)
}
function start(){
 release();clearTimeout(song);book=empty();count=0;sea.reset();write()
}
function phrase(){
 release();clearTimeout(song)
 const s=call()
 function sing(i){
  if(i>=s.length)return
  chirp(alphabet.indexOf(s[i]))
  song=setTimeout(()=>sing(i+1),445)
 }
 sing(0)
}
pad.forEach((k,i)=>k.onclick=()=>land(i))
water.onpointerdown=e=>{if(e.isPrimary&&e.button===0)land(Math.min(2,Math.floor(3*e.clientX/innerWidth)))}
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.nodeName==='INPUT')return
 const id=['j','k',';','d','e','g','1','2','3'].indexOf(e.key.toLowerCase())
 if(id>=0){e.preventDefault();land(id%3)}
})
$('again').onclick=start
$('hint').onclick=phrase
$('back').onclick=()=>{release();book=bend(book,Math.max(0,road()-1));write('Your first path is the dotted echo. Try a different note.')}
$('branch').onclick=()=>{release();book=bend(book,Math.floor(road()/2));write('Two paths diverge here. You can switch between them.')}
$('swap').onclick=()=>{release();book=roll(book);write()}
$('share').onclick=()=>{
 release();$('retro').hidden=false
 $('letter').value=stamp(book.route)||''
 $('letter').focus();$('letter').select()
 write('Copy your trail or paste a friend’s. It only carries notes.')
}
$('cancel').onclick=()=>{$('retro').hidden=true;write()}
$('read').onclick=()=>{
 const route=enter($('letter').value)
 if(!route){write('Check the letters and two numbers on your route ticket.');return}
 release();$('retro').hidden=true;book=route;write()
}
$('own').onclick=()=>{haveSound=music.on(!haveSound);$('own').textContent=haveSound?'Mute':'Sound on';if(haveSound)phrase()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(song);release()}})
start()
if(parent!==window&&document.documentElement.dataset.show==='inhouse'){
 window.stageDoor={
  ready:true,get clock(){return road()},
  start(id){kind=id==='memory'?'memory':'skip';start()},
  freeze(hold){if(hold){release();clearTimeout(song);music.on(false)}},
  audio(on){haveSound=music.on(on)},cancel(){release();clearTimeout(song)},
  play(action){const i=['strike','rise','pulse'].indexOf(action);if(i<0)return false;land(i);return true}
 }
}else if(parent===window){
 $('own').hidden=false
 if(location.hash==='#afterlight'){kind='memory';start()}
}else{
 const exchange=new MessageChannel()
 exchange.port1.onmessage=e=>{
  if(!port){
   if(!e.data||e.data.v!==1||!['skip','memory'].includes(e.data.kind))return
   port=exchange.port1;kind=e.data.kind;start();return
  }
  if(e.data==='one-phrase'){
   if(done()||document.hidden){tell('rest');return}
   release(true);clearTimeout(song);turns=far()?3:3-count%3;playing=true;timer=setTimeout(take,215)
  }
  if(e.data==='stop'){release();clearTimeout(song)}
 }
 // Only the bundled sandbox can have an opaque parent. The greeting carries
 // no data or privileged API. Hosted play pins the one approved parent.
 const host=document.documentElement.dataset.host
 parent.postMessage('night-ferry/1',host||'*',[exchange.port2])
}
