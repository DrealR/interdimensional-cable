import {keepsake} from './keepsake.mjs'
import {workshop} from './workshop.mjs'
import {opening,step,partner,key,hz,limit,command} from './sky-law.mjs'
import {flightLens as court} from './sky-lens.mjs'
import cover from '../assets/skybreak.jpg'
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
document.getElementById('poster').src=cover
import {instrument} from './music.mjs'
import {inkCourt} from './pocket-court.mjs'
const $=id=>document.getElementById(id)
const write=(id,s)=>{if($(id).textContent!==String(s))$(id).textContent=s}
const show=(id,b)=>{$(id).hidden=!b}
const on=(id,f)=>$(id).addEventListener('click',f)
const names=['Chai','Mei']
const legend=[['A','D','W','F','G','H','S','R'],['←','→','↑','K','L',';','↓','I']]
const moves=['left','right','up','strike','guard','dash','down','blast']
const glyphs=['←','→','↑','Strike','Guard','Rush','↓','Pulse']
const codes=[['KeyA','KeyD','KeyW','KeyF','KeyG','KeyH','KeyS','KeyR'],['ArrowLeft','ArrowRight','ArrowUp','KeyK','KeyL','Semicolon','ArrowDown','KeyI']]
const titles={hit:'',counter:'Reversal',blastHit:'Pulse',launch:'Launch',clash:'Clash',break:'Guard break',dry:'Recharging'}
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),coarse=matchMedia('(pointer: coarse)')
const music=instrument(),card=$('cards')
const held=new Set(),fingers=new Map(),buffer=[0,0],gestures=[null,null]
let pads=[0,0],padsConnected=0,priorPad=[0,0],padStart=false
let phase='home',mode='pair',s=opening(),frames=[s],history=[]
let suspended=false,track=[],bench=null
let ready=false,view,muted=false,seconds=0,now=0,owed=0,lastDraw=-1,startCount=0,lastCount=-1
let tape=0,playing=false,filmAt=0,castUntil=0,castValue=0
const choice=(who,word)=>key[moves[word]]
function make(container,tag,text){
 const child=document.createElement(tag);child.textContent=text;container.append(child);return child
}
for(let i=0;i<12;i++){make($('fuel'),'i','');make($('houses'),'i','')}
for(let who=0;who<2;who++){
 const tray=make($('touch'),'div','');tray.className='pad'
 for(const k of [0,2,1,7,4,6,3,5]){
  const b=make(tray,'button',glyphs[k])
  b.setAttribute('aria-label',names[who]+' '+moves[k])
  const bit=choice(who,k)
  b.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   e.preventDefault();b.setPointerCapture(e.pointerId)
   fingers.set(e.pointerId,[who,bit,b]);buffer[who]|=bit;b.classList.add('down')
  })
  function cancel(e){fingers.delete(e.pointerId);b.classList.remove('down')}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,cancel)
  b.onclick=e=>{if(e.detail===0)buffer[who]|=bit}
 }
}
function legendFor(i,gamepad){
 const host=$('kit'+i);host.replaceChildren()
 const items=gamepad?[['LS','Fly'],['X','Strike'],['B','Guard'],['A','Rush'],['Y','Pulse']]:
 [[i?'↑←↓→':'WASD','Fly'],...[3,4,5,7].map(j=>[legend[i][j],glyphs[j]])]
 if(i===1&&mode==='solo'||mode==='show')return
 for(let [k,t] of items){
  const line=make(host,'div','')
  make(line,'kbd',k);make(line,'span',t)
 }
}
function layout(){
 const touch=phase==='round'&&mode!=='show'&&(coarse.matches||navigator.maxTouchPoints>0)
 $('stage').classList.toggle('touch',touch)
 show('touch',touch)
 $('touch').children[1].hidden=mode!=='pair'
 legendFor(0,padsConnected>1||padsConnected===1&&mode==='solo');legendFor(1,padsConnected>0)
}
function set(next){
 phase=next
 $('stage').classList.toggle('home',next==='home');show('poster',next==='home')
 show('hud',next!=='home')
 show('info',next==='round')
 show('finish',next==='end')
 show('pause',next==='round');show('hop',next==='round')
 show('nav',next!=='film'&&next!=='end')
 show('film',next==='film')
 $('stage').classList.toggle('in',next==='round')
 show('start',next==='home');show('title',next==='home')
 show('announce',false);show('watch',false);layout()
 lastDraw=-1
}
function sound(){
 const b=!muted&&music.on(true)
 write('sound',b?'Mute':'Sound off')
 if(!b)music.on(false)
}
on('sound',()=>{muted=$('sound').textContent==='Mute';sound();if(!muted)music.ping(69)})
function clear(){
 held.clear();fingers.clear();buffer.fill(0);pads=[0,0];castUntil=0
 for(const b of document.querySelectorAll('.down'))b.classList.remove('down')
}
function start(choice){
 if(!ready)return
 mode=choice;s=opening();frames=[s];history=[];track=[];gestures.fill(null);owed=0;now=0
 startCount=163;lastCount=-1;seconds=0;clear();sound()
 write('status0',mode==='show'?'CHAI':'PLAYER 1')
 write('status1',mode==='pair'?'PLAYER 2':'MEI')
 write('pause','Pause')
 set('round');draw(s)
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
for(const k of ['solo','pair','show'])on(k,()=>start(k))
function home(){
 clear();music.stop();s=opening();frames=[s];track=[];startCount=0;seconds=0
 set('home');draw(s);$('pair').focus({preventScroll:true})
}
function eventVoice(e){
 const note=[62,67,69,74,76][s.lamps%5]
 if(e.type==='block')music.ping(47,0,.13,.31)
 else if(e.type==='counter'){music.ping(72,0,.17,.5);music.ping(76,.051,.18,.74)}
 else{
  music.ping(e.type==='launch'?36:43,0,.26,.45)
  music.ping(note,0,.174,1.16,'key',e.actor===1?.3:-.3)
  music.ping(note+12,.045,.053,.71)
 }
}
function padsNow(){
 let sources=[]
 try{sources=[...navigator.getGamepads()].filter(p=>p&&p.connected&&p.mapping==='standard').slice(0,2)}catch{}
 if(sources.length!==padsConnected){
  padsConnected=sources.length;layout()
  if(ready)write('signal',padsConnected===0?'':padsConnected===1?'One controller · Mei in a pair, Chai in solo':'Two controllers ready')
 }
 let menuPressed=false
 pads=[0,0]
 sources.forEach((pad,j)=>{
  const i=mode==='pair'&&sources.length===1?1:j,btn=k=>pad.buttons[k]?.pressed
  const x=pad.axes[0]||0,y=pad.axes[1]||0
  pads[i]=(x<-.27||btn(14)?1:0)|(x>.27||btn(15)?2:0)|(y<-.27||btn(12)?4:0)|(y>.27||btn(13)?64:0)|
    (btn(2)||btn(7)?8:0)|(btn(1)||btn(6)?16:0)|(btn(0)||btn(5)?32:0)|(btn(3)||btn(4)?128:0)
  menuPressed=menuPressed||btn(9)
 })
 if(menuPressed&&!padStart){
  if(card.open){done();padStart=true;return}
  if(phase==='round')pause()
  else if(phase==='end')start(mode)
  else if(phase==='home')start(padsConnected>1?'pair':'solo')
 }
 padStart=menuPressed
 for(let i=0;i<2;i++){
  if(!card.open&&phase==='round')buffer[i]|=pads[i]&~priorPad[i]
  priorPad[i]=pads[i]
 }
}
function input(i){
 if((i===1&&mode==='solo')||mode==='show'){
  return partner(s,i,mode==='show'?1-i:0)
 }
 let k=buffer[i]|pads[i];buffer[i]=0
 for(let j=0;j<8;j++)if(held.has(codes[i][j]))k|=key[moves[j]]
 for(const [who,v] of fingers.values())if(who===i)k|=v
 if(i===0&&s.tick<castUntil)k|=castValue
 if(gestures[i]?.until>s.tick)k|=gestures[i].move
 return k
}
function end(){
 set('end')
 const text=s.winner===-1?'Even skies':names[s.winner]+' wins'
 write('winner',text);write('towns',s.lamps+' / 12 districts lit together')
 const letter=keepsake(history,s.lamps)
 show('deliver',!!letter)
 if(letter)$('deliver').href=$('home').getAttribute('href')+'#bells='+letter
 write('reason',s.lamps===0?'Guard together to light the first district.':s.lamps>=8?'The harbor has enough light for the night boat.':'There’s a light on in town for both of you.')
 music.phrase(s.winner===0?'DEG':'GED')
 $('winner').focus({preventScroll:true})
}
function frame(){
 if(startCount>0){
  startCount--
  const n=Math.ceil(startCount/100)
  if(n!==lastCount){music.ping(n?62:74,0,.13,.59);lastCount=n}
  return
 }
 const left=input(0),right=input(1)
 track.push([left,right])
 const old=s
 s=step(s,left,right);frames.push(s)
 if(s.event&&s.event!==old.event){history.push(s.event);eventVoice(s.event)}
 if(s.spent>old.spent)music.ping(51,0,.072,.64)
 if(s.lamps>old.lamps)music.ping([62,64,67,71][(s.lamps-1)%4]+12,.11,.06,1.1)
 if(s.tick%60===0){
   const chord=Math.floor(s.tick/480)%4,n=[38,34,41,36][chord]
   music.ping(n+s.tick%120/60*12,0,.036,.4)
   if(s.tick%120===0)music.ping([62,64,67,71,69,64,67,57][(s.tick/120)%8],0,.041,.86)
 }
 if(s.ended)end()
}
function draw(x){
 if(!ready)return
 const still=reduced.matches
 if(phase==='home')return
 view.render(x,still,false,x.tick/hz,frames)
 const film=phase==='film'
 const since=x.event?x.tick-x.event.tick:1e6
 const words=startCount?(startCount>76?'Ready':'Fly'):since<48?(titles[x.event.type]||''):''
 show('announce',!!words&&phase==='round')
 write('announce',words)
 for(let i=0;i<2;i++){
  const actor=x.players[i]
  write('score'+i,Math.ceil(actor.hp))
  $('health'+i).style.transform='scaleX('+actor.hp/100+')'
  $('guard'+i).style.transform='scaleX('+actor.shield/100+')'
 }
 write('time',Math.ceil((limit-x.tick)/hz))
 for(let i=0;i<12;i++){
  $('fuel').children[i].classList.toggle('lit',i<x.reserve*.12)
  $('houses').children[i].classList.toggle('on',i<x.lamps)
 }
 write('fuelText',x.waiting?'Recharging':'Shared  '+x.reserve)
 write('town',x.lamps+(x.lamps===1?' district lit':' districts lit'))
 const reason=film&&since<82?x.event.why:mode==='show'&&since<72?x.event.why:''
 show('watch',!!reason&&(film||phase==='round'));write('watch',reason)
 if(film){$('scrub').value=String(x.tick);write('slow',(x.tick/hz).toFixed(2)+'s')}
}
function animate(time){
 const dt=now?clamp((time-now)/1000,0,.25):0;now=time
 if(ready&&!document.hidden&&!suspended){
  padsNow()
  if(!card.open){
   seconds+=dt
   if(phase==='round'){
    owed+=dt*hz
    while(owed>=1&&phase==='round'){frame();owed--}
   }else if(phase==='film'&&playing){
    tape=Math.min(s.tick,tape+dt*hz/4)
    if(tape>=s.tick){playing=false;write('step','▶')}
   }
  }
  const due=phase==='home'?Infinity:phase==='end'||card.open?Infinity:1000/60
  if(lastDraw<0||time-lastDraw+.7>=due){
   lastDraw=time;draw(phase==='film'?frames[Math.floor(tape)]:s)
  }
 }
 requestAnimationFrame(animate)
}
function replay(){
 const last=history.at(-1)||s
 filmAt=Math.max(0,last.tick-170)
 $('scrub').min=0;$('scrub').max=s.tick
 tape=filmAt;playing=true;write('step','Ⅱ')
 set('film');draw(frames[tape])
}
on('replay',replay)
on('again',()=>start(mode));on('desk',home)
on('return',()=>{set('end');draw(s)})
on('step',()=>{
 if(tape>=s.tick)tape=filmAt
 playing=!playing;write('step',playing?'Ⅱ':'▶')
})
$('scrub').oninput=()=>{playing=false;tape=Number($('scrub').value);write('step','▶');draw(frames[tape])}
function lab(){
 if(phase!=='end'&&phase!=='home')return false
 const {buttons}=sheet('Make this fight a test')
 bench=workshop($('sheet'),track,{pair:mode==='pair',portable:window!==parent})
 buttons(['Back',done])
 return true
}
on('lab',lab)
function sheet(title){
 bench?.dispose();bench=null
 clear();write('cardTitle',title)
 const host=$('sheet');host.replaceChildren()
 if(!card.open)card.showModal()
 card.scrollTop=0
 return {h:t=>make(host,'h3',t),p:t=>make(host,'p',t),buttons:(...args)=>{
  const row=make(host,'div','');row.className='buttons'
  for(const [label,fn] of args)make(row,'button',label).onclick=fn
 }}
}
function done(){if(card.open)card.close()}
function pause(){
 if(phase!=='round')return
 if(card.open){done();return}
 const {p,buttons}=sheet('A breath')
 p('You can pick the fight back up on the same beat.')
 buttons(['Continue',done],['Controls',controls],['Change channel',channels],['Restart',()=>{done();start(mode)}],['Main menu',()=>{done();home()}])
}
function channels(){
 const {p,buttons}=sheet('Change channel')
 p('The court will wait here. Open another channel, then return to this tab and choose Continue.')
 const row=make($('sheet'),'div','');row.className='buttons'
 const options=[['The night ferry',$('home').getAttribute('href')],['Skipstones','./guest.html'],['Afterlight','./guest.html#afterlight'],['X marks the spot','./spot.html']]
 for(const [text,href] of options){
  const a=make(row,'a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer'
 }
 // Private installations can supply a separate, local guide. It has no authority over the match.
 const local=$('station')
 if(local)$('sheet').append(local.content.cloneNode(true))
 buttons(['Continue',done])
}
on('hop',channels);on('pause',pause);on('close',done)
card.addEventListener('close',()=>{bench?.dispose();bench=null;now=0;clear();lastDraw=-1})
function controls(){
 const {h,p,buttons}=sheet('Flight school')
 p('You’re already flying. Chase your rival through the city. Land a chain of strikes to send her through the clouds. The first pilot out of energy returns to the ferry.')
 h('Chai  /  Player 1')
 p('W A S D fly. H rushes to Mei. Hold F for a three-hit combo. G guards and R fires a pulse.')
 h('Mei  /  Player 2')
 p('Arrow keys fly. Semicolon rushes. Hold K for a combo. L guards and I fires a pulse.')
 h('Try this together')
 p('Rush and hold strike. Answer with a last-second guard to reverse the hit. Guard and rush together to evade in depth. Follow a launch with another rush.')
 p('You share a reserve. A rush takes 12 and a pulse takes 16. Hold both guards to refill it together and light up the city. Neither wins a tie for the last charge.')
 h('Controller or touch')
 p('Left stick to fly. Bottom rushes, left strikes, right guards and top fires. Press a button to wake a controller. One pad controls Mei in a pair, Chai in solo. Two touch players share a horizontal screen. C changes channels.')
 if(phase==='round'&&mode!=='show'){
  h('Spell practice · Chai')
  p('Try “dash right and strike” or “up”. These cues work locally.')

  const field=make($('sheet'),'input','');field.maxLength=100;field.setAttribute('aria-label','Chai’s next move')
  const note=p('');note.setAttribute('role','status')
  const send=()=>{
   const result=command(field.value)
   if(!result){note.textContent='Try left, right, up, strike, guard or dash.';return}
   done();setTimeout(()=>{if(phase==='round'&&!card.open){castUntil=s.tick+44;castValue=result}},32)
  }
  field.onkeydown=e=>{if(e.key==='Enter')send()}
  buttons(['Play this move',send])
 }
 if(phase==='home')buttons(['Open a flight for testing',lab])
 buttons(['Back',done])
}
on('keys',controls)
on('stats',()=>{
 const {h,p,buttons}=sheet('What changed?')
 h('One reserve')
 p('You started with 100 lights. Together you used '+s.spent+' and put back '+s.returned+'. There are '+s.reserve+' left. This measures the game. No device or account has been charged.')
 h('The town')
 p(s.lamps+' of 12 districts lit together. You can light the harbor with a counter, a clash or both shields.')
 h('The last exchanges')
 for(let e of history.slice(-5))p((e.tick/hz).toFixed(2)+'s   ·   '+(e.actor<0?'Both':names[e.actor])+'   '+e.why)
 if(!history.length)p('No touches this round. Try rush and strike together.')
 buttons(['Close',done],['Practice again',()=>{done();start(mode)}])
})
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||card.open||suspended)return
 if(e.code==='Escape'&&!e.repeat){
  if(phase==='round')pause()
  if(phase==='film')$('return').click()
  return
 }
 if(phase!=='round')return
 if(e.code==='KeyC'&&!e.repeat){e.preventDefault();channels();return}
 if(e.code==='Space'&&e.target.nodeName!=='BUTTON'){e.preventDefault();if(!e.repeat)pause();return}
 for(let i=0;i<2;i++){
  const j=codes[i].indexOf(e.code);if(j<0)continue
  e.preventDefault()
  if(e.repeat)return
  held.add(e.code);buffer[i]|=key[moves[j]]
 }
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{
 clear();now=0
 if(document.hidden){bench?.cancel();music.stop();if(phase==='round'&&!card.open)pause()}
})
function resize(){
 if(!ready)return
 view.scale(innerWidth,innerHeight,devicePixelRatio||1)
 layout();draw(phase==='film'?frames[Math.floor(tape)]:s)
}
window.addEventListener('resize',resize)
function begin(fallback=false){
 ready=true;resize();set('home')
 for(const k of ['pair','solo','show'])$(k).disabled=false
 write('signal',fallback?'Lightweight flight · WebGL unavailable':'')
 draw(s)
 requestAnimationFrame(animate)
}
function paper(){
 $('world').hidden=true
 view=inkCourt($('flare'))
 if(ready){resize();lastDraw=-1}else begin(true)
}
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();paper()},{once:true})
if(window!==parent&&document.documentElement.dataset.show==='inhouse'){
 window.stageDoor={
   get ready(){return ready},
   get clock(){return s.tick},
   get phase(){return phase},lab,
   gift(){const i=phase==='film'?Math.floor(tape):s.tick
    return {moves:frames.slice(Math.max(0,i-120),i+1).map(f=>f.players.map(({x,y,z})=>({x,y,z}))),
     code:keepsake(history.filter(e=>e.tick<=i),frames[i]?.lamps||0)}
   },
   start(id){done();start(id==='fight'?'pair':id==='watch'?'show':'solo')},
   freeze(hold){
    suspended=hold;now=0;clear();lastDraw=-1
    if(hold){bench?.cancel();music.stop();music.on(false)}
    else if(card.open&&$('cardTitle').textContent==='A breath')done()
   },
   audio(on){muted=!on;sound()},
   play(code,who){if(phase!=='round'||mode==='show'||(who===1&&mode==='solo')||card.open)return false
    const move={strike:key.strike,pulse:key.blast,shield:key.guard,rush:key.dash,rise:key.up}[code]
    if(!move)return false
    gestures[who]={until:s.tick+(code==='shield'?100:code==='rise'?72:42),move}
    return true
   },
   cancel(who){if(who===0||who===1)gestures[who]=null;else gestures.fill(null);clear()},
   replay(){if(phase!=='end')return false;replay();return true}
 }
}
try{
 view=court($('world'),$('flare'))
 view.ready.then(()=>begin()).catch(paper)
}catch{paper()}
