// A travelling camera. The same world-space speed carries across each threshold.
export const rate = 120;
export const run = 100;
export const unit = x => Math.max(0,Math.min(1,x));
export const mix = (a,b,u) => a+(b-a)*u;
export const ramp = (a,b,x) => unit((x-a)/(b-a));
export const ease = (a,b,x) => { const u=ramp(a,b,x); return u*u*(3-2*u); };
export const arc = (a,b,c,d,x) => ease(a,b,x)*(1-ease(c,d,x));
export const pulse = (t,x,d=1) => Math.exp(-(((t-x)/d)**2));

// Monotone integrals of velocity. Crossing the frame, a cloud or the lip of
// the estuary must never reset the path or stop us for a dissolve.
function travel(t,knots) {
  let z=0;
  for(let i=1;i<knots.length;i++){
    const [a,va]=knots[i-1], [b,vb]=knots[i], u=ramp(a,b,t);
    z+=(b-a)*(va*u+(vb-va)*u*u*u*(1-.5*u));
  }
  return z;
}
const route = [[0,.12],[2,.6],[4,3],[6,12],[10,22],[15,13],[18,5],[23,2.3],
  [26,3.5],[30,12],[34,30],[38,52],[41,21],[45,18],[49,27],[52,53],[55,22],[59,3],
  [63,1.6],[66,4],[69,49],[72,33],[77,18],[82,12],[87,5.7],[93,1],[100,.12]];
export function distance(t) {return travel(t,route)}
export function direct(tick, opts={}) {
  const t=tick/rate%run, ep=Math.floor(tick/rate/run)%6;
  const isSlow=!!opts.reduced;
  const x=isSlow?0:1;
  const lift=opts.flight||0, breech=lift>0?1-lift/720:0;
  // Flying into the wall opens a six second shortcut along the same axis.
  const entrance=arc(0,.22,.72,1,breech);
  const crossing=arc(35.5,38.3,68.6,71.1,t);
  const space=Math.max(crossing,entrance);
  const night=arc(52.2,56.1,67.3,70.7,t);
  const dark=arc(19.2,21.4,25,31,t);
  const cast=arc(9.6,13,83,89,t);
  const turn=arc(12.6,16.2,18.2,21.7,t)+arc(55,59,63.4,66.3,t);
  const sun=ease(23,36,t)*(1-ease(87,94,t));
  const first=ease(1.34,2.61,t);
  const out=ease(91.3,97.65,t);
  const through=ease(1.5,6.84,t)*(1-ease(90.6,97.65,t));
  const wet=arc(2.25,6.9,90,96,t);
  // Physical camera moves FORWARD with increasing image-plane velocity.
  const surge=(1/(1-through*.814)-1)/4.376344086;
  const lean= !x?0:x*(.051*Math.sin(.83*t)*wet+.20*pulse(t,33,1.85)-.29*pulse(t,41.15,2.1)+
       .115*pulse(t,45,1.6)+.34*pulse(t,50.1,2.24)-.21*pulse(t,68.1,1.3)+.09*pulse(t,71,2.3));
  const h=.9+.72*ease(5,10,t)-1.12*arc(10,13,17,21,t)+2.2*arc(23,29,74,83,t)
        +11*arc(30,36,70,76,t)+2.1*arc(71,75,77,82,t);
  const y= isSlow?1.65:h+.11*Math.sin(1.86*t)+.045*Math.cos(3.42*t);
  const liftAngle=.23*arc(26,35.6,39,46,t)+.1*pulse(t,51,2.25)-.13*pulse(t,70.2,2.5);
  const scroll=(opts.fast||0);
  const z=distance(t)+scroll;
  const fov=48+x*(4.3*wet-7.9*turn+12*arc(29.3,37.2,40,43,t)+8*pulse(t,51.3,2.7)
       +12*pulse(t,69,.98)+7*entrance);
  const cloud=Math.max(pulse(t,36.74,1.16),pulse(t,69.72,1.03),
                pulse(breech,.132,.079)*(lift>0?1:0),pulse(breech,.88,.07)*(lift>0?1:0));
  const flash=Math.min(1.16,.86*pulse(t,37.36,.47)+.64*pulse(t,53.56,.7)+pulse(t,69.93,.41)
     +.14*pulse(t,5.93,.35)+.38*cloud)*(isSlow?.08:.79);
  const trail=arc(25,34,55,58,t)+arc(63,68,73,79,t);
  return {t,ep,isSlow,space,night,dark,sun,cast,turn,first,out,wet,through,surge,lean,y,
    liftAngle:liftAngle*(isSlow?.2:1),z,fov,cloud,flash,trail,entrance,breech};
}

// The first book can finish without any input. A visitor's light survives the cut
// to the far shore. Only normalized coordinates and this show's own tick travel.
export function lend(previous,tick,x,y,colour=0){
  if(!Number.isSafeInteger(tick)||tick<0||!Number.isFinite(x)||!Number.isFinite(y))return previous;
  if(previous.length&&tick-previous.at(-1).tick<17)return previous;
  const light={tick,x:unit(x),y:unit(y),colour:[0,1,2].includes(colour)?colour:0};
  return [...previous.slice(-63),Object.freeze(light)];
}
export function lightAt(gifts,tick){
  const start=Math.floor(tick/12000)*12000;
  let first=null, last=null, count=0;
  for(const a of gifts)if(a.tick<=tick&&a.tick>=start){first??=a;last=a;count++}
  const alone={tick:start+25.5*rate,x:.52,y:.74,colour:0};
  return {source:first?'visitor':'keeper', count, first:first||alone,last:last||alone,
    glow:ease(0,1.45,(tick-(first||alone).tick)/rate)};
}
