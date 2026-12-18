// Keep the grant with each portable copy, even if the source folder stays home.
import {readFileSync} from 'node:fs'

function notice(name, path) {
  const text = readFileSync(new URL(path, import.meta.url), 'utf8').trim()
  if (text.includes('-->')) throw new Error('Cannot embed a comment terminator')
  return '\n<!-- ' + name + '\n' + text + '\n-->\n'
}

export const cableNotice = notice('Interdimensional Cable', '../LICENSE')
export const playerNotice = cableNotice + notice('Three.js', '../THREE-LICENSE.txt')
