// Where the game's table is in the kitchen scene (kitchen-studio/), and how
// big the game's things are there. The scene is in metres and, as the page
// that shows it has it, x to the right, y up and z toward the player, like
// the game; its worktop is 0.9 m high, and what is being made stands at
// `centre` on it.

/** Metres of kitchen to one unit of the game while the dough is on the
 *  worktop: the game's sheet of dough, 4.9 units across, is as wide as the
 *  scene's own (`Sheet`, 41.5 cm). The game's other doughs then come out
 *  the size of the scene's too: the kneaded ball 27 cm (`Knead`), the round
 *  loaf 24 cm and the oval 31 cm (`Round`, `Oval`). */
export const metre = 0.415 / 4.9
/** The same for the baked bread on its board: the scene's plate, 30.6 cm
 *  across, is the 2.66 units in radius the game's slices are arranged on,
 *  and the bread then fits the scene's board. */
export const served = 0.1532 / 2.66

/** The game's origin, the middle of the dough where it meets the table. */
export const centre = [0, 0.9, 0.102] as const

// The worktop's edges about the dough, in the game's units: the butcher
// block is 1.2 m wide and 0.8 m deep.
/** How far the worktop goes to either side of the dough. */
export const tableHalf = 0.6 / metre
/** How far it goes behind the dough, to the wall. */
export const tableBack = (0.394 + 0.102) / metre
/** How far it comes toward the player before its front edge. */
export const tableFront = (0.406 - 0.102) / metre

/** Where the scene's window light comes from (its scene.json `sun`): from
 *  the right, above and behind the table. kitchen.ts says so in the console
 *  if the scene's light has since moved. */
export const sun = [0.45452, 0.76604, -0.45452] as const
/** The same, written into a shader. */
export const sunGL = `vec3(${sun.join(',')})`
/** How far across the table (x, then toward the player) a shadow slides for
 *  each unit its caster is lifted. */
export const slide = [-sun[0] / sun[1], -sun[2] / sun[1]] as const
