// Two creators under two distinct origins, both confined to local loopback.
// A production relationship requires both creators to opt in independently.
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const asset=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
function endpoint(){
 const pages=new Map()
 const server=createServer((req,res)=>{
  const host='127.0.0.1:'+server.address().port
  const entry=pages.get(req.url)
  if(req.headers.host!==host||!['GET','HEAD'].includes(req.method)||!entry){
   res.writeHead(404,{'Content-Type':'text/plain','Cache-Control':'no-store'})
   res.end('No such landing.');return
  }
  const {html,ancestors}=entry
  res.writeHead(200,{
   'Content-Type':'text/html; charset=utf-8',
   'Content-Security-Policy':'frame-ancestors '+ancestors,
   'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
   'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()',
   'Cache-Control':'no-store'
  })
  res.end(req.method==='HEAD'?undefined:html)
 })
 async function start(){
  server.listen({port:0,host:'127.0.0.1',exclusive:true})
  await once(server,'listening')
  return 'http://127.0.0.1:'+server.address().port
 }
 async function close(){
  if(!server.listening)return
  const stop=once(server,'close')
  server.close();server.closeAllConnections()
  await stop
 }
 return {start,close,set(route,html,ancestors="'none'"){pages.set(route,{html,ancestors})}}
}
function one(html,marker,replace){
 if(html.indexOf(marker)<0)throw Error('Missing build marker '+marker)
 return html.replace(marker,()=>replace)
}
export async function visit(){
 const host=endpoint(),peer=endpoint()
 const close=()=>Promise.all([host.close(),peer.close()])
 try{
  const home=await host.start(),guest=await peer.start()
  const shell=one(asset('index.html'),'<html lang="en">','<html lang="en" data-guest="'+guest+'/guest.html">')
  const first=one(shell,"frame-src 'self' about:;","frame-src 'self' about: "+guest+';')
  const other=one(asset('guest.html'),'<html lang="en">','<html lang="en" data-host="'+home+'">')
  host.set('/',first);host.set('/index.html',first)
  for(const name of ['bell.html','spot.html','play.html'])host.set('/'+name,asset(name))
  peer.set('/guest.html',other,home)
  return {home,guest,close}
 }catch(e){await close();throw e}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {home,guest,close}=await visit()
 console.log('Night ferry  '+home+'/')
 console.log('Other shore  '+guest+'/guest.html')
 console.log('Open the ferry. Choose Channels, then Skipstones or Afterlight. Ctrl+C closes both.')
 for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>void close())
}
