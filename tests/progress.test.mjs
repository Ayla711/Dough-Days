import test from 'node:test'
import assert from 'node:assert/strict'
import { usable, reminder, keepFor } from '../src/progress.ts'

const points = 12,
  dough = () => ({ xyz: new Float32Array(points) }),
  now = 1_800_000_000_000,
  kept = (more = {}) => ({
    v: 1,
    when: now - 60_000,
    quick: true,
    muffin: false,
    recipe: { flavour: 'matcha', shape: 'bread', toppings: [], quick: true },
    step: 'score',
    left: { knead: dough() },
    live: dough(),
    ...more,
  })

test('a bake left at a later step can be picked up', () => {
  assert.equal(usable(kept(), points, now), true)
  // Rise is a wait: nothing was left there, and nothing is asked of it.
  assert.equal(usable(kept({ step: 'rise', live: undefined }), points, now), true)
  assert.equal(usable(kept({ step: 'knead', left: {} }), points, now), true)
})

test('nothing, untouched dough and a finished bake are not offered', () => {
  assert.equal(usable(undefined, points, now), false)
  assert.equal(usable(kept({ step: 'knead', left: {}, live: undefined }), points, now), false)
  assert.equal(usable(kept({ step: 'photo', left: { knead: dough(), score: dough() } }), points, now), false)
})

test('a bake this version of the game cannot rebuild is not offered', () => {
  // Kept by another version, or with dough of another size.
  assert.equal(usable(kept({ v: 2 }), points, now), false)
  assert.equal(usable(kept({ live: { xyz: new Float32Array(9) } }), points, now), false)
  assert.equal(usable(kept({ left: { knead: { xyz: new Float32Array(9) } } }), points, now), false)
  // A step it passed through is missing its dough.
  assert.equal(usable(kept({ left: {} }), points, now), false)
  // A step of the full bake in a Quick bake, and a muffin in the full bake.
  assert.equal(usable(kept({ step: 'fold' }), points, now), false)
  assert.equal(usable(kept({ quick: false, muffin: true }), points, now), false)
})

test('the full bake needs the dough of every hands-on step before', () => {
  const left = { knead: dough(), stretch: dough(), fill: dough(), fold: dough() }
  assert.equal(usable(kept({ quick: false, step: 'shape', left }), points, now), true)
  assert.equal(usable(kept({ quick: false, step: 'shape', left: { ...left, fill: undefined } }), points, now), false)
})

test('a bake left too long ago is not offered', () => {
  assert.equal(usable(kept({ when: now - keepFor + 1000 }), points, now), true)
  assert.equal(usable(kept({ when: now - keepFor - 1000 }), points, now), false)
  assert.equal(usable(kept({ when: undefined }), points, now), false)
})

test('the question names the dough and the step', () => {
  assert.equal(reminder(kept()), 'Your matcha dough is waiting at Dust & score.')
  assert.equal(
    reminder(kept({ muffin: true, step: 'rise', recipe: { flavour: 'plain' } })),
    'Your muffin is waiting at Rise.',
  )
  assert.equal(reminder(kept({ quick: false, step: 'fold' })), 'Your matcha dough is waiting at Fold & roll.')
})
