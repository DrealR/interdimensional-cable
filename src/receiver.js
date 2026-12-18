// One room, one running world. All buttons have a quiet, local outcome.
const $=id=>document.getElementById(id), field=$('field'), bells=instrument($('orchestra'));
const panel=$('panel'), page=$('page'), motion=matchMedia('(prefers-reduced-motion: reduce)');
const lenses=['sky','guide','clock'], labels={sky:'Ferry',guide:'Pilot',clock:'Time'};
let state=flight.begin(), log=[], signal=tuning.tune([]), started=false, paused=false;
let auto=true, sound=false, control={x:0,y:0}, lastStep=0, stepDebt=0, lastPaint=-1;
let keys=new Set(), thumb=null, bumpUntil=0, bumpSide=1, pageName='', lastLens='guide';
let card=channel.guest('{"version":1,"name":"Pip","shape":"glider","light":"apricot","view":"sky"}');
let image=null, chosen=0, dismiss=0, tipUntil=0, lastProgram=-1, showBadge=0, lastBeat=-1;
const reduced=()=>motion.matches;
const act=(node,fn)=>{node.addEventListener('click',fn);return node};
function el(parent,type,text,cls=''){
  const e=document.createElement(type);e.textContent=text;e.className=cls;parent.append(e);return e;
}
function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
function b(parent,label,fn,cls=''){return act(el(parent,'button',label,cls),fn)}
function p(t,kind=''){return el(page,'p',t,kind)}
function head(t){el(page,'h3',t)}
function group(){return el(page,'div','','tray')}
function announce(t,seconds=2.6){
  text('flash',t);$('flash').classList.add('visible');dismiss=performance.now()+seconds*1000;
}
function collapseTrace(){
  const cmd=[];
  if(signal.camera)cmd.push('see '+signal.camera);
  for(const v of lenses)if(!signal.seats.includes(v))cmd.push('rest '+v);
  if(!signal.listening)cmd.push('quiet');
  for(const v of signal.votes)cmd.push('vote '+v);
  for(let i=0;i<signal.sparks;i++)cmd.push('glow');
  log=cmd;
}
function send(cmd) {
  if(log.length>=250)collapseTrace();
  const next=tuning.tune([...log,cmd]);
  if(!next)return false;
  if(next.camera!==signal.camera){
    if(signal.camera)lastLens=signal.camera;
    if(!reduced()){
      $('cut').classList.remove('tuning');void $('cut').offsetWidth;$('cut').classList.add('tuning');
    }
    bells.ping(79,.02,.052,.38);
    showBadge=state.tick+430;
  }
  signal=next;log.push(cmd);reflect();return true;
}
function reflect(){
  for(const item of document.querySelectorAll('[data-lens]')){
    item.setAttribute('aria-pressed',String(signal.camera===item.dataset.lens));
    item.disabled=!signal.seats.includes(item.dataset.lens);
  }
  $('pause').setAttribute('aria-label',paused?'Resume':'Pause');text('pause',paused?'▶':'Ⅱ');

  text('sound',sound?'Sound on':'Sound off');$('sound').setAttribute('aria-pressed',String(sound));
  $('intro').hidden=started;$('flight').hidden=!started;
  $('set').classList.toggle('started',started);
  if(!signal.camera||signal.camera==='clock'){auto=true;$('rise').disabled=true;$('coast').disabled=true}
  else{$('rise').disabled=false;$('coast').disabled=false}
  text('coast',auto?'Steer':'Watch');$('coast').setAttribute('aria-pressed',String(!auto));
  lastBeat=-1;readout();draw();mixTrack()
}

const marks=$('traces'), ink=marks.getContext('2d'), visitor=$('visitor')
let cast=presence.begin()
const inhouse=window!==parent&&document.documentElement.dataset.show==='inhouse'
const raAtLens=inhouse
const hideOrchestra=document.documentElement.hasAttribute('data-livescore')
let virtualTaps=[],musicalReply=[],heard=[],listened=0
const notes='DEG',tones=['#ffcc84','#73e2cc','#d6bcff']
const stateOfSea=()=>state.tick%12000/120
const timeCode=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
const bounded=(a,b,x)=>Math.min(b,Math.max(a,x))
let screenArt, captions=true, rings=[], taps=[], trail='', reply='', returned='', punch=0
let lastMessage='', lastSpoken=0, lastInput=0, fresh=0, mask=[], memory=null, held=false
let openingChoice='auto', leaveGuest=null, onBack=null, boxes=[0,0,0], wasVisible=true
let lastSheet=-1, clean=false, portrait=false, totalLights=0, totalJumps=0, localTonic=0
let suspended=false
const running=()=>!suspended&&started&&!paused&&!held&&!panel.open&&!document.hidden&&visitor.hidden&&!!signal.camera
function mixTrack(force=false){if(!hideOrchestra)bells.sync(stateOfSea(),running(),force)}
function reveal(){
 lastInput=performance.now()
 $('set').classList.remove('quiet')
}
function readout(){
 const t=stateOfSea(), clock=signal.camera==='clock', pilot=signal.camera==='guide'
 const moment=raAtLens&&t>=87.2&&t<90.1?'Ra, your turn. I’ll hold the camera.':dialogue(t)
 const caption=started&&captions&&signal.camera&&!clock?moment:''
 $('words').hidden=!caption
 text('words',caption)
 if(!started)return
 text('elapsed',timeCode(t))
 if(!held)$('reel').value=String(state.tick%12000)
 $('reel').setAttribute('aria-valuetext',timeCode(t)+' of 1:40')
 const instruction=!signal.camera?'The room is resting. Return a seat in Channels.':
  !auto?'Steer the star through the ring. Drag or use the arrow keys.':
  pilot?'Drag to steer. Tap a note on the water.':''
 text('hint',instruction)
 const showScore=!auto||clock
 $('score').hidden=!showScore
 text('score',clock?'Day '+dial.dial(state.tick).day+'   '+dial.dial(state.tick).time:state.hits+' lights')
 const show=showBadge>state.tick&&!!signal.camera&&!document.hidden
 const dialPlate=document.querySelector('.dial')
 dialPlate.hidden=!show
 if(show){
  text('number',state.lifted?'00':'0'+(lenses.indexOf(signal.camera)+1))
  text('program',state.lifted?'Above the glass':clock?'Two clocks':pilot?'At the helm':'The Night Ferry')
  text('meta',clock?'TEN MINUTES TO A DAY':'LANTERN BAY')
 }
}
function sigil(x,y,r,colour,rotation=0){
 ink.save();ink.translate(x,y);ink.rotate(rotation);ink.fillStyle=colour;ink.shadowBlur=9;ink.shadowColor=colour
 ink.beginPath()
 for(let i=0;i<10;i++){
   const a=(i*2/10-.5)*Math.PI,rr=(i%2?.46:1)*r
   ink.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)
 }
 ink.closePath();ink.fill();ink.restore()
}
function dialFace(w,h){
 const d=dial.dial(state.tick), r=Math.min(w,h)*.21
 ink.save();ink.translate(.5*w,.45*h);ink.lineCap='round'
 ink.fillStyle='#021622c9';ink.strokeStyle='#ffdaa3';ink.lineWidth=1.25
 ink.beginPath();ink.arc(0,0,r,0,Math.PI*2);ink.fill();ink.stroke()
 for(let i=0;i<60;i++){
  ink.rotate(Math.PI/30);ink.lineWidth=i%5?.55:2
  ink.beginPath();ink.moveTo(0,-.95*r);ink.lineTo(0,(i%5?-.92:-.855)*r);ink.stroke()
 }
 for(const [a,length,thick,color] of [[d.hourAngle,.48,3.5,'#ffdcac'],[d.minuteAngle,.78,2,'#bdfbee'],[d.secondAngle,.81,1,'#ff907b']]){
   ink.save();ink.rotate(a*Math.PI/180);ink.lineWidth=thick;ink.strokeStyle=color
   ink.beginPath();ink.moveTo(0,r*.053);ink.lineTo(0,-r*length);ink.stroke();ink.restore()
 }
 sigil(0,0,r*.071,'#fff7d3')
 ink.textAlign='center';ink.fillStyle='#ffefd1';ink.font=Math.max(14,r*.12)+'px Georgia'
 ink.fillText('Day '+d.day+'   ·   '+d.time,0,r*.59)
 ink.restore()
}
function layer(now){
 const w=field.clientWidth,h=field.clientHeight,r=Math.min(devicePixelRatio||1,1.75)
 if(!w||!h)return
 if(marks.width!==Math.floor(w*r)||marks.height!==Math.floor(h*r)){
  marks.width=Math.floor(w*r);marks.height=Math.floor(h*r)
 }
 ink.setTransform(r,0,0,r,0,0);ink.clearRect(0,0,w,h)
 if(!started||!signal.camera)return
 if(signal.camera==='clock'){dialFace(w,h);return}
 const t=stateOfSea()
 const span=Math.min(w,h)
 const holding=flight.gate(state.next)
 if(!auto&&holding){
  const width=Math.min(w*.41/26,h*.36/15),u=w*.5,v=h*.46
  const x=u+holding.x*width,y=v-holding.y*width,q=holding.radius*width
  ink.save();ink.strokeStyle='#f5d091a3';ink.lineWidth=1.65
  ink.beginPath();ink.arc(x,y,q,0,2*Math.PI);ink.stroke()
  ink.strokeStyle='#ffda94';ink.lineWidth=3
  ink.beginPath();ink.arc(x,y,q+4,-Math.PI/2,(bounded(0,1,1-(holding.z-state.z)/118)*2-.5)*Math.PI);ink.stroke()
  sigil(u+state.x*width,v-state.y*width,Math.max(6,span*.021),'#ffffdb')
  ink.restore()
 }
 rings=rings.filter(e=>e.at+1460>now)
 for(const e of rings){
  const a=(now-e.at)/1460
  if(a<0)continue
  ink.save();ink.translate(w*e.x,h*e.y);ink.globalAlpha=(1-a)**1.25
  ink.strokeStyle=tones[e.i];ink.lineWidth=1.5
  ink.beginPath();ink.ellipse(0,0,span*(.033+.15*a),span*(.012+.043*a),0,0,7);ink.stroke()
  sigil(0,-a*span*.094,span*(.026-.016*a),tones[e.i],a*.45)
  ink.restore()
 }
 if(signal.sparks||punch){
  const n=signal.sparks
  for(let i=0;i<n;i++)sigil((.23+i*.16)*w,(.27-.08*(i%2))*h,6+1.7*Math.sin(t+i),tones[i])
  if(punch&&t>80&&t<88)sigil(.738*w,.49*h,5+4*Math.sin((t-80)*Math.PI/8),'#fff4d0')
 }
}

function draw(){
 if(!visitor.hidden)return
 const now=performance.now(),t=stateOfSea()
 const effect=boxes.map((x,i)=>bounded(0,1,(x-now)/890)+.05*(presence.show(cast[i],state.tick)?.voices||0))
 const ok=screenArt?.draw(state,signal.camera,card,{
   cover:!started,coverTime:now/1000,reduced:reduced(),respond:effect,image,raAtLens,
   masks:mask,listen:cast.map(s=>!s.asleep),seed:0,auto,opening:openingChoice
 })
 $('fallback').hidden=!!ok||!signal.camera
 if(!ok){
   const id=started?Math.floor(t*10):-1
   if(id!==lastSheet||!started){
    const img=started?picture(t,false):roomImage
    if(lastMessage!==img){$('fallback').style.backgroundImage='url("'+img+'")';lastMessage=img}
    lastSheet=id
   }
 }
 field.style.opacity=ok?'1':'0'
 layer(now)
}
function seek(tick){
 musicalReply=[];virtualTaps=[];heard=[]
 const base=state.tick-state.tick%12000
 const target=base+bounded(0,11999,Math.round(tick))
 if(target<state.tick){
  state=flight.begin()
  while(target-state.tick>72000)state=flight.advance(state,null,72000)
  taps=taps.filter(t=>t<=target);rings=[];boxes=[0,0,0]
 }
 state=flight.advance(state,null,target-state.tick)
 if(cast.some(s=>target<s.at))cast=presence.rewind(cast,target)
 control={x:state.x,y:state.y};keys.clear();bumpUntil=0
 if(target<showBadge)showBadge=0
 lastStep=0;stepDebt=0;lastPaint=-1
 readout();draw();mixTrack(true)
}
const arriving=unpack(location.hash)
if(arriving){
 returned=arriving.notes;localTonic=arriving.colour;punch=arriving.windows
 const greeting=el($('intro'),'p','Over the city   ·   '+[...returned].join('  '),'incoming')
 greeting.setAttribute('role','status')
}
function start(coast=true){
 if(!started&&arriving){
  announce('Those are your bells. Listen for them on the way home.',4.2)
  if(sound)bells.phrase(arriving.notes)
 }
 started=true;paused=false;auto=coast;lastStep=0;reveal();control={x:state.x,y:state.y}
 reflect()
}
function pause(){
 if(!started)return
 paused=!paused;lastStep=0;reflect();reveal()
}
function steer(){
 if(!signal.camera||signal.camera==='clock')return false
 if(!started)start(false)
 if(auto){auto=false;control={x:state.x,y:state.y};reflect()}
 return true
}
function bump(){
 if(!steer())return
 if(paused)pause()
 if(state.lifted>0)return
 bumpSide=state.x<0?-1:1;bumpUntil=state.tick+390
 announce('Keep going. Right to the edge.',1.2)
}
function tune(lens){
 if(!send('see '+lens)){room('That view is resting. You can bring it back below.');return}
 if(!started)start(true)
 if(panel.open)panel.close()
 reveal()
}
function ring(i,x,y){
 const now=performance.now()
 rings=[...rings.slice(-12),{i,x,y,at:now}];boxes[i]=now+890
}
function takeNote(x,y,seat=0){
 const i=bounded(0,2,Math.floor(3*x)), n=notes[i]
 screenArt?.add(state.tick,x,y,i)
 cast=presence.listenFor(cast,state.tick,0,3)
 if(inhouse){
  const beat=state.tick%72000
  if(beat<listened)heard=[]
  listened=beat
  heard=[...heard.filter(v=>v[0]>=beat-1199).slice(-31),[beat,seat,i]]
  const together=hearVoices(beat,heard)
  virtualTaps.push(relay.pitch(n))
  musicalReply=[]
  if(virtualTaps.length===3){
   const style=together?.total>1?'turn':i===0?'home':'echo'
   musicalReply=echoNotes(virtualTaps,style).slice(3).map(row=>({tick:row.tick-120+state.tick,note:row.note}))
   virtualTaps=[]
  }
 }
 trail=(trail+n).slice(-3)
 taps=[...taps.slice(-31),state.tick]
 bells.ping(relay.pitch(n),0,.16,1.97,'key',x*1.3-.65);ring(i,x,y)
 if(trail.length===3){
   returned=trail;localTonic=i
   punch|=(1<<i)
 }
}
function cuePlayback(local){
 while(musicalReply.length&&musicalReply[0].tick<=state.tick){
  const event=musicalReply.shift()
  const i=[62,64,67].indexOf(event.note>=74?event.note-12:event.note)
  if(i<0)continue
  bells.ping(event.note,0,.146,1.7,'key',.48-i*.38)
  ring(i,.27+.23*i,.63)
  screenArt?.add(state.tick,.27+.23*i,.63,i)
 }
 if(local===0){mask=[];rings=[];taps=[];showBadge=0}
 if(!cast[1].asleep&&(local===53*120||local===91*120))cast=presence.listenFor(cast,state.tick,0,1)
 if(!cast[2].asleep&&(local===54*120||local===92*120))cast=presence.listenFor(cast,state.tick,0,2)
 if(local===55*120){reply=returned||trail.padEnd(3,'G');if(!trail&&!returned)reply='DEG'}
 for(const when of [56*120,93*120-60]){
   const d=local-when
   if(d>=0&&d<=138&&d%69===0){
     const a=(returned||reply||'DEG')[d/69]
     const i=notes.indexOf(a)
     if(i>=0){
      const parts=presence.answer(cast[0],state.tick,relay.pitch(a))
      parts.forEach((n,j)=>bells.ping(n,j*.031,[.096,.048,.05,.046][j],2.3,'key',(i-1)*.24+j*.07))
      if(parts.length)ring(i,.38+i*.098,.613)
     }
   }
 }
}
function tick(){
 const old=state
 if(keys.size&&!auto){
  const k=(a,b)=>Number(keys.has(a)||keys.has(b))
  control.x=bounded(-26,26,control.x+.31*(k('ArrowRight','d')-k('ArrowLeft','a')))
  control.y=bounded(-15,15,control.y+.255*(k('ArrowUp','w')-k('ArrowDown','s')))
 }
 const active=state.tick<bumpUntil
 const input=active?{x:26*bumpSide,y:8,boost:true}:auto?null:{...control,boost:keys.has('Shift')}
 state=flight.step(state,input)
 cuePlayback(state.tick%12000)
 if(state.springs>old.springs){
  totalJumps++;bells.lift();announce('00   ·   Above the glass',2.2)
  bumpUntil=0;control={x:0,y:5};showBadge=state.tick+520
 }
 if(!auto&&state.hits>old.hits){
  bells.ring(state.next-1);totalLights++
  if(totalLights===3)announce('There’s a letter for you in the library.',2.7)
 }
}
function advance(now){
 if(dismiss&&now>dismiss){$('flash').classList.remove('visible');dismiss=0}
 const play=running(),elapsed=lastStep?(now-lastStep):0
 lastStep=now
 if(play){
  stepDebt+=Math.min(2500,Math.max(0,elapsed))*.12
  while(stepDebt>=1){tick();stepDebt--}
  if(state.tick>=72000*10){
   state=flight.advance(flight.begin(),null,state.tick%72000)
   screenArt?.reset();bumpUntil=0;cast=presence.begin()
  }
  mixTrack()
  if(now-lastInput>2580&&signal.camera&&thumb===null)$('set').classList.add('quiet')
 }
 const due=play?1000/(reduced()?24:60):!started&&!reduced()&&!panel.open?1000/12:Infinity
 if(now-lastPaint+.65>=due||lastPaint===-1){
  readout();draw();lastPaint=now
 }
 requestAnimationFrame(advance)
}
function position(e){
 const r=field.getBoundingClientRect(),x=bounded(0,1,(e.clientX-r.left)/r.width),y=bounded(0,1,(e.clientY-r.top)/r.height)
 return [x,y]
}
function point(x,y){
 const w=field.clientWidth,h=field.clientHeight,unit=Math.min(w*.41/26,h*.36/15)
 control.x=bounded(-26,26,((x-.5)*w)/unit)
 control.y=bounded(-15,15,((.46-y)*h)/unit)
}
let startPoint=null
field.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return
 if(!started){sound=bells.on(true);start(true);return}
 if(paused||!signal.camera||signal.camera==='clock')return
 thumb=e.pointerId;field.setPointerCapture(thumb)
 const [x,y]=position(e)
 startPoint=[x,y]
 if(auto)takeNote(x,y)
 else point(x,y)
})
field.addEventListener('pointermove',e=>{
 if(e.pointerId!==thumb||!startPoint)return
 const [x,y]=position(e)
 if(auto&&Math.hypot(x-startPoint[0],y-startPoint[1])<.025)return
 if(steer())point(x,y)
})
field.addEventListener('lostpointercapture',()=>{thumb=null;startPoint=null})
window.addEventListener('blur',()=>keys.clear())
document.addEventListener('visibilitychange',()=>{lastStep=0;keys.clear();mixTrack(true)})
for(const evt of ['pointerdown','pointermove','keydown','focusin'])window.addEventListener(evt,reveal,{passive:true,capture:true})
window.addEventListener('keydown',e=>{
 if(panel.open||!visitor.hidden||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT')return
 const k=e.key
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','a','w','s','d','Shift'].includes(k)){
  if(steer()){keys.add(k);e.preventDefault()}return
 }
 if(e.repeat)return
 if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(started)pause();else $('play').click()}
 if(k==='g')guide()
 if(k==='b')bump()
 if(k==='f')$('max').click()
 if(k==='m')$('sound').click()
 if(k==='l')tune(lastLens)
 if(['1','2','3'].includes(k))tune(lenses[Number(k)-1])
 if(['j','k',';'].includes(k)&&running())takeNote((['j','k',';'].indexOf(k)+.5)/3,.692)
})
window.addEventListener('keyup',e=>keys.delete(e.key))
window.addEventListener('resize',draw)
act($('play'),()=>{sound=bells.on(true);start(true)})
act($('ride'),()=>{sound=bells.on(false);start(true)})
act($('pause'),pause)
act($('coast'),()=>{if(auto)steer();else{auto=true;bumpUntil=0;reflect()}})
act($('rise'),bump)
act($('sound'),()=>{sound=bells.on(!sound);if(sound&&!started)bells.ping(69,0,.075);reflect()})
act($('cc'),()=>{captions=!captions;$('cc').setAttribute('aria-pressed',String(captions));readout()})
act($('max'),async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{announce('Use the full-screen option in your browser.')}
})
const scrubDone=()=>{if(held){held=false;lastStep=0;mixTrack(true);reveal()}}
$('reel').addEventListener('pointerdown',()=>{held=true;bells.stop()})
$('reel').addEventListener('input',e=>{reveal();seek(Number(e.target.value))})
for(const evt of ['change','blur'])$('reel').addEventListener(evt,scrubDone)
for(const evt of ['pointerup','pointercancel'])window.addEventListener(evt,scrubDone)
for(const item of document.querySelectorAll('[data-lens]'))act(item,()=>tune(item.dataset.lens))
function openPage(title,onGuide=false){
  held=false;bells.stop();lastStep=0;keys.clear();page.replaceChildren();pageName=title;text('caption',title);
  $('back').hidden=onGuide;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
function item(no,label,desc,fn){
  const row=b(page,'',fn,'card');el(row,'span',no);
  const text=el(row,'div',label);el(text,'small',desc);el(row,'i','›')
}

function guide(){
 if(onBack){onBack();onBack=null}
 openPage('Channels',true)
 const d=dial.dial(state.tick)
 p('Lantern Bay   ·   Day '+d.day+'   ·   '+d.time+(started?'   /   Your place is saved.':''),'note')
 item('01','The Night Ferry','Come aboard   ·   1 min 40 sec',()=>tune('sky'))
 item('11','Skybreak','Chai vs Mei   ·   Two-player aerial duel',()=>window.open('./bell.html','_blank','noopener,noreferrer'))
 item('02','Skipstones','Play across the water with Chai',()=>visit('skip'))
 item('03','Afterlight','Walk a memory. Make another ending.',()=>visit('memory'))
 item('04','Three windows','Sing the lights back on',lights)
 item('05','Projection booth','Rewind, switch seats or change shape',booth)
 item('06','In this room','Pass the controls and vote together',room)
 item('07','The lamp room','Stories, stamps and a letter for a friend',library)
 item('08','Guest pass','Fold a little visitor. Bring your own moon.',visitors)
 item('09','Help with rehearsal','Lend this device a moment',rehearse)
 item('10','How to play','Keys, privacy and credits',help)
 item('12','Behind the picture','What changed   ·   Help make the next show',workshop)
 if($('station'))page.append($('station').content.cloneNode(true))
 if(started)b(page,'Return to the beginning',reset)
}
function workshop(){
 openPage('Behind the picture')
 head('First public rehearsal  ·  0.2')
 p('Two players can fly over the harbor as Chai and Mei. Rush at the same time and you’ll spend from one reserve. Guard together to light the city.')
 p('Our first fight felt too small. We left the platform behind. Chain three hits, launch your rival over the water and chase her.')
 head('Try an experiment')
 p('Play one round. Trade places. Which move felt different on the other side? A single example helps. Keep names, photos and private messages out of public reports.')
 const row=group()
 for(const [label,path] of [['See changes','/commits/main/'],['Build a channel','/blob/main/CONTRIBUTING.md'],['Report a problem','/issues/new/choose']]){
  const a=el(row,'a',label,'outbound');a.href='https://github.com/DrealR/interdimensional-cable'+path;a.target='_blank';a.rel='noopener noreferrer'
 }
 p('These links open GitHub in a new tab. Nothing here submits a report for you.','note')
}
function goto(s){
 if(!signal.seats.includes('sky'))send('return sky')
 if(signal.camera!=='sky')send('see sky')
 start(true);seek(s*120);panel.close();reveal()
}
function booth(){
 openPage('Projection booth')
 head('Where shall we start?')
 const tray=group()
 for(const [s,title] of [[0,'Tuning in'],[12,'At the rail'],[22,'A question'],[26,'Brass'],[36,'The long way'],[54,'Listen'],[73,'The fare'],[91,'Home']]){
  b(tray,timeCode(s)+'   '+title,()=>goto(s))
 }
 head('What was on the television?')
 const choices=group()
 for(const [next,label] of [['room','My room'],['snow','Static'],['wake','Wake up'],['auto','Surprise me']]){
  const bt=b(choices,label,()=>{openingChoice=next;goto(0)})
  bt.setAttribute('aria-pressed',String(openingChoice===next))
 }
 head('A different seat')
 const views=group()
 for(const key of lenses)b(views,labels[key],()=>tune(key))
 head('What will Chai wear?')
 p('Try a new shape in the same gesture. She still knows the way home.','note')
 const bodies=group()
 for(const [key,name] of [['brass','Clockwork'],['moth','Wings'],['knit','Winter coat']]){
  b(bodies,name,()=>{
    const now=state.tick%12000, to=now<13*120||now>75*120?14*120:now
    mask=[...mask.filter(r=>r[0]<to).slice(-10),[to,0,key]]
    goto(to/120)
  })
 }
 b(page,'Use the original costumes',()=>{mask=[];booth()})
 if(started)p('Jumping to a shot puts the ferry back on its route. Your letters stay in the lamp room.','note')
}
let historyOfLights=[],whichVillage=0
function lights(message=''){
 openPage('Three windows')
 const board=village(whichVillage,historyOfLights)
 p('“They left the lights off for the moon,” said Mei. “Can we sing them back on?”')
 const panes=el(page,'div','','panes')
 for(let i=0;i<3;i++){
  const pane=el(panes,'div',board.windows[i]?'✦':i===board.lit?'·':'','pane')
  if(board.windows[i])pane.classList.add('lit')
  if(i===board.lit)pane.classList.add('listening')
 }
 if(!board.complete){
   const call=board.calls[board.lit],row=group()
   p('Window '+(board.lit+1)+' of 3    ·    '+call.slice(0,board.step).padEnd(3,'–').split('').join('  '),'notation')
   const press=a=>{
    if(historyOfLights.length>115){
      historyOfLights=board.calls.slice(0,board.lit).join('').split('').concat(call.slice(0,board.step).split(''))
    }
    historyOfLights.push(a)
    if(a==='listen'){
      if(!sound){sound=bells.on(true);reflect()}
      bells.phrase(call)
    }else if(notes.includes(a)){
      takeNote((notes.indexOf(a)+.5)/3,.7)
      if(village(whichVillage,historyOfLights).lit>board.lit){punch|=1<<board.lit;bells.ping(81,.17,.091)}
    }
    lights(a==='listen'?'Mei played '+call.split('').join(' · ')+'.':a==='hint'?'Try '+call[board.step]+' next.':'')
   }
   for(const n of notes)b(row,n,()=>press(n),'noteKey')
   const opts=group()
   b(opts,sound?'Listen again':'Listen with sound',()=>press('listen'))
   b(opts,'A small hint',()=>press('hint'))
   p(message||'Repeat the three notes. You can always ask Mei to play it again.','note')
 }else{
   p('A window opens. “Could you keep it down?” a voice whispers. “We just got the moon to sleep.”')
   b(page,'Back aboard',()=>goto(54),'primary')
   b(page,'A different street',()=>{historyOfLights=[];whichVillage=(whichVillage+7)%27;lights()})
 }
}
function postOffice(){
 head('A song for another shore')
 const mine=relay.send(returned||'DEG',localTonic,punch)
 p('Pass this little code to someone else. Only the three notes, colour and window lights travel with it.','note')
 const label=el(page,'label','Your postcard')
 const mail=el(label,'input','')
 mail.value=mine;mail.readOnly=true;mail.addEventListener('focus',()=>mail.select())
 const incoming=el(el(page,'label','A postcard from a friend'),'input','')
 incoming.placeholder='C1-DEG-13-33';incoming.maxLength=24
 const status=p('','note')
 b(page,'Play their card',()=>{
  const other=relay.read(incoming.value)
  if(!other){status.textContent='Check the letters and numbers. Nothing came through.';return}
  if(!sound){sound=bells.on(true);reflect()}
  bells.phrase(other.notes);const next=relay.answer(incoming.value,other.notes)
  const replyCard=relay.read(next)
  returned=replyCard.notes;punch|=replyCard.windows;localTonic=replyCard.colour
  bells.phrase(returned,12,1.35);mail.value=relay.send(returned,localTonic,punch)
  status.textContent=other.notes+' came in. '+returned+' went back. Your postcard is ready.'
 })
}
function room(result=''){
  openPage('Room');
  p('Pass this device around. Up to three local votes choose the next view. A tie goes to the first vote among the leaders.');
  p('Now showing · '+(labels[signal.camera]||'Resting')+'   /   '+signal.votes.length+' of 3 votes','note');
  if(result)p(result,'note');
  const row=group();
  for(const a of lenses)b(row,labels[a],()=>{send('vote '+a);room('Waiting for the cut.')}).disabled=!signal.listening||!signal.seats.includes(a)||signal.votes.length===3;
  b(page,'Change channel',()=>{send('cut');if(!started)start(true);panel.close();announce('Now showing · '+(labels[signal.camera]||'Resting'))},'primary');
  const input=el(page,'input','');input.placeholder='!sky   !guide   !clock   !light';input.maxLength=16;input.setAttribute('aria-label','Local chat cue');
  function submit(){
    const command=channel.cue(input.value);
    const ok=!!command&&signal.listening&&send(command);
    input.value='';room(ok?(command==='glow'?'A light joined the sky.':'Vote added.'):'No vote taken. Check the cue, open seats and room size.')
  }
  input.onkeydown=e=>{if(e.key==='Enter')submit()};
  b(page,'Try a cue here',submit);
  const controls=group();
  b(controls,signal.listening?'Mute votes':'Allow votes',()=>{send(signal.listening?'quiet':'listen');room()});
  b(controls,signal.sparks===3?'Clear lights':'Light a spark',()=>{send(signal.sparks===3?'clear':'glow');room(signal.sparks+' lights in the sky.')});
  head('The night shift')
  p('A visitor can add a harmony. The work continues even when the room is quiet.','note')
  for(const s of cast){
    const now=presence.show(s,state.tick)
    p(now.name+' · '+now.duty+'. Currently '+now.play+'.')
    b(page,s.asleep?'Offer a part to '+s.name:'Give '+s.name+' a rest',()=>{
     cast=presence.rest(cast,state.tick,s.id,!s.asleep);room('The ferry stays on course.')
    })
  }
  head('Keep a seat');
  p('Anyone can rest. A light is a thank you. A camera can come back even if no one is watching.');
  for(const a of lenses){
    const active=signal.seats.includes(a);
    b(page,(active?'Rest ':'Return ')+labels[a],()=>{send((active?'rest ':'return ')+a);room()})
  }
}
function library(){
  openPage('Library');
  p('This shelf grows with one flight. You always have a page to read.');
  head('I · Lost and found');
  p('We thought you were sending us a map. Then we found out you were telling each other bedtime stories. We got here anyway. Thank you.');
  p('— A letter found in the lamp room','note');
  if(totalLights>0){
    head('II · The night post');
    p('The boy put a lamp on his windowsill. The captain put a lamp on her boat. Between them there was just enough light to find the way to work.');
  }else p('Press Steer and guide your star into a ring to find the next page.','note');
  if(totalLights>=3){
    head('III · The harbor');
    p('On the third trip he fell asleep. The captain brought the light back. She set it on the sill so he could wake up late.');
  }else p('Bring three lights home to read the third page.','note');
  if(totalJumps){
    head('00 · An extra floor');
    p('Someone pencilled a line through the edge of our map. On the other side of the glass was a dance floor. We had been standing against it for years.')
  }else p('The last shelf is above the glass. Try the edge of the screen.','note');
  postOffice();head("Your way home");p('At '+timeCode(stateOfSea())+' · '+totalLights+' lights · '+totalJumps+' jumps. Only this tab knows this trail.');
  b(page,'Return to the water',()=>{if(!signal.seats.includes('sky'))send('return sky');tune('sky')})
}
function select(label,values,selected){
  const field=el(page,'label',label),sel=el(field,'select','');
  for(const a of values){const o=el(sel,'option',a);o.value=a}
  sel.value=selected;return sel
}
function visitors(message=''){
  openPage('Guest pass');
  p('Give a paper visitor a callsign and a view. This is a costume for the flight. It carries no account, private thoughts or executable code.');
  if(message)p(message,'note');
  const name=el(el(page,'label','Callsign · use a made-up name'),'input','');
  name.maxLength=20;name.value=card.name;name.autocomplete='off';
  const shape=select('Wings',['glider','kite','star'],card.shape);
  const light=select('Signal',['apricot','lagoon','orchid'],card.light);
  const view=select('Seat',lenses,card.view);
  function use(next){
    if(!next){visitors('Try 1–20 letters with optional spaces or hyphens. Check the card fields.');return}
    card=next;
    if(!signal.seats.includes(card.view))send('return '+card.view);
    tune(card.view);draw();announce(card.name+' is on board.')
  }
  b(page,'Fly with this guest',()=>use(channel.guest(JSON.stringify({version:1,name:name.value.trim(),shape:shape.value,light:light.value,view:view.value}))),'primary');
  head('A pocket moon');
  p('Turn one photo into the moon. It stays in this tab and never goes in the card. Choose something you have permission to show.');
  const file=el(page,'input','');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.setAttribute('aria-label','Choose a local photo');
  file.onchange=async()=>{
    const f=file.files[0];if(!f)return;
    if(f.size>5000000||!['image/png','image/jpeg','image/webp'].includes(f.type)){visitors('Choose a JPEG, PNG or WebP under 5 MB.');return}
    const u=URL.createObjectURL(f),ticket=++chosen;
    try{
      const i=new Image();i.src=u;await i.decode();if(ticket!==chosen)return;
      if(i.width*i.height>20000000)throw Error();
      const tile=document.createElement('canvas');tile.width=tile.height=512;
      const r=Math.min(i.width,i.height);
      tile.getContext('2d').drawImage(i,(i.width-r)/2,(i.height-r)/2,r,r,0,0,512,512);
      image=tile;draw();panel.close();announce('Your moon is up.')
    }catch{if(ticket===chosen)visitors('This image could not be opened. Try a smaller photo.')}
    finally{URL.revokeObjectURL(u);file.value=''}
  };
  if(image)b(page,'Forget my photo',()=>{image=null;chosen++;draw();visitors('Your photo is gone.')});
  head('Trade a card');
  p('The current card contains only the five fields below. Paste a different card here to meet a visitor.');
  const code=el(page,'textarea','');code.maxLength=384;code.setAttribute('aria-label','Guest card JSON');code.value=JSON.stringify(card);
  b(page,'Read this card',()=>use(channel.guest(code.value)))
}

function visit(kind){
 if(!visitor.hidden)return
 if(panel.open)panel.close()
 bells.stop();keys.clear();held=false;lastStep=0
 visitor.hidden=false;$('set').inert=true
 const deck=el(visitor,'div','','passage')
 const bar=el(deck,'div','','pilothouse')
 const exit=b(bar,'‹   Ferry',()=>leaveGuest())
 const tv=el(bar,'canvas','','pilotGlass')
 tv.width=208;tv.height=117
 const status=el(bar,'span','Calling across the water…','status')
 status.setAttribute('role','status')
 let turn=false,link=null,glowTime=0,frameId=0,animation=0
 const speak=s=>{status.textContent=s}
 const autoPlay=b(bar,'Let Chai play',()=>{
  if(cast[0].asleep){speak('Chai is resting.');return}
  if(link?.play(!turn)){setTurn(!turn);speak(turn?'Chai takes one phrase.':'Your turn.')}
 })
 function setTurn(a){
   turn=a;autoPlay.disabled=cast[0].asleep
   autoPlay.textContent=turn?'Stop Chai':cast[0].asleep?'Chai rests':'Let Chai play'
   autoPlay.setAttribute('aria-pressed',String(turn))
 }
 autoPlay.disabled=true
 const volume=b(bar,sound?'Mute':'Sound',()=>{sound=bells.on(!sound);volume.textContent=sound?'Mute':'Sound';reflect()})
 const hole=el(deck,'div','','slot')
 const ctx=tv.getContext('2d')
 const at=flight.advance(flight.begin(),null,16*120)
 const fallback=new Image();fallback.src=picture(16,false)
 function mini(now){
  if(visitor.hidden)return
  if(now-glowTime>(reduced()?300:125)){
   let effects=boxes.map(x=>bounded(0,1,(x-now)/890))
   if(screenArt?.draw({...at,tick:16*120+Math.floor(now*.12)%229},'sky',card,{respond:effects,reduced:reduced(),auto:true,listen:cast.map(s=>!s.asleep)})){
    ctx.drawImage(field,0,0,tv.width,tv.height)
   }else if(fallback.naturalWidth)ctx.drawImage(fallback,0,0,tv.width,tv.height)
   glowTime=now
  }
  frameId=requestAnimationFrame(mini)
 }
 const events=new AbortController()
 function close(){
  if(visitor.hidden)return
  events.abort();link?.detach();cancelAnimationFrame(frameId)
  clearTimeout(animation);visitor.hidden=true;visitor.replaceChildren();$('set').inert=false
  leaveGuest=null;lastStep=0;lastPaint=-1;reveal();reflect();mixTrack(true)
  $('menu').focus({preventScroll:true})
 }
 leaveGuest=close
 try{
  link=otherShore({mount:hole,html:guestPage,kind,guest:document.documentElement.dataset.guest,
   ready:setTurn,status:speak,trigger:(lane,byChai)=>{
    const now=performance.now()
    if(byChai&&cast[0].asleep)return
    boxes[lane]=now+890
    if(byChai){
     bells.ping(relay.pitch(notes[lane])+12,0,.11,1.88)
     speak('Chai   ·   '+notes[lane])
    }else{
     takeNote((lane+.5)/3,.65)
     speak('You   ·   '+notes[lane])
    }
    tv.classList.add('bright');clearTimeout(animation)
    animation=setTimeout(()=>tv.classList.remove('bright'),350)
   }})
 }catch{speak('This shore could not be opened.')}
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()},{signal:events.signal})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){link?.play(false);setTurn(false)}},{signal:events.signal})
 frameId=requestAnimationFrame(mini);exit.focus({preventScroll:true})
}
function help(){
 openPage('How to play')
 p('Tap Tune in. Let the picture come to you. Three lights along the hull answer low, middle and high notes.')
 head('Give the girls a tune')
 p('Tap the left, middle and right of the water, or press J, K and the semicolon key. At 0:56 and 1:32 they play your last three notes back. A quiet room gets their song.')
 head('Fly')
 p('Choose Steer. Drag or use the arrow keys or WASD. Hold Shift for speed. Go all the way to either edge for a surprise. B helps with the jump.')
 p('Space pauses. Use 1, 2 or 3 for Ferry, Pilot and Time. L goes back to your previous view. G opens Channels, M changes sound and F goes full screen.')
 head('Leave a light')
 p('Three windows has a listening game. The lamp room lets you send a short tune to a friend. Visit the other shore and let Chai show you one phrase at a time.')
 head('This window')
 p('No camera, microphone, sign-in or purchase. Looks toward you are animated. The crew follows local rules. Settings and play live in this tab until you reload. Bring your own photo only if you have permission to show it.','note')
 p('Interdimensional Cable   ·   A night ferry by DrealR and friends. Built with Three.js.','note')
}
function reset(){
 screenArt?.reset();state=flight.begin();log=[];signal=tuning.tune([]);cast=presence.begin()
 trail=reply=returned='';mask=[];rings=[];taps=[];boxes=[0,0,0];showBadge=0;bumpUntil=0
 keys.clear();control={x:0,y:0};stepDebt=0;start(true);panel.close();seek(0)
}
function rehearse(){
 openPage('Help with rehearsal')
 p('Let this device fly a few short crossings. We compare how the same route lands when the picture runs at different speeds.')
 p('One local test at a time. No uploads, accounts or payment. Leave this page or hide this tab to stop.','note')
 const amount=select('Maximum replays',['1','4','12'],'4')
 const report=p('Ready when you are.','note');report.setAttribute('role','status')
 let alarm=0,amountDone=0,checks=0,cancelled=false
 const go=b(page,'Start the rehearsal',()=>{
  cancelled=false;go.disabled=amount.disabled=true;stop.disabled=false
  amountDone=0;checks=0
  const n=Number(amount.value)
  function next(){
   if(cancelled||document.hidden||!panel.open||!report.isConnected)return quit()
   const ticks=3600+amountDone*37
   const a=flight.advance(flight.begin(),null,ticks)
   let v=flight.begin()
   for(let j=0;j<ticks;j+=5)v=flight.advance(v,null,Math.min(5,ticks-j))
   if(a.hits!==v.hits||a.next!==v.next||a.z!==v.z||a.x!==v.x||a.y!==v.y){
    quit();report.textContent='Found a different landing on replay '+(amountDone+1)+'.';return
   }
   amountDone++;checks+=a.next
   report.textContent=amountDone+' of '+n+' crossings   ·   '+checks+' gates checked.'
   if(amountDone===n){
    quit();report.textContent=amountDone+' crossings completed. All '+checks+' gates matched at 24 and 120 frames per second.';return
   }
   alarm=setTimeout(next,120)
  }
  alarm=setTimeout(next,50)
 },'primary')
 function quit(){
  cancelled=true;clearTimeout(alarm);stop.disabled=true;go.disabled=amount.disabled=false
  report.textContent='Stopped after '+amountDone+' crossings.'
 }
 const stop=b(page,'Stop',quit);stop.disabled=true
 function leave(){if(document.hidden)quit()}
 document.addEventListener('visibilitychange',leave)
 onBack=()=>{quit();document.removeEventListener('visibilitychange',leave)}
}
act($('menu'),guide)
act($('back'),guide)
act($('close'),()=>panel.close())
panel.addEventListener('close',()=>{
 if(onBack){onBack();onBack=null}
 lastStep=0;lastPaint=-1;reveal();mixTrack(true);draw()
})
try{screenArt=cinema(field,{onReady:draw,onError:draw})}catch{screenArt=null}
reflect();requestAnimationFrame(advance)
if(inhouse){
 window.stageDoor={
  ready:true,get clock(){return state.tick},
  receive(token){
   if(!token||typeof token.notes!=='string'||!(/^[DEG]{3}$/).test(token.notes))return false
   returned=token.notes;localTonic=token.colour;punch=token.windows
   musicalReply=echoNotes([...returned].map(relay.pitch),'turn').map(e=>({tick:state.tick+105+e.tick,note:e.note}))
   return true
  },
  start(){start(true);seek(0);send('see sky')},
  freeze(hold){suspended=hold;keys.clear();lastStep=0;lastPaint=-1;if(hold){bells.stop();bells.on(false)}},
  audio(on){sound=bells.on(on);mixTrack(true);reflect()},
  cancel(){keys.clear();auto=true;control={x:state.x,y:state.y}},
  play(action,who){if(action==='rush'){bump();return true}
   const lane=['strike','rise','pulse'].indexOf(action)
   if(lane>=0){takeNote((lane+.5)/3,.68,who);return true}
   return false}
 }
}
