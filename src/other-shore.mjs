import {receive} from './conductor.mjs'

// Local play uses an opaque sandbox with bundled, creator-approved content.
// A hosted edition can compile in a single second origin. Never accept a URL
// from a card, a message, query parameters, local storage, or a player.
export function otherShore({mount,html,kind,guest,trigger,status,ready}){
 const frame=document.createElement('iframe')
 frame.title=kind==='skip'?'Skipstones':'Afterlight'
 frame.className='shore'
 const external=guest&&new URL(guest)
 if(external&&(external.origin===location.origin||external.protocol!=='https:'&&
    !(external.protocol==='http:'&&['localhost','127.0.0.1'].includes(external.hostname))))throw Error('Use a separate, secure origin')
 const origin=external?external.origin:'null'
 let port=null,next=0,closed=false,asked=false,credit=16,at=performance.now()
 function detach(){
  if(closed)return
  closed=true
  clearTimeout(timeout)
  window.removeEventListener('message',hello)
  if(port){port.onmessage=null;port.close();port=null}
  frame.remove()
 }
 function handle(e){
  if(closed)return
  const now=performance.now()
  credit=Math.min(16,credit+(now-at)/55);at=now
  if(credit<1){status('Too many notes. Return to the ferry and try again.');detach();return}
  credit--
  const reply=receive(next,e.data,true)
  if(!reply)return
  next=reply.sequence
  if(reply.ended||reply.quiet){asked=false;ready(false);status(reply.ended?'We made it across.':'Your turn.');return}
  trigger(reply.voice,asked)
 }
 function hello(e){
  if(closed||port||e.source!==frame.contentWindow||e.origin!==origin||
     e.data!=='night-ferry/1'||e.ports.length!==1)return
  window.removeEventListener('message',hello);clearTimeout(timeout)
  port=e.ports[0];port.onmessage=handle
  port.postMessage({v:1,kind});status('Your turn.');ready(false)
 }
 const timeout=setTimeout(()=>{if(!port&&!closed)status('No link. You can still play here or return to the ferry.')},5000)
 window.addEventListener('message',hello)
 frame.referrerPolicy='no-referrer'
 frame.sandbox=external?'allow-scripts allow-same-origin':'allow-scripts'
 if(external)frame.src=external.href
 else frame.srcdoc=html
 mount.append(frame)
 return {detach,play(on){
  if(!port||closed)return false
  asked=!!on
  port.postMessage(asked?'one-phrase':'stop')
  return true
 }}
}
