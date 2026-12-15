import * as T from 'three'

// Profile of a shallow glazed plate of radius 1, as (radius, height): a
// foot ring, the flat well the bake sits in, and a rim that lifts and rolls
// over at the edge. Heights are absolute so the plate keeps the same
// thickness however wide it is scaled.
const profile = [
  [0, 0.012],
  [0.66, 0.012],
  [0.68, 0],
  [0.72, 0],
  [0.74, 0.03],
  [0.79, 0.045],
  [0.86, 0.075],
  [0.93, 0.11],
  [0.975, 0.13],
  [1, 0.125],
  [1.005, 0.11],
  [0.99, 0.1],
  [0.93, 0.082],
  [0.86, 0.06],
  [0.8, 0.048],
  [0.75, 0.045],
  [0, 0.045],
]
/** Height of the plate's top surface, where the bake rests. */
export const well = 0.045
/** Fraction of the radius that is flat well before the rim lifts. */
export const flat = 0.75

/** A cream plate with a sage band, matching the painted kitchen's ceramics. */
export function plate(scene: T.Scene) {
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    128,
  )
  const pos = geo.getAttribute('position'),
    rgb: number[] = []
  const cream = new T.Color(0xfbf1dc),
    sage = new T.Color(0x9ca986),
    shade = new T.Color(0xead9b9)
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i)),
      y = pos.getY(i)
    const c = cream.clone()
    // A thin painted band near the lip, and a slightly darker unglazed foot.
    if (r > 0.9 && r < 0.95 && y > 0.07) c.lerp(sage, 0.85)
    if (y < 0.035 && r < 0.75) c.copy(shade)
    rgb.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0,
    }),
  )
  mesh.visible = false
  scene.add(mesh)
  return mesh
}

/**
 * Plate radius that holds dough with these local vertices at scale `s`,
 * turning about its origin: the dough's widest point near the bottom must
 * stay inside the flat well, with a little room to spare.
 */
export function plateSize(xyz: ArrayLike<number>, s: number, min = 1.9) {
  let low = 0
  for (let i = 0; i < xyz.length; i += 3) {
    // Anything below the rim's height has to clear the rim.
    if (s * xyz[i + 1] > 0.16) continue
    low = Math.max(low, s * Math.hypot(xyz[i], xyz[i + 2]))
  }
  return Math.max(min, (low + 0.12) / flat)
}
