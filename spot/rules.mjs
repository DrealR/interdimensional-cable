// Deliberately tiny. Never dereference the submitted page or accept its markup.
export function postLink(raw){
 if(typeof raw!=='string'||raw.length>2048)return ''
 const m=/^https:\/\/(?:www\.|mobile\.)?(?:twitter\.com|x\.com)\/([a-z0-9_]{1,15}|i\/web)\/status\/([1-9]\d{0,19})(?:\/(?:photo|video)\/[1-4])?\/?(?:[?#]\S*)?$/i.exec(raw.trim())
 if(!m||['messages','i','chat','settings','notifications','home','compose'].includes(m[1].toLowerCase()))return ''
 return 'https://x.com/'+m[1]+'/status/'+m[2]
}
export function clean(s,n=420){
 return typeof s==='string'?s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,n).replace(/[\uD800-\uDBFF]$/,''):''
}
export function observation(info){
 const source=postLink(info?.pageUrl)
 if(!source||info.frameUrl||(info.frameId!==undefined&&info.frameId!==0))return null
 return {source,quote:clean(info.selectionText)}
}
export function prompts(text){
 const s=clean(text,841).toLowerCase()
 if(/\b(benchmark|score|best|sota|evaluation|beats|accuracy|faster|times faster|fps)\b|\d+\s*%/.test(s))return ['Benchmark','What did they compare, on which examples?','Find the original results. Match the baseline, inputs and budget. Try one fresh example.','Repeat with a different example and record any loss.']
 if(/\b(paper|arxiv|model|training|gradient|dataset|learn|trained|research)\b/.test(s))return ['Paper','Which claim would survive a smaller example?','Find the paper and one limit the post left out. Try a small case, then change one assumption.','Apply that rule to a different task before you keep it.']
 if(/\b(physics|combat|motion|flight|game|animation|swing|jump|movement|speed)\b/.test(s))return ['Movement','Where did you first feel the weight shift?','Describe the move. Make an original three-beat trial. Change only the momentum, then replay both.','Try it from the other side with the same controls.']
 return ['Discovery','Which quiet detail made you stop scrolling?','Describe it in one sentence. Try it twice, changing a single detail. Keep the version that helps.','Can you make the same trick work somewhere else?']
}
export function note(raw){
 const source=postLink(raw?.source),question=clean(raw?.question)
 if(!source||!question)return null
 const quote=clean(raw.quote),[kind,,experiment,transfer]=prompts(quote+' '+question)
 return Object.freeze({v:1,source,quote,question,kind,experiment,transfer,outcome:clean(raw.outcome),decision:['try','keep','revise','drop'].includes(raw.decision)?raw.decision:'try'})
}
export function report(cards){
 return JSON.stringify({format:'spot-fieldbook/1',studies:cards.slice(0,50).map(note).filter(Boolean)},null,2)
}
