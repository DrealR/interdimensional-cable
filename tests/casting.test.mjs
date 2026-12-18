import test from 'node:test'
import assert from 'node:assert/strict'
import {spell,suggest,destination,itinerary} from '../src/spells.mjs'
import {casting,hearing} from '../src/casting.mjs'

test('Plain speech controls a small, enumerated set of actions',()=>{
 for(const [input,kind] of [
  ['change the channel','next'],['Can you change the channel please?','next'],
  ['Hey Chimera, take us to the ferry','ferry'],['Let’s fight!','fight'],['Let them fight','watch'],
  ['hey girls, take us home','ferry'],['go back','back'],['can we go back?','back'],
  ['Fly together','together'],['don’t attack','stay'],['no, don’t change the channel','stay'],
  ['Full screen','wide'],['rise','rise'],['shield','shield'],['stay here','stay'],
  ['show the physics','details'],['play music','stones'],['go to the city','city']
 ])assert.equal(spell(input),kind,input)
 assert.deepEqual(hearing('ferry because the lights remind me of home',spell),
 {intent:'ferry',reason:'the lights remind me of home'})
 for(const text of [3,null,{},'say it again and again','go to https://x.com','attack\nsend','play @anyone',
 'mute & delete','go to /home','<img>','give me access','I heard her say fight','x'.repeat(101)]){
  assert.equal(spell(text),null);assert.equal(hearing(text,spell),null)
 }
 assert.equal(destination('together',false),null)
 assert.equal(destination('together',true),'twins')
 assert.equal(itinerary('fight',false),'stones');assert.equal(itinerary('twins',true),'ferry')
})
test('A cast waits for another voice. No stack of votes or artificial catch-up',()=>{
 const c=casting()
 assert.equal(c.offer(0,'ferry').kind,'wait')
 assert.equal(c.step(999999).kind,'wait')
 const left=c.read().remaining
 assert.equal(left,4525)
 for(let i=0;i<10;i++)assert.equal(c.offer(0,'ferry').kind,'wait')
 assert.equal(c.read().remaining,left)
 assert.equal(c.accept(0).kind,'wait')
 assert.deepEqual(c.accept(1),{kind:'travel',target:'ferry'})
 assert.deepEqual(c.read().choices,[])
 c.offer(1,'stones','a song for you',true)
 assert.deepEqual(c.offer(0,'stones'),{kind:'travel',target:'stones'})
 c.offer(0,'city','',false)
 for(let i=0;i<9;i++)assert.equal(c.step(125).kind,'wait')
 assert.deepEqual(c.step(125),{kind:'travel',target:'city'})
})
test('Conflict keeps the world still even after a long interruption and never breaks a tie silently',()=>{
 for(let who=0;who<2;who++){
  const c=casting()
  c.offer(who,'watch','Let them play.')
  assert.equal(c.offer(1-who,'city','I miss the skyline.').kind,'ask')
  c.read().choices[0].target='tampered'
  for(let i=0;i<2000;i++)assert.equal(c.step(100).kind,'wait')
  assert.equal(c.read().conflict,true)
  assert.equal(c.read().choices[who].target,'watch')
  assert.deepEqual(c.accept(who),{kind:'travel',target:'city'})
  c.offer(0,'ferry');assert.equal(c.deny().kind,'stay')
  for(let i=0;i<200;i++)assert.equal(c.step(100).kind,'wait')
 }
})
test('A proposed destination needs a strict majority of distinct synthetic participants',()=>{
 const rows=Array.from({length:200},(_,i)=>[i,i<100?'change channel':'watch'])
 assert.equal(suggest(rows),null)
 rows[100][1]='next'
 assert.equal(suggest(rows),'next')
 assert.equal(suggest(rows.slice().reverse()),'next')
 assert.equal(suggest(rows.concat([[300,'stones']])),null)
 assert.equal(suggest([[0,'ferry'],[0,'ferry'],[1,'watch'],[4,'attack'],[5,'full screen']]),null)
 assert.equal(suggest([[0,'fly together'],[1,'delete']]),null)
})
