// Height in the red channel, gloss in green. Accumulate knife passes
// independently of the colour canvas: an opaque stroke can still build up.
export const columns = 256,
  rows = 128
export function deposit(
  data: Uint8Array,
  wide: number,
  high: number,
  u: number,
  v: number,
  radius: number,
  gloss: number,
  base = data,
  pressure?: Uint8Array,
) {
  const rx = (radius * columns) / wide,
    ry = (radius * rows) / high
  const cx = u * columns - 0.5,
    cy = v * rows - 0.5
  for (let j = Math.max(0, Math.ceil(cy - ry)); j <= Math.min(rows - 1, cy + ry); j++) {
    for (let i = Math.max(0, Math.ceil(cx - rx)); i <= Math.min(columns - 1, cx + rx); i++) {
      const d = Math.hypot((i - cx) / rx, (j - cy) / ry)
      if (d >= 1) continue
      const t = Math.min(1, (1 - d) * 3.4)
      // A rounded ridge of paste at either side of the knife.
      const weight = t * t * (3 - 2 * t)
      const ridge = Math.exp(-((d - 0.67) ** 2) * 88)
      const k = 2 * (j * columns + i)
      // A new pass compresses what was underneath and leaves its own
      // ridges, even over an opaque layer. Do not count intermediate
      // pointer samples as extra layers.
      const force = Math.round(weight * 255)
      if (pressure && force < pressure[k / 2]) continue
      if (pressure) pressure[k / 2] = force
      const h = base[k]
      const trail = Math.sin(d * 36 + gloss * 7) * 5 + Math.sin(i * 0.81 + j * 0.37) * 2
      const top = h * 0.57 + 91 + ridge * 24 + trail
      data[k] = Math.min(255, Math.round(h + (top - h) * weight))
      data[k + 1] = Math.round(base[k + 1] * (1 - weight) + gloss * 255 * weight)
    }
  }
}

// Use 50 height samples per sheet unit. Work from the nearest
// point of each stroke so a slow pointer doesn't pile up hundreds of dabs.
export function sheetRelief(width: number, depth: number, spoon: number) {
  const density = 50
  const w = Math.round(width * density),
    h = Math.round(depth * density)
  const heights = new Uint8Array(w * h)
  const radius = spoon * density
  const xAt = (x: number) => x * density + w / 2
  const zAt = (z: number) => z * density + h / 2
  function stroke() {
    const base = heights.slice(),
      pressure = new Uint8Array(w * h)
    return (x: number, z: number) => {
      const cx = xAt(x) - 0.5,
        cy = zAt(z) - 0.5
      for (let j = Math.max(0, Math.ceil(cy - radius)); j <= Math.min(h - 1, cy + radius); j++) {
        for (let i = Math.max(0, Math.ceil(cx - radius)); i <= Math.min(w - 1, cx + radius); i++) {
          const d = Math.hypot(i - cx, j - cy) / radius
          const k = i + j * w
          const force = Math.round((1 - d) * 255)
          if (force <= pressure[k]) continue
          pressure[k] = force
          // A spoon compresses the centre and leaves a lip on either side.
          const rim = Math.exp(-((d - 0.68) ** 2) * 90)
          const edge = Math.min(1, (1 - d) * 4)
          const weight = edge * edge * (3 - 2 * edge)
          const pool = 111 + 42 * rim + 7 * Math.sin(25 * d) + 5 * Math.cos(i * 0.44 + j * 0.31)
          heights[k] = Math.round(base[k] * (1 - 0.62 * weight) + pool * weight)
        }
      }
    }
  }
  return {
    w,
    h,
    heights,
    stroke,
    height(x: number, z: number) {
      return ((heights[Math.floor(xAt(x)) + w * Math.floor(zAt(z))] ?? 0) * 0.115) / 255
    },
  }
}
