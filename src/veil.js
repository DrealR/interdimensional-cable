import {spell,destination,itinerary} from './spells.mjs'
import {casting,hearing} from './casting.mjs'
import {drawWater,drawDragon} from './current.mjs'
import {trails,wingbeat} from './wingbeat.mjs'
import {callMoves,forecaster,handoff} from './foresight.mjs'
import {airSong,echoGame,keyBell,banks} from './echo-game.mjs'
import {reading} from './reading.mjs'
import {invite} from './invitation.mjs'
import {read,pitch} from './relay.mjs'
import {movement,expose,reduceScene,duration as showLength} from './spark.mjs'
import {instrument} from './music.mjs'
const $=id=>document.getElementById(id), body=document.body
const reels=JSON.parse($('reels').textContent)
$('reels').remove()
const city=!!reels.city
const groups={city:'city',twins:'city',mechs:'city',fight:'duel',spar:'duel',watch:'duel',stones:'shore',memory:'shore',ferry:'ferry'}
const chapters={
 city:['Breakwater','WASD to steer  ·  Q to rise  ·  /  Fly together or New here'],
 twins:['One sky, two pilots','WASD + Q   /   Arrows + ]     ·    Type / to speak'],
 mechs:['Across the quay','Space against Return   ·   / for spells'],
 fight:['Chai & Mei','WASD + F, G, H, R   /   Arrows + K, L, ;, I'],
 spar:['Go with Chai','H to rush   ·   Hold F to strike   ·   G to guard'],
 watch:['Above the harbor','Press / and say “let’s fight” to take the controls'],
 ferry:['The night ferry','Touch the water to play   ·   / to say “change the channel”'],
 stones:['Skipping stones','D, E and G carry three small songs home'],
 memory:['Afterlight','Play your own way through a memory']
}
const keymap={
 city:['Pilot one','WASD to steer. Q to rise, C to dive. Hold Left Shift for speed. 1 to drive, 2 to walk and 3 to fly. Drag to orbit.','Type “fly together” to bring in a second pilot. “City duel” starts a timed fight.'],
 twins:['Two pilots','WASD, Q and C for the first pilot. Arrows, ] to rise and [ to dive for the second. Press N to change the view.','First pilot uses Left Shift to boost, 1, 2 and 3 to change form. Second pilot uses backslash and 8. Say “city duel” to start a timed fight.'],
 mechs:['City duel','WASD to steer. Q and C to climb or dive. Space strikes, E guards, 5 fires a beam.','Pilot two uses arrows, ] and [ for height. Return strikes, Right Shift guards, semicolon fires a beam.'],
 fight:['Chai & Mei','Chai flies with WASD. Hold F for a combo. G guards, H rushes, R fires a pulse.','Mei flies with arrows. K strikes, L guards, semicolon rushes, I fires a pulse. One controller takes Mei. Both guards restore shared light.'],
 ferry:['The night ferry','Drag to steer. Tap the water to play a note. Change your seat with 1, 2 or 3.','Z X C or J K L play D E G. Try “our song” to hear the call again, then answer alone or together.'],
 shore:['Play the water','Choose a note using D, E or G. Follow the lit stones or make a different path.','In Afterlight, go back a step and choose another note. Your old path stays visible.']
}
const stage=$('scene'),say=$('say'),desk=$('listen'),charge=$('charge')
const effects=$('found'),ctx=effects.getContext('2d'),cut=$('between')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const vote=casting(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const cardName=x=>chapters[x]?.[0]||'Home'
const paired=x=>['twins','mechs','fight'].includes(x)
let live=null,retained=null,entry=city?'city':'ferry',speaking=0,previous='',busy=false,muted=false
let paused=false,sceneShown=false,instructions=false,turn=0,flashTimer=0,cardTimer=0,idleTimer=0,delta=0,fxAt=-1,elapsed=0,spoken=0
const cues=callMoves(),pace=forecaster(),tone=instrument(),theme=$('houseTheme')
let lastTick=0,motion=0,balance=0,shared=false,dragons=false,trace=null,transition=null
let lastGift=null,awake=false,speakingAt=0,launching=false
const library=$('library')
const reader=reading(library,()=>{reader.close();touch();update()})
function readHere(){
 if(busy||ticket?.open||library.open||showTime!==null)return
 if(vote.read().choices.length){answer('Choose whether to stay or go first.');return}
 hideDesk();reader.open(live?.id||entry);update()
}
const ticket=$('passage')
function returnTicket(){
 booklet.stop()
 if(ticket.open)ticket.close()
 touch();update()
}
const booklet=invite($('arrival'),{city,leave:returnTicket,audio:$('announcement'),enter:()=>{
 returnTicket();handle(city?'fly together':'let’s fight',speaking)
}})
ticket.addEventListener('cancel',e=>{e.preventDefault();returnTicket()})
function showPass(){
 if(busy||ticket.open)return
 if(vote.read().choices.length){answer('Decide where to go first, or say “stay”.');return}
 hideDesk();ticket.showModal();ticket.scrollTop=0;booklet.open();update()
}
function notesFor(action){
 if(muted||document.hidden||!awake)return
 const tune=({agree:[67,71,74],deny:[69,64],start:[50,62,69],cross:[62,64,67],light:[74,76,79]})[action]||[]
 tune.forEach((n,i)=>tone.ping(n,.096*i,.075,1.4,'key',i*.2-.2))
}
function themeState(){
 if(!theme)return
 if(library.open||ticket.open||muted||document.hidden||!awake){theme.pause();return}
 if(theme.paused&&!launching){
  launching=true
  theme.play().catch(()=>{awake=false}).finally(()=>{launching=false})
 }
}
function wakeSound(){
 if(muted||document.hidden)return
 if(!awake){tone.on(true);awake=true}
 themeState()
}
let imprint=null,showTime=null,noted=0
function shape(){
 if(!live||busy||vote.read().choices.length){answer('Finish the crossing first.');return}
 if(groups[live.id]==='city'||groups[live.id]==='duel')souvenir()
 if(!imprint){answer('Fly or rush through the sky first, then try “shape your light”.');return}
 hideDesk();showTime=0;noted=0;fxAt=-1;update();body.classList.add('tracing')
}
function endTrace(){
 if(showTime===null)return
 showTime=null;body.classList.remove('tracing');touch();update()
}
function showTrace(dt){
 if(showTime===null||document.hidden)return
 showTime+=dt
 if(showTime>=showLength){endTrace();return}
 reduceScene(ctx,innerWidth,innerHeight,imprint,showTime,reduced.matches);dirty=true
 const count=expose(showTime).notes
 while(noted<count){
   if(awake&&!muted&&imprint.notes)tone.ping(pitch(imprint.notes[noted]),0,.16,1.9,'key',(noted-1)*.32)
   noted++
 }
}
let challenge=null,melody=null,echoAge=0,offered=false,source='',lastSource=''
const puzzle=$('riddle')
function beginSong(token,kind){
 if(!token||!live?.door.receive?.(token))return false
 melody=token;source=kind
 challenge=echoGame(token.notes);echoAge=0;offered=!!challenge
 puzzle.hidden=true
 return true
}
function showKeys(){
 if(!challenge||!offered)return
 const {song,count}=challenge.read()
 $('introduction').classList.remove('visible');$('whisper').classList.remove('visible')
 puzzle.hidden=false
 $('echo-line').textContent=(count?'Keep going':source==='flight'?'Play your flight':source==='sky'?'Play your duel':'Play it back')+'   ·   '+[...song].map((s,i)=>i<count?'✓':s).join('   ')
 for(const b of $('echo-keys').querySelectorAll('button'))b.toggleAttribute('data-next',b.dataset.note===song[count])
}
function hushKeys(){
 puzzle.hidden=true;offered=false
 if(live&&onstage())focusScene()
}
function playBell(i,j){
 if(!onstage()||live?.id!=='ferry'||!live.door.play?.(['strike','rise','pulse'][j],i))return
 if(!offered||!challenge)return
 const r=challenge.play(i,j)
 if(!r)return
 echoAge=4000
 if(!r.done){showKeys();return}
 hushKeys()
 if(!reduced.matches)effectsStart(false)
 word(r.together?'Two hands. One song.':'There’s room for one more.',3200)
}
function advanceSong(dt){
 if(!onstage()||live?.id!=='ferry'||!offered)return
 echoAge+=dt
 if(echoAge>=19000){hushKeys();return}
 if(echoAge>3500&&puzzle.hidden)showKeys()
}
for(const [seat,bank] of banks.entries()){
 const group=document.createElement('span')
 for(const [i,k] of [...bank].entries()){
  const b=option(group,k,()=>playBell(seat,i))
  const n=document.createElement('small')
  n.textContent=b.dataset.note='DEG'[i]
  b.append(n);b.setAttribute('aria-label','Pilot '+(seat+1)+', note '+n.textContent+', key '+k)
 }
 $('echo-keys').append(group)
}
$('echo-hide').onclick=hushKeys
function souvenir(){
 let v=null
 try{v=live?.door.gift?.()}catch{}
 if(!v)return
 const shape=trails(v.moves)
 if(shape)trace=shape
 const token=read(v.code)
 const image=movement(v.moves,token?.notes)
 if(image)imprint=image
 if(token){lastGift=token;lastSource='sky'}
 else if(groups[live?.id]==='city'&&shape){
  const notes=airSong(shape)
  if(notes){lastGift={notes,colour:1,windows:3};lastSource='flight'}
 }
}
function onstage(){return !library.open&&showTime===null&&!ticket.open&&!busy&&desk.hidden&&charge.hidden&&!paused&&!document.hidden}
function word(line,delay=2600){
 clearTimeout(flashTimer)
 $('introduction').classList.remove('visible')
 $('whisper').textContent=line
 $('whisper').classList.add('visible')
 flashTimer=setTimeout(()=>$('whisper').classList.remove('visible'),delay)
}
function intro(id){
 $('chapter').textContent=cardName(id)
 $('lead').textContent=chapters[id][1]
 $('introduction').classList.add('visible')
 clearTimeout(cardTimer);cardTimer=setTimeout(()=>$('introduction').classList.remove('visible'),sceneShown?3300:6500)
 sceneShown=true
}
function focusScene(){
 if(!live||!desk.hidden)return
 const doc=live.el.contentDocument
 live.el.contentWindow.focus()
 ;(doc.getElementById('world')||doc.getElementById('field')||doc.body).focus?.({preventScroll:true})
}
function update(){
 const on=onstage()
 themeState()
 if(live){
  if(live.active!==on){
   live.active=on
   live.door.freeze(!on)
   live.door.audio(on&&!muted)
  }
  live.el.inert=!on
 }
 body.classList.toggle('hearing',!desk.hidden)
 body.classList.toggle('offstage',busy||!charge.hidden)
 if(on)focusScene()
}
function touch(){
 if(body.classList.contains('idle'))body.classList.remove('idle')
 clearTimeout(idleTimer)
 idleTimer=setTimeout(()=>body.classList.add('idle'),2800)
}
const readyScene=async(id,cycle)=>{
 const group=groups[id]
 if(!reels[group])throw Error('unavailable')
 const node=document.createElement('iframe')
 node.title=cardName(id)
 node.name='chimera-'+group;node.tabIndex=-1
 node.inert=true;node.style.opacity='0';node.referrerPolicy='no-referrer'
 // Only audited scenes embedded at build time enter this same-origin path.
 // An external creator requires a separate origin and a narrow data port.
 node.srcdoc=reels[group]
 stage.append(node)
 const start=performance.now()
 try{
  for(let i=0;i<1000;i++){
   if(cycle!==turn||performance.now()-start>24000)break
   const door=node.contentWindow?.stageDoor
   if(door?.failure)break
   if(door?.ready){
    door.start(id);door.audio(false)
    const doc=node.contentDocument
    doc.documentElement.toggleAttribute('data-details',instructions)
    // Wait for the first real presentation opportunity before the handoff.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    return {id,el:node,door,active:true,elapsed:performance.now()-start}
   }
   await sleep(25)
  }
  throw Error('not ready')
 }catch(e){node.remove();throw e}
}
function release(scene){
 if(scene){try{scene.door.freeze(true)}catch{}scene.el.remove()}
}
function effectsStart(dragon=false){
 dragons=dragon;fxAt=performance.now();elapsed=0;motion++
}
function hideDesk(){
 desk.hidden=true;$('help').hidden=true;say.value=''
 $('introduction').classList.remove('visible');$('whisper').classList.remove('visible')
}
async function travel(id,force=false){
 if(busy||!Object.hasOwn(groups,id)||!reels[groups[id]])return
 const cycle=++turn
 vote.deny();charge.hidden=true;hideDesk()
 paused=false;busy=true;update()
 const prior=live
 if(transition?.old)transition.old.style.transform=''
 if(prior)prior.el.style.opacity='1'
 cues.clear()
 if(prior) souvenir()
 if(prior&&prior.id===id&&!force){
  busy=false;update();word('Right here.');return
 }
 const reuse=retained?.id===id&&!force
 if(!reuse){release(retained);retained=null}
 if(!prior)cut.classList.remove('open')
 if(prior&&!reduced.matches)effectsStart()
 const started=performance.now()
 transition={old:prior?.el,into:null,at:started,eta:reuse?100:pace.predict(groups[id]),ready:null}
 if(prior)notesFor('cross')
 let next
 try{
   if(reuse){next=retained;retained=null;next.el.hidden=false;next.el.style.opacity=0}
   else next=await readyScene(id,cycle)
   if(cycle!==turn){release(next);return}
   if(prior){
    if(force&&id===prior.id){release(prior)}
    else{retained=prior;previous=prior.id}
   }
   live=next
   if(!reuse&&!document.hidden)pace.observe(groups[id],next.elapsed)
   if(paired(id))shared=true
   puzzle.hidden=true
   if(id==='ferry'){
    if(lastGift&&beginSong(lastGift,lastSource))lastGift=null
    else if(!reuse){challenge=null;melody=null;offered=false}
   }
   const ms=reduced.matches?0:690
   const node=live.el
   live.active=false;live.enabled=false
   transition.into=node;transition.ready=performance.now()-started
   node.style.zIndex='2';node.style.transition='none'
   node.style.opacity=ms&&prior?'0':'1'
   node.style.transform=''
   if(prior&&ms&&performance.now()-fxAt>610)effectsStart()
   if(prior)prior.el.style.zIndex='1'
   node.dataset.current=id;body.dataset.at=id
   if(prior)delete prior.el.dataset.current
   cut.classList.add('open')
   busy=false;update();intro(id);touch()
   if(retained){
    const keeper=retained
    setTimeout(()=>{if(keeper!==live&&keeper===retained&&!transition?.old)keeper.el.hidden=true},ms+80)
   }
 }catch(e){
   if(transition?.old)transition.old.style.transform=''
   transition=null
   busy=false
   if(!live&&id!=='ferry'){
    await travel('ferry');word('The city needs 3D graphics. We’re safe on the ferry.',4600)
   }else if(live){cut.classList.add('open');update();word('That crossing is closed. Your place is safe here.')}
   else{$('chapter').textContent='The crossing couldn’t open';$('lead').textContent='Press / to try another scene.';$('introduction').classList.add('visible')}
 }
}
function option(parent,label,doIt){
 const b=document.createElement('button')
 b.type='button';b.textContent=label;b.onclick=doIt;parent.append(b);return b
}
function help(){
 const key=live?.id||entry
 const [title,...contents]=keymap[key]||keymap[groups[key]]||keymap.fight
 const panel=$('help');panel.replaceChildren();panel.hidden=false
 function add(tag,line){const item=document.createElement(tag);item.textContent=line;panel.append(item)}
 add('h2',title)
 for(const line of contents)add('p',line)
 add('b','Two voices on one keyboard')
 add('p','/ speaks for the first player. Shift + / speaks for the second. Say “change the channel because…” to offer a reason. A different destination stops the clock. Say “stay” to cancel or “yes” to go together.')
 add('p',[(city?'Fly together  ·  City duel  ·  ':''),'Ferry  ·  Let’s fight  ·  Watch them fight  ·  Stones  ·  Afterlight  ·  Back'].join(''))
 add('p','Try “rise”, “guard”, “attack” or “pulse”. Press Escape to return. “Show physics” brings back the instruments. “Cinema” hides them.')
 add('p','“Shape your light” holds the scene to show two recent paths. Stop the moment with a tap or Escape. “Our song” plays the bells on the ferry.')
 add('p','Local play only. No mic, camera, online chat or account connected. The light reserve belongs to the scene.')
 panel.scrollTop=0
}
function listen(who=0,guide=false){
 if(busy||ticket.open||library.open)return
 if(showTime!==null)endTrace()
 touch();speaking=who
 const {choices,conflict}=vote.read()
 const other=choices.find(item=>item.player!==who)
 say.value='';$('help').hidden=true
 desk.hidden=false
 $('response').textContent=other?(other.reason?'“'+other.reason+'”':'Go to '+cardName(other.target)+'?'):
  (who?'Second voice':'First voice')+'   ·   '+(conflict?'Where should we go together?':'Where to?')
 say.placeholder=other?'Yes, stay, or another idea…':'Change the channel…'
 const prompts=$('prompts')
 prompts.replaceChildren()
 const hints=choices.length?['Yes','Stay','Why?',...(city?['City']:[]),'Ferry','Let’s fight']:
  [(city&&live?.id!=='twins'?'Fly together':'Ferry'),'Let’s fight',...(live?.id==='ferry'?['Our song']:[]),'Change the channel',...(!['memory','stones'].includes(live?.id)?['Shape your light']:[]),...(retained?['Back']:[]),'New here','Book','Help','Full screen']
 for(const hint of hints)option(prompts,hint,()=>handle(hint,who))
 update()
 say.focus({preventScroll:true})
 if(guide)help()
}
function close(deny=false){
 if(deny){vote.deny();charge.hidden=true}
 hideDesk();update()
 if(!charge.hidden)displayCast()
}
function no(who){
 cues.clear(who===0||who===1?who:undefined)
 notesFor('deny')
 vote.deny();charge.hidden=true;paused=false
 hideDesk();update();live?.door.cancel?.(who===0||who===1?who:undefined)
 word('We’ll stay here.',1650)
}
function act(result){
 if(result.kind==='travel'){notesFor('agree');travel(result.target);return}
 if(result.kind==='stay'){no();return}
 if(result.kind==='empty'){close();return}
 hideDesk();displayCast()
}
function displayCast(){
 const {choices,conflict,paired:two}=vote.read()
 if(!choices.length){charge.hidden=true;update();return}
 const [a,b]=choices
 const other=1-a.player
 $('introduction').classList.remove('visible');$('whisper').classList.remove('visible')
 charge.hidden=false
 $('proposal').textContent=conflict?cardName(a.target)+'  or  '+cardName(b.target)+'?':cardName(a.target)
 $('reason').textContent=conflict?
  choices.map(x=>x.reason?'P'+(x.player+1)+'  “'+x.reason+'”':'').filter(Boolean).join('   ·   ')||'Two wishes. The sky can wait.':
  (two?'P'+(a.player+1)+'   ·   ':'')+(a.reason?'“'+a.reason+'”':two?'Do we go together?':'')
 $('progress').style.transform='scaleX(0)'
 const row=$('answer')
 row.replaceChildren()
 if(conflict){
  for(const x of choices)option(row,'P'+(2-x.player)+' agrees to '+cardName(x.target),()=>act(vote.accept(1-x.player)))
 }else{
  option(row,two?'P'+(other+1)+'  ·  Yes':'Go now',()=>act(vote.accept(other)))
  if(two)option(row,'Another idea',()=>listen(other))
 }
 option(row,'Stay  ·  Esc',no)
 update()
}
function answer(text){
 if(desk.hidden)word(text)
 else{$('response').textContent=text;say.select()}
}
function wide(on=true){
 if(window.webkit?.messageHandlers?.theatre){
  window.webkit.messageHandlers.theatre.postMessage(on?'wide':'window')
  return
 }
 const doc=document.documentElement
 try{
  const request=on?(doc.requestFullscreen||doc.webkitRequestFullscreen)?.call(doc):
     (document.exitFullscreen||document.webkitExitFullscreen)?.call(document)
  if(request?.catch)request.catch(()=>word('Use the window’s full-screen control.'))
  else if(on&&!(doc.requestFullscreen||doc.webkitRequestFullscreen))word('Use the window’s full-screen control.')
 }catch{word('Use the window’s full-screen control.')}
}
function handle(line,who=0){
 if(busy)return
 const said=hearing(line,spell)
 if(!said){answer('Try “change the channel”, “stay” or “help”.');return}
 const {intent,reason}=said
 say.value=''
 const choices=vote.read().choices
 const at=live?.id||entry
 if(intent==='stay'){no(who);return}
 if(intent==='join'||intent==='one'){
  if(choices.length||intent==='one'&&paired(at)){answer('Finish the shared choice or fly solo first.');return}
  shared=intent==='join';close();word(shared?'Two voices. One sky.':'One voice.');return
 }
 if(intent==='yes'){
  if(!choices.length){answer('Which world?');return}
  act(vote.accept(who));return
 }
 if(intent==='why'){
  if(!choices.length){answer('Add “because” to a request to tell us why.');return}
  answer(choices.map(c=>c.reason?'“'+c.reason+'”':'P'+(c.player+1)+' hasn’t given a reason yet.').join('  '));return
 }
 if(intent==='book'){readHere();return}
 if(intent==='shape'){shape();return}
 if(intent==='echo'){
  if(choices.length||at!=='ferry'){answer('Visit the ferry to play your tune.');return}
  close();beginSong(melody||{notes:'DEG',colour:2,windows:7},source||'ferry')
  word('Hear it, then play it back.',2900);return
 }
 if(intent==='welcome'){showPass();return}
 if(intent==='help'){if(desk.hidden)listen(who);help();return}
 if(intent==='wide'||intent==='window'){wide(intent==='wide');close();return}
 if(intent==='continue'){paused=false;close(true);return}
 if(intent==='pause'){paused=true;listen(who);$('response').textContent='Time is holding. Say “continue” or press Escape.';return}
 if(intent==='music'||intent==='quiet'){
  muted=intent==='quiet';if(muted)tone.on(false);else{awake=false;wakeSound()}
  close();themeState();live?.door.audio(!muted&&onstage());return
 }
 if(intent==='details'||intent==='clean'){
   instructions=intent==='details'
   for(const item of [live,retained])item?.el.contentDocument.documentElement.toggleAttribute('data-details',instructions)
   close();body.classList.toggle('idle',!instructions);return
 }
 if(intent==='light'||intent==='dragon'){
  close();souvenir();notesFor('light')
  if(reduced.matches)word('Two paths. One light.')
  else effectsStart(intent==='dragon')
  return
 }
 if(intent==='replay'){
  if(live?.door.replay?.()){close();return}
  answer('Finish a sky duel to replay it in slow motion.');return
 }
 if(intent==='lab'){
  if(live?.door.lab?.()){close();return}
  answer('The workshop opens after a sky duel.');return
 }
 if(intent==='again'){
  if(!charge.hidden){answer('Choose a crossing or say “stay” first.');return}
  if(live){hideDesk();paused=false;cues.clear();live.door.start(at);if(at==='ferry'&&melody)beginSong(melody,source);update();intro(at)}
  else travel(entry)
  return
 }
 if(['strike','shield','rush','pulse','rise'].includes(intent)){
  if(choices.length){answer('Say “stay” or pick a crossing first.');return}
  if(!live){answer('Choose a world first.');return}
  hideDesk();paused=false;update()
  if(cues.put(who,intent))notesFor('start')
  return
 }
 const target=intent==='next'?itinerary(at,city):intent==='back'?retained?.id:destination(intent,city)
 if(!target){
  answer(intent==='back'?'This is the first world.':'That world isn’t connected here. Try “ferry” or “let’s fight”.')
  return
 }
 if(target===at){no();return}
 if(!live){travel(target);return}
 if(who===1)shared=true
 if(!choices.length)notesFor('start')
 act(vote.offer(who,target,reason,shared||paired(at)||choices.length>0))
}
function key(e){
 if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
 if(e.isTrusted)wakeSound()
 const k=e.code
 function caught(){e.preventDefault();e.stopImmediatePropagation()}
 if(library.open){
  if(k==='Escape'){caught();reader.close();touch();update()}
  return
 }
 if(showTime!==null){
  caught();if(!e.repeat){endTrace();if(k==='Slash')listen(e.shiftKey?1:0)}
  return
 }
 if(ticket.open){
  if(k==='Escape'){caught();returnTicket()}
  return
 }
 if(!desk.hidden){
  if(k==='Escape'){caught();paused=false;close(true)}
  else if((k==='Enter'||k==='NumpadEnter')&&e.target===say){
   caught();if(!e.repeat){if(say.value.trim())handle(say.value,speaking);else{paused=false;close()}}
  }
  else if(k==='Tab'){
   const targets=[...desk.querySelectorAll('button,input')].filter(e=>!e.disabled)
   const here=targets.indexOf(document.activeElement)
   if(here===0&&e.shiftKey||here===targets.length-1&&!e.shiftKey){caught();targets[e.shiftKey?targets.length-1:0].focus()}
  }
  return
 }
 if(busy)return
 if(e.target.matches?.('input,textarea,[contenteditable="true"]')&&e.target.type!=='range')return
 if(k==='Slash'||e.key==='/'||e.key==='?'){
  caught();if(!e.repeat)listen(e.shiftKey||e.key==='?'?1:0);return
 }
 if(!charge.hidden){
  if(k==='Escape'){caught();no();return}
  if(['Digit1','Digit2'].includes(k)){caught();if(!e.repeat)act(vote.accept(k==='Digit1'?0:1))}
  return
 }
 if(live?.id==='ferry'){
   if(e.target.closest?.('#riddle button')&&(k==='Space'||k==='Enter'))return
   if(k==='Escape'&&!puzzle.hidden){caught();hushKeys();return}
   const bell=keyBell(k)
   if(bell){caught();if(!e.repeat)playBell(...bell);return}
 }
 if(k==='Escape'){
   if(e.target.ownerDocument?.querySelector('dialog[open]'))return
   caught();if(!e.repeat)listen(0);return
 }
 if(groups[live?.id]==='city'&&k==='KeyH'||groups[live?.id]==='ferry'&&k==='KeyG'||groups[live?.id]==='duel'&&k==='KeyC'){
  caught();if(!e.repeat)listen(0,k==='KeyH');return
 }
 if(live?.id==='city'&&k==='Enter'||k==='Enter'&&e.target===body){
  caught();if(!e.repeat)listen(0);return
 }
 if(e.isTrusted&&live&&onstage()&&!muted&&!e.repeat)enableAudio()
}
function enableAudio(){
 wakeSound()
 if(live&&!muted&&onstage()&&!live.enabled){live.enabled=true;live.door.audio(true)}
}
window.localSceneEvent=(source,e)=>{
 if(source!==live?.el.contentWindow)return
 if(e.type==='keydown')key(e)
 else if(e.type==='pointermove')touch()
 else if(e.type==='pointerdown'){touch();enableAudio()}
 else if(e.type==='click'){
  const a=e.target.closest?.('a,button')
  if(!a)return
  const what=({desk:'change the channel',deliver:'ferry',hop:'change the channel',home:'ferry',keys:'help',menu:'help'})[a.id]
  if(what||a.tagName==='A'){
    e.preventDefault();e.stopImmediatePropagation()
    if(what)handle(what)
    else listen()
  }
 }
}
window.addEventListener('keydown',key,true)
window.addEventListener('pointermove',touch,{passive:true})
window.addEventListener('pointerdown',e=>{touch();if(e.isTrusted)wakeSound()},{passive:true})
document.addEventListener('visibilitychange',()=>{lastTick=0;update()})
window.addEventListener('blur',()=>{
 if(document.activeElement?.tagName==='IFRAME')return
 if(live&&onstage())live.door.cancel?.()
})
$('star').onclick=()=>listen(0)
effects.addEventListener('pointerdown',()=>endTrace())
$('leave').onclick=$('wash').onclick=()=>{paused=false;close(true)}
$('send').onclick=()=>{if(say.value.trim())handle(say.value,speaking);else{paused=false;close()}}
function resize(){
 const d=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2400000/(innerWidth*innerHeight)))
 effects.width=Math.ceil(innerWidth*d);effects.height=Math.ceil(innerHeight*d)
 ctx.setTransform(d,0,0,d,0,0)
}
addEventListener('resize',resize)
resize()
let dirty=false
function paintCut(now){
 if(!transition)return
 const {old,into,ready,at,eta}=transition
 const age=now-at
 const {swell,alpha,zoom}=handoff(age,eta,ready,reduced.matches)
 if(old)old.style.transform=swell>.001?'scale('+zoom.toFixed(5)+')':''
 if(into&&old)into.style.opacity=String(alpha)
 if(alpha>=1){
  if(old&&old!==live?.el)old.hidden=true
  transition=null
 }
}
function moveClock(dt){
 if(!onstage()||!live)return false
 balance+=dt*.12
 const n=Math.floor(balance);balance-=n
 for(const {i,action} of cues.step(n)){
   if(!live.door.play?.(action,i))word('That move belongs to another scene.')
 }
 const hands=cues.read()
 for(let i=0;i<2;i++){
   const move=hands[i]
   if(!move)continue
   const label=({strike:'Strike',rush:'Rush',pulse:'Pulse',shield:'Guard',rise:'Rise'})[move.action]
   const x=innerWidth*(i?.76:.24),y=innerHeight*.72
   ctx.save()
   ctx.font='italic '+Math.min(34,Math.max(17,innerWidth*.023))+'px Georgia'
   ctx.textAlign='center';ctx.shadowColor='#071220';ctx.shadowBlur=8;ctx.fillStyle='#fff5de';ctx.fillText(label,x,y)
   ctx.strokeStyle=i?'#86ebff':'#ffc495';ctx.lineWidth=2
   const span=Math.min(72,innerWidth*.18)
   ctx.beginPath();ctx.moveTo(x-span*.5,y+9);ctx.lineTo(x+span*((reduced.matches?1:move.phase)-.5),y+9);ctx.stroke()
   ctx.restore()
 }
 return hands.some(Boolean)
}
function clock(t){
 const dt=lastTick>0?Math.min(125,Math.max(0,t-lastTick)):0
 lastTick=t
 paintCut(performance.now());advanceSong(dt)
 if(theme){
  const desired=muted||document.hidden?0:!onstage()?.115:live?.id==='ferry'?.69:groups[live?.id]==='shore'?.16:.31
  if(Math.abs(theme.volume-desired)>.002)theme.volume+=Math.min(1,dt*.003)*(desired-theme.volume)
 }
 if(!document.hidden&&desk.hidden&&!busy&&!charge.hidden){
  const decision=vote.step(dt)
  const s=vote.read()
  $('progress').style.transform='scaleX('+s.fraction+')'
  if(decision.kind==='travel')act(decision)
 }
 if(dirty){ctx.clearRect(0,0,innerWidth,innerHeight);dirty=false}
 showTrace(dt)
 if(showTime===null&&!ticket.open&&!document.hidden&&!reduced.matches&&desk.hidden){
  if(fxAt>=0&&elapsed<1480){
   elapsed+=dt
   const p=elapsed/1480
   drawWater(ctx,innerWidth,innerHeight,p,'#bdeaff')
   if(dragons)drawDragon(ctx,innerWidth,innerHeight,p,motion)
   else wingbeat(ctx,innerWidth,innerHeight,p,trace)
   dirty=true
  }else if(!charge.hidden){
   const s=vote.read()
   drawWater(ctx,innerWidth,innerHeight,s.conflict?.46:.055+s.fraction*.32,'#ffe2a1');dirty=true
  }
 }
 if(moveClock(dt))dirty=true
 requestAnimationFrame(clock)
}
requestAnimationFrame(clock)
travel(entry)
