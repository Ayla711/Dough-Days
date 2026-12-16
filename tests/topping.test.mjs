import test from 'node:test'
import assert from 'node:assert/strict'
import { resample, pathLength, cutVerdict, maxCuts, minCut, cutPoints, powders, glazes } from '../src/topping.ts'
import { recipeName, newRecipe, toppingName } from '../src/flow.ts'

test('a path is resampled to evenly spaced points that keep its ends', () => {
  const path = [[0, 0, 0], [0.1, 0, 0], [1, 0, 0], [3, 0, 0]]
  const out = resample(path)
  assert.equal(out.length, cutPoints)
  assert.deepEqual(out[0], [0, 0, 0])
  assert.deepEqual(out.at(-1), [3, 0, 0])
  const step = pathLength(path) / (cutPoints - 1)
  for (let i = 1; i < out.length; i++)
    assert.ok(Math.abs(pathLength([out[i - 1], out[i]]) - step) < 1e-9)
})

test('resampling a single point repeats it', () => {
  assert.deepEqual(resample([[2, 3, 4]], 3), [[2, 3, 4], [2, 3, 4], [2, 3, 4]])
})

test('a short stroke is not a cut', () => {
  assert.equal(cutVerdict([[0, 0, 0], [minCut * 0.9, 0, 0]], 0), 'short')
  assert.equal(cutVerdict([[0, 0, 0], [minCut * 1.1, 0, 0]], 0), 'ok')
})

test('a loaf takes five cuts and no more', () => {
  const long = [[0, 0, 0], [2, 0, 0]]
  assert.equal(cutVerdict(long, maxCuts - 1), 'ok')
  assert.equal(cutVerdict(long, maxCuts), 'full')
})

test('the spec\'s powders and glazes are all there', () => {
  assert.deepEqual(Object.keys(powders), ['flour', 'cinnamon', 'cocoa', 'matcha', 'sugar'])
  assert.deepEqual(Object.keys(glazes), ['butter', 'egg', 'honey', 'milk'])
  assert.equal(toppingName('egg'), 'Egg wash')
  assert.equal(toppingName('sugar'), 'Powdered sugar')
})

test('flour, milk and egg wash stay out of a bake\'s name', () => {
  const r = newRecipe()
  assert.equal(recipeName({ ...r, toppings: ['flour', 'egg'] }), 'Country Loaf')
  assert.equal(recipeName({ ...r, toppings: ['flour', 'cocoa', 'honey'] }), 'Cocoa Honey Loaf')
  assert.equal(recipeName({ ...r, toppings: ['sugar'] }), 'Sugar Loaf')
})
