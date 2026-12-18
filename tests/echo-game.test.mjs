import {test} from 'node:test'
import assert from 'node:assert/strict'
import {echoGame,keyBell,airSong} from '../src/echo-game.mjs'
import {answer} from '../src/answering.mjs'
import {read,pitch} from '../src/relay.mjs'
import {keepsake} from '../src/keepsake.mjs'
import {trails} from '../src/wingbeat.mjs'
const row=(x,y,z=0)=>[{x,y,z},{x:x+2,y:y+2,z:z-3}]
test('the middle contact changes just one note in the call and one in the answer',()=>{
 const tape=[{type:'hit',actor:0},{type:'hit',actor:0},{type:'turn',actor:1}]
 const alt=tape.with(1,{...tape[1],actor:1})
 const a=read(keepsake(tape,3)),b=read(keepsake(alt,3))
 assert.deepEqual([a.notes,b.notes],['DDG','DEG'])
 assert.equal(a.windows,b.windows);assert.equal(a.colour,b.colour)
 const music=t=>answer([...t.notes].map(pitch),'turn')
 const one=music(a),two=music(b)
 assert.deepEqual(two.map(n=>n.note),[62,64,67,67,64,62])
 assert.deepEqual(two.flatMap((n,i)=>n.note===one[i].note?[]:[n.tick]),[60,240])
 assert.equal(tape[1].actor,0)
})
test('either hand can answer any of the 27 melodies, with or without a partner',()=>{
 for(const a of 'DEG')for(const b of 'DEG')for(const c of 'DEG')for(const pattern of [0,1,2,3,4,5,6,7]){
  const s=a+b+c,game=echoGame(s)
  for(let i=0;i<3;i++)game.play(pattern>>i&1,'DEG'.indexOf(s[i]))
  assert.deepEqual(game.read(),{song:s,played:s,count:3,done:true,together:pattern!==0&&pattern!==7})
  assert.equal(game.play(0,0),null)
 }
})
test('overlaps keep the right players and a wrong note costs nothing',()=>{
 const game=echoGame('DDE')
 game.play(1,0);game.play(0,0);game.play(0,0)
 assert.equal(game.read().count,2);assert.equal(game.read().together,false)
 assert.equal(game.play(0,1).done,true)
 for(const s of [undefined,'DDD ','zz','ABC','DDEG'])assert.equal(echoGame(s),null)
 assert.deepEqual(keyBell('KeyK'),[1,1]);assert.deepEqual(keyBell('KeyC'),[0,2])
 for(const code of ['KeyZx','Key',1,{},'Slash','Enter','Digit1','KeyP'])assert.equal(keyBell(code),null)
})
test('an air song survives translation, scale and swapping seats, a still has none',()=>{
 const p=[row(0,0),row(0,-1),row(1,-1),row(1,0)]
 assert.equal(airSong(trails(p)),'DEG')
 const q=p.map(pair=>pair.map(({x,y,z})=>({x:x*7+10,y:y*7-12,z:z*7})).reverse())
 assert.equal(airSong(trails(q)),'DEG')
 assert.equal(trails([row(0,1),row(0,1)]),null)
 assert.equal(trails([row(0,1),row(NaN,5)]),null)
 assert.equal(trails([row(0,1),[{}]]),null)
 assert.equal(airSong(null),null)
 assert.equal(airSong(trails([row(0,1),row(5,0)])),null)
 const long=trails(Array.from({length:180},(_,i)=>row(i,i*2)))
 assert.equal(long[0].length,121);assert.equal(airSong(long),'GGG')
 assert.ok(long.flat(2).every(n=>Number.isFinite(n)&&Math.abs(n)<=1))
})
