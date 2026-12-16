import * as T from 'three'

// What is spread on one cut face: a canvas the shape of the face, painted
// into as the knife drags over it. The paint is a photo of the real
// spread (public/spreads/), so the jam has its seeds and gleam and the
// cream cheese its knife marks; the loaf's shader lights its edges. Fruit
// is laid on the same canvas, a cut-out photo of one piece at a time.

const paper = [2048, 1024]
/** How much of the face's width one photo of a spread covers. */
const cover = 0.62

export type Daub = ReturnType<typeof daub>

/** `wide` and `high` are the face's size, in whatever unit `paint` uses. */
export function daub(wide: number, high: number) {
  const canvas = document.createElement('canvas')
  canvas.width = paper[0]
  canvas.height = paper[1]
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.NoColorSpace
  const fills = new Map<CanvasImageSource, CanvasPattern>()
  /**
   * Spreads round the point of the face `u` along and `v` up (0 to 1), `r`
   * wide. `photo` is the spread's picture; until it has loaded, its plain
   * `colour` (r, g, b, each 0 to 1) is used.
   */
  function paint(
    u: number,
    v: number,
    r: number,
    photo: HTMLImageElement | undefined,
    colour: [number, number, number],
  ) {
    let fill: CanvasPattern | string =
      'rgb(' + colour.map((k) => Math.round(255 * Math.min(1, Math.max(0, k)))).join(',') + ')'
    if (photo?.complete && photo.naturalWidth) {
      let pattern = fills.get(photo)
      if (!pattern) {
        // The photo mirrored into a tile twice its size repeats without
        // a seam.
        const side = Math.round(paper[0] * cover),
          tile = document.createElement('canvas')
        tile.width = tile.height = 2 * side
        const c = tile.getContext('2d')!
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          c.save()
          c.translate(i ? 2 * side : 0, j ? 2 * side : 0)
          c.scale(i ? -1 : 1, j ? -1 : 1)
          c.drawImage(photo, 0, 0, side, side)
          c.restore()
        }
        pattern = ctx.createPattern(tile, 'repeat')!
        // The canvas is twice as wide as tall, the face rarely so: keep
        // the photo's proportions on the face.
        pattern.setTransform(new DOMMatrix().scale(1, (paper[1] / paper[0]) * (wide / high)))
        fills.set(photo, pattern)
      }
      fill = pattern
    }
    const x = u * paper[0],
      y = (1 - v) * paper[1],
      rx = (r / wide) * paper[0],
      ry = (r / high) * paper[1]
    ctx.fillStyle = fill
    // Thick in the middle of a stroke, thin and soft at its edge.
    for (const [k, alpha] of [[1, 0.1], [0.82, 0.16], [0.62, 0.26], [0.4, 0.34]]) {
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.ellipse(x, y, rx * k, ry * k, 0, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    texture.needsUpdate = true
  }
  /**
   * Lays one piece of fruit at the point of the face `u` along and `v` up,
   * `size` wide and turned by `turn`: cell `cell` of `photo`, a row of
   * square cut-outs. It throws a small soft shadow on what it lies on.
   * False if the photo has not loaded yet.
   */
  function stamp(u: number, v: number, size: number, photo: HTMLImageElement, cell: number, turn: number) {
    if (!photo.complete || !photo.naturalWidth) return false
    const side = photo.naturalHeight,
      sx = paper[0] / wide,
      sy = paper[1] / high
    ctx.save()
    ctx.translate(u * paper[0], (1 - v) * paper[1])
    ctx.scale(sx, sy)
    ctx.rotate(turn)
    ctx.shadowColor = 'rgba(46,18,6,.55)'
    ctx.shadowBlur = size * sx * 0.08
    ctx.shadowOffsetX = size * sx * 0.03
    ctx.shadowOffsetY = size * sy * 0.045
    ctx.drawImage(photo, cell * side, 0, side, side, -size / 2, -size / 2, size, size)
    ctx.restore()
    texture.needsUpdate = true
    return true
  }
  return { texture, paint, stamp, wide, high, dispose: () => texture.dispose() }
}
