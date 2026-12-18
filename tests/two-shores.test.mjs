import test from 'node:test'
import assert from 'node:assert/strict'
import {visit} from '../examples/two-shores.mjs'

test('two owners must agree and only declared loopback pages are served',async()=>{
 const {home,guest,close}=await visit()
 try{
  assert.notEqual(home,guest)
  for(const site of [home,guest])assert.match(site,/^http:\/\/127\.0\.0\.1:\d+$/)
  const host=await fetch(home)
  const main=await host.text()
  assert.equal(host.headers.get('content-security-policy'),"frame-ancestors 'none'")
  assert.ok(main.includes('data-guest="'+guest+'/guest.html"'))
  assert.ok(main.includes("frame-src 'self' about: "+guest+';'))
  const far=await fetch(guest+'/guest.html')
  const other=await far.text()
  assert.ok(other.includes('data-host="'+home+'"'))
  assert.equal(far.headers.get('content-security-policy'),'frame-ancestors '+home)
  assert.equal(far.headers.get('referrer-policy'),'no-referrer')
  for(const bad of [guest+'/',home+'/guest.html',guest+'/index.html',home+'/?guest=x',home+'/src/veil.js',home+'/package.json']){
   assert.equal((await fetch(bad)).status,404)
  }
  assert.equal((await fetch(home,{method:'POST'})).status,404)
  assert.equal((await fetch(home+'/play.html',{method:'HEAD'})).status,200)
 }finally{await close()}
 await assert.rejects(fetch(home));await assert.rejects(fetch(guest+'/guest.html'))
})
