import * as T from 'three'
export function proofBowl(scene: T.Scene) {
  const bowl = new T.Group()
  const light = new T.DirectionalLight(0xffedd3, 2.2)
  light.position.set(-4, 6, 2)
  scene.add(new T.HemisphereLight(0xfff7e2, 0xd79664, 1.62), light, bowl)
  const path = [
    [0, 0],
    [1.3, 0],
    [1.45, 0.05],
    [1.62, 0.22],
    [1.78, 0.48],
    [1.9, 0.76],
    [1.95, 0.96],
    [1.91, 1],
    [1.84, 0.94],
    [1.76, 0.76],
    [1.64, 0.5],
    [1.45, 0.25],
    [1.1, 0.15],
    [0, 0.15],
  ]
  const basin = new T.Mesh(
    new T.LatheGeometry(
      path.map(([x, y]) => new T.Vector2(x, y)),
      96,
    ),
    new T.MeshStandardMaterial({
      color: 0x9ca986,
      roughness: 0.31,
      side: T.DoubleSide,
    }),
  )
  bowl.add(basin)
  const rim = new T.Mesh(
    new T.TorusGeometry(1.91, 0.068, 16, 112),
    new T.MeshStandardMaterial({ color: 0xfdf0cf }),
  )
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.97
  bowl.add(rim)
  const cloth = new T.PlaneGeometry(4.65, 4.65, 90, 90)
  const pos = cloth.getAttribute('position')
  const fabric = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 1,
      vertexColors: true,
    }),
  )
  const rgb = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getY(i),
      r = Math.hypot(x, z)
    const fall = Math.max(0, r - 2.015),
      angle = Math.atan2(x, z)
    const drape =
      Math.min(r, 2.015) +
      fall * (0.27 + 0.13 * Math.sin(16 * angle) + 0.06 * Math.sin(29 * angle))
    const y =
      1.1 +
      0.6 * Math.max(0, 1 - (r / 1.95) ** 2) -
      0.84 * fall +
      0.024 * Math.sin(8 * x) * Math.cos(7 * z)
    pos.setXYZ(i, Math.cos(angle) * drape, y, Math.sin(angle) * drape)
    const color = new T.Color(0xffebc6)
    for (const k of [x, z])
      if (Math.cos(k * 13) > 0.12) color.lerp(new T.Color(0xc25a30), 0.38)
    rgb.push(color.r, color.g, color.b)
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  cloth.computeVertexNormals()
  bowl.add(fabric)
  bowl.visible = false
  scene.add(bowl)
  return { bowl, fabric, drape: pos.array.slice() as Float32Array }
}

// Inner surface of the bowl as (radius, height) pairs, matching the lathe
// profile above: flat floor out to 1.1, then the wall curving up to the rim.
const inner = [
  [1.1, 0.15],
  [1.45, 0.25],
  [1.64, 0.5],
  [1.76, 0.76],
  [1.84, 0.94],
]
const gap = 0.03
export const reach = inner[inner.length - 1][0] - 0.05
/** Height of the bowl's inner surface at a distance r from its centre. */
export function bowlSurface(r: number) {
  if (r <= inner[0][0]) return inner[0][1]
  for (let i = 1; i < inner.length; i++) {
    const [r1, y1] = inner[i]
    if (r <= r1) {
      const [r0, y0] = inner[i - 1]
      return y0 + ((y1 - y0) * (r - r0)) / (r1 - r0)
    }
  }
  return Infinity
}
/**
 * Where dough with these local vertices sits in the bowl when scaled by
 * `s` sideways and `sy` upward: the horizontal centre to pull back to the
 * middle, and the lowest lift that keeps every vertex above the bowl's inner
 * surface. `lift` is Infinity if the dough is too wide for the rim.
 */
export function settle(xyz: ArrayLike<number>, s: number, sy: number) {
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity
  for (let i = 0; i < xyz.length; i += 3) {
    x0 = Math.min(x0, xyz[i])
    x1 = Math.max(x1, xyz[i])
    z0 = Math.min(z0, xyz[i + 2])
    z1 = Math.max(z1, xyz[i + 2])
  }
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2
  let lift = -Infinity
  for (let i = 0; i < xyz.length; i += 3) {
    const r = s * Math.hypot(xyz[i] - cx, xyz[i + 2] - cz)
    if (r > reach) return { cx, cz, lift: Infinity }
    lift = Math.max(lift, bowlSurface(r) + gap - sy * xyz[i + 1])
  }
  return { cx, cz, lift }
}
/**
 * The largest shrink factor (at most 1) that lets the dough rise from
 * `from` to `to` scale without leaving the bowl or sitting higher than
 * `maxLift` above the bottom.
 */
export function fitInBowl(
  xyz: ArrayLike<number>,
  from: [number, number],
  to: [number, number],
  maxLift = 0.42,
) {
  const fits = (k: number) =>
    [0, 0.5, 1].every((p) => {
      const s = k * (from[0] + (to[0] - from[0]) * p),
        sy = k * (from[1] + (to[1] - from[1]) * p)
      return settle(xyz, s, sy).lift <= maxLift
    })
  if (fits(1)) return 1
  let lo = 0.2,
    hi = 1
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2
    if (fits(mid)) lo = mid
    else hi = mid
  }
  return lo
}
/**
 * Lift a cloth so it drapes over the dough instead of passing through it.
 * `base` holds the cloth's resting vertices and `dough` the dough's vertices,
 * both in the cloth's local space. Every cloth vertex in `out` is raised to
 * at least the base height and to a tent stretched over the dough: the
 * dough's top plus `margin`, falling away by `slope` per unit of distance,
 * so the cloth sags smoothly between high points rather than spiking.
 */
export function tent(
  base: ArrayLike<number>,
  dough: ArrayLike<number>,
  out: Float32Array,
  margin = 0.07,
  slope = 0.8,
) {
  const n = 112,
    half = 2.8,
    cell = (2 * half) / n
  const top = new Float32Array(n * n).fill(-Infinity)
  for (let i = 0; i < dough.length; i += 3) {
    const gx = Math.floor((dough[i] + half) / cell),
      gz = Math.floor((dough[i + 2] + half) / cell)
    if (gx < 0 || gz < 0 || gx >= n || gz >= n) continue
    const k = gz * n + gx
    if (dough[i + 1] > top[k]) top[k] = dough[i + 1]
  }
  // Two chamfer passes turn the height field into a cone envelope: each
  // cell is at least its neighbour's height minus slope times the distance.
  const d1 = slope * cell,
    d2 = d1 * Math.SQRT2
  const pass = (k: number, j: number, d: number) => {
    if (top[j] - d > top[k]) top[k] = top[j] - d
  }
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const k = z * n + x
      if (x > 0) pass(k, k - 1, d1)
      if (z > 0) {
        pass(k, k - n, d1)
        if (x > 0) pass(k, k - n - 1, d2)
        if (x < n - 1) pass(k, k - n + 1, d2)
      }
    }
  for (let z = n - 1; z >= 0; z--)
    for (let x = n - 1; x >= 0; x--) {
      const k = z * n + x
      if (x < n - 1) pass(k, k + 1, d1)
      if (z < n - 1) {
        pass(k, k + n, d1)
        if (x < n - 1) pass(k, k + n + 1, d2)
        if (x > 0) pass(k, k + n - 1, d2)
      }
    }
  // Bilinear lookup; cells no dough reaches stay at -Infinity, so treat
  // them as far below the cloth.
  const at = (x: number, z: number) => {
    const fx = Math.min(n - 1.001, Math.max(0, (x + half) / cell - 0.5)),
      fz = Math.min(n - 1.001, Math.max(0, (z + half) / cell - 0.5))
    const gx = Math.floor(fx),
      gz = Math.floor(fz),
      u = fx - gx,
      v = fz - gz,
      k = gz * n + gx
    const h = (j: number) => Math.max(top[j], -100)
    return (
      (h(k) * (1 - u) + h(k + 1) * u) * (1 - v) +
      (h(k + n) * (1 - u) + h(k + n + 1) * u) * v
    )
  }
  for (let i = 0; i < base.length; i += 3) {
    out[i] = base[i]
    out[i + 2] = base[i + 2]
    out[i + 1] = Math.max(base[i + 1], at(base[i], base[i + 2]) + margin)
  }
  return out
}
