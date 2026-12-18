import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fullFlow,
  quickFlow,
  flow,
  built,
  canGoBack,
  canSkip,
  snapshotFor,
  newRecipe,
  recipeName,
} from '../src/flow.ts'
import { flavours } from '../src/flavour.ts'

test('the full bake has the eleven steps of the spec, in order', () => {
  assert.equal(fullFlow.length, 11)
  assert.deepEqual(fullFlow.slice(0, 5), ['knead', 'stretch', 'fill', 'fold', 'rise'])
  assert.equal(fullFlow.at(-1), 'photo')
})

test('quick bake skips filling and shaping', () => {
  assert.deepEqual(quickFlow, ['knead', 'rise', 'score', 'bake', 'slice', 'photo'])
})

test('a flow only shows steps that are built', () => {
  for (const quick of [true, false])
    for (const s of flow(quick)) assert.ok(built.has(s), s)
  assert.deepEqual(flow(), ['knead', 'rise', 'score', 'bake', 'photo'])
})

test('back moves one step, but never from a baked loaf to before the bake', () => {
  const steps = fullFlow
  const oven = steps.indexOf('bake')
  assert.equal(canGoBack(steps, 0), false)
  for (let i = 1; i <= oven; i++) assert.equal(canGoBack(steps, i), true, steps[i])
  assert.equal(canGoBack(steps, oven + 1), false) // slice -> bake
  assert.equal(canGoBack(steps, oven + 2), true) // photo -> slice
  assert.equal(canGoBack(flow(), flow().indexOf('photo')), false)
})

test('Skip is available only during Rise, Proof and Bake waits', () => {
  for (const stage of fullFlow) {
    const idle = ['rise', 'proof', 'bake'].includes(stage)
    assert.equal(canSkip(stage, 0, false), idle, stage)
    assert.equal(canSkip(stage, 0.99, false), idle, stage)
    assert.equal(canSkip(stage, 1, false), false, stage)
  }
})

test('a covered bake must pause for the player to lift the lid', () => {
  assert.ok(canSkip('bake', 0.4, true))
  assert.equal(canSkip('bake', 0.5, true), false)
  assert.ok(canSkip('bake', 0.5, false))
})

test('going back shows the right saved dough', () => {
  const steps = flow()
  assert.equal(snapshotFor(steps, 0), 'knead')
  assert.equal(snapshotFor(steps, steps.indexOf('rise')), 'knead')
  assert.equal(snapshotFor(steps, steps.indexOf('score')), 'score')
  assert.equal(snapshotFor(steps, steps.indexOf('bake')), 'score')
})

test('bakes are named from what went into them', () => {
  const r = newRecipe()
  assert.equal(recipeName(r), 'Country Loaf')
  assert.equal(recipeName({ ...r, flavour: 'matcha', toppings: ['cinnamon'] }), 'Matcha Cinnamon Loaf')
  assert.equal(recipeName({ ...r, shape: 'muffin', flavour: 'sesame' }), 'Black Sesame Muffin')
  assert.equal(recipeName(newRecipe('muffin')), 'Plain Muffin')
})

test('the six doughs can be told apart, raw and as crumb', () => {
  const all = Object.values(flavours)
  assert.equal(all.length, 6)
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i],
        b = all[j]
      const speckled = Math.abs(a.specks - b.specks) > 0.3
      assert.ok(far(a.raw, b.raw) > 0.12 || speckled, a.name + ' vs ' + b.name)
      assert.ok(far(a.crumb, b.crumb) > 0.12 || speckled, a.name + ' vs ' + b.name)
    }
})
