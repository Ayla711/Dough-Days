import * as T from 'three'
import { columns, rows, deposit } from './relief.ts'

// What is spread on one cut face: a canvas the shape of the face, painted
// into as the knife drags over it. The paint is a photo of the real
// spread (public/spreads/), so the jam has its seeds and gleam and the
// cream cheese its knife marks; a separate grid records its depth and gloss. Fruit
// sits on top of the relief as a separate mesh.

const paper = [1024, 512]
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
  const data = new Uint8Array(columns * rows * 2)
  const base = data.slice(),
    pressure = new Uint8Array(columns * rows)
  const relief = new T.DataTexture(data, columns, rows, T.RGFormat)
  relief.minFilter = relief.magFilter = T.LinearFilter
  relief.needsUpdate = true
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
    gloss: number,
    start: boolean,
  ) {
    if (start) {
      base.set(data)
      pressure.fill(0)
    }
    deposit(data, wide, high, u, v, r, gloss, base, pressure)
    relief.needsUpdate = true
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
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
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
    for (const [k, alpha] of [
      [1, 0.09],
      [0.86, 0.25],
      [0.72, 0.45],
      [0.5, 0.65],
    ]) {
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.ellipse(x, y, rx * k, ry * k, 0, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    texture.needsUpdate = true
  }
  // A contact mask darkens both bare crumb and any paste under the fruit.
  const mask = document.createElement('canvas')
  mask.width = 512
  mask.height = 256
  const ink = mask.getContext('2d')!
  const shadows = new T.CanvasTexture(mask)
  function contact(u: number, v: number, r: number) {
    ink.save()
    ink.translate(u * mask.width, (1 - v) * mask.height)
    ink.scale((r * mask.width) / wide, (r * mask.height) / high)
    const stop = ink.createRadialGradient(0, 0, 0.48, 0, 0, 1.42)
    stop.addColorStop(0, 'rgba(0,0,0,.74)')
    stop.addColorStop(0.5, 'rgba(0,0,0,.41)')
    stop.addColorStop(1, 'rgba(0,0,0,0)')
    ink.fillStyle = stop
    ink.fillRect(-1.5, -1.5, 3, 3)
    ink.restore()
    shadows.needsUpdate = true
  }
  function height(u: number, v: number) {
    const x = T.MathUtils.clamp(Math.floor(u * columns), 0, columns - 1)
    const y = T.MathUtils.clamp(Math.floor(v * rows), 0, rows - 1)
    return (data[(y * columns + x) * 2] * 0.115) / 255
  }
  return {
    texture,
    relief,
    paint,
    height,
    resetContacts() {
      ink.clearRect(0, 0, mask.width, mask.height)
      shadows.needsUpdate = true
    },
    contact,
    shadows,
    wide,
    high,
    dispose() {
      texture.dispose()
      relief.dispose()
      shadows.dispose()
    },
  }
}
