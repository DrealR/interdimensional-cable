// The invitation runs by itself on a phone, or inside the same local player.
export function invitationPages(city,brothers=false) {
 const pair=brothers?'Your brother saved you a seat.':'We saved you a seat.'
 return [
  ['An invitation',pair,
   'Everyone on this ferry can fly. So why take the boat?',
   [['Welcome to Chimera. ',city?'You share a city, chase each other through the sky and bring a piece of the fight back as music.':'You share a sky, challenge a friend and bring a piece of the fight back as music.'],['Tonight, you choose. ',city?'Point to a rooftop. First one there picks what happens next.':'Choose who makes the first move.']]],
  ['Your first move',city?'Pick a rooftop.':'Meet me in the sky.',
   city?'One keyboard. Two pilots. Press /, type “fly together” and hit Return.':'One keyboard. Two pilots. Press /, type “let’s fight” and hit Return.',
   city?[['Left seat   ','W A S D to steer. Q to rise, C to dive.'],['Right seat   ','Arrow keys to steer. ] to rise, [ to dive.'],['Change your mind? ','Press / and say “stay” while a change is charging.']]:
    [['Left seat   ','W A S D to fly. H to rush. Hold F to strike.'],['Right seat   ','Arrows to fly. Semicolon to rush. Hold K to strike.'],['A little help   ','Press /, type “help” and hit Return.']]],
  ['The crossing','Can you hear a fight?',
   city?'Type “let’s fight” after pressing /. The other pilot can press 2 to agree. Trade a few hits.':'Trade a few hits in the sky. Watch the light each time you connect.',
   [...(city?[['Rush & strike   ','Left uses H then F. Right uses semicolon then K.']]:[]),['Head for the water. ','Press /, type “ferry” and hit Return. Look for the butterfly. Listen for three notes from your fight.'],['A second voice   ','Shift + / lets the other pilot speak.']]],
  ['A place for one more','Why take the boat?',
    brothers?'Because you can sit beside your brother.':'Because you can sit beside someone.',
    [['Your turn to build. ','Pick one moment you would change. What did you try? What did you expect to happen?'],['If you both want to, ','finish a duel and choose “Help test” to check the replay on this device. No upload, account or payment.']]]
 ]
}
export function invite(root,{city=false,leave=null,enter=null,audio=null}={}){
 const get=id=>root.querySelector('#'+id)
 const pages=invitationPages(city,!!audio)
 const next=get('readon'),prev=get('readback'),close=get('depart'),hear=get('hearstory')
 const title=get('callout'),details=get('mapline')
 let index=0
 function page(n,focus=true){
  index=Math.max(0,Math.min(n,pages.length-1))
  const [deck,heading,words,rows]=pages[index]
  get('deck').textContent=deck;title.textContent=heading;get('storyline').textContent=words
  details.replaceChildren()
  for(const [label,copy] of rows){
   const p=document.createElement('p'),b=document.createElement('b')
   b.textContent=label;p.append(b,copy);details.append(p)
  }
  get('leaf-count').textContent=(index+1)+' / '+pages.length
  prev.hidden=!index
  next.textContent=index===0?'Turn over  →':index===pages.length-1?(enter?(city?'Fly together':'Let’s fight'):'Read again'):'Next  →'
  if(focus)title.focus({preventScroll:true})
  if(root.parentElement?.scrollTop)root.parentElement.scrollTop=0
 }
 prev.onclick=()=>page(index-1)
 next.onclick=()=>{if(index+1<pages.length)page(index+1);else if(enter)enter();else page(0)}
 close.hidden=!leave;close.onclick=leave
 if(audio){
  const status=()=>hear.textContent=audio.paused?audio.currentTime&&!audio.ended?'Resume':'Listen  ·  44 sec':'Pause'
  hear.hidden=false
  hear.onclick=()=>{if(audio.paused)audio.play().catch(()=>{hear.textContent='Try again'});else audio.pause()}
  for(const type of ['play','pause','ended'])audio.addEventListener(type,status)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause()})
  status()
 }
 page(0,false)
 return {page,stop(){audio?.pause()},open(){page(0);if(audio)audio.currentTime=0}}
}
