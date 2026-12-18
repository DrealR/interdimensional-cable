import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spell,suggest} from '../src/spells.mjs'
import {invitationPages} from '../src/invitation.mjs'
import {readFileSync} from 'node:fs'
test('the invitation gives playable directions for the scenes actually present',()=>{
 for(const prompt of ['New here','Welcome','Invite my brother','What is Chimera?','How do we play?'])assert.equal(spell(prompt),'welcome')
 assert.equal(suggest([[1,'Invite my brother'],[2,'New here']],true),null)
 const sample=invitationPages(false)
 assert.equal(sample.length,4)
 assert.doesNotMatch(JSON.stringify(sample),/brother|rooftop|fly together|paid/i)
 const house=invitationPages(true,true)
 assert.match(house[0][1],/brother/)
 assert.match(house[1][2],/fly together/)
 assert.match(house[2][2],/press 2/)
 assert.equal(sample[3][1],house[3][1])
})
test('the reusable receiver has no private voice asset or city',()=>{
 const html=readFileSync(new URL('../play.html',import.meta.url),'utf8')
 assert.doesNotMatch(html,/id="announcement"|id="houseTheme"|window\.Switchyard=|\/Users\//)
 assert.ok(html.includes('id="ticket"'))
 assert.ok(html.includes('id="passage"'))
 assert.ok(!html.includes('__LANDSCAPE__'))
})
