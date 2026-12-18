import './examples/fieldbook.mjs'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {delimiter,join} from 'node:path'

const root=fileURLToPath(new URL('.',import.meta.url))
const read=file=>readFileSync(join(root,'src',file),'utf8')
const {buildSync}=createRequire(import.meta.url)('esbuild')
const compile=(contents,name)=>buildSync({
 stdin:{contents,resolveDir:root,sourcefile:name},
 platform:'browser',format:'iife',target:['safari16','chrome109'],bundle:true,write:false,
 nodePaths:(process.env.NODE_PATH||'').split(delimiter).filter(Boolean),
 minify:true,legalComments:'none',loader:{'.jpg':'dataurl','.html':'text'}
}).outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const bell=read('bell.html').replace('/*STYLE*/',()=>read('bell.css')).replace('/*PLAY*/',()=>compile("import './src/bell.js'",'bell.js'))
const guest=read('shore.html').replace('/*GUEST*/',()=>compile(read('shore.js'),'shore.js'))
const entry=`
 import {unpack} from './src/keepsake.mjs'
 import * as dial from './src/dial.mjs'
 import * as flight from './src/flight.mjs'
 import * as channel from './src/channel.mjs'
 import * as tuning from './src/tuning.mjs'
 import * as presence from './src/presence.mjs'
 import * as relay from './src/relay.mjs'
 import {cinema} from './src/cinema.mjs'
 import {dialogue} from './src/dialogue.mjs'
 import {village} from './src/lanterns.mjs'
 import {listen} from './src/duet.mjs'
 import {answer as echoNotes} from './src/answering.mjs'
 import {count as hearVoices} from './src/chorus.mjs'
 import {instrument} from './src/music.mjs'
 import {otherShore} from './src/other-shore.mjs'
 import roomImage from './assets/room.jpg'
 import {picture} from './src/understudy.mjs'
 const guestPage=${JSON.stringify(guest)}
 `+read('receiver.js')
const script=compile(entry,'receiver.js')
const licence=readFileSync(join(root,'THREE-LICENSE.txt'),'utf8').trim()
const html=read('shell.html').replace('/*SKIN*/',()=>read('skin.css')).replace('/*ENGINE*/',()=>script)+
  '\n<!-- Three.js\n'+licence+'\n-->\n'
const ring=join(root,'bell.html')
const courtPage=bell+'\n<!-- Three.js\n'+licence+'\n-->\n'
if(process.argv.includes('--check')){
 if(courtPage!==readFileSync(ring,'utf8'))throw Error('Rebuild the bell court')
}else writeFileSync(ring,courtPage)
const dest=join(root,'index.html')
const remote=join(root,'guest.html')
if(process.argv.includes('--check')){
 if(guest!==readFileSync(remote,'utf8'))throw Error('Rebuild the guest')
}else writeFileSync(remote,guest)
if(process.argv.includes('--check')){
 if(html!==readFileSync(dest,'utf8'))throw Error('Run npm run build to refresh the portable receiver')
}else writeFileSync(dest,html)
console.log('Portable player · '+Buffer.byteLength(html)+' bytes')
import {broadcast} from './examples/stage.mjs'
broadcast()
