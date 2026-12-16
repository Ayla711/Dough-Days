import * as T from 'three'

/** Height the bake rests at: just above the plate's picture. */
export const well = 0.012
/** Fraction of the radius that is flat well before the rim lifts. */
export const flat = 0.75

// The plate is a photo of a stoneware plate with its own soft shadow
// (public/plate.webp), shot from the game camera's height and lit like the
// painted kitchen. These say where the plate is in that picture: its half
// width and its centre, in pixels of the 1130 x 632 image.
const half = 464.98,
  centre = [555.36, 283.47],
  size = [1130, 632]
// The camera looks down at this slope (rise over distance of its position),
// so a picture lying flat on the table must be this much deeper than tall
// to be seen undistorted.
const slope = 5.15 / Math.hypot(5.15, 8.57)

/** The plate, radius 1, lying on the table at the origin. */
export function plate(scene: T.Scene, ready = () => {}) {
  const geo = new T.PlaneGeometry(size[0] / half, size[1] / half / slope)
  geo.rotateX(-Math.PI / 2)
  geo.translate(
    (size[0] / 2 - centre[0]) / half,
    0.003,
    (size[1] / 2 - centre[1]) / half / slope,
  )
  const map = new T.TextureLoader().load('./plate.webp', ready)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.renderOrder = -1
  mesh.visible = false
  scene.add(mesh)
  return mesh
}

/**
 * Plate radius that holds dough with these local vertices at scale `s`,
 * turning about its origin: the dough's widest point near the bottom must
 * stay inside the flat well, with a little room to spare. `sink` is how
 * far the dough is seated into the plate (see `seat`).
 */
export function plateSize(xyz: ArrayLike<number>, s: number, min = 1.9, sink = 0) {
  let low = 0
  for (let i = 0; i < xyz.length; i += 3) {
    // Anything below the rim's height has to clear the rim.
    if (s * (xyz[i + 1] - sink) > 0.16) continue
    low = Math.max(low, s * Math.hypot(xyz[i], xyz[i + 2]))
  }
  return Math.max(min, (low + 0.12) / flat)
}

/**
 * How baked dough with these local vertices sits on the plate. Dough is
 * rounded underneath, and seen from above a rounded underside looks like
 * a gap, as if the bake hovered. So it is seated: lowered by `sink` (never
 * more than `most`) until it meets the plate nearly as wide as its widest
 * point. `foot` is its radius where it meets the plate and `wide` its
 * widest radius, for the shadows.
 */
export function seat(xyz: ArrayLike<number>, most = 0.24, step = 0.02) {
  const rings = new Array<number>(Math.round(most / step) + 1).fill(0)
  let wide = 0
  for (let i = 0; i < xyz.length; i += 3) {
    const r = Math.hypot(xyz[i], xyz[i + 2])
    wide = Math.max(wide, r)
    const k = Math.round(xyz[i + 1] / step)
    if (k >= 0 && k < rings.length) rings[k] = Math.max(rings[k], r)
  }
  let k = 0
  while (k < rings.length - 1 && rings[k] < 0.94 * wide) k++
  return { sink: k * step, foot: rings[k] || wide, wide }
}
