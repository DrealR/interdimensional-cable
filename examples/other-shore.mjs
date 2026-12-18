// Run with: node examples/other-shore.mjs C1-DEG-13-33
// Your show owns this rule. It does not have to return a message.
import { read, send } from '../src/relay.mjs'
const light = read(process.argv[2] || 'C1-DEG-13-33')
if (!light) {
  console.error('I could not hear those bells. Check the card.')
  process.exitCode = 1
} else {
  const tune=light.notes.slice(1)+light.notes[0]
  const answer=send(tune,light.colour,light.windows | 4)
  console.log('The last house opened its shutters. It sang '+tune+'.')
  console.log(answer)
}
