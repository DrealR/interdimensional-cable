// Cable 1. A postcard that fits in a conversation, not a connection to a server.
// C1-DEG-13-NN = three pitches, colour 1, lit windows 1 & 2, two check digits.
const tones = 'DEG'
function check(body) {
  let a = 0
  for (const c of body) a = (a * 31 + c.charCodeAt(0)) % 97
  return String(a).padStart(2,'0')
}
export function send(notes, colour=0, windows=0) {
  if (typeof notes !== 'string' || notes.length !== 3 || !/^[DEG]{3}$/.test(notes)) return null
  if (!Number.isInteger(colour) || colour<0 || colour>2 ||
      !Number.isInteger(windows) || windows<0 || windows>7) return null
  const body = 'C1-'+notes+'-'+colour+windows
  return body+'-'+check(body)
}
export function read(raw) {
  if (typeof raw !== 'string' || raw.length>24 || /[^\x20-\x7e]/.test(raw)) return null
  const code = raw.trim().toUpperCase()
  const m = /^C1-([DEG]{3})-([012])([0-7])-(\d\d)$/.exec(code)
  if (!m || m[4] !== check(code.slice(0,-3))) return null
  return Object.freeze({notes:m[1], colour:Number(m[2]), windows:Number(m[3])})
}
// Your world can substitute its own rule. Never accept a program as a postcard.
export function answer(code, played) {
  const card=read(code)
  if (!card || card.notes !== played) return null
  const next=Array.from(played).reverse().join('')
  const i=tones.indexOf(played[2])
  return send(next,(card.colour+1)%3, card.windows | (1<<i))
}
export function pitch(note) {return note==='D'?62:note==='E'?64:note==='G'?67:null}
