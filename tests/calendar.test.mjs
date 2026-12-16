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

test('December overrides portrait but the oven always takes precedence', () => {
  for (let month = 1; month <= 12; month++) {
    for (const portrait of [true, false]) {
      assert.equal(background(month, portrait, true), 'oven')
      assert.equal(background(month, portrait, false), month === 12 ? 'december' : portrait ? 'portrait' : 'kitchen')
    }
  }
})
