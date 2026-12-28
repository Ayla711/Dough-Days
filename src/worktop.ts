import { metre, tableBack, tableFront, tableHalf } from './room.ts'

/** Half the rolling pin's length, handles and all: the kitchen's pin is
 *  40 cm long, its barrel 25 cm long and 6 cm thick. */
export const handleEnd = 0.2 / metre
const barrel = 0.125 / metre,
  thick = 0.03 / metre

// Where the rolling pin may go on the kitchen's worktop, in the game's
// units about the dough: short of the wall, the sink's side and the front
// edge, and clear of what the kitchen keeps at the back, the flowers and
// their cloth on the left, the cup and jars on the right.
export const pinRoom = {
  left: -tableHalf + 0.012 / metre,
  right: tableHalf + 0.57 / metre,
  back: -tableBack + 0.028 / metre,
  front: tableFront - 0.008 / metre,
  // Behind `shelf` only the stretch between the flowers and the cup is
  // free, and further back, behind `cloth`, the cloth narrows it more.
  shelf: -0.053 / metre,
  from: -0.272 / metre,
  to: 0.415 / metre,
  cloth: -0.207 / metre,
  hem: -0.203 / metre,
}

/** Finds where the pin's middle may be: `(x, z)` is where it is wanted, lying
 *  along `(ax, az)`. It is moved sideways first, by `lateral` at most, and
 *  toward the player only if no place beside fits. */
export function pinSpace() {
  return (x: number, z: number, ax: number, az: number, lateral = Infinity) => {
    function interval(z: number) {
      let lo = Math.max(x - lateral, -1e9),
        hi = Math.min(x + lateral, 1e9)
      for (let i = -12; i <= 12; i++) {
        const t = (i * handleEnd) / 12
        const radius = Math.abs(t) < barrel ? thick : 0.6 * thick
        const far = z + t * az - radius
        if (far < pinRoom.back) return { lo: 1, hi: -1 }
        const behind = far < pinRoom.shelf
        const left = far < pinRoom.cloth ? pinRoom.hem : behind ? pinRoom.from : pinRoom.left,
          right = behind ? pinRoom.to : pinRoom.right
        lo = Math.max(lo, left - t * ax + radius * Math.abs(az))
        hi = Math.min(hi, right - t * ax - radius * Math.abs(az))
      }
      return { lo, hi }
    }
    // The barrel stays on the worktop; a handle may reach past its front edge.
    z = Math.min(z, pinRoom.front - barrel * Math.abs(az) - thick * Math.abs(ax))
    let range = interval(z)
    if (range.lo > range.hi) {
      let a = z,
        b = z + 10
      for (let i = 0; i < 12; i++) {
        const m = (a + b) / 2,
          test = interval(m)
        if (test.lo > test.hi) a = m
        else b = m
      }
      z = b
      range = interval(z)
    }
    return { x: Math.max(range.lo, Math.min(range.hi, x)), z }
  }
}
