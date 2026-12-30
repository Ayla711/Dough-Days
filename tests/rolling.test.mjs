import test from 'node:test'
import assert from 'node:assert/strict'
import { buildLoaf } from '../src/loaf.ts'
import { rolling } from '../src/rolling.ts'
import { lipAt, survey, slab, enough, roller, steer } from '../src/sheet.ts'

// A flat camera looking down at the table from the front, 31 degrees
// down: where a point of the window is on the table at a height.
const cam = { left: -5, right: 5, top: 3.24, bottom: -2.4 }
const flat = (x, y, height) => ({
  x: cam.left + x * (cam.right - cam.left),
  z: (y * (cam.top - cam.bottom) - cam.top + height * 0.857) / 0.515,
})

test('the axle turns across a curved stroke and stays put when it reverses', () => {
  const r = roller()
  for (const [x, z] of [
    [1, 0],
    [-1, 0],
    [1, -1],
    [0, -1],
    [0, 1],
  ]) {
    const { ax, az } = r
    steer(r, x, z)
    assert.ok(Math.abs(x * r.ax + z * r.az) < 0.015)
    assert.ok(ax * r.ax + az * r.az >= 0)
    assert.ok(Math.abs(Math.hypot(r.ax, r.az) - 1) < 1e-6)
  }
})

test('pickup leaves the dough intact, then a single continuous drag can roll a full sheet in all directions', () => {
  const dough = buildLoaf(),
    rest = dough.pos.array.slice()
  for (let i = 0; i < rest.length; i += 3) dough.lip.array[i / 3] = lipAt(dough.unit[i + 1])
  const clay = { rest, wake() {}, smooth() {} }
  let pose,
    parked = false
  // The pin lies where the kitchen keeps it: behind the dough, to the right.
  const roll = rolling(
    dough,
    clay,
    flat,
    {
      lay(...a) {
        pose = a
        parked = false
      },
      rest() {
        parked = true
      },
      home: { x: 3, z: -1.9, angle: 0.84 },
      shade: null,
    },
  )
  roll.frame(0.05)
  assert.ok(parked)
  assert.ok(roll.hitPin(0.8, 0.342))
  assert.ok(!roll.hitPin(0.5, 0.5))
  assert.ok(!roll.begin(1, 0.5, 0.5))
  roll.take()
  roll.frame(0.5)
  assert.deepEqual(rest, dough.pos.array)
  roll.begin(1, 0.5, 0.45)
  const move = (x, y) => {
    roll.move(1, x, y)
    roll.frame(0.04)
    return pose[4]
  }
  assert.ok(Math.abs(Math.cos(move(0.72, 0.45))) < 0.01)
  move(0.28, 0.45)
  const diagonal = move(0.5, 0.3)
  assert.ok(Math.abs(Math.sin(diagonal) * Math.cos(diagonal)) > 0.4)
  assert.ok(Math.abs(Math.sin(move(0.5, 0.6))) < 0.01)
  move(0.5, 0.3)
  roll.end(1)
  const { tall, holes, cover } = survey(rest, dough.geo.index.array)
  assert.ok(cover >= enough)
  assert.ok(tall < slab + 0.1)
  assert.equal(holes, 0)
  roll.putAway()
  roll.frame(0.5)
  assert.ok(parked)
})

test('extra diagonal passes level a full sheet without emptying the middle or tearing corners', async () => {
  const { sculpt } = await import('../src/sculpt.ts')
  const dough = buildLoaf(), clay = sculpt(dough, null)
  const rest = clay.rest
  for (let i = 0; i < rest.length; i += 3) dough.lip.array[i / 3] = lipAt(dough.unit[i + 1])
  const roll = rolling(dough, clay, flat, { lay() {}, rest() {}, home: { x: 3, z: -1.9, angle: 0.84 } })
  roll.take()
  roll.frame(0.5)
  for (let i = 0; i < 4; i++) {
    roll.begin(1, 0.5, 0.45)
    for (const [x, y] of [
      [0.72, 0.45], [0.28, 0.45], [0.5, 0.3], [0.5, 0.6],
      [0.5, 0.3], [0.75, 0.47], [0.3, 0.47], [0.5, 0.6],
    ]) {
      roll.move(1, x, y)
      roll.frame(0.04)
    }
    roll.end(1)
  }
  const index = dough.geo.index.array
  const s = survey(rest, index)
  assert.ok(s.cover >= enough && s.tall < slab + 0.1)
  assert.equal(s.holes, 0)
  let longest = 0
  for (let i = 0; i < index.length; i++) {
    const a = 3 * index[i], b = 3 * index[i % 3 === 2 ? i - 2 : i + 1]
    longest = Math.max(longest, Math.hypot(rest[a] - rest[b], rest[a + 2] - rest[b + 2]))
    assert.ok((rest[a] / 3.15) ** 2 + (rest[a + 2] / 2.6) ** 2 < 1)
  }
  assert.ok(longest < 0.2, 'stretched triangle spans ' + longest)
})
