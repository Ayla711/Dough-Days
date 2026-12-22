import { Quaternion, Vector3 } from 'three'
import { hull } from './boardLight.ts'

type Point = [number, number]
type Pose = { p: Vector3; q: Quaternion; size: number }
type Footprint = { outline: Point[]; top: Vector3[] }
const up = new Vector3(0, 1, 0)

// Test the two crust outlines rather than their rectangular bounding boxes.
// Two curved shoulders can lie very close together without having to stack.
function overlaps(a: Point[], b: Point[]) {
  for (const poly of [a, b]) {
    for (let i = 1; i < poly.length; i++) {
      const dx = poly[i][0] - poly[i - 1][0],
        dz = poly[i][1] - poly[i - 1][1]
      const project = ([x, z]: Point) => x * dz - z * dx
      const p = a.map(project),
        q = b.map(project)
      if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false
    }
  }
  return true
}

function insideFootprint(point: Vector3, outline: Point[]) {
  for (let i = 1; i < outline.length; i++) {
    const [x, z] = outline[i - 1], [u, v] = outline[i]
    if ((u - x) * (point.z - z) < (v - z) * (point.x - x)) return false
  }
  return true
}

export type Placement = { x: number; z: number; turn: number }
export function arrangement(
  poses: Map<number, Pose>,
  slots: { pivot: Vector3; half: number }[],
  pieces: { points: Vector3[] }[],
  radius: number,
  toppings: (index: number) => Vector3[] = () => [],
) {
  const homes = new Map<number, Placement>()
  const geometry = new Map<number, { rim: Vector3[]; extras: Vector3[] }>()
  for (const [i, { q, p, size }] of poses) {
    const slot = slots[i]
    const centre = slot.pivot.clone().multiplyScalar(size).applyQuaternion(q).add(p)
    homes.set(i, { x: centre.x, z: centre.z, turn: 0 })
    refresh(i,pieces[i].points)
  }
  function refresh(i:number, points:Vector3[]) {
    const {q,size} = poses.get(i)!
    const slot = slots[i]
    const local = (v: Vector3) => v.clone().sub(slot.pivot).applyQuaternion(q).multiplyScalar(size)
    const outline = hull(
      points.map((v) => {
        const { x, z } = local(v)
        return [x, z]
      }),
    )
    geometry.set(i, { rim: outline.map(([x, z]) => new Vector3(x, 0, z)), extras: toppings(i).map(local) })
  }
  const settings = new Map(homes)
  function move(i: number, at: Placement) {
    const rim = geometry.get(i)!.rim
    const centre = new Vector3(at.x, 0, at.z)
    const rotation = new Quaternion().setFromAxisAngle(up, at.turn)
    // Stop against the inside of the lip, including when a corner swings out.
    const limit = radius * 0.89
    const v = new Vector3()
    for (let k = 0; k < 8; k++) {
      let inside = true
      for (const point of rim) {
        v.copy(point).applyQuaternion(rotation).add(centre)
        if (v.length() <= limit) continue
        centre.addScaledVector(v, limit / v.length() - 1)
        inside = false
      }
      if (inside) break
    }
    settings.delete(i)
    settings.set(i, { x: centre.x, z: centre.z, turn: at.turn })
  }
  function reset() {
    settings.clear()
    for (const [i, at] of homes) settings.set(i, at)
  }
  const shadows = new Map<number, Point[]>()
  function layout(garnishes: Vector3[] = []) {
    shadows.clear()
    const placed: Footprint[] = []
    const result = new Map<number, Pose>()
    for (const [i, { x, z, turn }] of settings) {
      const { q, size } = poses.get(i)!,
        { rim, extras } = geometry.get(i)!
      if (!rim.length) continue
      const centre = new Vector3(x, 0, z)
      const spin = new Quaternion().setFromAxisAngle(up, turn)
      const half = slots[i].half * size
      const base = rim.map((v) => v.clone().applyQuaternion(spin).add(centre))
      const outline: Point[] = base.map((v) => [v.x, v.z])
      const under = placed.filter((item) => overlaps(item.outline, outline))
      // The free end rests on the plate. Raise the other end over the
      // supporting slice; when centred on top it lies level again.
      const normal = up.clone()
      let lift = 0
      const support = under.flatMap((item) => item.top)
      // An overlap on screen need not be a physical overlap. Only samples
      // under the slice's counterclockwise footprint can prop it up.
      for (const point of garnishes) {
        if (insideFootprint(point, outline)) support.push(point)
      }
      if (support.length) {
        // Find the shallowest supporting plane through a heel on the
        // plate and a point of crust or fruit. A line between the two
        // centres can leave the heel floating for diagonal arrangements.
        const axis = new Vector3()
        let slope = Infinity,
          best = Infinity
        const across = new Vector3(1, 0, 0).applyQuaternion(spin)
        for (let j = 0; j < 48; j++) {
          const angle = (j * Math.PI) / 24 - turn
          const dx = Math.cos(angle),
            dz = Math.sin(angle)
          const along = (v: Vector3) => v.x * dx + v.z * dz
          let low = Infinity
          for (const v of base) low = Math.min(low, along(v))
          let need = 0
          for (const v of support) {
            need = Math.max(need, v.y / Math.max(0.001, along(v) - low))
            if (need >= best) break
          }
          // When slopes are close prefer a broad crust edge on the plate
          // over balancing a heavy slice on the tip of one corner.
          const cost = need * (1 + 0.8 * Math.abs(dx * across.x + dz * across.z))
          if (cost < best) {
            best = cost
            slope = need
            axis.set(dx, 0, dz)
          }
        }
        // Deep overlap forms a level stack. For partial overlap, rotate
        // about the centre of the underside and seat its lowest corner.
        const reach = centre.dot(axis) - Math.min(...base.map((v) => v.dot(axis)))
        const clearance = (m: number) =>
          Math.max(...support.map((v) => v.y - m * (v.dot(axis) - centre.dot(axis))))
        const heelHeight = (m: number) => (reach * m) / Math.hypot(1, m)
        // Rotating foreshortens the footprint. Solve for simultaneous
        // contact with the plate and the lower slice after that shortening.
        let low = slope,
          high = 0.78
        if (low < high && clearance(high) <= heelHeight(high)) {
          for (let j = 0; j < 14; j++) {
            const m = (low + high) / 2
            if (clearance(m) > heelHeight(m)) low = m
            else high = m
          }
          slope = high
        } else slope = 0
        normal.addScaledVector(axis, -slope).normalize()
        lift = Math.max(heelHeight(slope), clearance(slope))
      }
      const rotate = new Quaternion().setFromUnitVectors(up, normal).multiply(spin)
      centre.y = lift
      centre.addScaledVector(normal, half)
      const top = rim.map((v) =>
        v
          .clone()
          .setY(half + 0.04 * size)
          .applyQuaternion(rotate)
          .add(centre),
      )
      for (const v of extras) top.push(v.clone().applyQuaternion(rotate).add(centre))
      const footprint: Point[] = rim.flatMap((v) =>
        [-half, half].map((y) => {
          const p = v.clone().setY(y).applyQuaternion(rotate).add(centre)
          return [p.x, p.z] as Point
        }),
      )
      const shape = hull(footprint)
      shadows.set(i, shape)
      placed.push({ outline: shape, top })
      const orientation = rotate.multiply(q)
      const p = centre.clone().sub(slots[i].pivot.clone().multiplyScalar(size).applyQuaternion(orientation))
      result.set(i, { p, q: orientation, size })
    }
    return result
  }
  return { settings, layout, move, reset, shadows, refresh }
}

export type Layout = 'staggered' | 'fan' | 'neat'

// Start with the measured fit for this loaf. Reuse the same lip and stack
// constraints as a hand drag rather than setting arbitrary mesh heights.
export function stylePlate(plate: ReturnType<typeof arrangement>, style: Layout, radius: number) {
  plate.reset()
  if (style === 'neat') return
  const count = plate.settings.size
  const entries = [...plate.settings]
  entries.forEach(([i, home], j) => {
    if (style === 'fan') {
      // Two short fans for a full loaf so the front layer never hides
      // all the decorated surfaces underneath it.
      const split = count > 3 ? Math.ceil(count / 2) : count
      const right = j >= split
      const span = right ? count - split : split
      const offset = span === 1 ? 0 : (right ? j - split : j) / (span - 1) - .5
      const column = count > 3 ? (right ? .36 : -.36) : 0
      plate.move(i, {
        x: radius * (column + .34 * offset),
        z: radius * (count === 2 ? .68 : span === 2 ? .44 : .73) * offset,
        turn: -.18 + offset * .51,
      })
    } else {
      const sign = j % 2 ? 1 : -1
      plate.move(i, {
        x: home.x + (count === 2 ? sign * radius * .083 : 0),
        z: home.z,
        turn: count === 1 ? .19 : count === 2 ? -.12 + sign * .16 : sign * .055,
      })
    }
  })
}
