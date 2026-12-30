// The plate the slices are served on is the kitchen's own (the scene's
// `Plate`, which kitchen.ts draws). These say how the game's bread sits
// on it and on the board.

/** Height the bake rests at: just above the board or the plate's well. */
export const well = 0.012
/** Surface of the ceramic inside the lip, in world units. */
export const glazeHeight = 0.004

/** Fraction of the radius that is flat well before the rim lifts. */
export const flat = 0.75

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
