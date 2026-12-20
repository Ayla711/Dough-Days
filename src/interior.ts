import * as T from 'three'
import { carry, type Strip, rollRadius, stackHeight } from './fold.ts'
import { floor } from './loaf.ts'
import { sprinkles, spreads, spoon, type Filling, type Piece } from './fill.ts'
import type { Cut } from './slice.ts'
import type { Section } from './section.ts'

type Centre = { x: number; y: number; z: number }
type Bit = Centre & { radius: number; piece: Piece | null }

// Solids arrive from the fermentation simulation. The spread stays bonded
// to the folded sheet, retaining its continuous layers through shaping.
export function interior(strip: Strip, fill: Filling, baked: Float32Array, low: number, solids: Bit[]) {
  const radius = rollRadius(strip.z1 - strip.z0, stackHeight(strip, 1))
  const box = new T.Box3().setFromArray(baked)
  const mid = box.getCenter(new T.Vector3()),
    half = box.getSize(new T.Vector3()).multiplyScalar(0.5)
  const height = box.max.y - low
  const rolled = { left: 1, right: 1, press: 1, roll: 1 }
  const bits: Bit[] = [...solids]
  function locate(x: number, z: number): Centre {
    const [u, v, w] = carry(strip, rolled, x, floor + strip.thick, z)
    const along = T.MathUtils.clamp((2 * u - strip.xa - strip.xb) / (strip.xb - strip.xa), -1, 1) * 0.84
    const scale = Math.sqrt(1 - along * along)
    const ripple = 0.017 * Math.sin(3.5 * x + 6 * z) + 0.013 * Math.cos(7 * x - 12 * z)
    return {
      x: mid.x + along * half.x,
      y: low + height * (0.4 + ripple + scale * (0.055 + 0.42 * ((v - floor) / radius - 1))),
      z: mid.z + half.z * ((0.82 * scale * w) / radius + ripple),
    }
  }
  // Rasterise the actual spoon path once in sheet coordinates. A dollop
  // or a partially covered sheet should not create a complete swirl.
  if (fill.spread && fill.strokes.length) {
    const step = 0.032
    const width = Math.ceil((strip.x1 - strip.x0) / step),
      depth = Math.ceil((strip.z1 - strip.z0) / step)
    const mask = new Uint8Array(width * depth)
    const r = spoon / step
    for (const line of fill.strokes)
      for (let k = 0; k < line.length; k += 2) {
        const x = (line[k] - strip.x0) / step,
          z = (line[k + 1] - strip.z0) / step
        for (let j = Math.max(0, Math.ceil(z - r)); j <= Math.min(depth - 1, z + r); j++) {
          for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(width - 1, x + r); i++) {
            const index = j * width + i
            const weight = 1 - Math.hypot(i - x, j - z) / r
            if (weight > 0) mask[index] = Math.min(255, mask[index] + Math.ceil(weight * 140))
          }
        }
      }
    mask.forEach((weight, i) => {
      if (weight < 22) return
      const p = locate(strip.x0 + (i % width) * step, strip.z0 + Math.floor(i / width) * step)
      bits.push({ ...p, radius: 0.024 + (0.021 * weight) / 255, piece: null })
    })
  }
  return bits
}

// A single intersection texture is shared by both sides of this cut.
// Project only ingredients crossed by this knife, never the whole recipe.
export function intersectFilling(bits: Bit[], { n: [nx, nz], d }: Cut) {
  return bits.flatMap((b) => {
    const dist = b.x * nx + b.z * nz - d
    if (Math.abs(dist) >= b.radius) return []
    return [{ x: b.z * nx - b.x * nz, y: b.y, r: Math.sqrt(b.radius ** 2 - dist ** 2), piece: b.piece }]
  })
}

export function fillingMap(bits: Bit[], fill: Filling, cut: Cut, face: Section) {
  const hits = intersectFilling(bits, cut)
  if (!hits.length) return null
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.translate(0, canvas.height)
  ctx.scale(canvas.width / face.width, -canvas.height / (face.high - face.low))
  ctx.translate(-face.from, -face.low)
  if (fill.spread) {
    ctx.fillStyle = spreads[fill.spread].swatch
    ctx.beginPath()
    for (const { x, y, r, piece } of hits) {
      if (piece) continue
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, Math.PI * 2)
    }
    ctx.shadowBlur = 6
    ctx.shadowColor = 'rgba(84,31,5,.64)'
    ctx.fill()
  }
  for (const { x, y, r, piece } of hits) {
    if (!piece) continue
    const { kind, cut, turn } = piece
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn + cut * 1.27)
    ctx.scale(r, r * (kind === 'petals' ? 0.28 : 0.71))
    ctx.beginPath()
    for (let k = 0; k < 32; k++) {
      const a = (k * Math.PI) / 16
      const radius = 1 + 0.14 * Math.cos(5 * a + cut) + 0.09 * Math.sin(9 * a + turn)
      ctx.lineTo(radius * Math.cos(a), radius * Math.sin(a))
    }
    ctx.closePath()
    const ink = ctx.createRadialGradient(-0.25, 0.24, 0.1, 0, 0, 1)
    ink.addColorStop(
      0,
      { pistachios: '#c3cf63', raisins: '#f5b348', walnuts: '#f5d297', cranberries: '#d65049', chips: '#72422b', petals: '#f0898b', olives: '#705042' }[
        kind
      ],
    )
    ink.addColorStop(0.7, sprinkles[kind].swatch)
    ink.addColorStop(1, kind === 'cranberries' ? '#681120' : '#452317')
    ctx.fillStyle = ink
    ctx.shadowColor = 'rgba(56,19,5,.85)'
    ctx.shadowBlur = 7
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.clip()
    ctx.lineWidth = 0.11
    ctx.strokeStyle = kind === 'walnuts' ? '#8b5128aa' : '#35160655'
    ctx.beginPath()
    for (let j = 0; j < 3; j++) {
      ctx.moveTo(-1, (j - 1) * 0.63)
      ctx.bezierCurveTo(-0.6, 0.18 * j, 0.42, j - 1.1, 0.8, j - 0.68)
    }
    ctx.stroke()
    ctx.restore()
  }
  return new T.CanvasTexture(canvas)
}
