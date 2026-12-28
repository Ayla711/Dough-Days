import test from 'node:test'
import assert from 'node:assert/strict'
import { potPlace, potRim, potFit, inside } from '../src/pot.ts'

// The scene's pot as it stands on the hob, in metres: 28.4 cm across its
// wall, handles to 39.2 cm, rim 11 cm above the grate, floor 1 cm thick.
const box = { min: { x: -2.02, y: 0.945, z: -0.289 }, max: { x: -1.628, y: 1.055, z: -0.005 } },
  floor = 0.955,
  reach = (box.max.x - box.min.x) / (box.max.z - box.min.z)

test("the game's table goes to the middle of the pot's floor", () => {
  const { where, metre, rim, deep } = potPlace(box, floor, 2)
  assert.deepEqual(where.map((v) => +v.toFixed(3)), [-1.824, 0.955, -0.147])
  // The pot's rim is the radius asked for, in the game's units.
  assert.ok(Math.abs(0.142 / metre - 2) < 1e-9)
  assert.equal(rim, 2)
  // Its floor is ten centimetres below the rim.
  assert.ok(Math.abs(deep * metre - 0.1) < 1e-9)
})

test('the pot is as big as the dough was, and its handles stay in a narrow picture', () => {
  // A computer screen is about nine units across, a phone held upright 5.6.
  assert.equal(potRim(9.2, reach), 2)
  const small = potRim(5.56, reach)
  assert.ok(small < 2)
  assert.ok(2 * small * reach < 5.56)
})

test('dough that fits the pot is left at its size', () => {
  assert.equal(potFit(1.2, 0.9, 2, 1.4), 1)
  assert.ok(1.2 < inside * 2)
})

test('wide dough is drawn smaller so it clears the wall', () => {
  const fit = potFit(2.4, 0.8, 2, 1.4)
  assert.ok(fit < 1)
  assert.ok(2.4 * fit < inside * 2)
})

test('tall dough is drawn smaller so it goes under the lid', () => {
  const fit = potFit(1.2, 3, 2, 1.4)
  assert.ok(fit < 1)
  assert.ok(3 * fit <= 1.3 * 1.4 + 1e-9)
})
