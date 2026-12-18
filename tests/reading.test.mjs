import test from 'node:test'
import assert from 'node:assert/strict'
import {chapterFor,fieldGuide} from '../src/reading.mjs'
import {spell} from '../src/spells.mjs'
import {readFileSync} from 'node:fs'

test('the public stage carries only the public field guide',()=>{
 const play=readFileSync(new URL('../play.html',import.meta.url),'utf8')
 assert.doesNotMatch(play,/id="nearby-pages"|The Book\.sqlite|At five oh two the doors|id="announcement"|id="houseTheme"/)
 const pages=fieldGuide()
 for(const id of ['twins','fight','ferry','memory','stones','watch','spar','city','constructor',null]){
   const item=pages.find(p=>p.ref===chapterFor(id,false))
   assert.ok(item?.body&&item.title)
 }
 assert.equal(new Set(pages.map(p=>p.ref)).size,6)
 assert.equal(chapterFor('twins',true),'One 31')
 assert.equal(chapterFor('ferry',true),'Story 153')
 assert.equal(chapterFor('stones',true),'Music 59')
})
test('a short request opens the local reader',()=>{
 for(const q of ['The book','book','open the book','What is Chimera?','read to me','why take the ferry?']){
   assert.equal(spell(q),q==='What is Chimera?'?'welcome':'book')
 }
})
