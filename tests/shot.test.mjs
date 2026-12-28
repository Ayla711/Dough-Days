import test from 'node:test'
import assert from 'node:assert/strict'
import { between, gaze, lensFor, orbit, shotFor, views } from '../src/shot.ts'

const far = (s) => Math.hypot(s.eye[0] - s.look[0], s.eye[1] - s.look[1], s.eye[2] - s.look[2])
const down = (s) => (Math.asin((s.eye[1] - s.look[1]) / far(s)) * 180) / Math.PI

test('a gaze looks straight ahead and down by the angle asked for', () => {
  const s = gaze([0.2, 1.5, 0.6], 40, 0.9, 35)
  assert.equal(s.look[0], 0.2)
  assert.equal(s.look[1], 0.9)
  assert.ok(s.look[2] < 0.6)
  assert.ok(Math.abs(down(s) - 40) < 1e-9)
})

test('an orbit stands as far off, as far round and as high as asked', () => {
  const s = orbit([0, 0.95, 0.1], 35, 24, 1, 30)
  assert.ok(Math.abs(far(s) - 1) < 1e-9)
  assert.ok(Math.abs(down(s) - 24) < 1e-9)
  // To the right of straight in front, and in front.
  assert.ok(s.eye[0] > 0 && s.eye[2] > 0.1)
})

test('every view has a stance for every subject, above the worktop and in the room', () => {
  for (const view of views)
    for (const subject of ['dough', 'sheet', 'fold', 'bowl', 'loaf', 'basket', 'pot', 'board', 'plate']) {
      const s = shotFor(view, subject, [-1.824, 0.955, -0.147])
      // Eyes above the worktop and no higher than a tall person's.
      assert.ok(s.eye[1] > 1.1 && s.eye[1] < 1.75, view + ' ' + subject)
      // In front of what is looked at, and looking down at it.
      assert.ok(s.eye[2] > s.look[2])
      assert.ok(down(s) > 15 && down(s) < 80)
      assert.ok(s.lens >= 14 && s.lens <= 55)
    }
})

test('the head-down view is nearer and steeper than standing', () => {
  for (const subject of ['dough', 'sheet', 'fold', 'bowl', 'loaf', 'pot', 'board', 'plate']) {
    const up = shotFor('stand', subject),
      low = shotFor('work', subject)
    assert.ok(far(low) < far(up))
    assert.ok(down(low) > down(up))
  }
})

test('the proofing basket is seen from where its picture was taken, whatever the view', () => {
  for (const view of views) {
    const s = shotFor(view, 'basket')
    assert.ok(Math.abs(down(s) - 31) < 1e-6)
    assert.equal(s.eye[0], 0)
    // It looks at where the dough stands on the worktop.
    assert.ok(Math.abs(s.look[2] - 0.102) < 0.002 && s.look[1] === 0.9)
  }
})

test('the hob stances follow the pot', () => {
  const a = shotFor('side', 'pot', [-1.8, 0.95, -0.15]),
    b = shotFor('side', 'pot', [-1.3, 0.95, -0.15])
  assert.ok(Math.abs(b.eye[0] - a.eye[0] - 0.5) < 1e-9)
  assert.ok(Math.abs(b.look[0] - a.look[0] - 0.5) < 1e-9)
})

test('the board and plate stances go where the scene stands them', () => {
  for (const view of views)
    for (const subject of ['board', 'plate']) {
      const a = shotFor(view, subject),
        b = shotFor(view, subject, [0.43, 0.91, 0.21])
      assert.ok(Math.abs(b.eye[0] - a.eye[0] - 0.43) < 1e-9)
      assert.ok(Math.abs(b.look[2] - a.look[2] - 0.108) < 1e-9)
      assert.equal(b.eye[1], a.eye[1])
      assert.equal(b.lens, a.lens)
    }
})

test('each view shows its subject about as large, whatever the subject', () => {
  // How wide each of the scene's models is, in metres.
  const wide = { dough: 0.27, sheet: 0.415, fold: 0.24, loaf: 0.3, board: 0.555, plate: 0.306 }
  for (const view of views)
    for (const [subject, w] of Object.entries(wide)) {
      const s = shotFor(view, subject),
        across = 2 * far(s) * Math.tan((s.lens * Math.PI) / 360) * (16 / 9)
      // Between a fifth and two thirds of a wide window.
      assert.ok(w / across > 0.2 && w / across < 0.67, view + ' ' + subject + ' ' + (w / across).toFixed(2))
    }
})

test('a wide window keeps the lens, a narrow one sees more above and below', () => {
  assert.ok(Math.abs(lensFor(30, 16 / 9) - 30) < 1e-9)
  assert.ok(Math.abs(lensFor(30, 1.15) - 30) < 1e-9)
  const tall = lensFor(30, 390 / 844)
  assert.ok(tall > 55 && tall <= 76)
  assert.equal(lensFor(50, 0.3), 76)
})

test('a walk between stances starts at one and ends at the other', () => {
  const a = shotFor('stand', 'dough'),
    b = shotFor('work', 'dough')
  assert.deepEqual(between(a, b, 0), { eye: [...a.eye], look: [...a.look], lens: a.lens })
  assert.deepEqual(between(a, b, 1), { eye: [...b.eye], look: [...b.look], lens: b.lens })
  const mid = between(a, b, 0.5)
  assert.ok(mid.eye[1] < a.eye[1] && mid.eye[1] > b.eye[1])
})
