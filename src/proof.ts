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
  return { bowl, fabric }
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
