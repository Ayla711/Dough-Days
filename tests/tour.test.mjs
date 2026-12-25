import test from 'node:test'
import assert from 'node:assert/strict'
import { fullFlow } from '../src/flow.ts'
import {
  tips,
  fresh,
  key,
  parse,
  opening,
  due,
  told,
  again,
  lesson,
  advance,
  patience,
} from '../src/tour.ts'

test('every step of the full bake has a tip to show', () => {
  for (const s of fullFlow) {
    const t = tips[s]
    assert.ok(t, s)
    assert.ok(t.title.length > 3, s + ' title')
    assert.ok(t.say.length > 10 && /[.!]$/.test(t.say), s + ' sentence')
    assert.ok(typeof t.demo === 'string' && t.demo, s + ' demo')
  }
})

test('nothing stored, or something broken, counts as nothing seen', () => {
  for (const raw of [null, undefined, '', 'not json', '{"steps":', '7', '"knead"', 'null', '[]'])
    assert.deepEqual(parse(raw), { ...fresh(), steps: [] }, String(raw))
  assert.equal(key, 'dough-days-tour')
})

test('what was stored comes back, without unknown steps or repeats', () => {
  const seen = parse(
    JSON.stringify({ intro: true, welcome: true, off: false, hands: true, steps: ['knead', 'fly', 'bake', 'knead', 3, null] }),
  )
  assert.deepEqual(seen, { intro: true, welcome: true, off: false, hands: true, steps: ['knead', 'bake'] })
  // Only a real true counts as seen.
  assert.deepEqual(parse('{"intro":"yes","welcome":1,"off":"false","steps":"knead"}'), fresh())
  // It survives being stored again.
  assert.deepEqual(parse(JSON.stringify(seen)), seen)
})

test('the game opens with the film, then the welcome card, then neither', () => {
  const none = fresh()
  assert.equal(opening(none, true), 'intro')
  // No film to show yet: straight to the card.
  assert.equal(opening(none, false), 'welcome')
  assert.equal(opening({ ...none, intro: true }, true), 'welcome')
  assert.equal(opening({ ...none, intro: true, welcome: true }, true), 'none')
  assert.equal(opening({ ...none, welcome: true }, false), 'none')
  // A film that arrives later is still shown once.
  assert.equal(opening({ ...none, welcome: true }, true), 'intro')
})

test('tour=off opens straight into the game', () => {
  assert.equal(opening(fresh(), true, true), 'none')
  assert.equal(opening(fresh(), false, true), 'none')
})

test('a tip is due once the card is answered, tips are on and the step is new', () => {
  const seen = { ...fresh(), welcome: true }
  assert.equal(due(fresh(), 'knead'), false)
  assert.equal(due(seen, 'knead'), true)
  assert.equal(due({ ...seen, off: true }, 'knead'), false)
  assert.equal(due({ ...seen, steps: ['knead'] }, 'knead'), false)
  assert.equal(due({ ...seen, steps: ['knead'] }, 'stretch'), true)
})

test('a step is told once', () => {
  const one = told({ ...fresh(), welcome: true }, 'fill')
  assert.deepEqual(one.steps, ['fill'])
  assert.equal(due(one, 'fill'), false)
  const two = told(one, 'fill')
  assert.deepEqual(two.steps, ['fill'])
  assert.equal(two, one)
  assert.deepEqual(told(one, 'fold').steps, ['fill', 'fold'])
  // The record handed in is left as it was.
  assert.deepEqual(one.steps, ['fill'])
})

test('showing the tips again starts them over but not the film', () => {
  const seen = { intro: true, welcome: true, off: true, hands: true, steps: ['knead', 'rise'] }
  assert.deepEqual(again(seen), { intro: true, welcome: true, off: false, hands: false, steps: [] })
  // Asked for before the card was ever answered, the tips still come.
  const early = again(fresh())
  assert.equal(early.welcome, true)
  assert.equal(early.intro, false)
  assert.equal(due(early, 'knead'), true)
})

test('the camera lesson goes from a hand in view to a press to done', () => {
  assert.equal(advance('check', 'hand', true), 'try')
  assert.equal(advance('try', 'stroke', true), 'nice')
  // Away from Knead there is nothing to try.
  assert.equal(advance('check', 'hand', false), 'nice')
  // Anything else changes nothing.
  assert.equal(advance('check', 'stroke', true), 'check')
  assert.equal(advance('check', 'stroke', false), 'check')
  assert.equal(advance('try', 'hand', true), 'try')
  assert.equal(advance('try', 'hand', false), 'try')
  assert.equal(advance('nice', 'hand', true), 'nice')
  assert.equal(advance('nice', 'stroke', true), 'nice')
})

test('the lesson teaches the press of the recogniser that is on', () => {
  const classic = lesson(false),
    two = lesson(true)
  assert.notEqual(classic.try.say, two.try.say)
  assert.match(two.try.say, /flat hand/)
  assert.match(classic.try.say, /Point/)
  assert.equal(classic.check.title, two.check.title)
  for (const words of [classic, two]) {
    for (const part of ['check', 'try', 'nice']) {
      assert.ok(words[part].title, part)
      assert.ok(words[part].say, part)
    }
    assert.ok(words.stuck.length > 20)
  }
  assert.ok(patience > 0)
})
