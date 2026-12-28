import * as T from 'three'
import { buildLoaf, floor } from './loaf.ts'
export type Tool =
  | 'press'
  | 'pull'
  | 'smooth'
  | 'knead'
  | 'flatten'
  | 'poke'
  | 'dust'
  | 'glaze'
  | 'rotate'
export type Stroke = {
  tool: Tool
  point: T.Vector3
  normal: T.Vector3
  screen: T.Vector2
  depth: number
  travel: number
  anchor: T.Vector3
}
export function sculpt(dough: ReturnType<typeof buildLoaf>, camera: T.Camera) {
  const { pos, loaf, geo, seasoning, tone } = dough
  // The powder the dust tool sprinkles, in the dough shader's colour space.
  const powder: [number, number, number] = [0.345, 0.117, 0.029]
  const shown = pos.array as Float32Array
  const rest = shown.slice(),
    vel = new Float32Array(rest.length),
    scratch = vel.slice()
  let active = 0
  const ray = new T.Raycaster(),
    v = new T.Vector3(),
    delta = new T.Vector3()
  const sets = Array.from({ length: pos.count }, () => new Set<number>())
  const indices = geo.index!.array
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++)
      sets[indices[i + j]]
        .add(indices[i + ((j + 1) % 3)])
        .add(indices[i + ((j + 2) % 3)])
  }
  const neighbors = sets.map((s) => [...s].map((i) => i * 3))
  const strokes = new Map<number, Stroke>()
  function cast(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera)
    return ray.intersectObject(loaf, false)[0]
  }
  function begin(id: number, tool: Tool, x: number, y: number) {
    const hit = cast(x, y)
    if (!hit && tool !== 'rotate') return false
    const point = loaf.worldToLocal(hit?.point.clone() || new T.Vector3())
    const normal = hit?.normal?.clone().normalize() || new T.Vector3(0, 1, 0)
    const stroke = {
      tool,
      point,
      normal,
      screen: new T.Vector2(x, y),
      depth: 0,
      travel: 0,
      anchor: point.clone(),
    }
    strokes.set(id, stroke)
    move(id, x, y, true)
    return true
  }
  function smooth(amount: number, center?: T.Vector3, radius = 1) {
    scratch.set(rest)
    for (let j = 0; j < pos.count; j++) {
      const i = j * 3
      let weight = amount
      if (center) {
        const ds =
          v.fromArray(scratch, i).distanceToSquared(center) / (radius * radius)
        if (ds >= 1) continue
        weight *= (1 - ds) ** 2
      }
      let x = 0,
        y = 0,
        z = 0
      const list = neighbors[j]
      for (const k of list) {
        x += scratch[k]
        y += scratch[k + 1]
        z += scratch[k + 2]
      }
      const a = weight / list.length
      rest[i] += a * x - weight * scratch[i]
      rest[i + 1] = Math.max(
        floor,
        rest[i + 1] + a * y - weight * scratch[i + 1],
      )
      rest[i + 2] += a * z - weight * scratch[i + 2]
    }
    active = 0.6
  }
  function move(
    id: number,
    x: number,
    y: number,
    start = false,
    intensity = 1,
    /** How hard this one move presses, when the caller knows: a hand that
     *  has come down a known distance. */
    force?: number,
  ) {
    const s = strokes.get(id)
    if (!s) return
    const dx = (x - s.screen.x) * innerWidth,
      dy = (y - s.screen.y) * innerHeight
    s.screen.set(x, y)
    const { tool, normal, point } = s
    if (tool === 'rotate') {
      loaf.rotation.y += dx * 0.011 + dy * 0.003
      return
    }
    // How much of the dough a pixel of the window is, where the dough is.
    const cam = camera as T.OrthographicCamera | T.PerspectiveCamera
    const pixel =
      'fov' in cam
        ? (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(loaf.position)) / innerHeight
        : (cam.right - cam.left) / innerWidth
    const scale = pixel / loaf.scale.x
    const dist = Math.hypot(dx, dy) * scale
    if (tool === 'pull') {
      delta
        .set(dx, -dy, 0)
        .multiplyScalar(scale)
        .applyQuaternion(camera.quaternion)
        .applyQuaternion(loaf.quaternion.clone().invert())
      if (start) delta.addScaledVector(normal, 0.065)
      delta.clampLength(0, Math.min(0.21, Math.max(0, 1.38 - s.travel)))
      s.travel += delta.length()
      if (delta.lengthSq() < 1e-8) return
    } else if (!start) {
      const hit = cast(x, y)
      if (!hit) return
      const p = loaf.worldToLocal(hit.point)
      if (point.distanceTo(p) > 0.28) s.depth *= 0.55
      point.copy(p)
      if (hit.normal) normal.lerp(hit.normal, 0.22).normalize()
    }
    if (tool === 'smooth' || tool === 'knead') {
      for (let pass = 0; pass < 5; pass++) smooth(0.77, point, 1.04)
      if (tool === 'smooth') return
    }
    const r =
      tool === 'poke'
        ? 0.35
        : tool === 'pull'
          ? 0.88
          : tool === 'knead'
            ? 0.88
            : tool === 'dust'
              ? 0.39
              : tool === 'glaze'
                ? 0.48
                : 0.59
    const strength =
      force ??
      (start ? 0.18 : Math.min(0.092, 0.012 + dist * 0.31)) *
        intensity *
        Math.exp(-s.depth * 3)
    s.depth = Math.max(0, s.depth + strength - dist * 0.2)
    const paint = tool === 'dust' || tool === 'glaze'
    // Flour and sugar fall in an even veil, darker powders in specks.
    const even = powder[0] + powder[1] + powder[2] > 2.4
    for (let j = 0; j < pos.count; j++) {
      const i = j * 3
      v.fromArray(rest, i)
      if (tool === 'flatten') {
        const a =
          Math.min(0.048, strength * 0.32) *
          Math.min(1, Math.max(0, v.y - floor) * 4)
        const grow = 1 + a * 0.32 * Math.max(0, 1 - v.lengthSq() / 7)
        v.set(v.x * grow, v.y * (1 - a), v.z * grow)
      } else {
        const q = v.distanceToSquared(point) / (r * r)
        if (q > 2.56) continue
        const f = Math.exp(-2.8 * q)
        if (paint) {
          if (q < 1) {
            const coat = seasoning.array,
              k = j * 2
            if (tool === 'glaze') {
              // A wet brush takes the powder off with it.
              coat[k + 1] = Math.min(1, coat[k + 1] + f * 0.7)
              coat[k] *= 1 - f * 0.6
            } else {
              // Glazed dough holds little powder.
              // Thinning toward the rim of the shake, so a dusted patch
              // has a soft edge however long it is worked.
              const add =
                f *
                (1 - q) ** 2 *
                (even ? 0.5 + 0.8 * Math.random() : Math.random() ** 3 * 3.4) *
                (1 - 0.75 * coat[k + 1])
              const now = Math.min(1, coat[k] + add)
              const share = Math.min(1, add / Math.max(now, 1e-4))
              for (let c = 0; c < 3; c++)
                tone.array[i + c] += (powder[c] - tone.array[i + c]) * share
              coat[k] = now
            }
          }
          continue
        }
        if (tool === 'pull') v.addScaledVector(delta, Math.exp(-1.8 * q))
        else {
          const rim = 0.16 * Math.exp(-((Math.sqrt(q) - 0.87) ** 2) / 0.065)
          v.addScaledVector(
            normal,
            strength * (rim - f) * (tool === 'knead' ? 0.42 : 1),
          )
        }
      }
      v.y = Math.max(floor, v.y)
      v.clampLength(0, 3.15)
      v.y = Math.max(floor, v.y)
      v.toArray(rest, i)
    }
    if (paint) {
      seasoning.needsUpdate = tone.needsUpdate = true
      return
    }
    if (tool === 'pull') point.add(delta)
    smooth(0.045)
  }
  function end(id: number) {
    const s = strokes.get(id)
    if (!s) return
    if (s.tool === 'pull') {
      for (let i = 0; i < rest.length; i += 3) {
        v.fromArray(rest, i)
        const weight = 0.12 * Math.exp(-2 * v.distanceToSquared(s.point))
        v.addScaledVector(delta.subVectors(s.anchor, s.point), weight)
        v.y = Math.max(floor, v.y)
        v.toArray(rest, i)
      }
      smooth(0.32)
    } else if (['press', 'poke', 'knead', 'flatten'].includes(s.tool))
      smooth(0.4, s.point, 0.85)
    strokes.delete(id)
  }
  function step(dt: number) {
    if (active <= 0) return false
    active -= dt
    easeDough(dt, rest, shown, vel)
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return true
  }
  function restore(saved = shown) {
    rest.set(saved)
    shown.set(saved)
    vel.fill(0)
    active = 0.05
    strokes.clear()
  }
  /** Something else moved the dough's points: ease the shown dough to them. */
  function wake() {
    active = 0.6
  }
  return { begin, move, end, step, restore, cast, rest, strokes, smooth, powder, wake }
}

// The fold's extra samples must follow the same spring as the original skin.
export function easeDough(dt: number, rest: Float32Array, shown: Float32Array, vel: Float32Array) {
  if (dt <= 0) return
  const count = Math.ceil(dt / 0.009)
  const h = dt / count
  for (let k = 0; k < count; k++) {
    for (let i = 0; i < rest.length; i++) {
      vel[i] += h * (950 * (rest[i] - shown[i]) - 40 * vel[i])
      shown[i] += h * vel[i]
      if (i % 3 === 1 && shown[i] < floor) {
        shown[i] = floor
        vel[i] = 0
      }
    }
  }
}
