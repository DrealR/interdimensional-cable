import * as T from 'three'
import house from '../assets/room.jpg'
import strait from '../assets/sound.jpg'
import water from '../assets/bay.jpg'
import beyond from '../assets/sky.jpg'
import {direct,arc,pulse,ease,mix,lightAt,lend,unit} from './director.mjs'
import {aperture,lens,letters} from './lens.mjs'
import {opening} from './openings.mjs'
import {ticket} from './ticket.mjs'
import {orbits} from './orbits.mjs'
import {passage} from './passage.mjs'
import {spray} from './spray.mjs'
import {quad,staticNoise,sky} from './weather.mjs'

const uniformMap=obj=>Object.fromEntries(Object.entries(obj).map(([k,value])=>[k,{value}]))
const uniforms=(to,from)=>{for(const k in from)to[k].value=from[k]}
const palettes=[new T.Vector3(1,.585,.182),new T.Vector3(.224,.924,.89),new T.Vector3(.835,.49,1)]
const PI=Math.PI
export function cinema(canvas,{capture=false,quality=1,onReady=()=>{},onError=()=>{}}={}) {
  const r=new T.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:capture,
    powerPreference:'high-performance',stencil:false,failIfMajorPerformanceCaveat:false})
  r.autoClear=false
  r.setPixelRatio(1)
  const camera=new T.PerspectiveCamera(46,1,.015,4500)
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const world=new T.Scene()
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false,samples:2})
  const mirror=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
  const load=new T.TextureLoader(), pending=[]
  function get(url){
    let texture
    pending.push(new Promise((ok,no)=>{texture=load.load(url,ok,undefined,no)}))
    texture.colorSpace=T.NoColorSpace
    return texture
  }
  const back=get(house),bay=get(water),ocean=get(strait),galaxy=get(beyond),noise=staticNoise()
  const mat=uniformMap({uMirror:mirror.texture,uHull: new T.Vector3(),uAfloat:0,uHullAngle:0,uHullSize:1,uBay:bay,uOcean:ocean,uGalaxy:galaxy,uNoise:noise,uPhoto:bay,uLook:new T.Matrix3(),
    uEye:camera.position,uFrustum:new T.Vector2(),uLight:new T.Vector2(),uTime:0,uSpace:0,uNight:0,uDark:0,
    uSun:0,uCloud:0,uGlow:0,uSnow:0,uPhotoOn:0,uSilent:0,uColour:palettes[0]})
  const textTexture=new T.CanvasTexture(letters())
  const optics=uniformMap({uLetters:textTexture,uVersion:0,uRoom:back,uMovie:target.texture,uNoise:noise,uBox:new T.Vector2(),uSize:new T.Vector2(),
    uAspect:1,uClock:0,uActive:0,uZoom:1,uGlass:0,uFlash:0,uSilent:0,uRush:0,uNight:0,uLightOn:0,uReturn:0,uRest:0,uTint:palettes[0]})
  const infinity=quad(mat,sky),glass=quad(optics,lens)
  const sail=passage(world,noise,ocean),wake=spray(world),planets=orbits(world,noise),fare=ticket(world)
  const waterline=new T.Mesh(new T.PlaneGeometry(500,500),
    new T.MeshBasicMaterial({colorWrite:false,depthWrite:true,depthTest:true,side:T.DoubleSide}))
  waterline.rotation.x=-Math.PI/2
  waterline.renderOrder=-101
  world.add(waterline)
  let w=0,h=0,forced=null,loaded=false,lost=false,photo=null,token=null
  let gifts=[]
  const resize=()=>{
    const dpr=capture?1:Math.min(2,window.devicePixelRatio||1)
    const cw=forced?.[0]||canvas.clientWidth||window.innerWidth,ch=forced?.[1]||canvas.clientHeight||window.innerHeight
    const factor=capture?1:Math.min(dpr,Math.sqrt(1520000/(cw*ch)))*quality
    const width=Math.max(1,Math.round(cw*factor)),height=Math.max(1,Math.round(ch*factor))
    if(width===w&&height===h)return
    w=width;h=height
    r.setSize(w,h,false);target.setSize(w,h);mirror.setSize(Math.max(1,w>>1),Math.max(1,h>>1))
    optics.uSize.value.set(w,h)
    optics.uAspect.value=w/h
  }
  function size(a,b){forced=a&&b?[a,b]:null;resize()}
  function add(tick,x,y,colour=0){gifts=lend(gifts,tick,x,y,colour)}
  const ready=Promise.all(pending).then(()=>{loaded=true;resize();onReady()})
  ready.catch(onError)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true})
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize();onReady()})
  // Camera, atmosphere and objects are evaluated at a fixed show tick.
  function draw(s,mode='sky',card={},opts={}){
    if(!loaded||lost)return false
    resize()
    const interactive=mode==='guide', clock=mode==='clock'
    const d=direct(s.tick,{flight:s.lifted,reduced:!!opts.reduced})
    const {t,night,space}=d
    d.respond=opts.respond;d.masks=opts.masks
    const version=opts.cover?0:['room','snow','wake'].indexOf(opening(Math.floor(s.tick/12000),opts.seed||0,opts.opening))
    const a=aperture(d,w/h)
    if(version>0 && t<7)Object.assign(a,{on:1,zoom:Math.max(4.55,(w/h)/.429),glass:0,ratio:w/h,w:1,h:1})
    const now=opts.gifts||gifts, light=lightAt(now,s.tick)
    d.eye=camera.position
    d.tap=light.last
    d.listen=opts.listen
    const col=palettes[(light.count?light.last.colour:['apricot','lagoon','orchid'].indexOf(card?.light))]||palettes[0]
    if(opts.image!==token){
      photo?.dispose()
      photo=null;token=opts.image
      if(token?.naturalWidth||token?.width){photo=new T.Texture(token);photo.needsUpdate=true}
    }
    const settle=arc(5.8,8.3,88,92,t)
    const live=d.isSlow?0:settle
    const x=live*(.61*Math.sin(t*.432)+.15*Math.cos(t*1.061)+s.x*.075)
    const pitch= d.isSlow?.03:.046+.026*Math.sin(.67*t)*live+.036*arc(7,14,17,21,t)
      +d.liftAngle-.046*arc(19,21.52,27.8,31,t)+.082*arc(55.2,58,63.3,66,t)+.022*Math.sin(.88*t)*d.trail+(interactive?-.065+.0039*s.y:0)
    const portrait=1-ease(.49,1.03,a.ratio)
    const towardMoon=1-ease(11.9,17.9,t)+ease(82,87.2,t)
    const yaw=live*(.079*Math.sin(.44*t+.82)+.0026*s.x+(interactive?s.vx*.0061:0))*(1-.83*portrait)
      +portrait*(.216*towardMoon+.035*arc(10.6,14.2,20,23,t)-.188*arc(72,79,81,88,t))
    camera.aspect=a.ratio
    camera.fov=d.fov+(interactive?7:0)+(clock?5:0)+(a.ratio<1?(1-a.ratio)*20:0)
    camera.rotation.set(pitch,-yaw,d.lean+(interactive?s.vx*.0091*live:0),'YXZ')
    const linger=arc(19,21.3,27.54,30.44,t)
    camera.position.set(x,mix(d.y,.896+.082*Math.sin(t*3),linger)+(interactive?-.11:0),-d.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    const half=Math.tan(camera.fov*PI/360)
    mat.uLook.value.setFromMatrix4(camera.matrixWorld)
    mat.uFrustum.value.set(half*a.ratio,half)
    mat.uLight.value.set((light.first.x-.5)*.52,.055)
    uniforms(mat,{uTime:t,uSpace:space,uNight:night,uDark:d.dark,uSun:d.sun,uCloud:d.cloud,uGlow:light.glow,
      uColour:col,uSnow:0,uPhotoOn:photo?1:0,uPhoto:photo||bay,uSilent:d.isSlow?1:0})
    const rush=Math.max(pulse(t,5.86,.56)*.53,pulse(t,36.8,1.73),pulse(t,52.8,1.93)*.62,pulse(t,68.9,1.68))
    optics.uBox.value.set(a.w,a.h)
    uniforms(optics,{uVersion:version,uClock:opts.cover?(opts.coverTime||0):t,uActive:opts.cover?0:a.on,
      uZoom:a.zoom,uGlass:a.glass,uFlash:d.flash,uSilent:d.isSlow?1:0,uRush:d.isSlow?0:rush,uNight:night,
      uReturn:d.out*light.glow,uLightOn:light.glow,uTint:col,uRest:mode?0:1})
    const ctx={camera,d,s,mode,interactive,clock,card,light,col,now,half,ratio:a.ratio,width:w,height:h,opts}
    if(!opts.cover&&mode&&a.on>0){
      planets(ctx)
      fare(ctx)
      const vessel=sail(ctx)
      const keel=vessel.lead.root
      // Ra is behind this camera. On the water the three remain together.
      // When Chai takes the camera, the person holding it can finally board.
      const ra=vessel.lead.crew?.[2]?.root
      if(ra)ra.visible=true
      const shape=keel.position
      waterline.visible=space<.01 && t<33 || space<.01 && t>75
      waterline.position.set(shape.x,.003,shape.z)
      const wet=keel.visible && !interactive?1-ease(.08,.89,shape.y):0
      wake(ctx,vessel,wet)
      mat.uHull.value.copy(shape)
      uniforms(mat,{uAfloat:wet,uHullAngle:keel.rotation.y,uHullSize:keel.scale.x})
      if(wet>.002){
        r.setRenderTarget(mirror)
        r.setClearColor(0x000000,0)
        r.clear()
        keel.scale.y*=-1
        shape.y*=-1
        r.render(keel,camera)
        shape.y*=-1
        keel.scale.y*=-1
      }
      r.setRenderTarget(target)
      r.clear()
      r.render(infinity,screen)
      if(ra&&opts.raAtLens&&!(t>=90&&t<99.97))ra.visible=false
      r.render(world,camera)
      if(ra)ra.visible=true
    }
    r.setRenderTarget(null)
    r.clear()
    r.render(glass,screen)
    return true
  }
  function reset(){gifts=[]}
  function dispose(){
    for(const scene of [glass,infinity,world])scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    for(const tex of [back,bay,ocean,galaxy,noise,photo,textTexture])tex?.dispose()
    target.dispose();mirror.dispose()
    r.dispose()
  }
  return {ready,draw,add,reset,size,dispose,get available(){return loaded&&!lost},get gifts(){return [...gifts]}}
}
