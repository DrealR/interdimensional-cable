// A guest is a small, declarative card. No external HTML, script, URL or account.
const allowed=['version','name','shape','light','view'];
const bodies=['glider','kite','star'];
const lenses=['sky','guide','clock'];
const palette=['apricot','lagoon','orchid'];
export function guest(raw) {
  if(typeof raw!=='string'||raw.length>384)return null;
  let x;
  try{x=JSON.parse(raw)}catch{return null}
  if(!x||Array.isArray(x)||typeof x!=='object'||Object.keys(x).length!==allowed.length||
     !allowed.every(k=>Object.hasOwn(x,k))||x.version!==1||
     typeof x.name!=='string'||!/^[A-Za-z][A-Za-z -]{0,19}$/.test(x.name)||x.name.trim()!==x.name||
     !bodies.includes(x.shape)||!lenses.includes(x.view)||!palette.includes(x.light))return null;
  const {version,name,shape,light,view}=x;
  return Object.freeze({version,name,shape,light,view});
}
// Explicit cues only. Arguments are never executed and no source message is kept.
export function cue(raw) {
  if(typeof raw!=='string'||raw.length>16)return null;
  const cmd=raw.trim().toLowerCase();
  switch(cmd){
    case '!sky':case '!1':return 'vote sky';
    case '!guide':case '!2':return 'vote guide';
    case '!clock':case '!3':return 'vote clock';
    case '!light':return 'glow';
    default:return null;
  }
}
// A guide has an on-air number and a time. It is shared between projections.
export function programme(tick) {
  if(!Number.isInteger(tick)||tick<0||tick>2147483647)return null;
  const names=['The night post','Fire on the pier','The quiet hour','The paper fleet','The last lighthouse','Morning mail'];
  const index=Math.floor(tick/12000)%6;
  return Object.freeze({index,number:String(11+index),name:names[index],
    next:names[(index+1)%6],remaining:Math.ceil((12000-tick%12000)/120),
    hidden:tick%12000>=7200});
}
