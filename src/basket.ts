import * as T from 'three'
import { baskets, type Loaf } from './shape'

// The proofing baskets are photos of cane bannetons, a round one and a long
// one, shot from the game camera's height in the kitchen's light and each
// cut into two pictures (public/props/basket-*.webp): the whole basket with
// the shadow it threw, and the near side of its wall and rim alone. The
// dough is drawn between the two, so it lies inside. shape.ts has where
// things are in the pictures.

function picture(file: string, kind: Loaf, ready: () => void) {
  // A flat picture facing the camera, with the middle of the basket's foot
  // at its origin, sized in the game's units.
  const { size, base, px } = baskets[kind]
  const geo = new T.PlaneGeometry(size[0] / px, size[1] / px)
  geo.translate((size[0] / 2 - base[0]) / px, (base[1] - size[1] / 2) / px, 0)
  const map = new T.TextureLoader().load('./props/' + file, ready)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.Mesh(geo, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
}

/**
 * Both baskets standing at the origin. `show(kind)` puts one out, or none,
 * facing `camera` as it stands then: the pictures look right only from
 * where they were taken, 31 degrees above the table (shot.ts stands the
 * player there for the Proof step).
 */
export function basket(scene: T.Scene, camera: T.Camera, ready = () => {}) {
  const made = (['round', 'oval'] as Loaf[]).map((kind) => {
    const back = picture(`basket-${kind}-back.webp`, kind, ready),
      front = picture(`basket-${kind}-front.webp`, kind, ready)
    back.renderOrder = -3
    front.renderOrder = 2
    back.visible = front.visible = false
    scene.add(back, front)
    return { kind, back, front }
  })
  const away = new T.Vector3()
  /** Turns the pictures to the camera where it is now. The back is put
   *  behind the dough along the line of sight and the front before it, each
   *  made as much bigger or smaller as keeps it the same size in the
   *  picture, so the dough's own depth sorts the three. */
  function face() {
    camera.getWorldDirection(away)
    const far = camera.position.length()
    for (const m of made) {
      m.back.quaternion.copy(camera.quaternion)
      m.front.quaternion.copy(camera.quaternion)
      m.back.position.copy(away).multiplyScalar(7)
      m.back.scale.setScalar((far + 7) / far)
      m.front.position.copy(away).multiplyScalar(-5)
      m.front.scale.setScalar((far - 5) / far)
    }
  }
  return {
    show(kind?: Loaf) {
      for (const m of made) m.back.visible = m.front.visible = m.kind === kind
      face()
    },
    face,
  }
}
