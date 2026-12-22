import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, SphereGeometry, Mesh, Vector3, Quaternion, Matrix4 } from 'three'
import { nextBite, biteEdge, crustOffset, remains, tornEdge } from '../src/bites.ts'
import { contactContour } from '../src/boardLight.ts'
import { fits, garnishFootprint } from '../src/garnish.ts'
import { arrangement } from '../src/plating.ts'

const box = { left: -1.4, right: 1.4, low: 0, high: 1.6 }

test('scallops advance monotonically from either end even if the tap crosses the centre', () => {
  for (const side of [-1, 1]) {
    let previous
    for (let k = 0; k < 40 && !previous?.gone; k++) {
      const bite = nextBite(box, k ? -side : side, k % 2 ? 0.01 : 1.56, previous)
      assert.equal(bite.edge[0], side)
      for (let j = 0; j <= 100; j++) {
        const y = (j / 100) * box.high
        const x = biteEdge(bite.edge, y)
        if (previous) assert.ok(remains(previous.edge, x, y))
        assert.ok(!remains(bite.edge, x + side * 0.01, y))
      }
      previous = bite
    }
    assert.ok(previous.gone && previous.count > 10 && previous.count < 40)
  }
})

test('the torn face joins the two knife planes in the local basis of an angled loaf', () => {
  const loaf = new BoxGeometry(5, 1.6, 5).translate(0, 0.8, 0)
  for (const angle of [0, 0.37, Math.PI / 2]) {
    const nx = Math.cos(angle),
      nz = Math.sin(angle)
    const { edge } = nextBite(box, -0.75, 0.8)
    const { geometry, samples } = tornEdge(
      loaf.attributes.position.array,
      loaf.index.array,
      [nx, nz],
      -0.44,
      0.08,
      box,
      edge,
    )
    assert.ok(samples.length > 350)
    for (const v of samples) {
      const d = nx * v.x + nz * v.z
      assert.ok(d >= -0.445 && d <= 0.085)
      assert.ok(Math.abs(nx * v.z - nz * v.x - biteEdge(edge, v.y)) < 1e-5)
    }
    assert.ok(geometry.index.count > 1000)
    geometry.dispose()
  }
  loaf.dispose()
})

test('a garnish must clear both the lip and the nearest crust edge', () => {
  const slices = [
    [
      [-1, -1],
      [1, -1],
      [1, 0.5],
      [-1, 0.5],
      [-1, -1],
    ],
  ]
  assert.ok(!fits(0.2, 0, 0.15, 2.66, slices))
  assert.ok(!fits(1.07, 0.3, 0.15, 2.66, slices))
  assert.ok(!fits(2.16, 0, 0.15, 2.66, slices))
  assert.ok(fits(1.36, 0, 0.15, 2.66, slices))
})

test('eating a supporting slice drops the upper slice and removes the old shadow', () => {
  const slots = [0, 1].map(() => ({ pivot: new Vector3(), half: 0.12 }))
  const poses = new Map(slots.map((_, i) => [i, { p: new Vector3(), q: new Quaternion(), size: 1 }]))
  const points = [
    [-1, -0.4],
    [1, -0.4],
    [1, 0.4],
    [-1, 0.4],
  ].map(([x, z]) => new Vector3(x, 0, z))
  const tray = arrangement(poses, slots, [{ points }, { points }], 2.66)
  const first = tray.layout().get(1).p.y
  tray.refresh(0, [])
  const rest = tray.layout()
  assert.ok(rest.get(1).p.y < first)
  assert.ok(!rest.has(0) && !tray.shadows.has(0))
  tray.refresh(0, points)
  assert.equal(tray.layout().get(1).p.y, first)
})

test('the close shadow follows the concave bite instead of bridging the gap', () => {
  // A slice laid on its cut face maps local Y to depth and U to screen X.
  const world = new Matrix4().makeRotationX(Math.PI / 2)
  const { edge } = nextBite(box, -1.1, 0.8)
  const path = contactContour(world, { n: [0, -1], edge, points: [] })([
    [-1.14, 0],
    [1.14, 0],
    [1.14, 1.6],
    [-1.14, 1.6],
    [-1.14, 0],
  ])
  const left = path.filter(([x, z]) => x < 0 && Math.abs(z - 0.8) < 0.02)
  assert.ok(left.length > 0)
  for (const [x, z] of left) assert.ok(Math.abs(x - biteEdge(edge, z)) < 1e-6)
  assert.ok(path.some(([x]) => x > 1.13))
})

test('a mouthful removes a local patch, leaving the other edges intact', () => {
  const { edge } = nextBite(box, -1, 0.8)
  assert.ok(remains(edge, box.left, 0.03))
  assert.ok(remains(edge, box.left, 1.56))
  assert.ok(!remains(edge, box.left, 0.8))
  let total = 0
  for (let j = 0; j < 100; j++) total += Math.max(0, biteEdge(edge, j * 0.016) - box.left)
  assert.ok(total / (100 * 2.8) < 0.09)
})

test('a rounded slice can be finished in small bites without dropping a large last piece', () => {
  const border = Array.from({ length: 100 }, (_, i) => {
    const a = (i * Math.PI * 2) / 100
    return [Math.cos(a) * 1.35, 0.8 + 0.78 * Math.sin(a)]
  })
  let bite
  for (let n = 0; n < 40 && !bite?.gone; n++) bite = nextBite({ ...box, border }, 1.3, 0.6, bite)
  assert.ok(bite.gone && bite.count > 10)
})

test('the contact patch stays centred under the berry while only its shadow moves away from the window', () => {
  const mesh = new Mesh(new SphereGeometry(0.1, 32, 32))
  mesh.position.set(0.05, 0.1, -0.04)
  mesh.rotation.y = 0.46
  const { foot, cast, lift } = garnishFootprint(mesh)
  const centre = (points, axis) => {
    const xs = points.map((p) => p[axis])
    return (Math.min(...xs) + Math.max(...xs)) / 2
  }
  assert.ok(lift < 0.0001 && foot.length > 4)
  assert.ok(Math.abs(centre(foot, 0) - 0.05) < 0.002 && Math.abs(centre(foot, 1) + 0.04) < 0.002)
  assert.ok(centre(cast, 0) > centre(foot, 0) && centre(cast, 1) > centre(foot, 1))
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('only a garnish touching the physical slice lifts it, even when the view overlaps', () => {
  const slots = [{ pivot: new Vector3(), half: 0.12 }]
  const poses = new Map([[0, { p: new Vector3(), q: new Quaternion(), size: 1 }]])
  const points = [
    [-1, -0.4],
    [1, -0.4],
    [1, 0.4],
    [-1, 0.4],
  ].map(([x, z]) => new Vector3(x, 0, z))
  const plate = arrangement(poses, slots, [{ points }], 2.66)
  const berry = new Vector3(0, 0.17, 0.52)
  const flat = plate.layout().get(0)
  assert.deepEqual(plate.layout([berry]).get(0), flat)
  plate.move(0, { x: 0, z: 0.25, turn: 0.13 })
  const angled = plate.layout([berry]).get(0)
  const local = berry.clone().sub(angled.p).applyQuaternion(angled.q.clone().invert())
  assert.ok(local.y <= -slots[0].half + 1e-5)
  assert.ok(angled.p.y > flat.p.y)
  assert.equal(plate.layout().get(0).p.y, flat.p.y)
})

test('the fracture across the crust has relief, joins both lips and stays put between bites', () => {
  const first = nextBite(box, -1, 0.12)
  const next = nextBite(box, -1, 1.4, first)
  for (const { edge } of [first, next]) {
    assert.ok(Math.abs(crustOffset(edge, 0)) < 1e-7)
    assert.ok(Math.abs(crustOffset(edge, 1)) < 1e-7)
    assert.ok(Math.abs(crustOffset(edge, 0.5)) > 0.01)
  }
  for (let i = 0; i <= 40; i++) {
    const before = biteEdge(first.edge, box.low) - crustOffset(first.edge, i / 40)
    const after = biteEdge(next.edge, box.low) - crustOffset(next.edge, i / 40)
    assert.ok(after >= before - 1e-6)
  }
})
