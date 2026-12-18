import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {delimiter} from 'node:path'
const read=p=>readFileSync(p,'utf8')
const data=(p,type)=>'data:'+type+';base64,'+readFileSync(p).toString('base64')
export const paper=()=>read('src/invitation.html').replace('__LANDSCAPE__',data('assets/book/03.jpg','image/jpeg'))
export function boardingPass(audioPath){
 const {buildSync}=createRequire(import.meta.url)('esbuild')
 const js=buildSync({stdin:{contents:"import {invite} from './src/invitation.mjs';invite(document.getElementById('arrival'),{city:true,audio:document.querySelector('audio')})",resolveDir:process.cwd()},
  bundle:true,write:false,platform:'browser',nodePaths:(process.env.NODE_PATH||'').split(delimiter).filter(Boolean),
  format:'iife',target:['safari16','chrome109']}).outputFiles[0].text
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; media-src data:; img-src data:">'+
  '<title>A seat for you · Chimera</title><style>html{background:#01161b}body{margin:0;background:radial-gradient(ellipse at 50% 14%,#315355,#071b23 68%,#021116)}#arrival{min-height:100svh!important}'+read('src/invitation.css')+
  '</style><body>'+paper()+'<audio preload="none" src="'+data(audioPath,'audio/mpeg')+'"></audio><script>'+js+'</script></body></html>'
}
