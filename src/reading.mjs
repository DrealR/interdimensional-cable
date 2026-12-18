// The small field guide belongs to the sample. The owner edition can provide
// a separate reading shelf. No reader markup, query, or link runs as code.
const guide=[
 ['arrival','A place beside you','Everyone on the ferry can fly. Why take the boat?','Pick one roof together. One pilot reaches it first. Turn around for the last few metres and see the other person arrive.\n\nEverybody can cross the water. The reason for taking the boat is the seat beside yours.'],
 ['play','The space before a choice','Two people can want different skies.','Press /, type “change the channel because…” and add a reason. Use Shift + / for the other voice.\n\nOffer a different destination. The countdown stops. Say “yes” to take the other path or “stay” to let the present one continue.'],
 ['time','A moment seen twice','A fast crossing can look like a single star.','After a flight or a rush, ask to “shape your light”. The last movement opens into two trails. Time in the world holds. Press a key or tap to return.\n\nThen do it again. Change only the turn. See whether you can tell whose wing changed.'],
 ['tune','What the river heard','A move can come back as a song.','Bring a few hits to the ferry. The recent events become three notes. The river plays them forward and back.\n\nZ X C and J K L each play D E G. Let one player start and the other finish. Say “our song” to hear the call again.'],
 ['crew','The second look','A question can be a contribution.','Think of a moment when you reached for a control and the world surprised you. What did you expect? Can you do it again?\n\nAfter the duel, Help test checks the same moves with sides swapped. You choose how many to try, and you can stop at any point.'],
 ['guest','Another shore','A maker gets to decide how to welcome a guest.','One world can offer a few actions to another. A guest can play just one phrase and hand it back. Neither needs to borrow the other person’s account.\n\nTry the stones, then change one note in Afterlight. The old tide stays where it was. Your journey through it changes.']
]
export function chapterFor(at,owner){
 const keys=owner?{city:'One 31',twins:'One 31',mechs:'Change 36',fight:'Change 36',watch:'Body 119',spar:'Time 81',ferry:'Story 153',memory:'Time 81',stones:'Music 59'}:
  {city:'arrival',twins:'arrival',mechs:'time',fight:'time',spar:'time',watch:'play',ferry:'arrival',memory:'guest',stones:'tune'}
 return Object.hasOwn(keys,at)?keys[at]:keys.ferry
}
export function fieldGuide(){
 return guide.map(([ref,title,pocket,body])=>({ref,title,pocket,body}))
}
export function reading(room,onLeave){
 const get=id=>room.querySelector('#'+id)
 const article=get('folio'),list=get('shelf'),entry=get('finder'),announce=get('reading-info')
 const op=get('more-pages'),small=get('nearby')
 const native=window.webkit?.messageHandlers?.library
 const data=document.getElementById('nearby-pages')
 const pages=data?JSON.parse(data.textContent):fieldGuide()
 const command=async cmd=>native.postMessage(cmd)
 let opened=false,off=0,timer=0,turn=0,current=null
 const elem=(root,type,words)=>{
  const e=document.createElement(type);e.textContent=words;root.append(e);return e
 }
 function read(row,focus=false){
  article.replaceChildren()
  current=row.ref
  elem(article,'small',data?row.ref:'FIELD GUIDE   ·   '+(pages.findIndex(p=>p.ref===row.ref)+1))
  const title=elem(article,'h2',row.title)
  elem(article,'p',row.pocket).className='lede'
  for(const p of row.body.split(/\n\s*\n/))if(p.trim())elem(article,'p',p.trim().replaceAll('**','').replace(/^#{1,4} /,''))
  for(const b of list.children)b.setAttribute('aria-current',String(b.dataset.ref===current))
  article.scrollTop=0
  if(focus){title.tabIndex=-1;title.focus({preventScroll:true});if(innerWidth<691)article.scrollIntoView({block:'start'})}
 }
 function contents(rows){
  list.replaceChildren()
  for(const row of rows){
   const b=elem(list,'button',row.title)
   b.type='button';b.dataset.ref=row.ref;b.setAttribute('aria-current',String(row.ref===current))
   b.onclick=async()=>{
    if(!opened){read(row,true);return}
    const rev=++turn
    try{
     const answer=await command({op:'read',ref:row.ref})
     if(rev===turn&&opened&&answer?.body)read(answer,true)
    }catch{if(rev===turn)announce.textContent='That chapter is unavailable.'}
   }
  }
 }
 function local(at){
  opened=false;turn++;off=0;clearTimeout(timer)
  entry.value='';get('library-search').hidden=true
  small.hidden=true;op.hidden=!native;op.disabled=false
  const row=pages.find(p=>p.ref===chapterFor(at,!!data))||pages[0]
  contents(pages);read(row)
  announce.textContent=data?'From the Book   ·   Eight chapters for the crossing':'The night ferry   ·   Field guide'
 }
 async function lookup(){
  if(!opened)return
  const r=++turn
  try{
   const result=await command({op:'find',q:entry.value.trim().slice(0,100),offset:off})
   if(r!==turn||!opened)return
   contents(result.rows)
   announce.textContent='Private reading   ·   '+result.total.toLocaleString('en-US')+' chapters'
   get('earlier').disabled=off===0
   get('later').disabled=!result.more
   get('how-many').textContent=result.rows.length?(off+1)+'–'+(off+result.rows.length):'No matches'
   list.scrollTop=0
  }catch{if(r===turn)announce.textContent='The private shelf couldn’t open. The eight chapters are here.'}
 }
 function quit(){
  const wasOpen=opened
  local(document.body.dataset.at)
  if(wasOpen&&native)command({op:'close'}).catch(()=>{})
 }
 op.onclick=async()=>{
  if(!native||opened)return
  op.disabled=true
  const rev=++turn
  try{
   const approved=await command({op:'open'})
   if(rev!==turn||!room.open){if(approved)command({op:'close'}).catch(()=>{});return}
   if(!approved)return
   opened=true;op.hidden=true;small.hidden=false;get('library-search').hidden=false
   await lookup();entry.focus()
  }catch{announce.textContent='Private reading needs the local Book. The eight chapters are here.'}
  finally{op.disabled=false}
 }
 entry.oninput=()=>{turn++;off=0;clearTimeout(timer);timer=setTimeout(lookup,145)}
 entry.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);lookup()}}
 get('later').onclick=()=>{off+=16;lookup()}
 get('earlier').onclick=()=>{off=Math.max(0,off-16);lookup()}
 get('shelve').onclick=onLeave
 small.onclick=quit
 room.addEventListener('cancel',e=>{e.preventDefault();onLeave()})
 return {open(at){local(at);room.showModal();room.scrollTop=0;get('shelve').focus({preventScroll:true})},close(){quit();room.close()}}
}
