import type { Box3 } from 'three'

// The Dutch oven bread bakes in is the scene's own pot, where the scene
// stands it on the hob, with the scene's lid. At the Bake step the game's
// table is moved there (kitchen.ts's `at`): its origin to the middle of the
// pot's floor, and its unit shrunk so the pot fills the picture as the
// dough did on the worktop.

/** Radius of the pot's floor, for a rim radius of 1. */
export const inside = 0.84

/**
 * Where the game's table goes for the scene's pot, which stands in `box`
 * (metres) with its floor at height `floor`, for the pot to be `rim` of
 * the game's units in radius at its rim: the place of its origin, the
 * metres to a unit, and `deep`, how far below the rim the floor is, in the
 * game's units. The pot is round; its handles reach out along x.
 */
export function potPlace(box: Box3, floor: number, rim: number) {
  const r = (box.max.z - box.min.z) / 2,
    metre = r / rim
  return {
    where: [(box.min.x + box.max.x) / 2, floor, (box.min.z + box.max.z) / 2] as const,
    metre,
    rim,
    deep: (box.max.y - floor) / metre,
  }
}

/**
 * How big the pot is drawn in a picture `wide` of the game's units across:
 * as big as the dough was on the worktop, and never so big that its
 * handles, which reach `reach` rim radii from its middle, leave the picture.
 */
export function potRim(wide: number, reach: number) {
  return Math.min(2, (0.46 * wide) / reach)
}

/**
 * How much smaller dough whose widest radius is `wide` and whose height is
 * `high` is drawn in a pot `rim` in radius and `deep` below its rim, so that it stands clear of
 * the wall and under the lid.
 */
export function potFit(wide: number, high: number, rim: number, deep: number) {
  return Math.min(1, (0.78 * rim) / wide, (1.3 * deep) / high)
}
