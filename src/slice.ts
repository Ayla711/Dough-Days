// Cutting the bake: the knife's plane, the outline of the cut face, where
// further cuts may go, and where the pieces are laid on the board. Pure
// maths, so tests can load it.

/**
 * The knife's plane in the dough's own space. It stands upright: `n` is its
 * normal on the table (x, z), of length 1, and points on it have
 * n.x * x + n.z * z = d. Along the cut runs t = (-n.z, n.x).
 */
export type Cut = { n: [number, number]; d: number }

/** How many points describe the top of the cut face. */
export const bins = 48

/** A bake takes at most this many cuts with the knife. */
export const mostCuts = 5

/**
 * The cut a drag across the bake makes. `a` and `b` are where the drag
 * began and ended on the table, in the dough's space: the knife goes
 * straight down along the drag. Once the bake has a cut (`first`), the
 * knife keeps alongside it, as when slicing a loaf, so the pieces are
 * slices: a drag more across than along the first cut is not one. Null
 * too if the drag is shorter than `least`.
 */
export function cutAlong(
  a: [number, number],
  b: [number, number],
  first?: Cut,
  least = 0.9,
): Cut | null {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz)
  if (len < least) return null
  let n: [number, number] = [dz / len, -dx / len]
  if (first) {
    if (Math.abs(n[0] * first.n[0] + n[1] * first.n[1]) < Math.SQRT1_2) return null
    n = first.n
  }
  return { n, d: (n[0] * (a[0] + b[0]) + n[1] * (a[1] + b[1])) / 2 }
}

/**
 * Where a new cut at `d` may go in a bake that reaches from `lo` to `hi`
 * across the cuts and already has cuts `at`: no nearer than `gap` to
 * another cut (it is moved off a little if need be) and leaving at least
 * `end` of the bake beyond it. Null if there is no room for it.
 */
export function room(at: number[], d: number, lo: number, hi: number, gap = 0.24, end = 0.3) {
  if (hi - lo < 2 * end) return null
  d = Math.min(hi - end, Math.max(lo + end, d))
  const near = at.reduce((best, c) => (Math.abs(c - d) < Math.abs(best - d) ? c : best), Infinity)
  if (Math.abs(near - d) >= gap) return d
  // Too close to a cut: try just beyond it, on the side the knife fell.
  for (const side of d >= near ? [1, -1] : [-1, 1]) {
    const to = near + side * gap
    if (to < lo + end || to > hi - end) continue
    if (at.every((c) => Math.abs(c - to) >= gap - 1e-9)) return to
  }
  return null
}

/**
 * How slices lean against the piece left standing, like fallen dominoes,
 * seen from the side: across is the distance out from the standing
 * piece's cut face, up the height above the board. `high` and `thick`
 * are the slices' heights and thicknesses, nearest the standing piece
 * first. Each leans back on its lower back edge: the first with its top
 * against the standing face, every next one a little flatter, its top
 * resting on the one before, so each shows above the next and none passes
 * through another. Gives each slice's lean from upright and where its
 * lower back edge stands.
 */
export function fan(high: number[], thick: number[], first = 0.4, more = 0.22, most = 1.08) {
  const by = high.length > 1 ? Math.min(more, (most - first) / (high.length - 1)) : 0
  const out: { lean: number; base: number }[] = []
  for (let i = 0; i < high.length; i++) {
    const lean = first + by * i,
      h = high[i]
    if (!i) {
      out.push({ lean, base: h * Math.sin(lean) })
      continue
    }
    const p = out[i - 1],
      t = thick[i - 1],
      sin = Math.sin(p.lean),
      cos = Math.cos(p.lean)
    // How far up the last slice's front this one's top comes to rest;
    // if it would be past its top, it rests on that top edge instead.
    const l = Math.max(0, (h * Math.cos(lean) - t * sin) / cos)
    if (l <= high[i - 1]) out.push({ lean, base: p.base + t * cos - l * sin + h * Math.sin(lean) })
    else {
      const q = p.base - high[i - 1] * sin + t * cos,
        y = high[i - 1] * cos + t * sin
      out.push({ lean, base: q + y * Math.tan(lean) })
    }
  }
  return out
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
  boardDeep = 0.75,
  // For slices the board lies this much deeper, and its middle this far
  // back, in half-widths of the bake.
  boardLong = 1.24,
  boardBack = 0.12

/**
 * Where a piece left standing is laid on the board. `keep` is 1 for the half on the side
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
