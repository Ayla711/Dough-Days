import * as T from 'three'
import { gap, type Strip } from './fold.ts'

// A triangle stretched across a bend cuts a chord through the dough.
// Bisect in flat space before bending, sharing the new points on each
// edge. Only the two curved strips need this extra resolution.
export function creaseMesh(source: T.BufferGeometry, flat: Float32Array, m: Strip) {
  const points = Array.from(flat)
  const faces: number[] = []
  const parents: number[] = []
  const shared = new Map<number, number>()
  const left = (m.thick + gap) / 2, right = m.thick + gap

  function width(a: number, b: number) {
    const x = points[3 * a], y = points[3 * b]
    const lo = Math.min(x, y), hi = Math.max(x, y)
    // At most about 15 degrees per segment around either crease.
    if (lo < m.xa && hi > m.xa - Math.PI * left) return (hi - lo) / left
    if (hi > m.xb && lo < m.xb + Math.PI * right) return (hi - lo) / right
    return 0
  }

  function triangle(a: number, b: number, c: number) {
    const ab = width(a, b), bc = width(b, c), ca = width(c, a)
    if (Math.max(ab, bc, ca) <= 0.25) {
      faces.push(a, b, c)
      return
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
    const key = Math.min(a, b) * 2 ** 32 + Math.max(a, b)
    let mid = shared.get(key)
    if (mid === undefined) {
      mid = points.length / 3
      shared.set(key, mid)
      parents.push(a, b)
      for (let i = 0; i < 3; i++) points.push((points[3 * a + i] + points[3 * b + i]) / 2)
    }
    triangle(a, mid, c)
    triangle(mid, b, c)
  }

  const index = source.index!.array
  for (let i = 0; i < index.length; i += 3) triangle(index[i], index[i + 1], index[i + 2])
  const geometry = new T.BufferGeometry()
  geometry.setIndex(faces)
  for (const [name, attr] of Object.entries(source.attributes)) {
    if (name === 'normal') continue
    const size = attr.itemSize
    const data = new Float32Array((points.length / 3) * size)
    data.set(attr.array)
    let next = attr.array.length
    for (let i = 0; i < parents.length; i += 2) {
      const a = parents[i] * size, b = parents[i + 1] * size
      for (let j = 0; j < size; j++) data[next++] = (data[a + j] + data[b + j]) / 2
    }
    geometry.setAttribute(name, new T.BufferAttribute(data, size))
  }
  geometry.computeVertexNormals()
  return { geometry, flat: new Float32Array(points) }
}
