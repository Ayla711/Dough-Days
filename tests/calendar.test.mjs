import test from 'node:test'
import assert from 'node:assert/strict'
import { settings, background, skies } from '../src/calendar.ts'

test('local calendar and original light are the safe defaults', () => {
  for (const value of [null, 'invalid', 'null', '{}', '{"month":0}', '{"month":13,"sky":"fog"}', '{"month":4.2}'])
    assert.deepEqual(settings(value), {month: null, sky: 'Sunny'})
})

test('manual and automatic months preserve independent weather choices', () => {
  for (const sky of skies)
    for (const month of [null, 1, 11, 12])
      assert.deepEqual(settings(JSON.stringify({month, sky})), {month, sky})
})

test('all months use their seasonal kitchens, with the oven taking precedence', () => {
  const rooms = [
    'winter', 'winter', 'spring', 'easter', 'spring', 'summer',
    'summer', 'summer', 'autumn', 'halloween', 'thanksgiving', 'december',
  ]
  for (let month = 1; month <= 12; month++) {
    for (const portrait of [true, false]) {
      assert.equal(background(month, portrait, true), 'oven')
      const room = rooms[month - 1]
      assert.equal(background(month, portrait, false), room)
    }
  }
})

test('the whole photograph is drawn once at native scale for every kitchen', async () => {
  const { frameKitchen } = await import('../src/framing.ts')
  for (let month = 1; month <= 12; month++) {
    const photo = { name: background(month, false, false), naturalWidth: 1672, naturalHeight: 941 }
    const draws = []
    const canvas = { getContext: () => ({ drawImage: (...args) => draws.push(args) }) }
    frameKitchen(canvas, photo)
    assert.deepEqual([canvas.width, canvas.height], [1672, 941])
    assert.deepEqual(draws, [[photo, 0, 0]])
  }
})

test('the rear corner is a separate native-scale layer behind the butter dish', async () => {
  const { frameKitchen } = await import('../src/framing.ts')
  const photo = { naturalWidth: 1672, naturalHeight: 941 }
  const corner = { width: 204, height: 70 }
  const draws = []
  const canvas = { getContext: () => ({ drawImage: (...args) => draws.push(args) }) }
  frameKitchen(canvas, photo, corner)
  assert.deepEqual(draws, [[photo, 0, 0], [corner, 1468, 204]])
  assert.equal(draws[1][1] + corner.width, photo.naturalWidth)
})
