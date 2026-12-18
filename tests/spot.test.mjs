import test from 'node:test'
import assert from 'node:assert/strict'
import {clean,note,observation,postLink,prompts,report} from '../spot/rules.mjs'

// All strings below are synthetic. These rules must work without Chrome, a
// profile, a page, an account, or a network connection.
const source='https://x.com/field_trial/status/18446744073709551615'
const input='https://mobile.twitter.com/field_trial/status/18446744073709551615/photo/2?s=19#detail'

test('Post URLs keep the exact numeric ID and discard tracking and media suffixes',()=>{
 for(const url of [source,input,source+'/video/4',source+'/?ref=share',source+'#reply',
  '  '+source.replace('x.com','www.x.com')+'  ',source.replace('x.com','www.twitter.com')])
  assert.equal(postLink(url),source)
 assert.equal(postLink('https://twitter.com/i/web/status/123?lang=en'),'https://x.com/i/web/status/123')
 assert.equal(postLink(postLink(input)),source)
})

test('Messages, private routes, non-posts, fake hosts and malformed IDs cannot become sources',()=>{
 const bad=[
  'https://x.com/messages/1234','https://x.com/i/flow/login','https://x.com/i/chat/123',
  'https://x.com/i/messages/123','https://x.com/messages/compose?text=hi',
  ...['messages','Messages','chat','settings','notifications','home','compose'].map(x=>'https://x.com/'+x+'/status/123'),
  'https://x.com/home?url='+source,'https://x.com/field_trial','https://x.com/search?q='+source,
  'https://x.com.evil.example/name/status/1','https://example.test/x.com/name/status/1',
  'https://x.com@other.example/name/status/1','https://other.example@x.com/name/status/1',
  'https://random.x.com/name/status/1','https://x.com:444/name/status/1',
  'http://x.com/name/status/1','javascript:alert(1)','//x.com/name/status/1',
  'https://x.com/../name/status/1','https://x.com/long_name_123456/status/1',
  'https://x.com/name/status/0','https://x.com/name/status/1e6','https://x.com/name/status/123456789012345678901',
  source+'/messages',source+'/photo/5',source+'?'+ 'x'.repeat(2048),null,42,{},[]
 ]
 for(const candidate of bad){
  assert.equal(postLink(candidate),'')
  assert.equal(observation({pageUrl:candidate,selectionText:'do not retain'}),null)
  assert.equal(note({source:candidate,question:'Why?'}),null)
 }
})

test('A top-level context action copies just the current post and the selected excerpt',()=>{
 const info=Object.freeze({pageUrl:input,frameId:0,linkUrl:'https://x.com/other/status/33',
  selectionText:'  Where\n did\t the   weight shift? ',srcUrl:'https://example.test/ignore',title:'unused'})
 assert.deepEqual(observation(info),{source,quote:'Where did the weight shift?'})
 assert.deepEqual(observation({pageUrl:source}),{source,quote:''})
 assert.equal(observation({...info,frameId:9,frameUrl:'https://x.com/messages/123'}),null)
 assert.equal(observation({linkUrl:source,selectionText:'off-site selection'}),null)
 assert.equal(observation(null),null)
})

test('Local excerpts normalize controls, whitespace and directional overrides, with a hard length limit',()=>{
 assert.equal(clean('   a\u0000b\u007fc\u009ed\u202ee\u2066f\u2069g  '),'a b c d e f g')
 assert.equal(clean('  é  星\n\t🌙  '),'é 星 🌙')
 assert.equal(clean(null),'')
 assert.equal(clean('x'.repeat(419)+'🌙'),'x'.repeat(419))
 assert.equal(clean({toString(){throw Error('avoid coercion')}}),'')
 assert.equal(observation({pageUrl:source,selectionText:'a'.repeat(1400)}).quote,'a'.repeat(420))
})

test('Local suggestions distinguish a measurement, a paper, movement and an open question',()=>{
 for(const [text,kind] of [['The model is 17% faster','Benchmark'],['Accuracy at 60 fps','Benchmark'],
  ['Which dataset did they train on?','Paper'],['How does the flight change?','Movement'],['A tiny detail','Discovery']]){
  const parts=prompts(text)
  assert.equal(parts[0],kind);assert.equal(parts.length,4)
  assert.ok(parts.slice(1).every(s=>typeof s==='string'&&s.trim().length>0))
  assert.deepEqual(prompts(text),parts)
 }
})

test('Notebook cards require a source and question and rebuild derived prompts from user text',()=>{
 const raw=Object.freeze({source:input,question:'  What changed in flight? ',outcome:'  Less\n drift. ',
  decision:'keep',quote:'  movement  ',kind:'untrusted',experiment:'untrusted',transfer:'untrusted',
  privateDraft:'omit this',account:'omit this'})
 const card=note(raw)
 const [kind,,experiment,transfer]=prompts('movement What changed in flight?')
 assert.deepEqual(card,{v:1,source,question:'What changed in flight?',quote:'movement',kind,experiment,transfer,
  outcome:'Less drift.',decision:'keep'})
 assert.equal(Object.isFrozen(card),true)
 assert.deepEqual(note(card),card)
 for(const decision of ['try','revise','drop','keep'])assert.equal(note({...raw,decision}).decision,decision)
 assert.equal(note({...raw,decision:'publish'}).decision,'try')
 for(const candidate of [null,{}, {source}, {source,question:' \u202e\n '}, {question:'Where?'}])
  assert.equal(note(candidate),null)
})

test('Fieldbook JSON is bounded, deterministic and contains only the supplied valid studies',()=>{
 const deck=Array.from({length:54},(_,i)=>({source:input,question:'Why '+i+'?',privateDraft:'discarded'}))
 const before=structuredClone(deck),book=JSON.parse(report(deck))
 assert.equal(book.format,'spot-fieldbook/1');assert.equal(book.studies.length,50)
 assert.deepEqual(book.studies,deck.slice(0,50).map(note))
 assert.deepEqual(deck,before)
 const selected=report([deck[7],{source:'https://x.com/messages/42',question:'Discard'},null,deck[2]])
 assert.deepEqual(JSON.parse(selected).studies,[note(deck[7]),note(deck[2])])
 assert.doesNotMatch(selected,/messages|discarded|Discard|s=19|#detail/)
 assert.equal(report(JSON.parse(selected).studies),selected)
 assert.deepEqual(JSON.parse(report([])).studies,[])
})

test('Frame metadata cannot smuggle a private selection through a valid outer post URL',()=>{
 const inner={pageUrl:source,frameUrl:'https://x.com/messages/42',selectionText:'private excerpt'}
 assert.equal(observation(inner),null)
 assert.equal(observation({...inner,frameId:0}),null)
 assert.equal(observation({pageUrl:source,frameId:-1,selectionText:'unknown frame'}),null)
})

test('A full excerpt still leaves room for the question when picking an experiment',()=>{
 const card=note({source,quote:'x'.repeat(420),question:'What is the benchmark measuring?'})
 assert.equal(card.quote.length,420)
 assert.equal(card.kind,'Benchmark')
})
