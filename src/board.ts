import * as T from 'three'
import { mostCuts, type Cut } from './slice.ts'
import type { Section } from './section.ts'

// The board the bake is cut on is the kitchen's own (the scene's `Board`,
// which kitchen.ts draws). Here is only what the game leaves on it: the
// crumbs of each cut. `root` is the board's flat top about the bake: its x
// and z span -1..1 of the room there is (main.ts measures it and sets the
// scale), and y is in the game's units.
export function board(scene: T.Scene) {
  const root = new T.Group()
  root.position.y = 0.007
  const flakes = crumbs(root)
  root.add(flakes.mesh)
  root.visible = false
  scene.add(root)
  return Object.assign(root, { scatter: flakes.scatter })
}

// A few crust flakes at the ends of each knife stroke. They stay in
// board coordinates as slices are lifted and the camera changes.
function crumbs(root: T.Group) {
  const perCut = 17
  const geometry = new T.IcosahedronGeometry(1)
  const points = geometry.getAttribute('position')
  const colors = []
  for (let i = 0; i < points.count; i++) {
    const light = .16 + .84 * Math.max(0, points.getY(i) + .3 * points.getX(i))
    colors.push(light, light, light)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ vertexColors: true }), mostCuts * perCut)
  mesh.layers.enable(1)
  mesh.count = 0
  const flake = new T.Object3D()
  function scatter(cut: Cut, face: Section, size: number, turn: number, first: boolean) {
    if (first) mesh.count = 0
    const [nx, nz] = cut.n
    let seed = Math.round(1e5 * cut.d) + 371
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < perCut; i++) {
      const edge = random() < .6 ? face.from - .1 : face.from + face.width + .1
      const u = edge + (random() - .5) * .9
      const d = cut.d + (random() - .5) * (i % 3 ? .42 : 1.45)
      const x = (nx * d - nz * u) * size, z = (nz * d + nx * u) * size
      const bx = (x * Math.cos(turn) + z * Math.sin(turn)) / root.scale.x
      const bz = (z * Math.cos(turn) - x * Math.sin(turn) - root.position.z) / root.scale.z
      if (Math.max(Math.abs(bx), Math.abs(bz)) > .89) continue
      // The board is not square: keep a flake as wide as it is deep.
      const r = .006 + .018 * random() ** 2
      flake.position.set(bx, r * .38, bz)
      flake.scale.set(r / root.scale.x, .63 * r, (r * (.55 + random())) / root.scale.z)
      flake.rotation.y = random() * Math.PI
      flake.updateMatrix()
      mesh.setMatrixAt(mesh.count, flake.matrix)
      mesh.setColorAt(mesh.count++, new T.Color(random() < .45 ? 0xe49342 : 0xffdda1))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }
  return { mesh, scatter }
}
