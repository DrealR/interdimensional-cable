import * as T from 'three'
import {fighter} from './sky-actors.mjs'
import {city} from './sky-city.mjs'
import {weather} from './sky-storm.mjs'

import {follow} from './camera.mjs'
export {follow} from './camera.mjs'

export function flightLens(canvas,ink,{capture=false}={}){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,preserveDrawingBuffer:capture,powerPreference:'high-performance'})
 renderer.setPixelRatio(1)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.08,880)
 const district=city(scene),pilots=[fighter(scene,0),fighter(scene,1)]
 const storms=weather(ink)
 const tmp=new T.Vector3()
 let w=0,h=0,screenW,screenH,pixelRatio,scaleStep=capture?1:1.55
 let count=0,cost=0,stamp=0
 function resize(width,height,dpr=1){
  screenW=width;screenH=height;pixelRatio=dpr
  const quality=capture?1:Math.min(scaleStep,dpr,Math.sqrt(1950000/(width*height)))
  const nw=Math.max(1,Math.round(width*quality)),nh=Math.max(1,Math.round(height*quality))
  if(nw===w&&nh===h)return
  w=nw;h=nh;ink.width=w;ink.height=h;renderer.setSize(w,h,false)
 }
 function project(x,y,z){
  tmp.set(x,y,z).project(camera)
  return [(tmp.x*.5+.5)*w,(.5-tmp.y*.5)*h,tmp.z]
 }
 function render(s,still=false,preview=false,seconds=s.tick/120,frames=[]){
  const t=still?0:seconds
  follow(camera,s,t,still,w/h)
  district.update(t,s,camera,still)
  for(let i=0;i<2;i++)pilots[i].pose(s.players[i],s.players[1-i],t,still,preview)
  renderer.render(scene,camera)
  storms(s,frames,project,still,t)
  if(!capture){
   const now=performance.now(),dt=now-stamp;stamp=now
   if(dt>0&&dt<100){cost+=dt;count++}
   if(count>=60){
    let next=scaleStep
    if(cost/count>26)next=Math.max(.70,scaleStep-.15)
    else if(cost/count<17.8)next=Math.min(1.55,scaleStep+.08)
    if(next!==scaleStep){scaleStep=next;resize(screenW,screenH,pixelRatio)}
    count=0;cost=0
   }
  }
 }
 return {render,scale:resize,ready:Promise.resolve()}
}
