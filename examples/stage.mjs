import {paper} from './invitation.mjs'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join,delimiter} from 'node:path'
const {buildSync}=createRequire(import.meta.url)('esbuild')
const read=path=>readFileSync(path,'utf8')
const events='<script>for(const n of ["keydown","pointermove","pointerdown","click"])window.addEventListener(n,e=>parent.localSceneEvent?.(window,e),true)</script>'
const stageStyle={
 ferry:'header,#flight,#score,.dial,#intro,#flash{display:none!important} #words{bottom:9%!important}',
 duel:'#nav,#title,#start,#poster,#desk{display:none!important}html:not([data-details]) #info,html:not([data-details]) #hud{display:none!important} #touch{z-index:8}',
 shore:'h1,nav,#title,.notes+div{display:none!important} #request{text-shadow:0 2px 6px #001322}footer{padding:12px}',
 city:''
}
export function frame(text,id){
 if(!Object.hasOwn(stageStyle,id)||!text.includes('<head>'))throw Error(id)
 return text.replace('<html lang="en"','<html data-show="inhouse" lang="en"')
  .replace('<head>',()=>'<head>'+events).replace('</head>',()=>'<style>'+stageStyle[id]+'</style></head>')
}
export function movie(images){
 const reels=Object.fromEntries(Object.entries(images).map(([id,text])=>[id,frame(text,id)]))
 const script=buildSync({entryPoints:['src/veil.js'],bundle:true,write:false,platform:'browser',
   nodePaths:(process.env.NODE_PATH||'').split(delimiter).filter(Boolean),format:'iife',minify:true,
   target:['safari16','chrome109']}).outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
 return read('src/veil.html').replace('/*VEIL*/',()=>read('src/veil.css')+'\n'+read('src/invitation.css'))
  .replace('<!--INVITATION-->',paper)
  .replace('/*STAGE*/',()=>script).replace('/*REELS*/',()=>JSON.stringify(reels).replaceAll('<','\\u003c'))+
  '\n<!-- Three.js\n'+read('THREE-LICENSE.txt').trim()+'\n-->\n'
}
export function broadcast(){
 const result=movie({duel:read('bell.html'),ferry:read('index.html'),shore:read('guest.html')})
 if(process.argv.includes('--check')){
  if(read('play.html')!==result)throw Error('Run npm run build to refresh the stage')
 }else{
  const tmp=join('.','play.tmp-'+process.pid)
  writeFileSync(tmp,result,{mode:0o600});renameSync(tmp,'play.html')
 }
}
