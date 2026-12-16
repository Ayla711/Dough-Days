import test from 'node:test'
import assert from 'node:assert/strict'
import { card, tidyName, when, thumbCrop, fileName, limit } from '../src/bakery.ts'
import { newRecipe } from '../src/flow.ts'

test('recipe card lists dough, shape, dusting, scoring and bake', () => {
  assert.deepEqual(card(newRecipe()), [
    ['Dough', 'Plain'],
    ['Shape', 'Loaf'],
    ['Dusting', 'None'],
    ['Scoring', 'None'],
    ['Bake', 'Quick bake'],
  ])
  const r = { ...newRecipe('muffin'), flavour: 'sesame', toppings: ['flour', 'egg'], cuts: 3, quick: false }
  assert.deepEqual(card(r), [
    ['Dough', 'Black Sesame'],
    ['Shape', 'Muffin'],
    ['Dusting', 'Flour, Egg wash'],
    ['Scoring', '3 cuts'],
    ['Bake', 'Full bake'],
  ])
})

test('recipe card names the loaf and its fillings', () => {
  const r = { ...newRecipe(), flavour: 'matcha', fillings: ['jam', 'walnuts'], loaf: 'oval', quick: false }
  assert.deepEqual(card(r).slice(1, 3), [
    ['Shape', 'Oval loaf'],
    ['Filling', 'Rose jam, Walnuts'],
  ])
})

test('recipe card copes with bakes kept by older versions', () => {
  // no toppings, cuts or bake; a topping this version has no name for; no recipe at all
  assert.deepEqual(card({ flavour: 'plain', shape: 'bread' }), card(newRecipe()))
  assert.deepEqual(card({ ...newRecipe(), toppings: ['cinnamon', 'sprinkles'] })[2], [
    'Dusting',
    'Cinnamon, sprinkles',
  ])
  assert.deepEqual(card(undefined), card(newRecipe()))
})

test('a new name is trimmed, single-spaced and capped at 40 characters', () => {
  assert.equal(tidyName('  Sunday   loaf ', 'Old'), 'Sunday loaf')
  assert.equal(tidyName('x'.repeat(60), 'Old').length, 40)
})

test('an empty new name keeps the old one', () => {
  assert.equal(tidyName('   ', 'Country Loaf'), 'Country Loaf')
})

test('dates read as today, yesterday, then a calendar date', () => {
  const now = new Date(2026, 11, 15, 20, 0).getTime()
  assert.equal(when(new Date(2026, 11, 15, 15, 5).getTime(), now), 'Today, 3:05 PM')
  assert.equal(when(new Date(2026, 11, 14, 23, 50).getTime(), now), 'Yesterday, 11:50 PM')
  assert.equal(when(new Date(2026, 11, 3, 9, 0).getTime(), now), 'Dec 3, 2026')
})

test('thumbnail crop is 4:3 and stays inside wide and tall pictures', () => {
  for (const [w, h] of [[1672, 941], [390, 844], [1000, 1000]]) {
    const c = thumbCrop(w, h)
    assert.ok(Math.abs(c.w / c.h - 4 / 3) < 1e-9)
    assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= w && c.y + c.h <= h)
    assert.ok(Math.abs(c.x + c.w / 2 - w / 2) < 1e-9)
  }
})

test('download names are plain lowercase file names', () => {
  assert.equal(fileName('Matcha Cinnamon Loaf'), 'dough-days-matcha-cinnamon-loaf.jpg')
  assert.equal(fileName('  我的面包 #1 '), 'dough-days-1.jpg')
  assert.equal(fileName('面包'), 'dough-days-bake.jpg')
})

test('the shelf holds one hundred bakes', () => assert.equal(limit, 100))
