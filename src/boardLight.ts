import * as T from 'three'
import { well } from './plate.ts'

type Point = [number, number]
const cross = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

// Keep the silhouette, not a bounding ellipse. A slice is approximately
// convex even when its crust has small cracks and scores.
export function hull(points: Point[]) {
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const edge: Point[] = []
  function append(p: Point, first: number) {
    while (edge.length >= first + 2 && cross(edge[edge.length - 2], edge[edge.length - 1], p) <= 0) edge.pop()
    edge.push(p)
  }
  for (const p of points) append(p, 0)
  const first = edge.length - 1
  for (let i = points.length - 2; i >= 0; i--) append(points[i], first)
  return edge
}

// Retain both cut contours, including the intersections with the board.
// Sampling only the original vertices misses the entire foot on thin slices.
export function samples(
  xyz: ArrayLike<number>,
  index: ArrayLike<number>,
  [nx, nz]: [number, number],
  left: number,
  right: number,
  bottom: number,
) {
  const points: T.Vector3[] = []
  const p = (i: number) => new T.Vector3(xyz[i * 3], xyz[i * 3 + 1], xyz[i * 3 + 2])
  const distance = (i: number) => nx * xyz[i * 3] + nz * xyz[i * 3 + 2]
  for (let i = 0; i < xyz.length / 3; i += 6) {
    if (distance(i) >= left && distance(i) <= right && xyz[3 * i + 1] >= bottom) points.push(p(i))
  }
  for (let i = 0; i < index.length; i++) {
    const a = index[i],
      b = index[i % 3 === 2 ? i - 2 : i + 1]
    if (a >= b) continue
    const u = distance(a),
      v = distance(b)
    if (Math.max(u, v) < left || Math.min(u, v) > right) continue
    const y = xyz[3 * a + 1],
      z = xyz[3 * b + 1]
    if (y < bottom !== z < bottom) {
      const t = (bottom - y) / (z - y),
        d = u + (v - u) * t
      if (d >= left && d <= right) points.push(p(a).lerp(p(b), t))
    }
    for (const d of [left, right]) {
      if (u < d !== v < d) {
        const t = (d - u) / (v - u)
        if (y + (z - y) * t >= bottom) points.push(p(a).lerp(p(b), t))
      }
    }
  }
  return points
}

export function project(points: T.Vector3[], matrix: T.Matrix4) {
  const foot: Point[] = [],
    near: Point[] = [],
    close: Point[] = [],
    cast: Point[] = []
  const v = new T.Vector3()
  let lift = Infinity,
    top = 0
  for (const p of points) {
    v.copy(p).applyMatrix4(matrix)
    const y = Math.max(0, v.y - well)
    lift = Math.min(lift, y)
    top = Math.max(top, y)
    if (y < 0.04) foot.push([v.x, v.z])
    if (y < 0.11) close.push([v.x, v.z])
    if (y < 0.23) near.push([v.x, v.z])
    // Window behind and to the left, fixed even when the piece turns.
    cast.push([v.x + 0.49 * y, v.z + 0.32 * y])
  }
  return { foot: hull(foot), close: hull(close), near: hull(near), cast: hull(cast), lift, top }
}

export function boardLight(scene: T.Scene) {
  const canvas = document.createElement('canvas')
  const res = 512
  canvas.width = canvas.height = res
  const ctx = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.layers.enable(1)
  mesh.visible = false
  scene.add(mesh)
  function update(
    width: number,
    depth: number,
    z: number,
    pieces: { points: T.Vector3[] }[],
    parts: T.Mesh[],
  ) {
    mesh.visible = true
    mesh.position.set(0, well, z)
    mesh.scale.set(width, depth, 1)
    ctx.clearRect(0, 0, res, res)
    // Draw off-canvas, leaving just the softened silhouette on the map.
    ctx.shadowOffsetX = 2 * res
    function shade(poly: Point[], blur: number, alpha: number, band = 0) {
      if (!poly.length || alpha < 0.001) return
      ctx.shadowBlur = (blur * res) / width
      ctx.shadowColor = 'rgba(22,7,3,' + alpha + ')'
      ctx.beginPath()
      for (const [x, y] of poly) ctx.lineTo((x / width - 1.5) * res, ((y - z) / depth + 0.5) * res)
      ctx.closePath()
      ctx.fill()
      // A leaning slice may touch at just a line or a corner. Give the
      // thin edge its own contact shadow even when the hull has no area.
      if (band) {
        ctx.lineJoin = ctx.lineCap = 'round'
        ctx.lineWidth = (band * res) / width
        ctx.stroke()
      }
    }
    pieces.forEach(({ points }, i) => {
      if (!parts[i].visible) return
      parts[i].updateMatrix()
      const { foot, close, near, cast, lift, top } = project(points, parts[i].matrix)
      shade(cast, 0.09 + 0.23 * top, 0.4 / (1 + 2 * lift))
      shade(near, 0.22, 0.45 * Math.max(0, 1 - lift / 0.23))
      shade(close, 0.096, 0.57 * Math.max(0, 1 - lift / 0.11), 0.054)
      shade(foot, 0.063, 0.78 * Math.max(0, 1 - lift / 0.04), 0.036)
    })
    map.needsUpdate = true
  }
  return { mesh, update }
}
