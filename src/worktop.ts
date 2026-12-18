import { bowlX, sourceY } from './bowl.ts'

// All eight kitchens have the same landmarks. Coordinates are in the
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
  const right = 1120 + 105 * ramp(y, 360, 402) + 175 * ramp(y, 426, 459) + 300 * ramp(y, 477, 511)
  return { left, right }
}

export const handleEnd = 2.45
const tilt = 5.15 / Math.hypot(5.15, 8.57)
const lift = 8.57 / Math.hypot(5.15, 8.57)

// The top of each cylinder in the projection, not just its centre.
// Solve the interval of possible axle centres for this stroke. Move
// towards the player only if no horizontal translation fits.
export function pinSpace(width: number, height: number, pixels: number, origin: number) {
  const room = worktop(width, height)
  const s = pixels / room.k
  const mid = room.y(origin)
  return (x: number, z: number, ax: number, az: number, base: number, lateral = Infinity) => {
    const top = mid - s * (base + 0.387) * lift
    function interval(z: number) {
      let lo = x - lateral,
        hi = x + lateral
      for (let i = -12; i <= 12; i++) {
        const t = (i * handleEnd) / 12
        const radius = Math.abs(t) < 1.86 ? 0.4 : 0.245
        const y = top + s * ((z + t * az) * tilt - radius)
        if (y < 266) return { lo: 1, hi: -1 }
        if (y >= 511) continue
        const { left, right } = clearAt(y)
        lo = Math.max(lo, (left - room.x) / s - t * ax + radius * Math.abs(az))
        hi = Math.min(hi, (right - room.x) / s - t * ax - radius * Math.abs(az))
      }
      return { lo, hi }
    }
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

// Project the rear edge and corners before choosing the focal length.
// The board, loaf, plate and picking rays all use the resulting camera.
export function boardFrame(
  w: number,
  h: number,
  requested: number,
  half: number,
  back: number,
  front: number,
) {
  const room = worktop(w, h)
  const distance = 34,
    origin = 0.588
  const cos = 1 / Math.hypot(0.51, 1),
    sin = 0.51 * cos
  const screen = (z: number) => distance / (distance - z * cos)
  const cap = Math.min(
    requested,
    (0.476 * w) / (half * screen(front)),
    (0.213 * h) / (front * sin * screen(front)),
  )
  let low = 0,
    high = cap
  for (let i = 0; i < 14; i++) {
    const scale = (low + high) / 2
    let fit = true
    for (let j = 0; j <= 12; j++) {
      const z = back + ((front - back) * j) / 12
      const px = (scale * screen(z)) / room.k
      const y = room.y(origin) + z * sin * px
      const { left, right } = clearAt(y)
      if (y < 268 || room.x - half * px < left || room.x + half * px > right) {
        fit = false
        break
      }
    }
    if (fit) low = scale
    else high = scale
  }
  return { distance, origin, scale: low }
}
