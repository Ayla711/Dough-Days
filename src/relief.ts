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
