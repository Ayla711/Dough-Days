import * as T from 'three'

// The board a cut bake is laid on: a photo of a walnut board with its own
// soft shadow (public/props/board.webp), squared up for the game's level
// camera. These say where the board's top face is in that 1380 x 677
// picture: half its width and its centre, in pixels.
const half = 540,
  centre = [690, 318.5],
  size = [1380, 677]
// A picture lying flat on the table must be this much deeper than tall to
// be seen undistorted (see plate.ts).
const slope = 5.15 / Math.hypot(5.15, 8.57)

/** The board, one unit from its middle to its side, lying on the table at the origin. */
export function board(scene: T.Scene, ready = () => {}) {
  const geo = new T.PlaneGeometry(size[0] / half, size[1] / half / slope)
  geo.rotateX(-Math.PI / 2)
  geo.translate(
    (size[0] / 2 - centre[0]) / half,
    0.003,
    (size[1] / 2 - centre[1]) / half / slope,
  )
  const map = new T.TextureLoader().load('./props/board.webp', ready)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.renderOrder = -1
  mesh.visible = false
  scene.add(mesh)
  return mesh
}
