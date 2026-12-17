import * as T from 'three'
import type { Cut } from './slice.ts'

export type Point = [number, number]

// Match the underside shader at the knife. The very edge draws in
// slightly where the bottom crust curves up into the crumb.
export function bottomAt(u: number, low: number) {
  return low + 0.032 + 0.009 * Math.sin(6 * u) + 0.004 * Math.sin(19 * u + 1)
}

// Intersect the *edges* of each cut triangle with the knife, then trim
// the resulting segment at the bench. Retain the lower arc of the loaf
// where it curls under: a single height per column loses that arc.
export function section(xyz: ArrayLike<number>, index: ArrayLike<number>, cut: Cut, low: number) {
  const [nx, nz] = cut.n
  const points: Point[] = []
  const foot: number[] = []
  const side = (i: number) => nx * xyz[3 * i] + nz * xyz[3 * i + 2] - cut.d
  const along = (i: number) => nx * xyz[3 * i + 2] - nz * xyz[3 * i]
  for (let i = 0; i < index.length; i += 3) {
    const line: Point[] = []
    for (let k = 0; k < 3; k++) {
      const a = index[i + k],
        b = index[i + ((k + 1) % 3)]
      const u = side(a),
        v = side(b)
      if (u < 0 === v < 0) continue
      const t = u / (u - v)
      line.push([
        along(a) + (along(b) - along(a)) * t,
        xyz[3 * a + 1] + (xyz[3 * b + 1] - xyz[3 * a + 1]) * t,
      ])
    }
    if (line.length !== 2) continue
    const [a, b] = line
    const dy = (p: Point) => p[1] - bottomAt(p[0], low)
    for (const p of line) if (dy(p) >= 0) points.push(p)
    if (dy(a) < 0 !== dy(b) < 0) {
      let left = a,
        right = b
      for (let k = 0; k < 12; k++) {
        const m: Point = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2]
        if (dy(left) < 0 === dy(m) < 0) left = m
        else right = m
      }
      foot.push((left[0] + right[0]) / 2)
    }
  }
  foot.sort((a, b) => a - b)
  for (let i = 1; i < foot.length; i += 2) {
    const a = foot[i - 1],
      b = foot[i]
    const count = Math.max(1, Math.ceil((b - a) / 0.023))
    for (let k = 0; k <= count; k++) {
      const x = a + ((b - a) * k) / count
      points.push([x, bottomAt(x, low)])
    }
  }
  if (!points.length) return null
  const from = Math.min(...points.map((p) => p[0]))
  const width = Math.max(...points.map((p) => p[0])) - from
  const high = Math.max(...points.map((p) => p[1]))
  if (width < 0.001 || high - low < 0.001) return null
  const cx = from + width / 2,
    cy = low + (high - low) * 0.39
  const angle = ([x, y]: Point) => Math.atan2(y - cy, x - cx)
  points.sort((a, b) => angle(a) - angle(b))
  const border: Point[] = []
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i],
      [u, v] = points[(i + 1) % points.length]
    const length = Math.hypot(x - u, y - v)
    if (length < 1e-6) continue
    const count = Math.ceil(length / 0.028)
    for (let k = 0; k < count; k++) border.push([x + ((u - x) * k) / count, y + ((v - y) * k) / count])
  }
  return { border, from, width, high, low, d: cut.d, cx, cy }
}

export type Section = NonNullable<ReturnType<typeof section>>

export function inside(face: Section, x: number, y: number, margin = 0) {
  let hit = false
  const b = face.border
  for (let i = 0; i < b.length; i++) {
    const [x1, y1] = b[i],
      [x2, y2] = b[(i + 1) % b.length]
    if (y1 > y !== y2 > y && x < x1 + ((x2 - x1) * (y - y1)) / (y2 - y1)) hit = !hit
    if (margin) {
      const dx = x2 - x1,
        dy = y2 - y1
      const t = T.MathUtils.clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy), 0, 1)
      if (Math.hypot(x - x1 - dx * t, y - y1 - dy * t) < margin) return false
    }
  }
  return hit
}

// The two sides of the knife share a perimeter and identical UVs.
// Interior rings give the crumb and spread enough vertices to displace.
export function sectionGrid(face: Section) {
  const { border, from, width, low, high, cx, cy } = face
  const rings = 78,
    count = border.length
  const pos: number[] = [],
    uv: number[] = [],
    edge: number[] = [],
    index: number[] = []
  for (let i = 0; i <= rings; i++) {
    const t = i / rings
    for (let j = 0; j < count; j++) {
      const [u, v] = border[j]
      const x = cx + (u - cx) * t,
        y = cy + (v - cy) * t
      pos.push(x - from, y - low, 0)
      uv.push((x - from) / width, (y - low) / (high - low))
      let d = 0.28
      if (t > 0.52) {
        for (let k = -14; k <= 14; k++) {
          const b = (((j + k) % count) + count) % count
          const [a, h] = border[b],
            [c, g] = border[(b + 1) % count]
          const dx = c - a,
            dy = g - h
          const s = T.MathUtils.clamp(((x - a) * dx + (y - h) * dy) / (dx * dx + dy * dy), 0, 1)
          d = Math.min(d, Math.sqrt((x - a - s * dx) ** 2 + (y - h - s * dy) ** 2))
        }
        d = Math.min(d, y - low + 0.001)
      }
      edge.push(d)
      if (i === 0) continue
      const a = i * count + j,
        b = i * count + ((j + 1) % count)
      index.push(a - count, a, b)
      if (i > 1) index.push(a - count, b, b - count)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('edge', new T.Float32BufferAttribute(edge, 1))
  geo.setIndex(index)
  return geo
}
