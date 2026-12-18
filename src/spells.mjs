// The spell vocabulary is deliberately finite. Only a local human can select a
// scene. A stream proposal is resolved separately, with a smaller vocabulary.
const words=[
 ['stay','stay|stay here|hold up|hold on|stop that|never mind|no|cancel|wait here|not yet|no thanks|(?:don t|dont|do not) (?:change|switch|change (?:the )?channel|switch (?:the )?channel|attack|fight|go|leave|cast|move)|keep (?:this|this one|watching)'],
 ['yes','yes|sure|go ahead|together|let s go|lets go|agreed|do it|i agree|ok|okay'],
 ['why','why|why change|why there|what for'],
 ['rise','rise|take off|lift off|higher|up|fly up|to the sky'],
 ['strike','attack|strike|hit|hit it|punch'],
 ['shield','shield|protect|block|defend|guard|protect (?:me|us)'],
 ['rush','rush|dash|chase|go fast|boost|faster'],
 ['pulse','pulse|blast|beam|fire|lightning'],
 ['next','next|next (?:one|channel|world|scene|station)|(?:change|switch|flip|turn) (?:the |this |our )?(?:channel|scene|world|station)s?|channel up|surprise (?:me|us)|something else|show (?:us|me) something else'],
 ['back','back|go back|take (?:me|us) back|last channel|previous(?: channel| world)?|channel down|undo'],
 ['city','(?:the )?(?:city|skyline|rooftops|harbou?r|metaverse|breakwater)|free (?:flight|roam)|fly|explore|let (?:me|us) fly|i want to fly|explore (?:the )?city|fly (?:over|through) (?:the )?city'],
 ['together','(?:explore|play|fly|roam) together|two (?:players|pilots)|(?:join|bring) (?:in|me|us|a friend|my brother)|fly with (?:me|us|my brother)|two player (?:flight|city)|(?:city|breakwater) (?:together|for two)'],
 ['solo','(?:fly|play|go|explore) (?:alone|solo)|one (?:pilot|player)|just me|solo'],
 ['fight','(?:let s |lets |we |start a |start the |begin the |i want to )?(?:battle|fight|spar|duel)|(?:the )?(?:sky ?break|arena|sisters)|(?:fight|duel) (?:together|each other)|(?:pair|two player) (?:fight|duel)'],
 ['spar','(?:fight|spar|duel) (?:alone|solo|with mei|the computer)|(?:solo|single player) (?:fight|duel)|train with mei'],
 ['watch','watch|show (?:me|us) a fight|let them fight|watch (?:the )?(?:fight|duel|sisters|girls|battle)|watch them fight'],
 ['mechs','(?:city|robot|mech|breakwater) (?:battle|fight|duel)|(?:fight|duel) in (?:the )?city|(?:fight|duel) here'],
 ['ferry','(?:the )?(?:night )?(?:ferry|boat|water|river|crossing|voyage)|sail|take (?:me|us) home|home|set sail|ride (?:the )?(?:ferry|boat)|go home'],
 ['stones','(?:the )?(?:skip ?stones|stones|river stones|stepping stones)|play (?:a song|music|the stones)'],
 ['memory','after ?light|the past|memories|memory|follow (?:the )?lights|rewind time'],
 ['again','again|restart|rematch|one more(?: time)?|start over|play again'],
 ['help','help|controls|guide(?: me| us)?|what can (?:i|we) (?:do|say|type)|teach (?:us|me)|how do (?:i|we) (?:fly|fight)|show (?:the )?(?:controls|keys|spells)'],
 ['quiet','quiet|mute|silence|sound off|music off'],
 ['music','music|sound|(?:sound|music) on|unmute|play (?:our|the) song|we (?:are|equal|equals) one|the anthem'],
 ['clean','clean|cinema|cinematic|clear|hide (?:the )?(?:controls|words|hud|interface|everything|veil)|veil on'],
 ['details','show (?:me )?(?:the )?(?:hud|numbers|instruments|physics)|instruments|veil off'],
 ['pause','pause|hold|stop|freeze|wait|hold (?:it|on|the picture|time)'],
 ['continue','resume|return|continue|play|keep going|go'],
 ['wide','full ?screen|fill the screen|go full ?screen|expand'],
 ['window','window|exit full ?screen|windowed'],
 ['echo','our song|our tune|song|play (?:it|them|the notes) again|hear (?:it|the notes|our song)|answer (?:the )?(?:ferry|bells|song)|play (?:our |the )?(?:tune|bells|song again)|ring (?:the )?bells'],
 ['book','book|the book|field guide|(?:the )?library|read (?:a story|the book|to me)|the reading room|the axioms|why (?:take|ride) (?:the )?(?:boat|ferry)'],
 ['welcome','welcome|boarding pass|invitation|invite|invite (?:a friend|my brother|someone)|new here|first (?:trip|flight|time)|what is chimera|how (?:does this work|do i play|do we play)|start here|show me around|tell (?:me|us) about chimera|brochure|a seat for you'],
 ['shape','shape (?:your|my|our|the) (?:light|spark)(?: shape (?:your|my|our) spark)?|show (?:me |us )?(?:the |our |my )?(?:paths|trails|flight paths)|show (?:me|us) what happened|trace (?:our |my )?(?:flight|steps)|slow (?:it|that) down'],
 ['light','lights|a spark|spark|light it up|butterfly|the butterfly|butterfly effect|show (?:us|me) the butterfly'],
 ['dragon','dragon|the dragon|show (?:us|me) the dragon'],
 ['join','share the room|two voices|shared room|share the sky'],
 ['one','one voice|private room|play by myself'],
 ['replay','(?:slow )?replay|show (?:me|us) that again|slow motion'],
 ['lab','test (?:that|the fight|our fight|our match|this match)|rehearse|help (?:build|test)|check (?:the )?replay|workshop']
].map(([id,re])=>[id,new RegExp('^(?:'+re+')$')])
const greetings=/^(?:(?:hey |ok |okay |please |yo |can you |could you |can we |could we |would you )|(?:(?:hey )?(?:chimera|chai|mei|ra|morrow|girls) )){1,4}/
const directive=/^(?:take (?:me|us) (?:to|into|back to)|send (?:me|us) to|bring (?:me|us) (?:to|back to)|switch to|change (?:the )?channel to|tune (?:in )?to|show (?:me|us)|let s go to|lets go to|go to|put on|open|play|visit|enter|to) /
export function spell(line){
 if(typeof line!=='string'||line.length>100||/[\u0000-\u001f\u007f<>:/\\@#]/.test(line))return null
 const text=line.toLowerCase().replace(/[’'.,!?…—-]/g,' ').replace(/\s+/g,' ').trim()
 const simple=(text.replace(greetings,'')||text).replace(/ (?:please|now|for me)$/,'')
 if(/^(?:no |wait |hold on |hold up )(?:stay|don t |do not |dont |stop|keep |leave it|cancel)/.test(simple))return 'stay'
 for(const s of [simple,simple.replace(directive,'')]){
  const match=words.find(([,pattern])=>pattern.test(s))
  if(match)return match[0]
 }
 return null
}
export function destination(action,hasCity){
 if(!hasCity&&['city','together','solo','mechs'].includes(action))return null
 return ({city:'city',together:'twins',solo:'city',fight:'fight',watch:'watch',spar:'spar',mechs:'mechs',
  ferry:'ferry',stones:'stones',memory:'memory'})[action]??null
}
export function itinerary(current,hasCity){
 const tour=hasCity?['city','ferry','watch','stones','memory']:['ferry','watch','stones','memory']
 const representative=({twins:'city',mechs:'city',fight:'watch',spar:'watch'})[current]||current
 return tour[(tour.indexOf(representative)+1)%tour.length]
}
// An upstream chat may suggest a scene. No command has any effect here.
export function suggest(lines,hasCity=false){
 if(!Array.isArray(lines)||lines.length>200)return null
 const counted=new Set(),votes=new Map()
 for(const row of lines){
  if(!Array.isArray(row)||row.length!==2||!Number.isSafeInteger(row[0])||row[0]<0||counted.has(row[0]))continue
  const pick=spell(row[1])
  if(!['city','ferry','stones','next','memory','watch'].includes(pick)||pick==='city'&&!hasCity)continue
  counted.add(row[0])
  votes.set(pick,(votes.get(pick)||0)+1)
 }
 const top=[...votes].sort((a,b)=>b[1]-a[1])
 return top.length&&top[0][1]>counted.size/2?top[0][0]:null
}
