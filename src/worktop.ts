import { bowlX, sourceY } from './bowl.ts'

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
