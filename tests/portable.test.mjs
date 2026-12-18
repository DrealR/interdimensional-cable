import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = file => readFileSync(new URL('../'+file, import.meta.url), 'utf8')
test('each standalone download carries its own permissions', () => {
  const licence = read('LICENSE').trim()
  const three = read('THREE-LICENSE.txt').trim()
  for (const file of ['spot.html','guest.html','bell.html','index.html','play.html']) {
    const html = read(file)
    assert.ok(html.includes(licence), file)
    if (!['spot.html','guest.html'].includes(file)) assert.ok(html.includes(three), file)
  }
})
test('the sample leaves the personal edition out of the player', () => {
  const player = read('play.html')
  assert.doesNotMatch(player, /data:(?:audio|video)\/|id="nearby-pages"|file:\/\//i)
  const reels = JSON.parse(player.match(/<script id="reels" type="application\/json">([\s\S]+?)<\/script>/)[1])
  assert.deepEqual(Object.keys(reels).sort(), ['duel', 'ferry', 'shore'])
})
