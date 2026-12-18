import {createRequire} from 'node:module'
import {cableNotice} from './notice.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const {buildSync}=createRequire(import.meta.url)('esbuild')
const css=readFileSync('spot/panel.css','utf8')
const js=buildSync({entryPoints:['spot/panel.js'],bundle:true,write:false,platform:'browser',format:'iife',minify:true,target:'es2021'}).outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const book=readFileSync('spot/panel.html','utf8')
 .replace("style-src 'self'; script-src 'self'","style-src 'unsafe-inline'; script-src 'unsafe-inline'")
 .replace('<link rel="stylesheet" href="panel.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="panel.js"></script>',()=>'<script>'+js+'</script>')+cableNotice
if(process.argv.includes('--check')){
 if(readFileSync('spot.html','utf8')!==book)throw Error('Rebuild the fieldbook')
}else writeFileSync('spot.html',book)
