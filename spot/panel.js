import {postLink,prompts,note,report} from './rules.mjs'
const $=id=>document.getElementById(id),key='fieldbook-v1'
const study=$('study'),archive=$('archive'),sel=new Set()
const source=$('source'),quote=$('quote'),question=$('question'),outcome=$('outcome'),decision=$('decision')
const message=t=>{$('msg').textContent=t}
const elements={source,quote,question,outcome,decision}
let all=[],idx=-1,pending=null,dirty=false,version=''
const store=()=>{try{
 if((localStorage.getItem(key)||'')!==version)throw Error()
 const data=report(all)
 localStorage.setItem(key,data);version=data
 return true
}catch{message('Couldn’t save. Check storage or reload after saving any changes in your other tab.');return false}}
try{version=localStorage.getItem(key)||'';all=JSON.parse(version||'{"studies":[]}').studies.slice(0,50).map(note).filter(Boolean)}catch{message('Storage is unavailable. You can still try a question here.')}
function update(){
 const link=postLink(source.value)
 $('jump').href=link||'https://x.com/home';$('jump').textContent=link?'View post ↗':'Open X ↗'
 const [kind,ask,experiment,transfer]=prompts(quote.value+' '+question.value)
 $('ask').textContent=ask;$('kind').textContent=kind;$('try').textContent=experiment;$('transfer').textContent=transfer
 $('count').textContent=all.length
 $('save').textContent=idx<0?'Keep in this notebook':'Update this study'
}
function tab(show){
 study.hidden=show;archive.hidden=!show
 $('new').setAttribute('aria-pressed',String(!show));$('book').setAttribute('aria-pressed',String(show))
 message('');update();if(show)listing()
}
function fill(card={},i=-1){
 idx=i
 for(const [k,node] of Object.entries(elements))node.value=card[k]||(k==='decision'?'try':'')
 $('detail').open=!!card.outcome||i>=0
 dirty=false;tab(false)
}
function listing(){
 const list=$('list');list.replaceChildren();sel.clear()
 function enabled(){$('download').disabled=$('erase').disabled=sel.size===0}
 function el(to,tag,t=''){const e=document.createElement(tag);e.textContent=t;to.append(e);return e}
 if(!all.length)el(list,'p','Your first question can start with one post.')
 all.forEach((n,i)=>{
  const row=el(list,'article'),wrap=el(row,'label')
  const box=el(wrap,'input');box.type='checkbox'
  box.onchange=()=>{if(box.checked)sel.add(i);else sel.delete(i);enabled()}
  el(wrap,'span','  '+n.kind+'  /  '+n.decision)
  el(row,'h2',n.question)
  if(n.outcome)el(row,'p',n.outcome)
  const line=el(row,'div');line.className='row'
  const a=el(line,'a','View post ↗');a.href=n.source;a.target='_blank';a.rel='noopener noreferrer'
  el(line,'button','Continue').onclick=()=>{if(dirty){queue(n,i);return}fill(n,i)}
 })
 enabled()
}
function queue(n,i=-1){
 if(!dirty&&!pending){fill(n,i);return}
 pending={n,i};$('pending').hidden=false
}
function ignore(){pending=null;$('pending').hidden=true}
$('ignore').onclick=ignore
$('switch').onclick=()=>{if(pending)fill(pending.n,pending.i);ignore()}
$('book').onclick=()=>tab(true);$('new').onclick=()=>tab(false)
$('reset').onclick=()=>fill()
study.oninput=()=>{dirty=true;message('');update()}
$('save').onclick=()=>{
 const n=note({source:source.value,quote:quote.value,question:question.value.trim()||$('ask').textContent,outcome:outcome.value,decision:decision.value})
 if(!n){message('Use a link to one post, such as x.com/name/status/123.');source.focus();return}
 if(!n.outcome&&n.decision!=='try'){$('detail').open=true;message('Add your result before choosing what to keep.');outcome.focus();return}
 const backup=all.slice()
 const pos=idx<0?all.findIndex(r=>r.source===n.source&&r.question===n.question):idx
 if(pos>=0)all[pos]=n
 else if(all.length>=50){message('This notebook holds 50 studies. Export or remove a few first.');return}
 else all.unshift(n)
 if(!store()){all=backup;return}
 fill();message('Saved on this device. Open Notebook to continue or export.')
}
$('download').onclick=()=>{
 const parts=all.filter((_,i)=>sel.has(i));if(!parts.length)return
 const url=URL.createObjectURL(new Blob([report(parts)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='X-marks-the-spot.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(url),20000)
 message('Your export includes selected links, excerpts, questions and results. Keep it private.')
}
$('erase').onclick=()=>{
 if(!sel.size||!confirm('Remove '+sel.size+' selected studies from this browser?'))return
 const backup=all;all=all.filter((_,i)=>!sel.has(i))
 if(!store()){all=backup;return}
 if(idx>=0)idx=all.indexOf(backup[idx])
 if(pending?.i>=0)pending.i=all.indexOf(backup[pending.i])
 tab(true)
}
for(const name of ['dragover','drop'])document.addEventListener(name,e=>{
 e.preventDefault()
 if(name!=='drop')return
 const source=postLink(e.dataTransfer.getData('text/uri-list').split('\n')[0])||postLink(e.dataTransfer.getData('text/plain'))
 if(source)queue({source})
 else message('Drop a link to one post. Text can go in the detail box.')
})
update()
async function connect(){
 if(!globalThis.chrome?.storage?.session||location.protocol!=='chrome-extension:')return
 $('lede').textContent='On an open X post, select a detail and right-click “X marks the spot”. Only your selection and the post link come here.'
 const id='mark'+(await chrome.windows.getCurrent()).id
 let last=-1
 function take(obj){
  if(!obj||obj.at<=last||!postLink(obj.source))return
  last=obj.at
  if(Date.now()-obj.at<600000)queue(obj)
  chrome.storage.session.remove(id);chrome.action.setBadgeText({text:''})
 }
 chrome.storage.onChanged.addListener((changes,area)=>{if(area==='session')take(changes[id]?.newValue)})
 take((await chrome.storage.session.get(id))[id])
}
connect().catch(()=>message('Paste a post link to start.'))
