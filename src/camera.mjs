// Camera math only. It sees the scene and cannot change the simulation.
const sat=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
export function follow(camera,s,t,still,ratio){
 const vec=()=>new camera.position.constructor()
 const [a,b]=s.players,mid=vec().set((a.x+b.x)/2,(a.y+b.y)/2+1.32,(a.z+b.z)/2)
 const delta=vec().set(b.x-a.x,b.y-a.y,b.z-a.z)
 const velocity=Math.max(...s.players.map(p=>Math.hypot(p.vx,p.vz,p.vy)))
 const speed=sat((velocity-5)/35)
 const e=s.event,age=e?(s.tick-e.tick)/120:100
 const impact=e&&['hit','blastHit','launch','clash','counter','break'].includes(e.type)
 const kick=still||!impact?0:sat(1-age/.31)**2*sat(e.force,.4,1.8)
 // Keep the line of action legible. The camera travels towards the pair
 // during contact. Use both fighters' projected extents to frame a chase.
 const base=still?0:-.54*Math.cos(.67*t)+.19*Math.sin(1.22*t)
 const depth=delta.z/(1+Math.abs(delta.x)+Math.abs(delta.z))
 // Across a depth dodge, changing the sign of x must not flip the camera.
 const sideOn=delta.x/Math.hypot(delta.x,2.1)
 const crossing=1-Math.abs(sideOn)
 const lean=.52*crossing*sat(Math.abs(delta.z)/1.9)
 const yaw=still?0:sat(base-.60*depth*sideOn-lean,-.91,.91)
 const pitch=still?.12:.205+.194*Math.sin(.82*t+.72)+.038*Math.sin(2.12*t)+.085*mid.y/15
 const view=vec().set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
 const right=vec().set(Math.cos(yaw),0,-Math.sin(yaw)),up=vec().crossVectors(view,right)
 camera.aspect=ratio;camera.fov=still?44:43+8*speed+1.5*Math.sin(t*.6)
 const tan=Math.tan(Math.PI*camera.fov/360)
 let arm=2.7/tan
 for(const p of s.players){
  const q=vec().set(p.x,p.y+1.23,p.z).sub(mid)
  const dx=Math.abs(q.dot(right)),dy=Math.abs(q.dot(up))
  const need=Math.max((dx+1.33)/(ratio*.855),(dy+1.77)/.747)
  arm=Math.max(arm,q.dot(view)+need/tan)
 }
 arm*=1.038-.046*kick
 const side=kick*.054*Math.sin(179*t), shake=kick*.06*Math.sin(131*t+.3)
 mid.addScaledVector(up,shake).addScaledVector(right,side)
 camera.position.copy(mid).addScaledVector(view,arm)
 camera.up.set(0,1,0)
 camera.lookAt(mid)
 camera.rotateZ(still?0:.033*Math.sin(1.4*t)+kick*.023*Math.cos(60*t)+.025*speed)
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
