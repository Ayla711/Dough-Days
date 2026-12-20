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
    'winter', 'valentine', 'spring', 'easter', 'wisteria', 'summer',
    'lake', 'peach', 'autumn', 'halloween', 'thanksgiving', 'december',
  ]
  assert.equal(new Set(rooms).size, 12)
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

test('the oven, jar and butter share one projection with the kitchen worktop', async () => {
  const { drawPantry } = await import('../src/framing.ts')
  const corner = { naturalWidth: 1352, naturalHeight: 1163 }
  const draws = []
  drawPantry({ drawImage: (...args) => draws.push(args) }, corner)
  assert.equal(draws.length, 1)
  const [[image, x, y, width, height]] = draws
  assert.equal(image, corner)
  assert.equal(x + width, 1672)
  assert.ok(Math.abs(height - width * corner.naturalHeight / corner.naturalWidth) < 1)
  assert.ok(Math.abs(y + 528 * height / corner.naturalHeight - 240) < 1)
})

test('the bowl keeps its aspect ratio, contact depth and animation registration', async () => {
  const { bowlX, bowlY, sourceY, windowY, windowCut } = await import('../src/bowl.ts')
  assert.ok(Math.abs(bowlX(480) - 326.4) < 1e-8)
  assert.ok(Math.abs(bowlX(661) - 449) < 1, "the window frames align")
  assert.equal(bowlY(240), 240)
  assert.ok(Math.abs(bowlY(430) - bowlY(150) - bowlX(280)) < 1e-8)
  for (const y of [126.5, 215, 222, 286, 303, 318.5, 430])
    assert.ok(Math.abs(sourceY(bowlY(y)) - y) < 1e-8)
  for (let month = 1; month <= 12; month++) {
    const room = background(month, false, false)
    assert.equal(windowY(room, 0), 0)
    assert.equal(windowY(room, windowCut(room)), bowlY(windowCut(room)))
    assert.equal(windowY(room, 146), bowlY(146))
  }
})

test('the twelve month selections use twelve distinct files', async () => {
  const { readFileSync } = await import('node:fs')
  const files = []
  for (let month = 1; month <= 12; month++) {
    const scene = background(month, false, false)
    const extension = scene === 'december' ? '.png' : '.webp'
    const data = readFileSync(new URL('../public/' + scene + extension, import.meta.url))
    assert.ok(!files.some(previous => previous.equals(data)), scene)
    files.push(data)
  }
})
