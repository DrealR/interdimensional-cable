// One deterministic world. One step is 1/120 s, irrespective of screen refresh.
// All distances here are stage units. The glide models an assisted aircraft.
const limits = { x: 26, y: 15 };
const path = [[0,0],[-12,5],[11,7],[16,-5],[-7,-6],[0,8],[-15,0],[9,6],[0,0]];
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export function gate(index) {
  if (!Number.isSafeInteger(index) || index < 0 || index > 1000000) return null;
  const [x,y] = path[index % path.length];
  return {index, x, y, z: 104 + 118 * index, radius: 8.75};
}
export function begin() {
  return {tick:0, x:0, y:0, z:0, vx:0, vy:0, speed:25, next:0, hits:0,
    run:0, springs:0, lifted:0, last:null, trails:[]};
}
export function step(s, control) {
  const aim = gate(s.next);
  const auto = !control || !Number.isFinite(control.x) || !Number.isFinite(control.y);
  const dt = 1/120;
  const wind = Math.sin(s.tick/131) * 1.45;
  const drive = (x,v,d,n,breeze) => {
    const force = 8.3 * (clamp(d,-n,n)-x) - 4.9*v + breeze;
    v = clamp(v+dt*force,-24,24);
    const u = x+dt*v;
    return [clamp(u,-n,n),Math.abs(u)>n ? -.18*v : v];
  };
  let [x,vx] = drive(s.x,s.vx,auto?aim.x:control.x,limits.x,wind);
  let [y,vy] = drive(s.y,s.vy,auto?aim.y:control.y,limits.y,-.36*wind);
  // The invisible bank is a springboard. A deliberate wide turn opens a higher route.
  const touched = !auto && Math.abs(control.x)>=25.5 && Math.abs(x)>24.5;
  const jump = touched && s.lifted===0;
  let lifted=Math.max(0,s.lifted-1);
  if(jump){lifted=720; vx=-Math.sign(x)*24; vy=20}
  if(lifted>570){vx += (-Math.sign(x)*16-vx)*.042; x=clamp(s.x+vx*dt,-26,26)}
  const speed = s.speed+dt*1.3*((control?.boost===true || lifted>430?44:26)-s.speed-.24*vy);
  const z = s.z+dt*speed;
  let {hits,next,run,last,trails}=s;
  if(z>=aim.z){
    const f = (aim.z-s.z)/(z-s.z);
    const miss = Math.hypot(aim.x-(s.x+f*(x-s.x)),aim.y-(s.y+f*(y-s.y)));
    const hit = miss<=aim.radius;
    hits+=hit?1:0;
    run=hit?run+1:0;
    last={hit,index:next,tick:s.tick+1,miss};
    next++;
  }
  if(s.tick%12===0)trails=[...trails.slice(-30),[x,y,z]];
  return {tick:s.tick+1,x,y,z,vx,vy,speed,hits,next,run,springs:s.springs+Number(jump),lifted,last,trails};
}
// The same fixed step can run at 24 fps, 60 fps, or in a headless replay.
export function advance(s,input,ticks) {
  if(!Number.isInteger(ticks)||ticks<0||ticks>72000)return null;
  for(let i=0;i<ticks;i++)s=step(s,input);
  return s;
}
export function address(s) {
  return Object.freeze({version:1, channel:'lantern-bay', segment:s.next%9, day:1+Math.floor(s.tick/72000), tick:s.tick%72000});
}
