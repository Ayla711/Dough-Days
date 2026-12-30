// The dough rises in the kitchen's own bowl (the scene's `Bowl`, which
// kitchen.ts draws round it). Here is how the dough is fitted into it.

// Inner surface of the bowl as (radius, height) pairs in the game's units:
// a flat floor, then the wall curving up to the rim. These are the scene's
// bowl, 27.8 cm across and 10 cm high, as it measured when this was
// written; main.ts measures the real one and passes it to `useBowl`.
let inner = [
  [0.95, 0.295],
  [1.13, 0.35],
  [1.3, 0.43],
  [1.48, 0.55],
  [1.65, 0.66],
  [1.82, 0.86],
  [1.91, 0.97],
  [2.0, 1.12],
  [2.08, 1.32],
  [2.17, 1.65],
]
const gap = 0.03
/** How far from the bowl's middle dough may reach: short of its rim. */
export let reach = inner[inner.length - 1][0] - 0.05
/** How high the bowl's floor is above the table. */
export let bowlFloor = inner[0][1]
/** Takes another bowl: its inner surface as (radius, height) pairs, from
 *  the middle outward. */
export function useBowl(surface: number[][]) {
  inner = surface
  reach = inner[inner.length - 1][0] - 0.05
  bowlFloor = inner[0][1]
}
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
 * `maxLift` above the bowl's floor.
 */
export function fitInBowl(
  xyz: ArrayLike<number>,
  from: [number, number],
  to: [number, number],
  maxLift = 0.27,
) {
  const fits = (k: number) =>
    [0, 0.5, 1].every((p) => {
      const s = k * (from[0] + (to[0] - from[0]) * p),
        sy = k * (from[1] + (to[1] - from[1]) * p)
      return settle(xyz, s, sy).lift <= bowlFloor + maxLift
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
