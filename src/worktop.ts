import { tableBack, tableFront, tableHalf } from './room.ts'

// The plate's and the board's framing below still goes by the landmarks of
// the painted kitchens the game used to have (1672 x 941 pictures).
const bowlScale = 0.68
const bowlX = (x: number) => x * bowlScale
const sourceY = (y: number) => 240 + (y - 240) / bowlScale

// All twelve kitchens have the same landmarks. Coordinates are in the
// original 1672 × 941 photograph, before the browser's cover crop.
export function worktop(width: number, height: number) {
  const k = Math.max(width / 1672, height / 941)
  const anchor = width <= 680 && height > 540 ? 0.32 : 0.5
  return {
    k,
    x: (width / 2 - (width - 1672 * k) * anchor) / k,
    y: (fraction: number) => 470.5 + ((fraction - 0.5) * height) / k,
  }
}

// Inner contours of the bowl and cinnamon / butter, including breathing
// room for a contact shadow. A gradually widening corridor lets the pin
// follow the edge instead of jumping past the corner of a bounding box.
function ramp(y: number, a: number, b: number) {
  return Math.min(1, Math.max(0, (y - a) / (b - a)))
}
export function clearAt(y: number) {
  const row = sourceY(y)
  const left = bowlX(488 - 60 * ramp(row, 312, 409) - 141 * ramp(row, 409, 454) - 310 * ramp(row, 454, 499))
  const right = 1440 + 232 * ramp(y, 425, 481)
  return { left, right }
}

export const handleEnd = 2.45

// Where the rolling pin may go on the kitchen's worktop, in the game's
// units about the dough: short of the wall, the sink's side and the front
// edge, and clear of what the kitchen keeps at the back, the flowers and
// their cloth on the left, the cup and jars on the right.
export const pinRoom = {
  left: -tableHalf + 0.15,
  right: tableHalf + 7,
  back: -tableBack + 0.35,
  front: tableFront - 0.1,
  // Behind `shelf` only the stretch between the flowers and the cup is
  // free, and further back, behind `cloth`, the cloth narrows it more.
  shelf: -0.65,
  from: -3.35,
  to: 5.1,
  cloth: -2.55,
  hem: -2.5,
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
        const radius = Math.abs(t) < 1.86 ? 0.4 : 0.245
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
    z = Math.min(z, pinRoom.front - 1.86 * Math.abs(az) - 0.4 * Math.abs(ax))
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

// A single horizon for the worktop. Match the inclination of the bowl
// rim near the window and the larger flour ellipse closer to the viewer.
// Measure the lens in photo pixels: a cover crop cannot change perspective.
export const boardSlope = 0.465
export const boardThickness = 0.21
const cos = 1 / Math.hypot(1, boardSlope)
const sin = boardSlope * cos

export function boardFrame(
  w: number,
  h: number,
  half: number,
  back: number,
  front: number,
) {
  const room = worktop(w, h)
  const focal = 3940 * room.k
  const origin = 0.575
  // Reserve the controls, the thickness of the plank and its contact
  // shadow. The bottom-right corner of the linen rises towards the right.
  const bottom = Math.max(0.72 * h, Math.min(h * 0.85, h - (h <= 540 ? 74 : 108)))
  const mid = room.y(origin)
  function fits(scale: number) {
    const distance = focal / scale
    for (let i = 0; i <= 16; i++) {
      const z = back + (front - back) * i / 16
      const px = scale * distance / (distance - z * cos)
      const span = half * px
      const y = mid + z * sin * px / room.k
      const { left, right } = clearAt(y)
      // The lower rim projects towards the viewer, but is farther
      // from the camera than the top at the same z.
      const near = mid + (z * sin + boardThickness * cos) * focal /
        ((distance - z * cos + boardThickness * sin) * room.k)
      const edge = 1610 - 552 * ramp(near, 598, 941)
      if (span > 0.468 * w || y < 266 || near > room.y(bottom / h) ||
          room.x - span / room.k < left || room.x + span / room.k > Math.min(edge, right))
        return false
    }
    return true
  }
  let low = 0
  let high = Math.min(h * 0.228, w * 0.173, 0.345 * 1672 * room.k / half)
  for (let i = 0; i < 16; i++) {
    const scale = (low + high) / 2
    if (fits(scale)) low = scale
    else high = scale
  }
  return { distance: focal / low, origin, scale: low }
}

// Look further into the well while keeping the rear rim in front of the
// window sill and the near edge clear of the action bar on short screens.
export function plateFrame(w: number, h: number) {
  const room = worktop(w, h)
  const origin = .55
  const back = (room.y(origin) - 259) * room.k
  const front = h * (1 - origin) - (h <= 540 ? 68 : 98)
  const scale = Math.min(w * .17, h * .178, back / 1.59, Math.max(h * .11, front / 1.68))
  return { distance: 23, origin, scale }
}
