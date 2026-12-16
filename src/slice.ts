// Cutting the bake in half: the knife's plane, the outline of the cut face,
// and where the two halves are laid on the board. Pure maths, so tests can
// load it.

/**
 * The knife's plane in the dough's own space. It stands upright: `n` is its
 * normal on the table (x, z), of length 1, and points on it have
 * n.x * x + n.z * z = d. Along the cut runs t = (-n.z, n.x).
 */
export type Cut = { n: [number, number]; d: number }

/** How many points describe the top of the cut face. */
export const bins = 48

/**
 * The cut a drag across the bake makes. `a` and `b` are where the drag
 * began and ended on the table, in the dough's space, and `mid` the middle
 * of the dough: the knife goes straight down along the drag, but always
 * through the middle, so the bake is halved. Null if the drag is shorter
 * than `least` or passes more than `reach` from the middle.
 */
export function cutAlong(
  a: [number, number],
  b: [number, number],
  mid: [number, number],
  least = 0.9,
  reach = 1.1,
): Cut | null {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz)
  if (len < least) return null
  const n: [number, number] = [dz / len, -dx / len]
  const d = n[0] * mid[0] + n[1] * mid[1]
  if (Math.abs(n[0] * a[0] + n[1] * a[1] - d) > reach) return null
  return { n, d }
}

/**
 * The cut face of dough with vertices `xyz` and triangles `index`: `tops`
 * is its height at `bins` points along the cut, the first at `from` and
 * each `step` further; `half` is half its length and `mid` where its
 * middle is along the cut. `deep` says how far the dough reaches on the
 * far side of the plane (along n) and on the near side.
 */
export function outline(xyz: ArrayLike<number>, index: ArrayLike<number>, cut: Cut) {
  const [nx, nz] = cut.n
  const side = (i: number) => nx * xyz[3 * i] + nz * xyz[3 * i + 2] - cut.d
  const along = (x: number, z: number) => -nz * x + nx * z
  const pts: [number, number][] = []
  let lo = Infinity,
    hi = -Infinity
  const cross = (i: number, j: number) => {
    const a = side(i),
      b = side(j)
    if (a < 0 === b < 0) return
    const k = a / (a - b)
    const x = xyz[3 * i] + k * (xyz[3 * j] - xyz[3 * i]),
      y = xyz[3 * i + 1] + k * (xyz[3 * j + 1] - xyz[3 * i + 1]),
      z = xyz[3 * i + 2] + k * (xyz[3 * j + 2] - xyz[3 * i + 2])
    const u = along(x, z)
    pts.push([u, y])
    lo = Math.min(lo, u)
    hi = Math.max(hi, u)
  }
  for (let f = 0; f < index.length; f += 3) {
    cross(index[f], index[f + 1])
    cross(index[f + 1], index[f + 2])
    cross(index[f + 2], index[f])
  }
  const deep: [number, number] = [0, 0]
  for (let i = 0; i < xyz.length / 3; i++) {
    const s = side(i)
    if (s > deep[0]) deep[0] = s
    if (-s > deep[1]) deep[1] = -s
  }
  if (!pts.length) return { from: 0, step: 1, tops: new Array<number>(bins).fill(0), half: 0, mid: 0, deep }
  const step = (hi - lo) / (bins - 1)
  const tops = new Array<number>(bins).fill(-1)
  for (const [u, y] of pts) {
    const k = Math.round((u - lo) / step)
    if (y > tops[k]) tops[k] = y
  }
  // The ends come down to the table; gaps take the value between their
  // neighbours.
  tops[0] = Math.max(0, tops[0] < 0 ? 0 : Math.min(tops[0], tops[1] < 0 ? 0 : tops[1]))
  tops[bins - 1] = Math.max(0, tops[bins - 1] < 0 ? 0 : Math.min(tops[bins - 1], tops[bins - 2] < 0 ? 0 : tops[bins - 2]))
  for (let k = 1; k < bins - 1; k++) {
    if (tops[k] >= 0) continue
    let r = k + 1
    while (tops[r] < 0) r++
    tops[k] = tops[k - 1] + (tops[r] - tops[k - 1]) / (r - k + 1)
  }
  return { from: lo, step, tops, half: (hi - lo) / 2, mid: (hi + lo) / 2, deep }
}

/** How much wider than the cut face the board is, and its depth to width. */
export const boardWide = 1.42,
  boardDeep = 0.75

/**
 * Where a half is laid on the board. `keep` is 1 for the half on the side
 * the plane's normal points to, -1 for the other; `size` the dough's scale,
 * `half` and `mid` from `outline`. The first half stands at the front left,
 * its cut face toward the camera; the second behind it to the right and
 * turned a little the other way, so both faces show. Gives the half's position
 * on the table, its turn about the upright axis, and for its shadows the
 * middle of its face and the way the face looks, as an angle from straight
 * at the camera.
 */
export function lay(
  cut: Cut,
  keep: 1 | -1,
  size: number,
  half: number,
  mid: number,
  // Another place for it, as [aim, x, z] with x and z in half-lengths of
  // the cut face: where the half stands once slices lie before it.
  place: [number, number, number] = keep > 0 ? [0.14, -0.3, 0.72] : [-0.24, 0.3, -0.2],
) {
  const w = half * size
  const aim = place[0]
  const fx = place[1] * w,
    fz = place[2] * w
  // The cut face looks out of the half, against the side that is kept.
  const out = Math.atan2(-keep * cut.n[0], -keep * cut.n[1])
  const turn = aim - out
  // The middle of the cut face, in the dough's space.
  const cx = (cut.n[0] * cut.d - cut.n[1] * mid) * size,
    cz = (cut.n[1] * cut.d + cut.n[0] * mid) * size
  const cos = Math.cos(turn),
    sin = Math.sin(turn)
  return {
    x: fx - (cx * cos + cz * sin),
    z: fz - (-cx * sin + cz * cos),
    turn,
    face: [fx, fz] as [number, number],
    aim,
  }
}
