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
    'winter', 'winter', 'kitchen', 'easter', 'kitchen', 'summer',
    'summer', 'summer', 'autumn', 'halloween', 'thanksgiving', 'december',
  ]
  for (let month = 1; month <= 12; month++) {
    for (const portrait of [true, false]) {
      assert.equal(background(month, portrait, true), 'oven')
      const room = rooms[month - 1]
      assert.equal(background(month, portrait, false), portrait && room === 'kitchen' ? 'portrait' : room)
    }
  }
})
